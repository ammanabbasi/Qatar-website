/**
 * The admin's database access. Same Postgres as the orders (DATABASE_URL), in
 * a schema of its own so nothing here can clash with the order table:
 * `abk_admin` in production, `abk_admin_preview` on other deployments and
 * `abk_admin_dev` locally, the same split the order table uses.
 *
 * A separate pool from src/lib/payments/orders.ts on purpose: this one sets
 * search_path to the admin schema, and the order store creates its table
 * without a schema name.
 */

import { Pool, types, type PoolClient, type QueryResultRow } from "pg";
import { deployEnv } from "@/lib/payments/config";
import { MIGRATIONS } from "./schema";

// Money and counts are bigint in the database and always below 2^53.
const INT8 = 20;
const DATE = 1082;

export type Db = {
  query<T extends QueryResultRow = QueryResultRow>(sql: string, params?: unknown[]): Promise<{ rows: T[]; rowCount: number | null }>;
};

type Shared = { pool: Pool | null; ready: Promise<void> | null };
// One pool per server process, shared by every bundle Next.js makes of this file.
const shared: Shared = ((globalThis as { __abkAdminDb?: Shared }).__abkAdminDb ??= { pool: null, ready: null });

export function adminSchema(): string {
  const env = deployEnv();
  return env === "production" ? "abk_admin" : env === "preview" ? "abk_admin_preview" : "abk_admin_dev";
}

/** The order table that goes with this environment (see src/lib/payments/orders.ts). */
export function ordersTable(): string {
  const env = deployEnv();
  return env === "production" ? "public.abk_orders" : env === "preview" ? "public.abk_orders_preview" : "public.abk_orders_dev";
}

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function pool(): Pool {
  if (shared.pool) return shared.pool;
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) throw new Error("DATABASE_URL is not set: the admin needs the Postgres database");
  const plain = /@[^/]*(\.railway\.internal|localhost|127\.0\.0\.1)(:\d+)?\//.test(connectionString);
  const p = new Pool({
    connectionString,
    max: 8,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    query_timeout: 20_000,
    statement_timeout: 20_000,
    ssl: plain ? false : { rejectUnauthorized: false },
    options: `-c search_path=${adminSchema()} -c timezone=Asia/Qatar`,
    types: {
      getTypeParser: ((oid: number, format?: "text" | "binary") => {
        if (oid === INT8) return (v: string) => toSafe(v);
        if (oid === DATE) return (v: string) => v; // keep YYYY-MM-DD: no time zone shift
        return types.getTypeParser(oid, format as "text");
      }) as typeof types.getTypeParser,
    },
  });
  p.on("error", (err) => console.error(`[admin] database pool error: ${err.message}`));
  shared.pool = p;
  return p;
}

function toSafe(v: string): number {
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new Error("number out of range");
  return n;
}

/** Applies the migrations this database has not had yet, one server at a time. */
async function migrate(): Promise<void> {
  const client = await pool().connect();
  const schema = adminSchema();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`abk-admin:${schema}`]);
    await client.query(`CREATE SCHEMA IF NOT EXISTS ${schema}`);
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${schema}.migrations (id integer PRIMARY KEY, name text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`,
    );
    const { rows } = await client.query<{ id: number }>(`SELECT id FROM ${schema}.migrations`);
    const done = new Set(rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query(m.sql);
      await client.query(`INSERT INTO ${schema}.migrations (id, name) VALUES ($1, $2)`, [m.id, m.name]);
      console.info(`[admin] database step ${m.id} applied: ${m.name}`);
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

/** Resolves once the tables exist; tries again on the next call after a failure. */
export function ready(): Promise<void> {
  shared.ready ??= migrate().catch((err: unknown) => {
    shared.ready = null;
    throw err;
  });
  return shared.ready;
}

export async function query<T extends QueryResultRow = QueryResultRow>(sql: string, params: unknown[] = []) {
  await ready();
  return pool().query<T>(sql, params);
}

/** For reads that take part in no transaction. */
export const db: Db = { query };

/**
 * Runs `work` in one transaction: everything in it is saved, or nothing is.
 * A deadlock or serialization clash is retried, since nothing was saved.
 */
export async function tx<T>(work: (client: Db) => Promise<T>): Promise<T> {
  await ready();
  for (let attempt = 1; ; attempt++) {
    const client: PoolClient = await pool().connect();
    let broken: Error | undefined;
    try {
      await client.query("BEGIN");
      const out = await work(client as Db);
      await client.query("COMMIT");
      return out;
    } catch (err) {
      await client.query("ROLLBACK").catch((e: Error) => {
        broken = e;
      });
      const code = (err as { code?: string }).code;
      if ((code === "40P01" || code === "40001") && attempt < 4) continue;
      throw err;
    } finally {
      client.release(broken);
    }
  }
}

/** Tests only: closes the pool so the process can end. */
export async function closeDb(): Promise<void> {
  const p = shared.pool;
  shared.pool = null;
  shared.ready = null;
  await p?.end();
}
