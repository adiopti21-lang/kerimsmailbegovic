/* Builds the social share card (1200x630).

   Generated rather than hand-made so it stays in sync with the site: same
   photograph, same palette, same wording. A link to a politician's site gets
   pasted into WhatsApp and Facebook far more often than it gets typed, so this
   image is frequently the FIRST thing a resident sees.

   Run: node scripts/build-og-image.mjs */

import sharp from "sharp";
import path from "node:path";

const DIR = "./public/images";
const SRC = path.join(DIR, "hero-sarajevo.jpg");
const GRB = path.join(DIR, "grb-stari-grad.png");
const OUT = path.join(DIR, "og-image.jpg");

const W = 1200;
const H = 630;

/* Base: the hero photograph, cropped to card ratio and darkened enough that
   white type holds at thumbnail size. */
const base = await sharp(SRC)
  .resize(W, H, { fit: "cover", position: "attention" })
  .modulate({ brightness: 0.62 })
  .toBuffer();

const scrim = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
     <defs>
       <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
         <stop offset="0"    stop-color="#0b1b33" stop-opacity="0.94"/>
         <stop offset="0.55" stop-color="#0b1b33" stop-opacity="0.72"/>
         <stop offset="1"    stop-color="#0b1b33" stop-opacity="0.32"/>
       </linearGradient>
     </defs>
     <rect width="${W}" height="${H}" fill="url(#g)"/>
     <rect x="0" y="${H - 6}" width="${W}" height="6" fill="#c87f4a"/>
   </svg>`
);

const type = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
     <style>
       .eyebrow { font: 600 20px -apple-system,'Helvetica Neue',Arial,sans-serif;
                  letter-spacing: 3.4px; fill: #6f9aff; }
       .name    { font: 700 68px -apple-system,'Helvetica Neue',Arial,sans-serif;
                  letter-spacing: -1.6px; fill: #ffffff; }
       .role    { font: 400 27px -apple-system,'Helvetica Neue',Arial,sans-serif;
                  fill: rgba(255,255,255,0.80); }
       .slug    { font: 600 19px -apple-system,'Helvetica Neue',Arial,sans-serif;
                  letter-spacing: 2.6px; fill: rgba(255,255,255,0.55); }
     </style>
     <text class="eyebrow" x="84" y="150">OPĆINA STARI GRAD · SARAJEVO</text>
     <text class="name"    x="84" y="248">Kerim Smailbegović</text>
     <text class="role"    x="84" y="308">Dopredsjedavajući Općinskog vijeća</text>
     <text class="role"    x="84" y="348">Stari Grad Sarajevo</text>
     <text class="slug"    x="84" y="546">VAŠ GLAS U VIJEĆU</text>
   </svg>`
);

const grb = await sharp(GRB).resize({ height: 132 }).toBuffer();

await sharp(base)
  .composite([
    { input: scrim, top: 0, left: 0 },
    { input: grb, top: 96, left: W - 220 },
    { input: type, top: 0, left: 0 },
  ])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(OUT);

const { size } = await (await import("node:fs/promises")).stat(OUT);
console.log(`written ${OUT} — ${W}x${H}, ${(size / 1024).toFixed(1)} KB`);
