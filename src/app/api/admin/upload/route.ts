/** A product photo from the admin: one picture per request. */

import { AppError } from "@/lib/admin/input";
import { adminRoute } from "@/lib/admin/session";
import { MAX_UPLOAD_BYTES, savePhoto } from "@/lib/admin/services/media";

export async function POST(request: Request) {
  const who = await adminRoute(request, "products");
  if (who instanceof Response) return who;
  try {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 100_000) throw new AppError("That photo is too big. Please choose one under 25 MB.");
    const file = (await request.formData()).get("photo");
    if (!(file instanceof File)) throw new AppError("Choose a photo first.");
    return Response.json({ ok: true, data: await savePhoto(who.ctx, Buffer.from(await file.arrayBuffer())) });
  } catch (err) {
    if (err instanceof AppError) return Response.json({ ok: false, code: err.code, message: err.message }, { status: 400 });
    console.error(`[admin] photo upload failed: ${err instanceof Error ? err.message : err}`);
    return Response.json({ ok: false, code: "down", message: "The photo could not be saved. Please try again." }, { status: 503 });
  }
}
