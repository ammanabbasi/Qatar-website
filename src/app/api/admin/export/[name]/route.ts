/** Excel downloads: money, stock, customers, campaign. */

import { AppError } from "@/lib/admin/input";
import { exportFile } from "@/lib/admin/services/exports";
import { adminRoute } from "@/lib/admin/session";

export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const who = await adminRoute(request);
  if (who instanceof Response) return who;
  try {
    const { filename, bytes } = await exportFile(who.ctx, (await params).name, new URL(request.url).searchParams);
    return new Response(new Uint8Array(bytes), {
      headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (!(err instanceof AppError)) console.error(`[admin] export failed: ${err instanceof Error ? err.message : err}`);
    return new Response(err instanceof AppError ? err.message : "The file could not be made. Please try again.", { status: err instanceof AppError ? 400 : 503 });
  }
}
