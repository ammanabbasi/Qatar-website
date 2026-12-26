/**
 * Makes public/ppf/3d/studio.webp: the photo studio the cars are lit by and mirror.
 *   node scripts/ppf-3d/light.mjs <monochrome_studio_02_1k.hdr>
 *
 * The room is "Monochrome Studio 02" by Poly Haven (https://polyhaven.com/a/monochrome_studio_02),
 * a real studio measured in full brightness. Licence: CC0, free for any use, no credit needed.
 * It is stored as an ordinary picture: light L is kept as sqrt(L / (L + 1)), so lamps far
 * brighter than white survive in 8 bits. The engine undoes that (STUDIO in engine.ts).
 */
import fs from "node:fs";
import sharp from "sharp";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { FloatType } from "three";

const file = fs.readFileSync(process.argv[2]);
const { data, width, height } = new HDRLoader().setDataType(FloatType).parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
const out = Buffer.alloc(width * height * 3);
let sum = 0, weight = 0;
for (let y = 0; y < height; y++) {
  const w = Math.sin(((y + 0.5) / height) * Math.PI);
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    sum += Math.min(40, 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]) * w;
    weight += w;
  }
}
const gain = 0.5 / (sum / weight);
for (let n = 0; n < width * height; n++) {
  const c = [0, 1, 2].map((k) => data[n * 4 + k] * gain);
  const grey = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  // Nearly neutral, so white paint stays white; a trace of the room's own colour keeps it from looking drawn.
  for (let k = 0; k < 3; k++) {
    const l = Math.min(60, grey + (c[k] - grey) * 0.3);
    out[n * 3 + k] = Math.round(255 * Math.sqrt(l / (l + 1)));
  }
}
const { size } = await sharp(out, { raw: { width, height, channels: 3 } }).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile("public/ppf/3d/studio.webp");
console.log("studio.webp", width + "x" + height, Math.round(size / 1024) + " KB");
