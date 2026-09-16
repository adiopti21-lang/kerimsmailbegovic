/* Produces the highest-quality grb available, and removes its background.

   WHAT WAS TRIED AND REJECTED: redrawing it as vector. The result was clearly
   off — shield proportions, dome curvature and the fleur-de-lis all drifted
   from the published artwork. For a municipal symbol an inaccurate crisp
   version is worse than an accurate soft one, so the redraw was discarded.

   WHAT THIS DOES INSTEAD: takes the largest clean source that exists
   (favicon_sg.png, 256x256 — PNG, so no JPEG ringing around the edges, unlike
   the 200x265 Grb-sivi.jpg), keys out its background, then upscales with
   Lanczos and re-crispens the edges.

   The crispening matters: a plain upscale of flat-colour art goes soft and
   reads as blur. Re-thresholding the alpha after the upscale restores a hard
   silhouette while the interior gradients stay smooth.

   TO REPLACE PROPERLY: ask Općina Stari Grad for their original vector. Drop
   it in as scripts/grb-official.svg and this script will use it instead.

   Run: node scripts/build-grb.mjs */

import sharp from "sharp";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";

const OUT = "./public/images/grb-stari-grad.png";
const OFFICIAL_SVG = "./scripts/grb-official.svg";
const TARGET_H = 1400;

/* If an official vector ever lands, it wins outright. */
if (existsSync(OFFICIAL_SVG)) {
  await sharp(OFFICIAL_SVG, { density: 600 })
    .resize({ height: TARGET_H })
    .png({ compressionLevel: 9 })
    .toFile(OUT);
  console.log("used official vector:", OFFICIAL_SVG);
} else {
  /* Grb-sivi.jpg, not the 256px favicon: the favicon's shield touches its
     canvas edge, so trimming clipped the white border off the top, and its
     artwork is no larger in practice. */
  const SRC = "./public/images/grb-stari-grad-src.jpg";

  /* ORDER MATTERS. The first attempt keyed the background at native size and
     upscaled afterwards — so the alpha edge was generated from a 176px
     silhouette and every later enlargement magnified its staircase. Enlarging
     FIRST means the alpha is cut at full resolution against an already-smooth
     Lanczos edge. */
  /* .png() is required, not cosmetic: toBuffer() otherwise keeps the source's
     JPEG format, which cannot carry alpha, so ensureAlpha() was silently
     dropped and the raw read came back 3-channel. */
  const upscaled = await sharp(SRC)
    .resize({ height: TARGET_H, kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .png()
    .toBuffer();

  const { data, info } = await sharp(upscaled)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;

  const isBg = (i) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const a = data[i + 3];
    if (a < 24) return true;
    return r > 214 && g > 214 && b > 214 && Math.max(r, g, b) - Math.min(r, g, b) < 26;
  };

  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push([x, 0], [x, H - 1]);
  for (let y = 0; y < H; y++) stack.push([0, y], [W - 1, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const p = y * W + x;
    if (seen[p]) continue;
    const i = p * C;
    if (!isBg(i)) continue;
    seen[p] = 1;
    data[i + 3] = 0;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }

  const keyed = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .png()
    .toBuffer();

  /* --- 2. trim the now-transparent margin (no resize: already full size) --- */
  const big = await sharp(keyed).trim({ threshold: 2 }).toBuffer();

  /* --- 3. mild sharpen only.
         A steep alpha threshold was tried here to "restore a hard silhouette"
         and it was a mistake: it removed the antialiasing outright and left
         stair-stepped edges, which look worse than the softness it was meant
         to cure. Lanczos already resolves the edge well; the unsharp pass just
         recovers interior contrast between the field, the dome and the ribs. */
  const meta = await sharp(big).metadata();

  await sharp(big)
    .sharpen({ sigma: 0.9, m1: 0.5, m2: 1.6 })
    .png({ compressionLevel: 9 })
    .toFile(OUT);

  console.log(`upscaled ${W}x${H} -> ${meta.width}x${meta.height}`);
}

const m = await sharp(OUT).metadata();
const { size } = await stat(OUT);
console.log(`${path.basename(OUT)} — ${m.width}x${m.height}, ${(size / 1024).toFixed(0)} KB`);
