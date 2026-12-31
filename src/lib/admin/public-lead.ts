/** Shared by the two public forms that save a request in the admin (reserve, cart order). */

import { normaliseMobile } from "@/lib/payments/validate";
import { overLimit, rateLimit } from "@/lib/rate-limit";
import { readBody } from "@/lib/read-body";
import { hasDatabase } from "./db";
import { AppError } from "./input";
import { sameSite } from "./session";

const MAX_BYTES = 20_000;
/** Far above a busy hour. Past it nothing is saved, so a flood can't fill the shop's lists; WhatsApp still opens. */
const MOST_AN_HOUR = 200;

export async function savePublicLead(request: Request, route: string, save: (input: unknown) => Promise<{ ref: string }>): Promise<Response> {
  // Another website can't send these from its own visitors' browsers.
  if (request.headers.get("origin") !== null && !sameSite(request)) return answer(403, { ok: false, error: "unavailable" });
  const limited = rateLimit(request, route, 20, 10 * 60_000);
  if (limited) return limited;
  let input: Record<string, unknown>;
  try {
    const body = await readBody(request, MAX_BYTES);
    if (body === null) return answer(413, { ok: false, error: "too_large" });
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("not an object");
    input = parsed as Record<string, unknown>;
  } catch {
    return answer(400, { ok: false, error: "invalid_request" });
  }
  // A field people never see: only form-filling robots write in it. They get a normal answer.
  if (typeof input.website === "string" && input.website.trim()) return answer(200, { ok: true, ref: "" });
  const fields = [
    typeof input.name !== "string" || input.name.trim().length < 2 ? "name" : "",
    typeof input.mobile !== "string" || !normaliseMobile(input.mobile) ? "mobile" : "",
  ].filter(Boolean);
  if (fields.length) return answer(422, { ok: false, error: "invalid_fields", fields });
  if (!hasDatabase()) return answer(503, { ok: false, error: "unavailable" });
  if (overLimit("public-leads", MOST_AN_HOUR, 60 * 60_000)) {
    console.error(`[admin] more than ${MOST_AN_HOUR} website requests in an hour: ${route} not saved`);
    return answer(503, { ok: false, error: "unavailable" });
  }
  try {
    return answer(200, { ok: true, ...(await save(input)) });
  } catch (err) {
    if (err instanceof AppError) return answer(422, { ok: false, error: "invalid_fields", fields: [] });
    console.error(`[admin] ${route} not saved: ${err instanceof Error ? err.message : err}`);
    return answer(503, { ok: false, error: "unavailable" });
  }
}

function answer(status: number, body: unknown): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
