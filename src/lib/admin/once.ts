/** Every form sends a key it makes once, so a second tap after a lost answer never saves twice, and never hides a change. */

import { createHash } from "node:crypto";
import type { Db } from "./db";
import { AppError } from "./input";

/** "new": go ahead. "same": already saved, exactly this. "changed": already saved, but the form was changed after that tap. */
export async function saveState(client: Db, key: string, content: unknown): Promise<"new" | "same" | "changed"> {
  const print = createHash("sha256").update(JSON.stringify(content)).digest("base64url");
  // Waits for the first tap when that one is still being saved.
  const made = await client.query("INSERT INTO saves (key, print) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING", [key, print]);
  if (made.rowCount) return "new";
  const { rows } = await client.query<{ print: string }>("SELECT print FROM saves WHERE key = $1", [key]);
  return rows[0]?.print === print ? "same" : "changed";
}

/** True when this was already saved. A changed form is refused, so nobody believes the change was saved. */
export async function savedBefore(client: Db, key: string, content: unknown): Promise<boolean> {
  const state = await saveState(client, key, content);
  if (state === "changed") {
    throw new AppError("Already saved by your first tap, without your last changes. Check what was saved before you save again, or you will have it twice.", "saved_before");
  }
  return state === "same";
}
