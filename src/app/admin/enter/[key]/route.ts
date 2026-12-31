/** The private link: makes this device known, then shows the sign-in page. A wrong key ends at the website's own "not found", like any wrong address. */

import { cookies } from "next/headers";
import { deviceValue, isKnownDevice, isLinkKey } from "@/lib/admin/auth";
import { hasDatabase } from "@/lib/admin/db";
import { cookieNames, cookieOptions } from "@/lib/admin/session";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const limited = rateLimit(request, "admin-enter", 20, 10 * 60_000);
  if (limited) return limited;
  const { key } = await params;
  const jar = await cookies();
  const names = cookieNames();
  // A home-screen icon made before the link was renewed still opens the admin on a device that is known today.
  const welcome = hasDatabase() && ((await isLinkKey(key).catch(() => false)) || (await isKnownDevice(jar.get(names.device)?.value).catch(() => false)));
  if (!welcome) return new Response(null, { status: 307, headers: { Location: `/en/admin/enter/${encodeURIComponent(key)}` } });
  jar.set(names.device, await deviceValue(), cookieOptions());
  // A relative address: behind Railway's proxy the request's own host is an inside one.
  return new Response(null, { status: 303, headers: { Location: "/admin", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow, noarchive" } });
}
