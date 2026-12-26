// node scripts/ppf-3d/stills.mjs <playwright-core> <cars, such as land-cruiser,patrol, or all> [packages]
// Draws the fallback pictures from the same model: a base image per view and
// one transparent overlay per panel and finish (whatever the film changed),
// plus the package pictures on the page and the small one in the car chooser ("packages" draws only those). pictures.json lists the panels that
// show in each view, so the page never asks for a picture that is not there.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import esbuild from "esbuild";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = createRequire(import.meta.url)(process.argv[2]);
const cars = process.argv[3] === "all"
  ? fs.readdirSync(path.join(root, "public/ppf/3d")).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4))
  : process.argv[3].split(",");
const packagesOnly = process.argv[4] === "packages";
const W = 1000, H = 600;
const PARTS = ["front-bumper", "bonnet", "front-fenders", "headlights", "mirrors", "front-doors", "rear-doors", "rockers", "roof", "rear-quarters", "boot", "rear-bumper"];
const js = (await esbuild.build({
    stdin: { contents: 'import { StudioEngine } from "@/components/ppf/studio/engine"; window.StudioEngine = StudioEngine;', resolveDir: root, loader: "ts" },
    bundle: true, write: false, tsconfig: path.join(root, "tsconfig.json"), logLevel: "error",
})).outputFiles[0].text;
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });

/** Draws one car and says which panels show in each view. */
async function draw(model) {
  const srv = http.createServer((q, r) => {
    if (q.url === "/studio.webp") return r.end(fs.readFileSync(path.join(root, "public/ppf/3d/studio.webp")));
    if (q.url === "/m.glb") return r.end(fs.readFileSync(path.join(root, "public/ppf/3d", model + ".glb")));
    r.setHeader("content-type", "text/html");
    r.end('<!doctype html><body style="margin:0"><div style="width:' + W + "px;height:" + H + 'px"><canvas></canvas></div>');
  }).listen(0);
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on("pageerror", (e) => { console.error(String(e)); process.exitCode = 1; });
  await p.goto("http://localhost:" + srv.address().port);
  await p.addScriptTag({ content: js });
  await p.evaluate(async () => { window.e = new StudioEngine(document.querySelector("canvas"), {}, true, "/studio.webp"); await e.load("/m.glb"); e.setInsets(40, 60); e.cutout(); });
  const shot = async (view, o) => {
    const url = await p.evaluate(([view, o]) => {
      e.set({ paint: o.paint || "#eef0f1", parts: new Set(o.parts || []), coverage: o.coverage || "custom", film: o.film || "pro", prism: o.prism || "#1d4b52", lifted: false, marked: o.marked || false });
      e.view(view);
      return e.snapshot("image/png");
    }, [view, o]);
    return Buffer.from(url.split(",")[1], "base64");
  };
  const out = path.join(root, "public/ppf/3d", model);
  if (!packagesOnly) fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  let total = 0, n = 0;
  const seen = { front: [], rear: [] };
  // The shadow fades out before the picture ends, so no box shows around the car.
  const feather = (px, w = W, h = H) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const edge = Math.min(x, y, w - 1 - x, h - 1 - y) / 90; if (edge < 1) { const i = (y * w + x) * 4 + 3; if (px[i] < 250) px[i] = Math.round(px[i] * edge * edge * (3 - 2 * edge)); } } return sharp(px, { raw: { width: w, height: h, channels: 4 } }); };
  const save = async (img, name, quality) => { const { size } = await img.webp({ quality, alphaQuality: 80, effort: 6 }).toFile(path.join(out, name + ".webp")); total += size; n++; return size; };
  for (const view of packagesOnly ? [] : ["front", "rear"]) {
    const base = await shot(view, {});
    const a = await sharp(base).ensureAlpha().raw().toBuffer();
    await save(feather(Buffer.from(a)), view, 82);
    for (const part of [...PARTS, "partial"]) for (const [finish, film] of [["marked", "pro"], ["colour", "prism"], ["gloss", "pro"], ["satin", "matte"]]) {
      // Solid gold is the easiest to see: a panel it does not show is out of sight.
      const marked = finish === "marked";
      if (!marked && !seen[view].includes(part)) continue;
      const png = await shot(view, part === "partial" ? { coverage: "front-end", film, marked } : { parts: [part], film, marked });
      const c = await sharp(png).ensureAlpha().raw().toBuffer();
      let changed = 0;
      for (let i = 0; i < c.length; i += 4) {
        const d = Math.abs(a[i] - c[i]) + Math.abs(a[i + 1] - c[i + 1]) + Math.abs(a[i + 2] - c[i + 2]);
        const k = Math.min(1, Math.max(0, (d - 3) / 14));
        if (k > 0) changed++;
        c[i + 3] = Math.round(c[i + 3] * k);
      }
      if (marked && changed > 40) seen[view].push(part);
      if (seen[view].includes(part)) await save(sharp(c, { raw: { width: W, height: H, channels: 4 } }), view + "-" + finish + "-" + part, 78);
    }
  }
  // The three packages on the page: small pictures, so what is covered is plain gold.
  await p.setViewportSize({ width: 900, height: 540 });
  await p.evaluate(() => { document.querySelector("div").style.cssText = "width:900px;height:540px"; });
  for (const [coverage, parts] of [["front-end", ["front-bumper", "headlights", "mirrors"]], ["full-front", PARTS.slice(0, 5)], ["full-body", PARTS]]) {
    await p.evaluate(() => e.setInsets(0, 40));
    await save(feather(await sharp(await shot("front", { coverage, parts, marked: true })).ensureAlpha().raw().toBuffer(), 900, 540), coverage, 80);
  }
  // The car chooser: the bare car, cropped to what is drawn.
  const bare = await sharp(await shot("front", { paint: "#8b9096" })).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 60 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const soft = await feather(bare.data, bare.info.width, bare.info.height).png().toBuffer();
  await save(sharp(soft).resize(320, 160, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }), "thumb", 78);
  console.log(model + ": " + n + " pictures, " + Math.round(total / 1024) + " KB in all");
  await p.close();
  srv.close();
  return seen;
}

const drawn = {}, queue = [...cars];
await Promise.all([1, 2, 3].map(async () => { for (let car; (car = queue.shift()); ) drawn[car] = await draw(car); }));
await b.close();
if (!packagesOnly) {
  const list = path.join(root, "src/components/ppf/studio/pictures.json");
  const all = { ...JSON.parse(fs.readFileSync(list, "utf8")), ...drawn };
  fs.writeFileSync(list, "{\n" + Object.keys(all).sort().map((car) => "  " + JSON.stringify(car) + ": " + JSON.stringify(all[car])).join(",\n") + "\n}\n");
}
