/** How every screen talks to the server: one call, one answer, plain words when it fails. */

import type { OpName, OpResult } from "@/lib/admin/ops";

/** What arrives after JSON: dates are text. */
export type Json<T> = T extends Date ? string : T extends (infer U)[] ? Json<U>[] : T extends object ? { [K in keyof T]: Json<T[K]> } : T;

export class CallError extends Error {
  code: string;
  data: unknown;
  constructor(message: string, code: string, data?: unknown) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

async function send<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  } catch {
    // The save key makes a second tap safe even when the first one did arrive.
    throw new CallError("No answer from the server. Check the internet and tap again. It will only be saved once.", "offline");
  }
  const body = (await response.json().catch(() => null)) as { ok?: boolean; data?: T; code?: string; message?: string } | null;
  if (response.status === 401) {
    // A full load on purpose: nothing of the signed-out page may stay in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/admin/login?next=${encodeURIComponent(window.location.pathname)}`);
    throw new CallError("Please sign in again.", "signed_out");
  }
  if (!body?.ok) throw new CallError(body?.message ?? "That did not work. Please refresh the page and try again.", body?.code ?? "unknown", (body as { data?: unknown } | null)?.data);
  return body.data as T;
}

/** Keys whose first tap did save something else than what the form says now: saving again is a new record. */
export const spentKeys = new Set<unknown>();

/** Runs one action from src/lib/admin/ops.ts, for example call("sell.save", { … }). */
export async function call<K extends OpName>(op: K, input: unknown = {}): Promise<Json<OpResult<K>>> {
  try {
    return await send("/api/admin/rpc", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, input }) });
  } catch (err) {
    if ((err as CallError).code === "saved_before") spentKeys.add((input as { key?: unknown }).key);
    throw err;
  }
}

export function callSession(input: Record<string, unknown>): Promise<Record<string, never>> {
  return send("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
}

/** Makes a big phone photo smaller before sending it, so it uploads fast on mobile data. */
export async function uploadPhoto(file: File): Promise<{ path: string; width: number; height: number }> {
  let photo: Blob = file;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 2000 / Math.max(picture.width, picture.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(picture.width * scale);
    canvas.height = Math.round(picture.height * scale);
    canvas.getContext("2d")!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
    if (small && small.size < file.size) photo = small;
  } catch {
    // An unusual format: send it as it is, the server decides.
  }
  const form = new FormData();
  form.append("photo", photo, "photo");
  return send("/api/admin/upload", { method: "POST", body: form });
}

export function newKey(): string {
  return `k-${crypto.randomUUID()}`;
}
