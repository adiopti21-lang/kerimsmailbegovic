/* Prepares the supplied photographs for their slots.

     photo_2026-08-newPP.jpg  -> hero        kerim-portrait.png
     ks.photo1.jpg.png        -> biography   kerim-bio.jpg

   THE HERO PHOTO NEEDS CUTTING OUT, NOT FEATHERING.
   It is a studio portrait on a flat mid-grey backdrop. Feathering the edge —
   which is what the previous, dark-background photo needed — would leave a
   bright grey halo glowing against the night cityscape. The backdrop has to go.

   Method: flood-fill inward from the border, taking only pixels that are
   BOTH near-neutral (low saturation) and inside a mid-grey luminance band.
   His navy suit sits far below that band and the white shirt far above it, so
   neither is touched, and because the fill only travels from the outside, any
   grey enclosed by the subject survives. The resulting alpha is then blurred
   very slightly so the cut edge is not a razor line against the photograph.

   Run: node scripts/prep-portrait.mjs */

import sharp from "sharp";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";

const DIR = "./public/images";

function pick(...names) {
  for (const n of names) {
    const p = path.join(DIR, n);
    if (existsSync(p)) return p;
  }
  throw new Error(`none found: ${names.join(", ")}`);
}

/* -------------------------------------------------- hero: cut out + crop --- */
{
  const SRC = pick("photo_2026-08-newPP.jpg", "ks.photo3.jpg");
  const meta0 = await sharp(SRC).metadata();
  console.log(`hero source: ${path.basename(SRC)} ${meta0.width}x${meta0.height}`);

  /* Crop to a portrait framing first — less area to fill, and the hero column
     is narrow so the full square wastes most of its pixels on backdrop.
     Head sits high in this frame, so the window is taken from the top. */
  const cropW = Math.round(meta0.width * 0.74);
  const cropH = Math.round(meta0.height * 0.92);
  const cropped = await sharp(SRC)
    .extract({
      left: Math.round((meta0.width - cropW) / 2),
      top: Math.round(meta0.height * 0.03),
      width: cropW,
      height: cropH,
    })
    .resize({ width: 900, withoutEnlargement: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = cropped;
  const { width: W, height: H, channels: C } = info;
  console.log(`  keying at ${W}x${H}`);

  /* Tolerance alone cannot do this job. A narrow band strands the backdrop's
     bright hotspot in the top corner; a wide one bridges into the white shirt,
     because a shadowed shirt fold and the lit backdrop overlap in both
     brightness and neutrality. Two passes with a guard instead:

       PROTECT — an ellipse over the subject. Anything inside is never cleared,
                 so the enclosed shirt is untouchable no matter the tolerance.
       FILL    — border flood fill, now free to run a wide tolerance and reach
                 the hotspot, since it cannot damage the subject.

     The guard only has to stop the fill ENTERING the shirt, which is already
     enclosed by suit and skin — so it is small and sits over the torso. A
     guard drawn around the whole subject shielded the backdrop behind his head
     as well, leaving a grey oval. */
  const EC_X = 0.47, EC_Y = 0.68, ER_X = 0.2, ER_Y = 0.24;
  const protectedPx = (x, y) => {
    const dx = (x / W - EC_X) / ER_X;
    const dy = (y / H - EC_Y) / ER_Y;
    return dx * dx + dy * dy <= 1;
  };

  const isBackdrop = (i) => {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return mx - mn < 46 && lum > 62 && lum < 244;
  };

  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let x = 0; x < W; x++) stack.push([x, 0], [x, H - 1]);
  for (let y = 0; y < H; y++) stack.push([0, y], [W - 1, y]);

  let cleared = 0;
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const p = y * W + x;
    if (seen[p]) continue;
    if (protectedPx(x, y)) continue;
    const i = p * C;
    if (!isBackdrop(i)) continue;
    seen[p] = 1;
    data[i + 3] = 0;
    cleared++;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  console.log(`  cleared ${((cleared / (W * H)) * 100).toFixed(1)}% backdrop`);

  /* Alpha finishing done directly on the raw buffer.
     extractChannel/joinChannel round-tripping silently produced a 3-channel
     PNG — the cut-out was correct and the transparency was simply gone. Doing
     it here keeps all four channels under control. */

  // 1. Separable box blur on alpha only, so the cut edge is not a razor line.
  const RADIUS = 2;
  const a0 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) a0[i] = data[i * C + 3];

  const tmp = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let n = 0;
      for (let d = -RADIUS; d <= RADIUS; d++) {
        const xx = x + d;
        if (xx < 0 || xx >= W) continue;
        sum += a0[y * W + xx];
        n++;
      }
      tmp[y * W + x] = sum / n;
    }
  }
  const a1 = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sum = 0;
      let n = 0;
      for (let d = -RADIUS; d <= RADIUS; d++) {
        const yy = y + d;
        if (yy < 0 || yy >= H) continue;
        sum += tmp[yy * W + x];
        n++;
      }
      a1[y * W + x] = sum / n;
    }
  }

  // 2. Fade the bottom, where the torso simply leaves the frame.
  const FADE_FROM = 0.8;
  for (let y = 0; y < H; y++) {
    const t = y / H;
    const k =
      t < FADE_FROM ? 1 : 1 - ((t - FADE_FROM) / (1 - FADE_FROM)) * 0.94;
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      data[p * C + 3] = a1[p] * k;
    }
  }

  await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(DIR, "kerim-portrait.png"));
}

/* ------------------------------------------------- biography: hard edge --- */
{
  const SRC = pick("ks.photo1.jpg.png");
  const meta = await sharp(SRC).metadata();
  await sharp(SRC)
    .extract({
      left: Math.round(meta.width * 0.02),
      top: 0,
      width: Math.round(meta.width * 0.96),
      height: Math.round(meta.height * 0.945),
    })
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(path.join(DIR, "kerim-bio.jpg"));
}

for (const f of ["kerim-portrait.png", "kerim-bio.jpg"]) {
  const p = path.join(DIR, f);
  const m = await sharp(p).metadata();
  const { size } = await stat(p);
  console.log(`${f}: ${m.width}x${m.height} alpha=${!!m.hasAlpha} ${(size / 1024).toFixed(0)} KB`);
}
