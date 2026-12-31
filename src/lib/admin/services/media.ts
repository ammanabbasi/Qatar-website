/**
 * Product photos added in the admin. The original goes into the database (so
 * the backup has it) as one web-sized WebP, and a copy on the server's disk
 * answers visitors, so photos keep working while the database is down.
 */

import { createHash } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { need, type Ctx } from "../context";
import { adminSchema, db } from "../db";
import { AppError } from "../input";

/** Loaded only when a photo is saved: if this library cannot load, the website and the rest of the admin still start. */
const pictures = async () => (await import("sharp")).default;

const LONGEST_SIDE = 1600;
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export async function savePhoto(ctx: Ctx, file: Buffer): Promise<{ path: string; width: number; height: number }> {
  need(ctx, "products");
  if (file.length > MAX_UPLOAD_BYTES) throw new AppError("That photo is too big. Please choose one under 25 MB.");
  const sharp = await pictures();
  let out: { data: Buffer; info: { width: number; height: number } };
  try {
    // rotate(): phone photos carry their turn as a note, which is lost with the rest of the hidden data (place, phone model).
    out = await sharp(file, { limitInputPixels: 80_000_000 }).rotate().resize({ width: LONGEST_SIDE, height: LONGEST_SIDE, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
  } catch {
    throw new AppError("That file could not be read as a photo. Please use a JPG, PNG or WebP picture.");
  }
  const hash = createHash("sha256").update(out.data).digest("hex").slice(0, 32);
  await db.query("INSERT INTO media (hash, content_type, bytes, width, height, created_by) VALUES ($1,'image/webp',$2,$3,$4,$5) ON CONFLICT (hash) DO NOTHING", [
    hash, out.data, out.info.width, out.info.height, ctx.accountId,
  ]);
  await keep(hash, out.data);
  return { path: `/media/${hash}.webp`, width: out.info.width, height: out.info.height };
}

const folder = () => path.join(tmpdir(), `abk-media-${adminSchema()}`);

async function keep(hash: string, bytes: Buffer): Promise<void> {
  try {
    await mkdir(folder(), { recursive: true });
    const temp = path.join(folder(), `${hash}.${process.pid}.${Date.now()}.tmp`);
    await writeFile(temp, bytes);
    await rename(temp, path.join(folder(), `${hash}.webp`)); // whole or not at all
  } catch (err) {
    console.error(`[admin] photo ${hash} not kept on disk: ${err instanceof Error ? err.message : err}`);
  }
}

export async function readPhoto(hash: string): Promise<Buffer | null> {
  if (!/^[0-9a-f]{32}$/.test(hash)) return null;
  const onDisk = await readFile(path.join(folder(), `${hash}.webp`)).catch(() => null);
  if (onDisk) return onDisk;
  const { rows } = await db.query<{ bytes: Buffer }>("SELECT bytes FROM media WHERE hash = $1", [hash]);
  if (!rows[0]) return null;
  await keep(hash, rows[0].bytes);
  return rows[0].bytes;
}

/** For the start-up log: whether photos can be saved on this server. */
export async function photosWork(): Promise<boolean> {
  try {
    const sharp = await pictures();
    const dot = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#fff" } }).webp().toBuffer();
    return dot.length > 0;
  } catch (err) {
    console.error(`[admin] photos cannot be saved on this server: ${err instanceof Error ? err.message.split("\n")[0] : err}`);
    return false;
  }
}

/** After a release the disk is empty: puts the photos in use back, before visitors need them. */
export async function keepPhotosReady(): Promise<number> {
  const { rows } = await db.query<{ hash: string }>("SELECT m.hash FROM media m WHERE EXISTS (SELECT 1 FROM products p WHERE NOT p.archived AND p.images ? ('/media/' || m.hash || '.webp'))");
  for (const r of rows) await readPhoto(r.hash);
  return rows.length;
}
