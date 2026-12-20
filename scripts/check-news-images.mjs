/* PRAVILO — svaka novost ima oštru naslovnicu dovoljne veličine.

   Runs before every build (package.json "prebuild"), so a soft or tiny cover
   cannot reach the site. Exit 1 = build stops.

   Two measurements per cover in content/site.ts → news.items[].image:

   1. NO UPSCALING. The card is portrait 3:4, at most 370 × 493 css px. Its
      cover box is 14% wider than the card (parallax margin), so 422 × 493
      css px, drawn on 2× screens: BOX_W × BOX_H = 844 × 986 device px. The
      photo is `object-cover`ed into that box, so the scale it needs is
          max(BOX_W / width, BOX_H / height)
      and that must be ≤ 1 — the photo is only ever shown at or below its own
      pixel count. A 640×640 Instagram thumbnail needs 1.54× → fails; that
      is exactly the softness of the first round. 1600×1066 needs 0.93 → ok.

   2. SHARPNESS. Variance of the Laplacian (edge energy) on the region the
      box actually shows, resampled to the box size, so every photo is
      judged as it is displayed. A focused photo has strong local edges; an
      upscaled or out-of-focus one does not. MIN_SHARPNESS is calibrated on
      this site's photos (see the printed table).

   Usage: node scripts/check-news-images.mjs */

import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const BOX_W = 844;
const BOX_H = 986;
const MIN_SHARPNESS = 80;

const src = await readFile("content/site.ts", "utf8");
const block = src.slice(src.indexOf("export const news"), src.indexOf("export", src.indexOf("export const news") + 10));
const images = [...block.matchAll(/image:\s*"([^"]+)"/g)].map((m) => m[1]);

if (!images.length) {
  console.error("check-news-images: no news images found in content/site.ts");
  process.exit(1);
}

/* Variance of the 4-neighbour Laplacian, computed by hand. sharp.convolve()
   was tried first and gave nonsense (thousands for an upscaled thumbnail) —
   its clamped output is not a usable edge measure. Sanity values on this
   site's photos: original 177, same photo upscaled 640→840: 61, blur(3): 3. */
async function laplacianVariance(png) {
  const { data, info } = await sharp(png).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels: c } = info; // always read channels (CLAUDE.md, sharp zamke)
  const p = (y, x) => data[(y * w + x) * c];
  let sum = 0;
  let sum2 = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const v = p(y - 1, x) + p(y + 1, x) + p(y, x - 1) + p(y, x + 1) - 4 * p(y, x);
      sum += v;
      sum2 += v * v;
      n++;
    }
  }
  const mean = sum / n;
  return Math.round(sum2 / n - mean * mean);
}

let failed = 0;
console.log("cover".padEnd(34), "size".padEnd(11), "scale".padEnd(8), "sharp".padEnd(7), "result");
for (const rel of images) {
  const file = `public${rel}`;
  if (!existsSync(file)) {
    console.log(rel.padEnd(34), "MISSING FILE");
    failed++;
    continue;
  }
  const { width = 0, height = 0 } = await sharp(file).metadata();
  const need = Math.max(BOX_W / width, BOX_H / height);
  /* The region object-cover shows: box aspect, centred. */
  const boxAspect = BOX_W / BOX_H;
  const regW = Math.floor(Math.min(width, height * boxAspect));
  const regH = Math.floor(Math.min(height, regW / boxAspect));
  const shown = await sharp(file)
    .extract({
      left: Math.floor((width - regW) / 2),
      top: Math.floor((height - regH) / 2),
      width: regW,
      height: regH,
    })
    .resize(BOX_W, BOX_H, { fit: "fill" })
    .greyscale()
    .png()
    .toBuffer();
  const sharpness = await laplacianVariance(shown);

  const problems = [];
  if (need > 1) problems.push(`premala — uvećava se ${need.toFixed(2)}×`);
  if (sharpness < MIN_SHARPNESS) problems.push(`mutna (${sharpness} < ${MIN_SHARPNESS})`);
  if (problems.length) failed++;

  console.log(
    rel.replace("/images/novosti/", "").padEnd(34),
    `${width}×${height}`.padEnd(11),
    `${need.toFixed(2)}×`.padEnd(8),
    String(sharpness).padEnd(7),
    problems.length ? `FAIL — ${problems.join(", ")}` : "ok",
  );
}

if (failed) {
  console.error(`\n${failed} naslovnica ne zadovoljava pravilo. Zamijeni sliku većom/oštrijom (vidi vrh ovog fajla).`);
  process.exit(1);
}
console.log(`\nSve ${images.length} naslovnice prolaze.`);
