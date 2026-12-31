/**
 * Puts a downloaded backup into a database.
 *
 *   DATABASE_URL=postgres://… npm run restore -- abk-backup-2027-01-04.jsonl.gz          (a local copy)
 *   DATABASE_URL=postgres://… npm run restore -- abk-backup-2027-01-04.jsonl.gz --live   (the real shop's names)
 *
 * It refuses a database that already has an admin in it, and saves everything
 * or nothing. After a real restore, start the site again and sign in.
 */

import { readFileSync } from "node:fs";
import pg from "pg";
import { restoreBackup } from "../src/lib/admin/restore.ts";

const [file] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const live = process.argv.includes("--live");
const connectionString = process.env.DATABASE_URL;
if (!file || !connectionString) {
  console.error("Usage: DATABASE_URL=postgres://… npm run restore -- <backup file> [--live]");
  process.exit(1);
}
const local = /@?(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
const client = new pg.Client({ connectionString, ssl: local ? false : { rejectUnauthorized: false } });
await client.connect();
try {
  await client.query("BEGIN");
  const schema = live ? "abk_admin" : "abk_admin_dev";
  const orders = live ? "public.abk_orders" : "public.abk_orders_dev";
  const { made, counts } = await restoreBackup(client, readFileSync(file), schema, orders);
  await client.query("COMMIT");
  console.log(`Restored the backup made ${made} into schema ${schema} and orders table ${orders}:`);
  for (const [t, n] of Object.entries(counts)) if (n > 0) console.log(`  ${t}: ${n}`);
  if (!live) console.log("This was a TEST restore (no --live): the live shop does not see it.");
} catch (err) {
  await client.query("ROLLBACK").catch(() => undefined);
  console.error(`Nothing was restored: ${err instanceof Error ? err.message : err}`);
  process.exitCode = 1;
} finally {
  await client.end();
}
