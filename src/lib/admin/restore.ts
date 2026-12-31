/**
 * Puts a file from Settings → Download a backup into a database that has no
 * admin in it yet. Used by scripts/restore-backup.mts and by the tests; the
 * running site never calls it.
 */

import { gunzipSync } from "node:zlib";
import type { Db } from "./db";
import { MIGRATIONS } from "./schema";

const BATCH = 500;

export type Restored = { made: string; counts: Record<string, number> };

/** Everything or nothing: run it inside a transaction the caller commits. Needs a superuser, as Railway's and a local Postgres give. */
export async function restoreBackup(client: Db, file: Buffer, schema: string, ordersTable: string): Promise<Restored> {
  if (!/^[a-z_]+$/.test(schema) || !/^public\.[a-z_]+$/.test(ordersTable)) throw new Error("unexpected schema name");
  const lines = gunzipSync(file).toString("utf8").split("\n").filter(Boolean);
  const head = JSON.parse(lines[0] ?? "{}") as { kind?: string; version?: number; step?: number; made?: string; tables?: string[] };
  if (head.kind !== "abk-backup" || head.version !== 1 || !head.step) throw new Error("this is not an ABK backup file");
  if (!(JSON.parse(lines.at(-1)!) as { end?: boolean }).end) throw new Error("the file is cut short: download it again");
  if (head.step > MIGRATIONS.at(-1)!.id) throw new Error("the backup is from a newer version of the admin: use that version's code to restore it");
  if ((await client.query("SELECT 1 FROM information_schema.schemata WHERE schema_name = $1", [schema])).rows.length > 0) throw new Error(`${schema} already exists here: restore only into a database without an admin`);

  await client.query(`CREATE SCHEMA ${schema}`);
  await client.query(`SET LOCAL search_path = ${schema}`);
  await client.query("CREATE TABLE migrations (id integer PRIMARY KEY, name text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())");
  for (const m of MIGRATIONS.filter((x) => x.id <= head.step!)) {
    await client.query(m.sql);
    await client.query("INSERT INTO migrations (id, name) VALUES ($1, $2)", [m.id, m.name]);
  }
  await client.query(
    `CREATE TABLE IF NOT EXISTS ${ordersTable} (id text PRIMARY KEY, data jsonb NOT NULL, version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now())`,
  );
  // The saved rows already obey every rule; the rules that refuse changes would refuse them.
  await client.query("SET LOCAL session_replication_role = replica");
  const tables = head.tables ?? [];
  if (tables.some((t) => !/^[a-z_]+$/.test(t))) throw new Error("unexpected table name");
  for (const t of tables) await client.query(`DELETE FROM ${t}`); // the few rows the first step adds itself

  // Written as a line of text, a saved "null" and a missing value look the same: where a value is required, it was "null".
  const { rows: columns } = await client.query<{ t: string; c: string; json: boolean }>(
    "SELECT table_name AS t, column_name AS c, data_type = 'jsonb' AND is_nullable = 'NO' AS json FROM information_schema.columns WHERE table_schema = $1 ORDER BY ordinal_position", [schema]);

  const counts: Record<string, number> = Object.fromEntries(tables.map((t) => [t, 0]));
  let batch: string[] = [];
  let table = "";
  const flush = async () => {
    if (batch.length === 0) return;
    const into = table === "website_orders" ? ordersTable : table;
    if (table !== "website_orders" && !tables.includes(table)) throw new Error(`unexpected table ${table}`);
    const rows = `jsonb_populate_recordset(NULL::${into}, $1::jsonb) x`;
    const own = columns.filter((x) => x.t === table);
    const { rowCount } = await client.query(
      table === "website_orders"
        ? `INSERT INTO ${into} SELECT x.* FROM ${rows} ON CONFLICT (id) DO NOTHING`
        : `INSERT INTO ${into} (${own.map((x) => `"${x.c}"`).join(", ")}) OVERRIDING SYSTEM VALUE SELECT ${own.map((x) => (x.json ? `coalesce(x."${x.c}", 'null'::jsonb)` : `x."${x.c}"`)).join(", ")} FROM ${rows}`,
      [`[${batch.join(",")}]`],
    );
    counts[table] = (counts[table] ?? 0) + (rowCount ?? 0);
    batch = [];
  };
  for (const line of lines.slice(1, -1)) {
    // {"t":"sales","r":{…}}: the row goes on as text, so no number is ever read as a float here.
    const m = /^\{"t":"([a-z_]+)","r":(.*)\}$/.exec(line);
    if (!m) throw new Error("the file is damaged");
    if (m[1] !== table || batch.length >= BATCH) {
      await flush();
      table = m[1];
    }
    batch.push(m[2]);
  }
  await flush();
  await client.query("SET LOCAL session_replication_role = origin");
  // New records continue after the highest number that came back.
  const { rows: ids } = await client.query<{ t: string; c: string }>("SELECT table_name AS t, column_name AS c FROM information_schema.columns WHERE table_schema = $1 AND is_identity = 'YES'", [schema]);
  for (const { t, c } of ids) await client.query(`SELECT setval(pg_get_serial_sequence('${schema}.${t}', '${c}'), coalesce((SELECT max(${c}) FROM ${t}), 0) + 1, false)`);
  return { made: head.made ?? "", counts };
}
