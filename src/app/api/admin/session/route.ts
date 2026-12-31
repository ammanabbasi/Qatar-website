/** Sign in, sign out, change the password, and the private link. Kept apart from the other actions because these set cookies. */

import { cookies } from "next/headers";
import { changePassword, deviceName, endAllSessions, endSession, isKnownDevice, renewLink, setUpOwner, signIn } from "@/lib/admin/auth";
import { hasDatabase } from "@/lib/admin/db";
import { AppError, asObject } from "@/lib/admin/input";
import { adminRoute, cookieNames, cookieOptions, sameSite } from "@/lib/admin/session";
import { clientAddress } from "@/lib/rate-limit";
import { readBody } from "@/lib/read-body";

const answer = (status: number, body: unknown) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const jar = await cookies();
    const names = cookieNames();
    // Before anything is read: a stranger gets "not found".
    if (!sameSite(request) || !hasDatabase() || !(await isKnownDevice(jar.get(names.device)?.value))) return new Response("Not found", { status: 404 });
    const input = asObject(JSON.parse((await readBody(request, 10_000)) || "{}"));

    if (input.action === "sign_in") {
      if ((await setUpOwner()) === "no_password_yet") return answer(400, { ok: false, code: "not_set_up", message: "The first password has not been set in Railway yet." });
      const result = await signIn(input.username, input.password, { ip: clientAddress(request), device: deviceName(request.headers.get("user-agent") ?? ""), known: jar.get(names.known)?.value });
      if (!result.ok) {
        const wait = result.waitSeconds;
        return answer(400, {
          ok: false, code: "wrong", waitSeconds: wait,
          message: wait > 0 ? `That did not match. Please wait ${wait >= 120 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`} and try again.` : "The username or password is not right.",
        });
      }
      jar.set(names.session, result.token, cookieOptions());
      jar.set(names.known, result.known, cookieOptions());
      return answer(200, { ok: true, data: {} });
    }

    const who = await adminRoute(request);
    if (who instanceof Response) return who;
    if (input.action === "sign_out") {
      await endSession(who.session.id);
      jar.set(names.session, "", cookieOptions(0));
    } else if (input.action === "sign_out_everywhere") {
      await endAllSessions(who.ctx);
      jar.set(names.session, "", cookieOptions(0));
    } else if (input.action === "password") {
      await changePassword(who.ctx, who.session.id, input);
    } else if (input.action === "renew_link") {
      const { device } = await renewLink(who.ctx);
      jar.set(names.device, device, cookieOptions());
    } else return answer(400, { ok: false, code: "unknown", message: "This page is out of date. Please refresh it." });
    return answer(200, { ok: true, data: {} });
  } catch (err) {
    if (err instanceof AppError) return answer(400, { ok: false, code: err.code, message: err.message });
    console.error(`[admin] session action failed: ${err instanceof Error ? err.message : err}`);
    return answer(503, { ok: false, code: "down", message: "The admin cannot reach its database right now. Please try again in a minute." });
  }
}
