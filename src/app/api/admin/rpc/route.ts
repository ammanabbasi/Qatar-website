/** Runs one admin action (src/lib/admin/ops.ts). A stranger gets "not found". */

import { need, type Ctx } from "@/lib/admin/context";
import { AppError } from "@/lib/admin/input";
import { OPS, type OpName } from "@/lib/admin/ops";
import { publishWebsite } from "@/lib/admin/publish";
import { adminRoute, cookieNames, cookieOptions, type Who } from "@/lib/admin/session";
import { cookies } from "next/headers";

const DAY_SECONDS = 24 * 60 * 60;

export async function POST(request: Request) {
  let who: Who | Response;
  try {
    who = await adminRoute(request);
  } catch (err) {
    return failed(err, "sign-in check");
  }
  if (who instanceof Response) return who;
  let name = "";
  try {
    const body = (await request.json()) as { op?: unknown; input?: unknown };
    name = typeof body.op === "string" ? body.op : "";
    if (!Object.hasOwn(OPS, name)) return answer(400, { ok: false, code: "unknown", message: "This page is out of date. Please refresh it." });
    const { needs, run } = OPS[name as OpName];
    need(who.ctx, needs);
    const data = await (run as (ctx: Ctx, input: unknown) => Promise<unknown>)(who.ctx, body.input ?? {});
    if (who.ctx.websiteChanged) publishWebsite();
    // Using the admin keeps this device signed in: once a day the cookies get their full life again.
    const jar = await cookies();
    const names = cookieNames();
    if (!jar.get(names.fresh)) {
      for (const n of [names.session, names.device, names.known]) {
        const value = jar.get(n)?.value;
        if (value) jar.set(n, value, cookieOptions());
      }
      jar.set(names.fresh, "1", cookieOptions(DAY_SECONDS));
    }
    return answer(200, { ok: true, data });
  } catch (err) {
    return failed(err, name);
  }
}

function failed(err: unknown, name: string): Response {
  if (err instanceof AppError) return answer(err.code === "not_allowed" ? 403 : 400, { ok: false, code: err.code, message: err.message, data: err.data });
  const e = err as { code?: string; constraint?: string; message?: string };
  console.error(`[admin] ${name} failed: ${e.message ?? err}`);
  if (e.constraint === "stock_not_below_zero") return answer(400, { ok: false, code: "not_enough", message: "Not enough stock: it was just sold. Nothing was saved." });
  if (e.code?.startsWith("23")) return answer(400, { ok: false, code: "refused", message: "The numbers did not add up, so nothing was saved. Please check and try again." });
  return answer(503, { ok: false, code: "down", message: "Could not save. Nothing was changed. Check the internet and try again." });
}

function answer(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
