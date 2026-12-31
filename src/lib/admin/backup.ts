/**
 * A full copy of the admin and the website orders in one file: gzipped lines,
 * the first describing it, then one per row. scripts/restore-backup.mjs puts
 * it back into an empty database. Railway's own daily volume backup is the
 * first line of defence; this is the copy that does not depend on Railway.
 */

import { createGzip } from "node:zlib";
import { Readable } from "node:stream";
import { logActivity, need, type Ctx } from "./context";
import { adminSchema, db, ordersTable, tx, type Db } from "./db";
import { MIGRATIONS } from "./schema";

const PAGE = 500;
// Sign-ins are not worth carrying over: a restored copy starts signed out.
const SKIP = new Set(["migrations", "sessions", "login_slowdown"]);

async function* lines(client: Db): AsyncGenerator<string> {
  const schema = adminSchema();
  const { rows: tables } = await client.query<{ t: string }>("SELECT table_name AS t FROM information_schema.tables WHERE table_schema = $1 AND table_type = 'BASE TABLE' ORDER BY 1", [schema]);
  const names = tables.map((r) => r.t).filter((t) => !SKIP.has(t));
  yield JSON.stringify({ kind: "abk-backup", version: 1, step: MIGRATIONS.at(-1)!.id, made: new Date().toISOString(), tables: names }) + "\n";
  const orders = (await client.query<{ t: string | null }>("SELECT to_regclass($1)::text AS t", [ordersTable()])).rows[0].t;
  for (const [label, from] of [...names.map((n) => [n, `${schema}.${n}`]), ...(orders ? [["website_orders", ordersTable()]] : [])]) {
    // ctid order is stable inside this one snapshot, so pages never overlap.
    for (let offset = 0; ; offset += PAGE) {
      const { rows } = await client.query<{ r: string }>(`SELECT row_to_json(x)::text AS r FROM (SELECT * FROM ${from} ORDER BY ctid LIMIT ${PAGE} OFFSET ${offset}) x`);
      for (const { r } of rows) yield `{"t":${JSON.stringify(label)},"r":${r}}\n`;
      if (rows.length < PAGE) break;
    }
  }
  yield JSON.stringify({ end: true }) + "\n"; // a file cut short is noticed on restore
}

/** Made from one snapshot, so a sale saved meanwhile is in it completely or not at all. */
export async function makeBackup(ctx: Ctx): Promise<Buffer> {
  need(ctx, "settings");
  const bytes = await tx(async (client) => {
    await client.query("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY");
    const parts: Buffer[] = [];
    for await (const part of Readable.from(lines(client)).pipe(createGzip())) parts.push(part as Buffer);
    return Buffer.concat(parts);
  });
  await logActivity(db, ctx, "Backup downloaded", null, { size: `${Math.round(bytes.length / 1024)} KB` });
  return bytes;
}
