/** The owner's own full backup file. */

import { makeBackup } from "@/lib/admin/backup";
import { shopDay } from "@/lib/admin/context";
import { adminRoute } from "@/lib/admin/session";

export async function GET(request: Request) {
  const who = await adminRoute(request, "settings");
  if (who instanceof Response) return who;
  try {
    const bytes = await makeBackup(who.ctx);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": "application/gzip", "Content-Disposition": `attachment; filename="ABK-backup-${shopDay(who.ctx.now)}.jsonl.gz"`, "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error(`[admin] backup failed: ${err instanceof Error ? err.message : err}`);
    return new Response("The backup could not be made. Please try again.", { status: 503 });
  }
}
