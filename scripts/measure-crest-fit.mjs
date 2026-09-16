/* Where does each crest artwork actually END, and does that match the shield
   the intro extrudes it onto?

   The naive answer — the alpha bounding box — is useless here: both PNGs carry
   an opaque white plate that reaches the canvas edge, so alpha says "fills
   100%" while the drawn shield clearly does not. What matters is the INK
   boundary: the outermost pixel that is neither transparent nor the white
   plate. That is the edge the geometry has to line up with.

   Prints the ink box, the resulting texture zoom, and the silhouette profile
   against the modelled shape.

   Run: node scripts/measure-crest-fit.mjs */

import sharp from "sharp";

// Mirrors shieldShape() in components/intro/CrestDiamond.tsx.
const HALF_W = 0.75;
const TOP_Y = 0.99;
const BOT_Y = -0.99;
const SHOULDER_Y = TOP_Y - 0.78;

/** Modelled half-width at normalised height v (0 = bottom tip, 1 = top). */
function geoHalfWidth(v) {
  const y = BOT_Y + v * (TOP_Y - BOT_Y);
  if (y >= SHOULDER_Y) return 1;
  const at = (t, a, b, c, d) => {
    const u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  };
  let lo = 0,
    hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (at(mid, SHOULDER_Y, -0.16, -0.62, BOT_Y) > y) lo = mid;
    else hi = mid;
  }
  return at((lo + hi) / 2, HALF_W, HALF_W, HALF_W * 0.62, 0) / HALF_W;
}

for (const file of ["grb-stari-grad.png", "grb-kanton-sarajevo.png"]) {
  const { data, info } = await sharp(`public/images/${file}`)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;

  const px = (x, y) => {
    const i = (y * W + x) * C;
    return { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
  };
  /* Two definitions of "ink", because the loose one is wrong here.

     LOOSE — opaque and not white — would also catch any soft grey drop
     shadow, which would push the measured bottom edge below the real one.

     STRICT — saturated OR genuinely dark — ignores grey entirely. The gold
     border and the red/blue fields are all strongly saturated, so this finds
     the drawn edge and nothing else.

     Both are printed because they disagreeing would mean a shadow is being
     measured as artwork. For the canton they agree exactly (y 67..1290 either
     way), which is the evidence that its 109px bottom margin is real drawn
     margin and not a shadow — worth keeping, since that was the first thing
     suspected when the fitted crest still looked pale at the tip. */
  const loose = (x, y) => {
    const p = px(x, y);
    return p.a > 40 && !(p.r > 236 && p.g > 236 && p.b > 236);
  };
  const strict = (x, y) => {
    const p = px(x, y);
    if (p.a < 100) return false;
    const mx = Math.max(p.r, p.g, p.b);
    const mn = Math.min(p.r, p.g, p.b);
    return mx - mn > 40 || mx < 110;
  };
  const isInk = strict;

  const boxOf = (test) => {
    let a = W,
      b = H,
      c = -1,
      d = -1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (test(x, y)) {
          if (x < a) a = x;
          if (x > c) c = x;
          if (y < b) b = y;
          if (y > d) d = y;
        }
    return { minX: a, minY: b, maxX: c, maxY: d };
  };
  const lb = boxOf(loose);
  const sb = boxOf(strict);
  console.log(
    `\n--- ${file}: loose box y ${lb.minY}..${lb.maxY} (bottom margin ${H - 1 - lb.maxY})` +
      `   strict box y ${sb.minY}..${sb.maxY} (bottom margin ${H - 1 - sb.maxY})`
  );
  const { minX, minY, maxX, maxY } = sb;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const c = [px(0, 0), px(W - 1, 0), px(0, H - 1), px(W - 1, H - 1)];

  console.log(`\n=== ${file}  (${W}x${H}) ===`);
  console.log(
    `corners alpha  tl=${c[0].a} tr=${c[1].a} bl=${c[2].a} br=${c[3].a}` +
      `   tl rgb=(${c[0].r},${c[0].g},${c[0].b})`
  );
  console.log(
    `ink box   x ${minX}..${maxX}  y ${minY}..${maxY}   ${bw}x${bh}  aspect ${(bw / bh).toFixed(3)}`
  );
  console.log(
    `margin    left ${minX}  right ${W - 1 - maxX}  top ${minY}  bottom ${H - 1 - maxY}`
  );
  console.log(
    `ink fills ${((bw / W) * 100).toFixed(1)}% wide, ${((bh / H) * 100).toFixed(1)}% tall`
  );
  console.log(
    `\n  => three.js:  repeat.set(${(bw / W).toFixed(4)}, ${(bh / H).toFixed(4)})` +
      `  offset.set(${(minX / W).toFixed(4)}, ${(1 - (maxY + 1) / H).toFixed(4)})`
  );

  console.log("\n  v      art half-w   geo half-w   diff");
  for (const v of [0.98, 0.9, 0.8, 0.7, 0.6, 0.45, 0.3, 0.15, 0.05]) {
    const y = Math.round(maxY - v * (bh - 1));
    let l = -1,
      r = -1;
    for (let x = minX; x <= maxX; x++)
      if (isInk(x, y)) {
        l = x;
        break;
      }
    for (let x = maxX; x >= minX; x--)
      if (isInk(x, y)) {
        r = x;
        break;
      }
    const art = l < 0 ? 0 : (r - l + 1) / bw;
    const geo = geoHalfWidth(v);
    const d = art - geo;
    console.log(
      `  ${v.toFixed(2)}    ${art.toFixed(3)}        ${geo.toFixed(3)}       ` +
        `${(d >= 0 ? "+" : "") + d.toFixed(3)}`
    );
  }
}
console.log();
