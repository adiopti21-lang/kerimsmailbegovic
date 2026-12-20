"use client";

/* INTRO.DIVE — from orbit to the roof of Vijećnica, on real satellite imagery.

   THE SHOT
     1. After the flash: the whole Earth, a globe in space — stars, a lit
        limb of atmosphere, a day/night terminator.
     2. The camera falls and swings: it yaws round and pitches up toward the
        horizon, so at the edge of space the curved horizon and the glowing
        band of atmosphere sweep across the top of the frame.
     3. Atmospheric entry, then three real 3D cloud layers — cirrus, the main
        deck (a whiteout the camera punches through), low cumulus — with
        perspective, parallax and their shadows lying on the ground.
     4. The camera levels out and drops straight down onto Vijećnica. The last
        frame is pixel-for-pixel the frame the old DOM dive ended on, so the
        hand-off to the hero photograph (IntroExperience, INTRO.LAND) is
        untouched.

   HOW
   One full-screen fragment shader, one draw per frame. A real camera ray per
   pixel is intersected with a sphere the size of the Earth (in units where
   the z18 frame is 1 wide, R = 16 460), the hit point is unrolled to ground
   coordinates, and the colour comes from the satellite ladder used as a
   CLIPMAP: every level is centred on Vijećnica and 4x finer than the one
   above, so each pixel takes the finest level that covers it. No "incoming
   square" any more — just the sharpest data available everywhere.

   WHY IT LOOKS THE SAME ON A PHONE (the two bugs this replaces)
     - DOM layers 128vmax x 4 were rasterised in tiles on phones; unready
       tiles showed the black overlay through. One canvas has no tiles.
     - The first shader built its clouds from an arithmetic hash noise.
       Phone GPUs evaluate fract(big * const) with less precision than a
       desktop, and the noise fell apart into the faceted "broken glass"
       pattern from the phone video. Cloud noise now comes from a TEXTURE
       generated once on the CPU — a lookup, identical on every GPU.
     - All ray maths uses the numerically stable root form
       (t = c / (-b + sqrt(b² - c))), so the camera half a kilometre above a
       16 000-unit sphere is exact in 32-bit floats.
   A GPU without highp fragment floats or 7 texture units gets the old DOM
   dive (DomDive, bottom of the file) instead of a broken one. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { clamp01 } from "./stages";

/* Built by scripts/build-zoom-stack.mjs. Orbit → building. */
const LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18];
const SRC = (z: number) => `/images/zoom/z${String(z).padStart(2, "0")}.jpg`;

/* ------------------------------------------------------------ image cache */

/* One decoded <img> per level, shared by the preloader and the renderer, so
   preloading during the crest is work the dive reuses. */
type CacheEntry = { img: HTMLImageElement; ready: Promise<HTMLImageElement | null> };
const imageCache = new Map<number, CacheEntry>();

function loadLevel(z: number): CacheEntry {
  const hit = imageCache.get(z);
  if (hit) return hit;
  const img = new Image();
  img.decoding = "async";
  img.src = SRC(z);
  const ready = img
    .decode()
    .then(() => img)
    .catch(
      () =>
        new Promise<HTMLImageElement | null>((resolve) => {
          if (img.complete && img.naturalWidth > 0) {
            resolve(img);
            return;
          }
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
        }),
    );
  const entry = { img, ready };
  imageCache.set(z, entry);
  return entry;
}

export function preloadZoomStack() {
  if (typeof window === "undefined") return;
  for (const z of LEVELS) loadLevel(z);
}

/* ------------------------------------------------------------------ maths */

const smooth = (x: number) => x * x * (3 - 2 * x);
const sm = (a: number, b: number, x: number) => smooth(clamp01((x - a) / (b - a)));

/** Ladder position for the fall progress (0 = z2 frame, 8 = z18 frame).
 *  Eased so the fall accelerates like a fall. Same curve as the DOM dive. */
const ladderPos = (p: number) => Math.pow(p, 1.35) * (LEVELS.length - 1);

/* World. Units: the z18 frame is 1 wide (≈ 387 m at Sarajevo's latitude),
   so the z2 frame is 4^8 = 65 536 wide and the Earth's radius is
   6371 km / 0.387 km ≈ 16 460. */
const EARTH_R = 16460;
const ATMOSPHERE = 60; // ≈ 23 km — thin, like the real one at this scale

/* The camera's choreography, all as functions of p so it tracks the dive
   exactly and every value is back to "plain top-down" at p = 1. */
const PITCH_MAX = 1.05; // rad, ≈ 60° — enough to bring the horizon in
const pitchAt = (p: number) => PITCH_MAX * sm(0.1, 0.35, p) * (1 - sm(0.55, 0.87, p));
const headingAt = (p: number) => -0.9 * (1 - sm(0, 0.9, p));
const fovDiagAt = (p: number) =>
  ((64 + 10 * Math.sin(Math.PI * clamp01((p - 0.45) / 0.5))) * Math.PI) / 180;

/* Sun, in world coordinates (x east, y north, z up): high in the north-west,
   so during the pitched-up middle of the fall the limb ahead is backlit. */
const SUN_W = (() => {
  const v = [-0.35, 0.55, 0.76];
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
})();

/* Cloud layers, lowest first. `pass` is the dive progress at which the
   camera crosses the layer's centre; the layer's altitude is solved from it
   per screen, so the beat lands at the same moment on every device.
   The low cumulus clears by p ≈ 0.90; the last stretch to the roof is clean. */
type Layer = {
  pass: number;
  thick: number; // × altitude
  scale: number; // noise period, × altitude
  cover: number; // 0..1
  alpha: number;
  field: number; // radius of the weather system, × altitude
};
const LAYERS: Layer[] = [
  /* Low cumulus — puffy, broken, rushes past just before the city. */
  { pass: 0.865, thick: 0.8, scale: 0.9, cover: 0.52, alpha: 0.95, field: 34 },
  /* The main deck — near-total cover: whiteout, then out the bottom. */
  { pass: 0.79, thick: 1.0, scale: 1.1, cover: 0.64, alpha: 1.0, field: 30 },
  /* High cirrus — thin, wide, the first thing the camera meets. */
  { pass: 0.68, thick: 0.35, scale: 1.6, cover: 0.45, alpha: 0.7, field: 30 },
];

/* ---------------------------------------------------------------- shaders */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;

uniform vec2 uRes;
uniform float uF;         // focal length, device px
uniform vec3 uCam;        // camera, heading frame (target at origin, z up)
uniform vec3 uFwd;
uniform vec3 uUp;
uniform vec2 uRot;        // cos, sin of heading: heading frame -> world
uniform vec3 uSun;        // sun direction, heading frame
uniform float uTime;

uniform sampler2D uT0;
uniform sampler2D uT1;
uniform sampler2D uT2;
uniform sampler2D uT3;
uniform sampler2D uT4;
uniform sampler2D uT5;
uniform float uExt[6];    // ground width of each slot's level
uniform float uOn[6];     // 0..1: loaded × fade-in
uniform sampler2D uNoise;

uniform float uSpace;     // 1 in orbit (terminator, stars), 0 low down
uniform float uBetaG;     // haze density on the ground
uniform float uBetaS;     // glow density in the sky
uniform vec4 uLA[3];      // altitude, thickness, noise scale, cover
uniform vec4 uLB[3];      // alpha, shadow, field radius, extinction
uniform float uVig;

const float R = ${EARTH_R.toFixed(1)};
const float ATM = ${ATMOSPHERE.toFixed(1)};

vec2 toWorld(vec2 h) {
  return vec2(uRot.x * h.x - uRot.y * h.y, uRot.y * h.x + uRot.x * h.y);
}

/* Ray vs the sphere of radius R + z centred at (0, 0, -R).
   c = |C - O|² - (R + z)², written so it never subtracts two huge numbers;
   the roots use the stable product form. */
bool shell(float z, float b, float cxy2, out float t0, out float t1) {
  float c = cxy2 + (uCam.z - z) * (uCam.z + 2.0 * R + z);
  float disc = b * b - c;
  t0 = 0.0;
  t1 = -1.0;
  if (disc <= 0.0) return false;
  float sq = sqrt(disc);
  if (c > 0.0) {
    if (b >= 0.0) return false;
    t0 = c / (-b + sq);
    t1 = -b + sq;
  } else {
    t0 = 0.0;
    t1 = b < 0.0 ? (-b + sq) : (-c) / (b + sq);
  }
  return true;
}

/* uBlendIn: where a finer level starts giving way to the coarser one, as a
   fraction of its half-width. Wide (0.45) during the fall, so two Esri
   mosaics of different colour melt into each other instead of meeting in a
   visible square; 0.80 on the roof, so the last frame is the z18 frame alone
   out to the screen edge, exactly as before. */
uniform float uBlendIn;

vec3 level(sampler2D t, float ext, float on, vec2 g, vec3 under) {
  vec2 uv = 0.5 + vec2(g.x, -g.y) / ext;
  float m = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0;
  float w = (1.0 - smoothstep(uBlendIn, 0.98, m)) * on;
  return mix(under, texture2D(t, uv).rgb, w);
}

/* Three octaves of the noise texture at incommensurate scales and rotated
   against each other, so the 256-texel period never lines up into rows —
   a single lookup repeated across a cloud deck seen at a grazing angle is
   what gave the "cotton balls in rows" look. */
const mat2 ROT1 = mat2(0.8, -0.6, 0.6, 0.8);
const mat2 ROT2 = mat2(0.6, 0.8, -0.8, 0.6);

vec2 cloudQ(vec2 xy, vec4 la) {
  return xy / la.z + vec2(uTime * 0.018, uTime * 0.009);
}

float cloud(vec2 xy, vec4 la, vec4 lb) {
  vec2 q = cloudQ(xy, la);
  float a = texture2D(uNoise, q * 0.23 + vec2(0.11, 0.07)).r;
  float b = texture2D(uNoise, ROT1 * q * 0.57 + vec2(0.31, 0.59)).g;
  float c = texture2D(uNoise, ROT2 * q * 1.41 + vec2(0.71, 0.23)).b;
  float n = a * 0.55 + b * 0.32 + c * 0.13;
  float field = 1.0 - smoothstep(0.5 * lb.z, lb.z, length(xy));
  /* A wide threshold: a narrow one cut through the bilinear texels and the
     cloud edges came out jagged. */
  return smoothstep(1.0 - la.w - 0.04, 1.0 - la.w + 0.26, n) * field;
}

/* One-fetch version (the lowest octave) for lighting and shadows. */
float cloudLite(vec2 xy, vec4 la, vec4 lb) {
  vec2 q = cloudQ(xy, la);
  float n = texture2D(uNoise, q * 0.23 + vec2(0.11, 0.07)).r;
  float field = 1.0 - smoothstep(0.5 * lb.z, lb.z, length(xy));
  return smoothstep(1.0 - la.w - 0.05, 1.0 - la.w + 0.25, n) * field;
}

void main() {
  vec2 s = gl_FragCoord.xy - 0.5 * uRes;
  vec3 dir = normalize(uFwd * uF + vec3(1.0, 0.0, 0.0) * s.x + uUp * s.y);

  vec3 CO = vec3(uCam.xy, uCam.z + R);
  float b = dot(dir, CO);
  float cxy2 = dot(uCam.xy, uCam.xy);

  float tg0, tg1;
  bool hitG = shell(0.0, b, cxy2, tg0, tg1);
  float tG = hitG ? tg0 : 1.0e9;

  float ta0, ta1;
  bool hitA = shell(ATM, b, cxy2, ta0, ta1);
  float pathA = hitA ? max(min(ta1, tG) - ta0, 0.0) : 0.0;

  vec3 atmo = vec3(0.50, 0.68, 0.98);
  vec3 space = vec3(0.012, 0.027, 0.059);

  /* ---- ground ---- */
  vec3 P = uCam + dir * min(tG, 1.0e6);
  float r = length(P.xy);
  float ang = atan(r, P.z + R);
  vec2 g = r > 1.0e-6 ? P.xy * (R * ang / r) : P.xy;
  vec2 gw = toWorld(g);

  vec3 gc = atmo * 0.55;
  gc = level(uT0, uExt[0], uOn[0], gw, gc);
  gc = level(uT1, uExt[1], uOn[1], gw, gc);
  gc = level(uT2, uExt[2], uOn[2], gw, gc);
  gc = level(uT3, uExt[3], uOn[3], gw, gc);
  gc = level(uT4, uExt[4], uOn[4], gw, gc);
  gc = level(uT5, uExt[5], uOn[5], gw, gc);

  vec3 n = normalize(vec3(P.xy, P.z + R));
  float lam = dot(n, uSun);
  float day = smoothstep(-0.18, 0.55, lam);
  gc *= mix(1.0, 0.16 + 1.0 * day, uSpace);

  /* Cloud shadows on the ground: the layer above, along the sun. */
  for (int k = 0; k < 3; k++) {
    if (uLB[k].y > 0.001) {
      vec2 sp = P.xy + uSun.xy * ((uLA[k].x - P.z) / max(uSun.z, 0.2));
      float d = cloudLite(toWorld(sp), uLA[k], uLB[k]);
      gc *= 1.0 - uLB[k].y * d;
    }
  }

  float hz = 1.0 - exp(-pathA * uBetaG);
  gc = mix(gc, atmo * mix(1.0, 0.1 + 1.05 * day, uSpace), hz);

  /* ---- sky ---- */
  vec3 dw = vec3(toWorld(dir.xy), dir.z);
  vec2 su = vec2(atan(dw.y, dw.x) * 1.2732, acos(clamp(dw.z, -1.0, 1.0)) * 2.5465);
  float star = texture2D(uNoise, su).a;
  vec3 limbN = normalize(CO + dir * max(-b, 0.0));
  float limbDay = smoothstep(-0.3, 0.5, dot(limbN, uSun));
  float glow = 1.0 - exp(-pathA * uBetaS);
  vec3 sky = space + vec3(star * star * 1.3) * uSpace * (1.0 - glow);
  sky = mix(sky, atmo * mix(1.0, 0.12 + 1.1 * limbDay, uSpace), glow);
  /* Thin bright rim where the ray just grazes the atmosphere's top. */
  sky += vec3(0.55, 0.72, 1.0) * glow * (1.0 - glow) * 0.9 * limbDay * uSpace;

  vec3 col = hitG ? gc : sky;

  /* ---- clouds, lowest layer first ---- */
  for (int k = 0; k < 3; k++) {
    if (uLB[k].x > 0.001) {
      vec4 la = uLA[k];
      vec4 lb = uLB[k];
      float zTop = la.x + 0.5 * la.y;
      float zBot = la.x - 0.5 * la.y;
      float o0, o1, i0, i1;
      bool ho = shell(zTop, b, cxy2, o0, o1);
      bool hi = shell(zBot, b, cxy2, i0, i1);
      float s0 = 0.0;
      float s1 = 0.0;
      if (ho) {
        if (uCam.z < zBot) {
          s0 = i1;
          s1 = o1;
        } else if (hi) {
          s0 = o0;
          s1 = i0;
        } else {
          s0 = o0;
          s1 = o1;
        }
      }
      s1 = min(s1, tG);
      float len = max(s1 - s0, 0.0);
      float L = min(len, 1.5 * la.y);
      vec3 p1 = uCam + dir * (s0 + 0.3 * L);
      vec3 p2 = uCam + dir * (s0 + 0.75 * L);
      vec2 w1 = toWorld(p1.xy);
      float d1 = cloud(w1, la, lb);
      float d2 = cloud(toWorld(p2.xy), la, lb);
      float dd = 0.5 * (d1 + d2);
      float dl = cloudLite(w1 + toWorld(uSun.xy) * 0.35 * la.z, la, lb);
      float tau = dd * len * lb.w;
      float a = (1.0 - exp(-tau)) * lb.x;
      float lit = clamp(0.72 + (dd - dl) * 1.4, 0.0, 1.0);
      /* Deep inside the deck there is no structure to light — just bright
         fog. Without this the magnified noise read as marble. */
      lit = mix(lit, 0.9, smoothstep(2.5, 9.0, tau));
      vec3 cc = mix(vec3(0.66, 0.70, 0.79), vec3(1.0, 0.975, 0.94), lit);
      /* Sunlit tops warm toward the site's copper, faintly. */
      cc += vec3(0.10, 0.04, -0.02) * lit * (1.0 - dd);
      vec3 cn = normalize(vec3(p1.xy, p1.z + R));
      cc *= mix(1.0, 0.18 + 1.0 * smoothstep(-0.18, 0.55, dot(cn, uSun)), uSpace);
      col = mix(col, cc, clamp(a, 0.0, 1.0));
    }
  }

  /* Same atmosphere the DOM dive had: radial-gradient(circle,
     transparent 38%, rgba(200,127,74,.20) 78%, rgba(11,27,51,.5) 100%),
     composited premultiplied at opacity uVig. Kept so the last frame is the
     one the hand-off was built on. */
  float rn = min(length(s) / (0.5 * length(uRes)), 1.0);
  vec3 copper = vec3(200.0, 127.0, 74.0) / 255.0;
  vec3 navy = vec3(11.0, 27.0, 51.0) / 255.0;
  vec4 pm = vec4(0.0);
  if (rn > 0.38 && rn <= 0.78) {
    pm = vec4(copper * 0.20, 0.20) * ((rn - 0.38) / 0.40);
  } else if (rn > 0.78) {
    pm = mix(vec4(copper * 0.20, 0.20), vec4(navy * 0.5, 0.5), (rn - 0.78) / 0.22);
  }
  pm *= uVig;
  col = col * (1.0 - pm.a) + pm.rgb;

  gl_FragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------ noise texture */

/* 256² tileable noise, built once on the CPU and sampled by the shader.
   R: fbm, 4 cells, 5 octaves (cloud body) · G: fbm, 4 cells (warp)
   B: fbm, 16 cells, 3 octaves (detail)    · A: sparse stars. */
function buildNoise(): Uint8Array {
  const N = 256;
  const hash = (x: number, y: number, s: number) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967295;
  };
  const vnoise = (x: number, y: number, period: number, seed: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const y0 = ((iy % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const y1 = (y0 + 1) % period;
    const a = hash(x0, y0, seed);
    const b = hash(x1, y0, seed);
    const c = hash(x0, y1, seed);
    const d = hash(x1, y1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (u: number, v: number, base: number, oct: number, seed: number) => {
    let sum = 0;
    let amp = 0.5;
    let norm = 0;
    let f = base;
    for (let o = 0; o < oct; o++) {
      sum += amp * vnoise(u * f, v * f, f, seed + o * 7);
      norm += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / norm;
  };

  const ch = [new Float32Array(N * N), new Float32Array(N * N), new Float32Array(N * N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const i = y * N + x;
      ch[0][i] = fbm(u, v, 4, 5, 1);
      ch[1][i] = fbm(u, v, 4, 4, 101);
      ch[2][i] = fbm(u, v, 16, 3, 211);
    }
  }
  const out = new Uint8Array(N * N * 4);
  for (let c = 0; c < 3; c++) {
    let lo = Infinity;
    let hi = -Infinity;
    for (const val of ch[c]) {
      if (val < lo) lo = val;
      if (val > hi) hi = val;
    }
    const k = 255 / Math.max(1e-6, hi - lo);
    for (let i = 0; i < N * N; i++) out[i * 4 + c] = Math.round((ch[c][i] - lo) * k);
  }
  for (let i = 0; i < N * N; i++) {
    const h = hash(i % N, Math.floor(i / N), 777);
    out[i * 4 + 3] = h < 0.006 ? Math.round(110 + 145 * hash(i, 3, 778)) : 0;
  }
  return out;
}

/* --------------------------------------------------------------- renderer */

type Renderer = {
  draw: (p: number) => void;
  dispose: () => void;
};

function createRenderer(
  canvas: HTMLCanvasElement,
  onTextureReady: () => void,
): Renderer | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance",
  }) as WebGLRenderingContext | null;
  if (!gl) return null;

  /* The ray maths needs real 32-bit floats; 7 texture units are bound. A
     GPU that cannot do both gets the DOM dive rather than a broken one. */
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || hp.precision < 23) return null;
  if ((gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) as number) < 7) return null;

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn("[SatelliteDive] shader:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn("[SatelliteDive] link:", gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = (name: string) => gl.getUniformLocation(prog, name);
  const u = {
    res: U("uRes"),
    f: U("uF"),
    cam: U("uCam"),
    fwd: U("uFwd"),
    up: U("uUp"),
    rot: U("uRot"),
    sun: U("uSun"),
    time: U("uTime"),
    ext: U("uExt"),
    on: U("uOn"),
    space: U("uSpace"),
    betaG: U("uBetaG"),
    betaS: U("uBetaS"),
    la: U("uLA"),
    lb: U("uLB"),
    vig: U("uVig"),
    blendIn: U("uBlendIn"),
  };
  ["uT0", "uT1", "uT2", "uT3", "uT4", "uT5"].forEach((n, i) => gl.uniform1i(U(n), i));
  gl.uniform1i(U("uNoise"), 6);

  const aniso =
    gl.getExtension("EXT_texture_filter_anisotropic") ||
    gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  const anisoMax = aniso ? (gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number) : 0;

  /* Noise texture: built now, on unit 6 for good. */
  const noiseTex = gl.createTexture();
  gl.activeTexture(gl.TEXTURE6);
  gl.bindTexture(gl.TEXTURE_2D, noiseTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, buildNoise());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);

  /* Satellite levels. 900 px squares resampled once onto a 1024 canvas:
     WebGL1 cannot mipmap non-power-of-two, and without mipmaps the clipmap's
     finer levels (seen minified) would shimmer. One upload per animation
     frame so the crest never hitches while nine go up. */
  const textures: (WebGLTexture | null)[] = LEVELS.map(() => null);
  const pending: { i: number; img: HTMLImageElement }[] = [];
  let uploadRaf = 0;
  let disposed = false;
  const scratch = document.createElement("canvas");
  scratch.width = 1024;
  scratch.height = 1024;
  const sctx = scratch.getContext("2d");

  const pump = () => {
    uploadRaf = 0;
    if (disposed || gl.isContextLost()) return;
    const job = pending.shift();
    if (!job) return;
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (sctx) {
      sctx.drawImage(job.img, 0, 0, 1024, 1024);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, scratch);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, job.img);
    }
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso && anisoMax > 0) {
      gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, anisoMax));
    }
    textures[job.i] = tex;
    onTextureReady();
    if (pending.length) uploadRaf = requestAnimationFrame(pump);
  };

  LEVELS.forEach((z, i) => {
    loadLevel(z).ready.then((img) => {
      if (!img || disposed) return;
      pending.push({ i, img });
      pending.sort((a, b) => a.i - b.i);
      if (!uploadRaf) uploadRaf = requestAnimationFrame(pump);
    });
  });

  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;

  const sizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    /* The finest frame is 1024 texels across 128vmax, so above ~1.25x on a
       phone there is no more detail to show — only fill-rate to pay. */
    let dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    const maxPx = 2_400_000;
    if (cssW * cssH * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (cssW * cssH));
    const w = Math.round(cssW * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    return { w, h };
  };

  /* Camera for progress p on a w×h buffer. The distance is chosen so the
     ground under the screen centre has exactly the scale the DOM dive had
     (the z18 frame spans 1.28 × the larger screen side at p = 1). */
  const cameraAt = (p: number, w: number, h: number) => {
    const pos = ladderPos(p);
    const M = Math.max(w, h);
    const f = (0.5 * Math.hypot(w, h)) / Math.tan(fovDiagAt(p) / 2);
    const dist = (f / (1.28 * M)) * Math.pow(4, 8 - pos);
    const th = pitchAt(p);
    return { pos, f, dist, th, alt: dist * Math.cos(th) };
  };

  const t0 = performance.now();
  const ext = new Float32Array(6);
  const on = new Float32Array(6);
  const la = new Float32Array(12);
  const lb = new Float32Array(12);

  const draw = (p: number) => {
    if (disposed || gl.isContextLost()) return;
    const { w, h } = sizeCanvas();
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);

    const cam = cameraAt(p, w, h);
    const { pos, f, dist, th, alt } = cam;

    /* Clipmap window: the finest useful level is two steps below the view,
       and the five above it cover everything out to the horizon. */
    const hiLevel = Math.min(LEVELS.length - 1, Math.floor(pos) + 2);
    const loLevel = Math.max(0, hiLevel - 5);
    for (let k = 0; k < 6; k++) {
      const L = loLevel + k;
      const tex = L <= hiLevel ? textures[L] : null;
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D, tex ?? textures.find((t) => t) ?? null);
      ext[k] = Math.pow(4, LEVELS.length - 1 - L);
      /* A level arrives two steps ahead of the view, tiny and minified;
         fading it over half a step keeps even that invisible. */
      on[k] = tex ? clamp01((pos - (L - 2)) / 0.5) : 0;
    }
    gl.uniform1fv(u.ext, ext);
    gl.uniform1fv(u.on, on);

    const psi = headingAt(p);
    const cs = Math.cos(psi);
    const sn = Math.sin(psi);
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.f, f);
    gl.uniform3f(u.cam, 0, -dist * Math.sin(th), dist * Math.cos(th));
    gl.uniform3f(u.fwd, 0, Math.sin(th), -Math.cos(th));
    gl.uniform3f(u.up, 0, Math.cos(th), Math.sin(th));
    gl.uniform2f(u.rot, cs, sn);
    /* world → heading is the inverse rotation */
    gl.uniform3f(u.sun, cs * SUN_W[0] + sn * SUN_W[1], -sn * SUN_W[0] + cs * SUN_W[1], SUN_W[2]);
    gl.uniform1f(u.time, (performance.now() - t0) / 1000);

    const space = 1 - sm(2.0, 4.5, pos);
    gl.uniform1f(u.space, space);
    gl.uniform1f(u.blendIn, 0.45 + 0.35 * sm(6.6, 7.8, pos));
    gl.uniform1f(u.betaG, (1 / 280) * (1 - sm(6.0, 7.5, pos)));
    gl.uniform1f(u.betaS, 1 / 350);

    LAYERS.forEach((L, k) => {
      const ref = cameraAt(L.pass, w, h);
      const zc = ref.alt;
      const thick = L.thick * zc;
      la[k * 4] = zc;
      la[k * 4 + 1] = thick;
      la[k * 4 + 2] = L.scale * zc;
      la[k * 4 + 3] = L.cover;
      /* On while the camera is close enough for the layer to be more than a
         smudge; off once it is well below (downward rays can no longer
         reach it). Shadows only while the camera is above the layer. */
      const near = sm(25 * zc, 12 * zc, alt);
      const notPast = sm(0.15 * zc, 0.35 * zc, alt);
      lb[k * 4] = L.alpha * near * notPast;
      lb[k * 4 + 1] = 0.42 * near * sm(1.3 * zc, 2.4 * zc, alt);
      lb[k * 4 + 2] = L.field * zc;
      lb[k * 4 + 3] = 4 / thick;
    });
    gl.uniform4fv(u.la, la);
    gl.uniform4fv(u.lb, lb);

    /* In space the copper edge read as a brown ring round the globe; it
       grows back as the atmosphere does, and is the old 0.85 on the roof. */
    gl.uniform1f(u.vig, (0.35 + p * 0.5) * (1 - 0.85 * space));

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const dispose = () => {
    disposed = true;
    if (uploadRaf) cancelAnimationFrame(uploadRaf);
    if (!gl.isContextLost()) {
      textures.forEach((t) => t && gl.deleteTexture(t));
      gl.deleteTexture(noiseTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  /* Compile + first draw now, while the crest is on screen and this canvas
     is invisible: a phone links a shader lazily on first use, and doing
     that on the dive's first frame would be a visible hitch. */
  draw(0.5);
  draw(0);

  return { draw, dispose };
}

/* -------------------------------------------------------------- component */

export default function SatelliteDive({
  /** 0 at the top of the dive, 1 on the rooftop. */
  t,
  visible,
}: {
  t: number;
  visible: boolean;
}) {
  const p = clamp01(t);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const stateRef = useRef({ p, visible, lastDrawnP: -1 });
  const [fallback, setFallback] = useState(false);

  stateRef.current.p = p;
  stateRef.current.visible = visible;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    preloadZoomStack();
    /* A fresh canvas per mount. dispose() releases the GL context, and a
       canvas hands back the SAME (now lost) context on the next getContext —
       so under React StrictMode's mount → unmount → mount, reusing one canvas
       left the second mount with a dead context and fell back to the DOM. */
    const canvas = document.createElement("canvas");
    canvas.className = "absolute inset-0 block h-full w-full";
    host.prepend(canvas);
    stateRef.current.lastDrawnP = -1;
    const renderer = createRenderer(canvas, () => {
      /* A texture arrived: if the dive is running, repaint with it now. */
      const s = stateRef.current;
      if (s.visible && rendererRef.current) {
        rendererRef.current.draw(s.p);
        s.lastDrawnP = s.p;
      }
    });
    if (!renderer) {
      canvas.remove();
      setFallback(true);
      return;
    }
    rendererRef.current = renderer;

    const onLost = (e: Event) => {
      e.preventDefault();
      rendererRef.current = null;
      setFallback(true);
    };
    canvas.addEventListener("webglcontextlost", onLost);

    const onResize = () => {
      const s = stateRef.current;
      if (s.visible && rendererRef.current) rendererRef.current.draw(s.p);
    };
    window.addEventListener("resize", onResize);

    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      rendererRef.current = null;
      canvas.remove();
    };
  }, []);

  /* Paint in the same commit as the rest of the overlay, so the canvas and
     the DOM layers above it (flash, label) never drift a frame apart. */
  useLayoutEffect(() => {
    const r = rendererRef.current;
    const s = stateRef.current;
    if (!r || !visible) return;
    /* At the rooftop nothing moves any more, so the repeated p = 1 renders
       during the arrival are skipped — that GPU time belongs to the hero
       photograph cross-fading on top. */
    if (p >= 1 && s.lastDrawnP >= 1) return;
    r.draw(p);
    s.lastDrawnP = p;
  }, [p, visible]);

  if (fallback) return <DomDive t={t} visible={visible} />;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {/* The <canvas> is created in the effect above and prepended here. */}

      {/* Esri's licence requires visible attribution. */}
      <span className="absolute bottom-2 left-3 text-[9px] tracking-wide text-white/35">
        Satelitski snimci © Esri, Maxar, Earthstar Geographics
      </span>
    </div>
  );
}

/* ------------------------------------------------------- DOM fallback dive */

/* The original implementation. Used only when the GPU cannot run the shader
   (no WebGL, no highp floats, too few texture units) or loses the context. */
function DomDive({ t, visible }: { t: number; visible: boolean }) {
  const p = clamp01(t);

  const frames = useMemo(() => LEVELS.map((z, i) => ({ z, i })), []);

  /* BASE + INCOMING: the level we are in at opacity 1 (scale >= 1 covers the
     screen), the next one blooming in over it through a soft radial mask. */
  const pos = ladderPos(p);
  const base = Math.min(Math.floor(pos), LEVELS.length - 1);
  const u = pos - base;
  const fadeIn = smooth(clamp01(u / 0.55));
  const open = smooth(clamp01((u - 0.82) / 0.18));
  const maskA = 38 + 62 * open;
  const maskB = 70 + 31 * open;
  const incomingMask = `radial-gradient(circle at 50% 50%, #000 ${maskA}%, transparent ${maskB}%)`;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {frames.map(({ z, i }) => {
        if (i < base || i > base + 2) return null;
        const scale = Math.pow(4, pos - i);
        const isBase = i === base;
        const isIncoming = i === base + 1;
        return (
          <img
            key={z}
            src={SRC(z)}
            alt=""
            decoding="async"
            className="absolute left-1/2 top-1/2 max-w-none"
            style={{
              width: "128vmax",
              height: "128vmax",
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity: isBase ? 1 : isIncoming ? fadeIn : 0,
              maskImage: isIncoming ? incomingMask : undefined,
              WebkitMaskImage: isIncoming ? incomingMask : undefined,
              objectFit: "cover",
              willChange: "transform, opacity",
            }}
          />
        );
      })}

      {/* Cloud veil around the middle of the fall. */}
      {(() => {
        const veil = smooth(clamp01((p - 0.34) / 0.16)) * (1 - smooth(clamp01((p - 0.52) / 0.16)));
        if (veil <= 0.001) return null;
        const sheets = [
          {
            bg: "radial-gradient(ellipse 60% 55% at 22% 38%, rgba(255,255,255,0.95), transparent 70%), radial-gradient(ellipse 55% 50% at 78% 62%, rgba(255,255,255,0.9), transparent 68%), radial-gradient(ellipse 70% 45% at 50% 50%, rgba(255,255,255,0.7), transparent 72%)",
            dur: 13,
            delay: -3,
            dir: "alternate",
          },
          {
            bg: "radial-gradient(ellipse 55% 60% at 70% 30%, rgba(255,255,255,0.9), transparent 70%), radial-gradient(ellipse 60% 50% at 28% 72%, rgba(255,255,255,0.88), transparent 68%), radial-gradient(ellipse 65% 50% at 52% 48%, rgba(255,255,255,0.6), transparent 72%)",
            dur: 17,
            delay: -8,
            dir: "alternate-reverse",
          },
        ];
        return sheets.map((s, i) => (
          <div
            key={`veil-${i}`}
            aria-hidden="true"
            className="absolute will-change-transform"
            style={{
              inset: "-15%",
              background: s.bg,
              opacity: 0.82 * veil,
              animation: `cloud-drift ${s.dur}s linear ${s.delay}s infinite ${s.dir}`,
            }}
          />
        ));
      })()}

      {/* Edge haze. */}
      {[0, 1].map((side) => (
        <div
          key={`haze-${side}`}
          aria-hidden="true"
          className="absolute inset-y-0 w-[18vw]"
          style={{
            [side ? "right" : "left"]: 0,
            background: `linear-gradient(to ${side ? "left" : "right"}, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.34) 45%, transparent 100%)`,
            opacity: clamp01(1.45 - p * 1.65),
          }}
        />
      ))}

      {/* Atmosphere warms as the fall bites. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 38%, rgba(200,127,74,0.20) 78%, rgba(11,27,51,0.5) 100%)",
          opacity: 0.35 + p * 0.5,
        }}
      />

      {/* Esri's licence requires visible attribution. */}
      <span className="absolute bottom-2 left-3 text-[9px] tracking-wide text-white/35">
        Satelitski snimci © Esri, Maxar, Earthstar Geographics
      </span>
    </div>
  );
}
