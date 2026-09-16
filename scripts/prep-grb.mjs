/* Prepares the Općina Stari Grad coat of arms for the hero strip.

   The source is a JPEG on a white field. Naively keying out white is wrong:
   the arms themselves contain white — the ljiljan and the dome — and a global
   key would punch holes straight through the artwork.

   So this flood-fills transparency inward from the image border instead. Only
   white that is CONNECTED to the outside is removed; white enclosed by the
   shield outline is untouched. Tolerance is generous because JPEG ringing
   leaves the background slightly off-white and the shield edge slightly soft.

   Run: node scripts/prep-grb.mjs */

import sharp from "sharp";
import path from "node:path";

const DIR = "./public/images";
const SRC = path.join(DIR, "grb-stari-grad-src.jpg");
const OUT = path.join(DIR, "grb-stari-grad.png");

/* Work at final size so the alpha edge is antialiased against the real
   geometry rather than being upscaled after keying. */
const TARGET_H = 176;

const base = sharp(SRC).resize({ height: TARGET_H }).ensureAlpha();
const { data, info } = await base
  .raw()
  .toBuffer({ resolveWithObject: true });

const { width: W, height: H, channels: C } = info;
console.log(`working at ${W}x${H}, ${C} channels`);

const idx = (x, y) => (y * W + x) * C;
const isBackground = (i) => {
  const r = data[i], g = data[i + 1], b = data[i + 2];
  // Near-white AND near-neutral: the shield's white areas sit inside a dark
  // outline, so they are never reached, but this still guards against
  // clipping any pale tint of the artwork.
  return r > 218 && g > 218 && b > 218 && Math.max(r, g, b) - Math.min(r, g, b) < 26;
};

/* Iterative flood fill (explicit stack — recursion would blow at this size). */
const seen = new Uint8Array(W * H);
const stack = [];

for (let x = 0; x < W; x++) {
  stack.push([x, 0], [x, H - 1]);
}
for (let y = 0; y < H; y++) {
  stack.push([0, y], [W - 1, y]);
}

let cleared = 0;
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= W || y >= H) continue;
  const p = y * W + x;
  if (seen[p]) continue;
  const i = idx(x, y);
  if (!isBackground(i)) continue;

  seen[p] = 1;
  data[i + 3] = 0; // punch alpha
  cleared++;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}

console.log(`cleared ${cleared} background px (${((cleared / (W * H)) * 100).toFixed(1)}%)`);

await sharp(data, { raw: { width: W, height: H, channels: C } })
  .png({ compressionLevel: 9 })
  .toFile(OUT);

const meta = await sharp(OUT).metadata();
console.log(`written: ${meta.width}x${meta.height} alpha=${meta.hasAlpha} -> ${OUT}`);
