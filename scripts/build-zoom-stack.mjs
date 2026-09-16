/* Builds the satellite zoom stack for the intro's descent.

   Real imagery, centred exactly on Vijećnica — the previous stylised globe
   zoomed into an empty patch of texture because a 110m coastline map has no
   detail left past a certain scale.

   Source: Esri World Imagery. Free and key-less, unlike Google Static Maps
   which needs an API key and billing past its quota. Attribution is required
   and is rendered in the intro.

   Each level is fetched as a tile mosaic and cropped to a square centred on
   the exact lat/lon, so the frames stack concentrically and can be cross-faded
   as one continuous dive.

   Run: node scripts/build-zoom-stack.mjs */

import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = "./public/images/zoom";
const UA = "KerimSmailbegovicSite/1.0 (prototype; contact via site)";

/* Vijećnica — the City Hall. The dive ends here.
   Nudged ~73m north of the nominal 43.8586: at z18 that put the building a
   third of a frame above centre, and the last frame has to land ON it. */
const LAT = 43.85926;
const LON = 18.4332;

/* Zoom ladder, orbit → building. Wide gaps early (little detail changes),
   tighter at the end where the city resolves. */
const LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18];

const TILE = 256;
const OUT_SIZE = 900;

await mkdir(OUT_DIR, { recursive: true });

const lonToX = (lon, n) => ((lon + 180) / 360) * n * TILE;
const latToY = (lat, n) => {
  const rad = (lat * Math.PI) / 180;
  return ((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * n * TILE;
};

async function fetchTile(z, x, y) {
  const url = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  const res = await fetch(url, { headers: { "User-Agent": UA } });
  if (!res.ok) throw new Error(`tile ${z}/${x}/${y} -> HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

const manifest = [];

for (const z of LEVELS) {
  const n = 2 ** z;
  const worldPx = n * TILE;

  const cx = lonToX(LON, n);
  const cy = latToY(LAT, n);

  // How many tiles are needed either side to cover OUT_SIZE, plus a margin.
  const half = OUT_SIZE / 2;
  const minX = Math.floor((cx - half) / TILE);
  const maxX = Math.floor((cx + half) / TILE);
  const minY = Math.floor((cy - half) / TILE);
  const maxY = Math.floor((cy + half) / TILE);

  const cols = maxX - minX + 1;
  const rows = maxY - minY + 1;

  const composites = [];
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      // Wrap longitude, clamp latitude — the poles have no tiles.
      const wx = ((tx % n) + n) % n;
      if (ty < 0 || ty >= n) continue;
      try {
        const buf = await fetchTile(z, wx, ty);
        composites.push({
          input: buf,
          left: (tx - minX) * TILE,
          top: (ty - minY) * TILE,
        });
      } catch (err) {
        console.warn(`  skip ${z}/${wx}/${ty}: ${err.message}`);
      }
    }
  }

  const mosaic = await sharp({
    create: {
      width: cols * TILE,
      height: rows * TILE,
      channels: 3,
      background: "#0a1730",
    },
  })
    .composite(composites)
    .png()
    .toBuffer();

  // Crop the square centred on the exact coordinate.
  const left = Math.round(cx - minX * TILE - half);
  const top = Math.round(cy - minY * TILE - half);

  const file = path.join(OUT_DIR, `z${String(z).padStart(2, "0")}.jpg`);
  await sharp(mosaic)
    .extract({
      left: Math.max(0, Math.min(left, cols * TILE - OUT_SIZE)),
      top: Math.max(0, Math.min(top, rows * TILE - OUT_SIZE)),
      width: OUT_SIZE,
      height: OUT_SIZE,
    })
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(file);

  const { size } = await (await import("node:fs/promises")).stat(file);
  console.log(`z${z}: ${composites.length} tiles -> ${path.basename(file)} ${(size / 1024).toFixed(0)} KB`);
  manifest.push({ z, src: `/images/zoom/z${String(z).padStart(2, "0")}.jpg` });
}

await writeFile(
  path.join(OUT_DIR, "manifest.json"),
  JSON.stringify({ lat: LAT, lon: LON, levels: manifest }, null, 2),
  "utf8"
);

console.log(`\nwrote ${manifest.length} levels + manifest.json`);
