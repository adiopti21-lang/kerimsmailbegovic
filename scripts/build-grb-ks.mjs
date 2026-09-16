/* Builds the two Kanton Sarajevo crest images.

   A. grb-kanton-sarajevo.png — the 3D crest's BACK-FACE TEXTURE.
      Rebuilt from scratch. The earlier version `contain`-fitted the official
      arms at 90% onto a white plate cut from the Stari Grad silhouette, so
      the arms' own gold border followed the ARMS' outline while the plate —
      and the extruded shield it is mapped onto — follow a different, slimmer
      outline. Along the curved lower sides the two diverge by ~8% of the
      half-width: the geometry clipped inside the gold, the border vanished
      there, and a white plate rim showed elsewhere. No texture zoom can fix
      a shape mismatch.

      So the border is now DRAWN to the shield's own silhouette: the plate
      alpha is eroded in steps and each ring is painted — gold outside, white
      inside, field within — and only the arms' CONTENT (the red/blue split,
      the stars, the rosette) is taken from the official artwork, fitted
      into the field region. Every ring is therefore a constant distance from
      the edge the viewer actually sees, exactly like the front face.

      Ring widths account for the bevel: ExtrudeGeometry's flat cap is the
      shape contracted by bevelSize (0.07 units ≈ 49px here — the texture is
      ~706 px/unit on both axes), so the outer 49px of the texture are never
      displayed. Gold runs all the way to the edge, so whatever the exact cut
      the viewer sees gold first, never plate.

   B. grb-kanton-sarajevo-menu.png — the FLAT image for the phone menu.
      The official arms in their official shape, upscaled, with the gold ring
      recoloured white on request ("ukloni žutu boju"). The stars stay: they
      are charges of the arms, not decoration. Ring vs. stars is decided by
      distance from the edge, not by colour.

   Erosion is done with blur + threshold on the alpha — sharp has no
   morphology, and a gaussian followed by a hard cut is a clean disc erosion
   for these radii.

   Run: node scripts/build-grb-ks.mjs */

import sharp from "sharp";
import { stat } from "node:fs/promises";

const SRC = "./scripts/ks-grb.png"; // official arms, 500x638, alpha
const FRONT = "./public/images/grb-stari-grad.png"; // silhouette donor
const OUT_TEX = "./public/images/grb-kanton-sarajevo.png";
const OUT_MENU = "./public/images/grb-kanton-sarajevo-menu.png";

const GOLD = [247, 206, 28];
const RED = [170, 0, 0];
const BLUE = [43, 48, 135];
const WHITE = [255, 255, 255];
/* Outer ring colour for the 3D texture. WHITE on request ("umjesto
   žute/zlatne stavi bijelu — kao u HDR.MENU"): the gold ring and the white
   band merge into one 36px white border, exactly what the flat menu variant
   below shows. The stars/rosette are charges and keep their colours. */
const RING = WHITE;

/* ---------- helpers on raw RGBA buffers ---------- */

async function rawOf(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, W: info.width, H: info.height };
}

/** Alpha channel (0..255) as a single-channel buffer. */
function alphaOf({ data, W, H }) {
  const a = Buffer.alloc(W * H);
  for (let p = 0; p < W * H; p++) a[p] = data[p * 4 + 3];
  return a;
}

/** Erode a binary mask by ~r px: blur then threshold high.

    The mask is PADDED with zeros first. Both silhouettes touch their image
    borders (the shields run to the canvas edge at the top and sides), and
    vips extends a blur by replicating edge pixels — so without padding a
    mask that touches the border never erodes from that border. The first
    run of this script came back with a "field" the size of the whole
    texture for exactly that reason. */
async function erode(mask, W, H, r) {
  if (r <= 0) return Buffer.from(mask);
  const pad = Math.ceil(r * 2);
  const PW = W + 2 * pad;
  const PH = H + 2 * pad;
  /* Pad and crop in plain JS; sharp does only the blur. `extend()` with a
     colour background silently promotes a 1-channel image to 3 channels,
     which scrambled the buffer when read back as 1-channel — rows shifted,
     erosion came out wildly asymmetric. Keeping the buffer single-channel
     end to end avoids every such conversion. */
  const padded = Buffer.alloc(PW * PH, 0);
  for (let y = 0; y < H; y++) mask.copy(padded, (y + pad) * PW + pad, y * W, (y + 1) * W);
  /* Read the channel count BACK rather than assuming 1. The blurred buffer
     came out 3-channel (vips promotes the 1-band image), and indexing it
     as 1-channel walked the rows at a third of the real pitch — every read
     landed in the interior, which looked like "no erosion" in one run and
     like a huge one-sided erosion in another. `info.channels` is the truth. */
  const { data: blurredP, info } = await sharp(padded, { raw: { width: PW, height: PH, channels: 1 } })
    .blur(r * 0.5)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  const out = Buffer.alloc(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      out[y * W + x] = blurredP[((y + pad) * PW + (x + pad)) * ch] > 245 ? 255 : 0;
  return out;
}

/** Soft version for anti-aliased edges: blur ~1px. Same channel-count trap
    as erode(): read `info.channels` back and take channel 0, or the soft
    masks come out as diagonal stripes. */
async function soften(mask, W, H) {
  const { data, info } = await sharp(mask, { raw: { width: W, height: H, channels: 1 } })
    .blur(0.8)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const ch = info.channels;
  if (ch === 1) return data;
  const out = Buffer.alloc(W * H);
  for (let p = 0; p < W * H; p++) out[p] = data[p * ch];
  return out;
}

function bboxOf(mask, W, H) {
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (mask[y * W + x] > 127) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
  return { minX, minY, maxX, maxY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

const isYellow = (r, g, b) => r > 200 && g > 150 && b < 110;
const isWhiteish = (r, g, b) => r > 215 && g > 215 && b > 215;

/* =====================================================================
   A. Back-face texture
   ===================================================================== */
{
  const front = await rawOf(FRONT);
  const { W, H } = front;
  const plate = alphaOf(front); // shield silhouette, anti-aliased
  const plateBin = Buffer.from(plate.map((v) => (v > 127 ? 255 : 0)));

  // Ring boundaries, in texture px from the visible edge.
  const HIDDEN = 49; // under the bevel, never shown
  const GOLD_W = 20;
  const WHITE_W = 16;
  const goldIn = await erode(plateBin, W, H, HIDDEN + GOLD_W); // inside = white ring + field
  const whiteIn = await erode(plateBin, W, H, HIDDEN + GOLD_W + WHITE_W); // inside = field
  const goldInS = await soften(goldIn, W, H);
  const whiteInS = await soften(whiteIn, W, H);

  const fieldBox = bboxOf(whiteIn, W, H);
  console.log(`texture ${W}x${H}  field box x${fieldBox.minX}..${fieldBox.maxX} y${fieldBox.minY}..${fieldBox.maxY} (${fieldBox.w}x${fieldBox.h})`);

  // Paint rings + field split.
  const out = Buffer.alloc(W * H * 4);
  const mid = W / 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const a = plate[p];
      if (!a) continue;
      const g = goldInS[p] / 255; // 0 = gold ring zone, 1 = inside
      const w = whiteInS[p] / 255; // 0 = white ring zone, 1 = field
      const field = x < mid ? RED : BLUE;
      // blend gold→white→field by the two soft masks
      const c0 = [
        RING[0] * (1 - g) + WHITE[0] * g,
        RING[1] * (1 - g) + WHITE[1] * g,
        RING[2] * (1 - g) + WHITE[2] * g,
      ];
      const c = [
        c0[0] * (1 - w) + field[0] * w,
        c0[1] * (1 - w) + field[1] * w,
        c0[2] * (1 - w) + field[2] * w,
      ];
      out[p * 4] = c[0];
      out[p * 4 + 1] = c[1];
      out[p * 4 + 2] = c[2];
      out[p * 4 + 3] = a;
    }
  }

  /* Charges (stars + rosette) lifted from the official arms: everything
     that is yellow, or white inside the rosette's neighbourhood. The arms'
     own field box is measured from its alpha eroded past its rings. */
  const src = await rawOf(SRC);
  const srcA = alphaOf(src);
  const srcBin = Buffer.from(srcA.map((v) => (v > 127 ? 255 : 0)));
  // Official arms at 500px: gold ring ≈ 9px, white band ≈ 7px → field inside ~17px.
  const srcField = await erode(srcBin, src.W, src.H, 17);
  const sBox = bboxOf(srcField, src.W, src.H);
  console.log(`source arms ${src.W}x${src.H}  field box x${sBox.minX}..${sBox.maxX} y${sBox.minY}..${sBox.maxY} (${sBox.w}x${sBox.h})`);

  const charges = Buffer.alloc(src.W * src.H * 4);
  const rcx = src.W / 2, rcy = src.H * 0.61, rrx = src.W * 0.25, rry = src.H * 0.22;
  for (let y = 0; y < src.H; y++) {
    for (let x = 0; x < src.W; x++) {
      const p = y * src.W + x;
      if (srcField[p] < 128) continue;
      const r = src.data[p * 4], g = src.data[p * 4 + 1], b = src.data[p * 4 + 2];
      const inRosette = ((x - rcx) / rrx) ** 2 + ((y - rcy) / rry) ** 2 <= 1;
      let keep = 0;
      if (isYellow(r, g, b)) keep = 255;
      else if (inRosette && isWhiteish(r, g, b)) keep = 255;
      else if (inRosette) {
        // anti-aliased rosette edge: partially white over red/blue
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const base = x < src.W / 2 ? 0.299 * RED[0] : 0.299 * BLUE[0] + 0.587 * BLUE[1] + 0.114 * BLUE[2];
        const t = Math.max(0, Math.min(1, (lum - base) / (255 - base)));
        if (t > 0.12) {
          charges[p * 4] = 255; charges[p * 4 + 1] = 255; charges[p * 4 + 2] = 255;
          charges[p * 4 + 3] = Math.round(t * 255);
          continue;
        }
      }
      if (keep) {
        charges[p * 4] = r; charges[p * 4 + 1] = g; charges[p * 4 + 2] = b; charges[p * 4 + 3] = 255;
      }
    }
  }

  // Scale the charges layer so the source field box lands on our field box.
  const sx = fieldBox.w / sBox.w, sy = fieldBox.h / sBox.h;
  console.log(`charges scale ${sx.toFixed(3)} x ${sy.toFixed(3)}`);
  const chargesImg = await sharp(charges, { raw: { width: src.W, height: src.H, channels: 4 } })
    .extract({ left: sBox.minX, top: sBox.minY, width: sBox.w, height: sBox.h })
    .resize(fieldBox.w, fieldBox.h, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  await sharp(out, { raw: { width: W, height: H, channels: 4 } })
    .composite([{ input: chargesImg, left: fieldBox.minX, top: fieldBox.minY }])
    .png({ compressionLevel: 9 })
    .toFile(OUT_TEX);
  const { size } = await stat(OUT_TEX);
  console.log(`-> ${OUT_TEX}  ${(size / 1024).toFixed(0)} KB`);
}

/* =====================================================================
   B. Flat menu image — official shape, gold ring → white, upscaled
   ===================================================================== */
{
  const SCALE = 2.2;
  const up = await sharp(SRC)
    .resize(Math.round(500 * SCALE), Math.round(638 * SCALE), { kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const W = up.info.width, H = up.info.height, d = up.data;
  const a = Buffer.alloc(W * H);
  for (let p = 0; p < W * H; p++) a[p] = d[p * 4 + 3] > 127 ? 255 : 0;
  // Deep interior = more than ~ring width in. Ring ≈ 9px * 2.2 ≈ 20px; use 28 for margin.
  const deep = await erode(a, W, H, 28);
  let recoloured = 0;
  for (let p = 0; p < W * H; p++) {
    if (d[p * 4 + 3] < 8) continue;
    if (deep[p] > 127) continue; // stars live here — untouched
    const r = d[p * 4], g = d[p * 4 + 1], b = d[p * 4 + 2];
    /* Anything warm in the ring zone goes white, including the half-covered
       anti-aliased pixels at the very edge (b up to 190): the first pass
       left a hairline of gold around the outline. Red field pixels are
       protected by the g > 120 floor — pure red has g = 0. */
    if (isYellow(r, g, b) || (r > 150 && g > 120 && b < 190)) {
      d[p * 4] = 255; d[p * 4 + 1] = 255; d[p * 4 + 2] = 255;
      recoloured++;
    }
  }
  await sharp(d, { raw: { width: W, height: H, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(OUT_MENU);
  const { size } = await stat(OUT_MENU);
  console.log(`-> ${OUT_MENU}  ${W}x${H}  ${(size / 1024).toFixed(0)} KB  (${recoloured} ring px → white)`);
}
