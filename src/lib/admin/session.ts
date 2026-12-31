/** The signed-in person, for pages and routes. Every admin page and route starts here. */

import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { isDeployed } from "@/lib/payments/config";
import { isKnownDevice, readSession, type Session } from "./auth";
import { can, makeCtx, type Ctx } from "./context";
import { hasDatabase } from "./db";
import type { Permission } from "./permissions";

const YEAR_AND_MORE = 400 * 24 * 60 * 60; // the longest a browser keeps a cookie

/** "__Host-": the browser only sends it to this exact site, over https. Plain names on a local http copy. */
export function cookieNames() {
  const p = isDeployed() ? "__Host-" : "";
  return { session: `${p}abk_admin`, device: `${p}abk_device`, known: `${p}abk_known`, fresh: `${p}abk_fresh` };
}

export function cookieOptions(maxAge = YEAR_AND_MORE) {
  return { httpOnly: true, secure: isDeployed(), sameSite: "lax" as const, path: "/", maxAge };
}

export type Who = { ctx: Ctx; session: Session };

/** Null when signed out; "unknown_device" when the private link was never opened here. */
export const whoIsIt = cache(async (): Promise<Who | null | "unknown_device"> => {
  // Cookies first: reading them keeps these pages from ever being built once as a fixed "not found" (the build has no database).
  const jar = await cookies();
  if (!hasDatabase()) return "unknown_device";
  const names = cookieNames();
  if (!(await isKnownDevice(jar.get(names.device)?.value))) return "unknown_device";
  const session = await readSession(jar.get(names.session)?.value);
  return session ? { session, ctx: makeCtx({ id: session.accountId, role: session.role, name: session.name }) } : null;
});

/** For pages: a stranger gets "not found", a signed-out owner the login page. */
export async function requireAdmin(permission?: Permission): Promise<Who> {
  const who = await whoIsIt();
  if (who === "unknown_device") notFound();
  if (who === null) redirect("/admin/login");
  if (permission && !can(who.ctx, permission)) notFound();
  return who;
}

/** Only this site's own pages may send anything to the admin. */
export function sameSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === host;
}

/** For routes: the person, or the answer to send instead. */
export async function adminRoute(request: Request, permission?: Permission): Promise<Who | Response> {
  if (request.method !== "GET" && !sameSite(request)) return new Response("Not found", { status: 404 });
  const who = await whoIsIt();
  if (who === "unknown_device") return new Response("Not found", { status: 404 });
  if (who === null) return Response.json({ ok: false, code: "signed_out", message: "Please sign in again." }, { status: 401 });
  if (permission && !can(who.ctx, permission)) return Response.json({ ok: false, code: "not_allowed", message: "This account is not allowed to do that." }, { status: 403 });
  return who;
}
