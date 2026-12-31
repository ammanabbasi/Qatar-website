/** Product photos added in the admin. The name is made from the picture itself, so it can be kept for good. */

import { readPhoto } from "@/lib/admin/services/media";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const bytes = file.endsWith(".webp") ? await readPhoto(file.slice(0, -5)).catch(() => undefined) : null;
  if (bytes === undefined) return new Response("Try again shortly", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "30" } });
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable" } });
}
