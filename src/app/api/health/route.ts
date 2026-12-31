/**
 * GET /api/health — Railway's readiness check (set on the service): the server
 * answers. Configuration is checked by the routes that need it, so a missing
 * secret never takes the whole site down. A new release answers "starting"
 * until its pages show today's prices and stock (src/lib/admin/boot.ts).
 * Railway asks only while releasing, never of a release already running.
 */
import { bootSettled } from "@/lib/admin/boot";

export const dynamic = "force-dynamic";

export function GET() {
  if (!bootSettled()) return Response.json({ status: "starting" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
