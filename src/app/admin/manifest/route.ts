/**
 * Lets the owner put the admin on the phone's home screen like an app. It
 * opens through the private link, because an iPhone home-screen app does not
 * share cookies with Safari. Only a signed-in device can read it.
 */

import { linkKey } from "@/lib/admin/auth";
import { adminRoute } from "@/lib/admin/session";

export async function GET(request: Request) {
  const who = await adminRoute(request);
  if (who instanceof Response) return new Response("Not found", { status: 404 });
  return Response.json(
    {
      name: "ABK Admin", short_name: "ABK Admin", id: "/admin", start_url: `/admin/enter/${await linkKey()}`, scope: "/admin", display: "standalone", background_color: "#f1f3f5", theme_color: "#171b21",
      icons: [{ src: "/icons/shop-192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/shop-512.png", sizes: "512x512", type: "image/png" }],
    },
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "private, no-store" } },
  );
}
