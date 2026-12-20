/* ANIM.FLAG — the BiH flag in the wind. Raw three.js, no R3F.

   Loaded lazily (dynamic import from FlagStage) only once the section is
   close to the screen, so three.js never weighs on the first paint.

   Why it stays sharp at any size: the cloth is textured from a canvas drawn
   with vectors at 4096 px (official construction, 16×8 units: blue field,
   yellow right triangle from x = 4.24, nine white stars on the diagonal,
   outer radius 0.85), with full mipmaps + max anisotropy. Nothing is a
   photo, so there is never a new image to make for a new column.

   How it moves (all in the vertex shader, one function `cloth(uv)`):
     - four travelling waves of different frequency, pinned at the pole
       (amplitude rises as 1 − e^(−7u) from the hoist, then grows gently);
     - slow gusts and fly-end flutter read from a NOISE TEXTURE generated on
       the CPU (buildNoise). Never hash maths in the shader: mobile GPUs
       (Mali/Adreno) compute it at lower precision and it shatters into
       facets — same trap as INTRO.DIVE clouds (CLAUDE.md, zamke);
     - fine creases parallel to the length near the hoist, like the
       reference footage;
     - gravity sag that deepens when the wind drops, and the fly end pulled
       in towards the pole as the cloth waves (cloth does not stretch).
   Normals come from central differences of that same function (four extra
   evaluations per vertex), so lighting follows every fold exactly.

   Shading (fragment): wrapped diffuse for cloth, a Kajiya-Kay anisotropic
   highlight along the threads (silk) and a Blinn core — both low and TINTED
   BY THE DYE (added as pure white they bleached the blue and yellow into
   broad pale bands along every fold) — light passing through the fabric
   from a warm back light, a copper rim at grazing angles, crease occlusion
   from the surface curvature, a fine thread weave that fades out by itself
   when the flag is small on screen (and never touches the white stars), and
   a slightly darker hem. Neutral tone mapping keeps the yellow yellow.

   Quality follows the device, not a fixed target: texture width from the
   drawing-buffer width (4096 only where it can be seen), a coarser mesh and
   lower DPR cap on phones/tablets, and a frame-time governor that lowers the
   pixel ratio when frames run long and gives it back when they do not.

   Constants for tuning live in FLAG below. */

import * as THREE from "three";

export const FLAG = {
  /** Cloth mesh resolution. 220×110 ≈ 24k vertices × 5 evaluations. */
  SEG_X: 220,
  SEG_Y: 110,
  /** Flag proportions 1:2 (official). */
  WIDTH: 2,
  HEIGHT: 1,
  /** Overall wave amplitude multiplier. */
  WIND: 1,
  /** Time multiplier. */
  SPEED: 1,
  /** Phones / tablets (coarse pointer or small screen): coarser mesh. */
  SEG_X_LOW: 150,
  SEG_Y_LOW: 75,
  /** Device pixel ratio cap, and a cap on total drawing-buffer pixels. */
  DPR_MAX: 2.5,
  MAX_PIXELS: 4_600_000,
  DPR_MAX_LOW: 2,
  MAX_PIXELS_LOW: 2_400_000,
  /** Flag texture width in px (height is half): the most it may reach on a
   *  desktop / on a phone. The real width is picked from the drawing buffer
   *  (pickTexWidth) and clamped to the GPU limit. */
  TEX_W: 4096,
  TEX_W_LOW: 2048,
  TEX_MIN: 1024,
  /** Frame-time governor: above SLOW ms (smoothed) the pixel ratio shrinks,
   *  below FAST ms it is given back; never under FLOOR of the target. */
  GOV_SLOW_MS: 26,
  GOV_FAST_MS: 15,
  GOV_FLOOR: 0.6,
  /** Time of the still frame (reduced motion, poster). */
  POSTER_T: 2.35,
  /** Camera vertical field of view in degrees. */
  FOV: 30,
  /** Yaw of the whole flag + pole, radians: the fly end turns away. */
  YAW: 0.42,
  /** Slow camera drift amplitude (world units). */
  DRIFT: 0.12,
} as const;

/* Official colours. */
const BLUE = "#002395";
const YELLOW = "#fecb00";

export type FlagHandle = {
  start(): void;
  stop(): void;
  renderAt(t: number): void;
  dispose(): void;
};

/* ------------------------------------------------------------ textures */

function drawStar(g: CanvasRenderingContext2D, cx: number, cy: number, R: number) {
  // Regular five-pointed star, point up (as in the official drawing).
  const r = R * 0.381966;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? R : r;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
}

/* Texture width from what can actually be seen: the flag covers ~78 % of the
   drawing buffer's width; 1.5× that is plenty with mipmaps + anisotropy. A
   small corner flag gets 1024, a big desktop one 4096, a phone at most 2048. */
function pickTexWidth(
  renderer: THREE.WebGLRenderer,
  bufferW: number,
  lowEnd: boolean,
): number {
  const cap = Math.min(lowEnd ? FLAG.TEX_W_LOW : FLAG.TEX_W, renderer.capabilities.maxTextureSize);
  const want = bufferW > 0 ? bufferW * 0.78 * 1.5 : cap;
  let w = FLAG.TEX_MIN;
  while (w < want && w < cap) w *= 2;
  return Math.min(w, cap);
}

function buildFlagTexture(renderer: THREE.WebGLRenderer, W: number): THREE.CanvasTexture {
  const H = W / 2;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const s = H / 8; // one unit of the 16×8 construction

  g.fillStyle = BLUE;
  g.fillRect(0, 0, W, H);

  g.fillStyle = YELLOW;
  g.beginPath();
  g.moveTo(4.24 * s, 0);
  g.lineTo(12.24 * s, 0);
  g.lineTo(12.24 * s, 8 * s);
  g.closePath();
  g.fill();

  g.fillStyle = "#ffffff";
  for (let k = 0; k <= 8; k++) drawStar(g, (2.8 + k) * s, k * s, 0.85 * s);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/* Tileable fBm value noise, made on the CPU (see the header for why).
   R = low frequency (gusts), G = mid frequency (flutter), B = high. */
function buildNoise(): THREE.DataTexture {
  const N = 256;
  let seed = 0x9e3779b9;
  const rand = () => {
    // mulberry32
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const lattice = (period: number) => {
    const g = new Float32Array(period * period);
    for (let i = 0; i < g.length; i++) g[i] = rand();
    return (x: number, y: number) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const fx = x - xi;
      const fy = y - yi;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const x0 = ((xi % period) + period) % period;
      const y0 = ((yi % period) + period) % period;
      const x1 = (x0 + 1) % period;
      const y1 = (y0 + 1) % period;
      const a = g[y0 * period + x0];
      const b = g[y0 * period + x1];
      const c = g[y1 * period + x0];
      const d = g[y1 * period + x1];
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
  };

  const octaves = [4, 8, 16, 32, 64].map((p) => ({ p, f: lattice(p) }));
  const fbm = (u: number, v: number, from: number, count: number) => {
    let sum = 0;
    let amp = 1;
    let norm = 0;
    for (let o = from; o < from + count && o < octaves.length; o++) {
      const { p, f } = octaves[o];
      sum += f(u * p, v * p) * amp;
      norm += amp;
      amp *= 0.5;
    }
    return sum / norm;
  };

  /* Half-float, not 8-bit: the normals are central differences of this
     noise over a tiny step, and 1/255 quantisation showed up as speckled
     crinkles on the cloth. Half-float linear filtering is core in WebGL2. */
  const data = new Uint16Array(N * N * 4);
  const half = THREE.DataUtils.toHalfFloat;
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const i = (y * N + x) * 4;
      data[i] = half(fbm(u, v, 0, 3));
      data[i + 1] = half(fbm(u, v, 1, 3));
      data[i + 2] = half(fbm(u, v, 2, 3));
      data[i + 3] = half(1);
    }
  }
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/* ------------------------------------------------------------- shaders */

const VERT = /* glsl */ `
uniform float uTime;
uniform float uWind;
uniform sampler2D uNoise;
uniform vec2 uSize;

varying vec2 vUv;
varying vec3 vPosW;
varying vec3 vNormalW;
varying vec3 vTangentW;
varying float vFold;

float noiseLo(vec2 p) { return textureLod(uNoise, p, 0.0).r; }
float noiseMid(vec2 p) { return textureLod(uNoise, p, 0.0).g; }

vec3 cloth(vec2 uv) {
  float x = uv.x * uSize.x;
  float y = uv.y * uSize.y;
  float u = max(uv.x, 0.0);
  float t = uTime;

  // Pinned only AT the hoist: full freedom a hand's width out, growing a
  // little more towards the fly. (pow(u, 1.3) left the first half flat.)
  float pin = (1.0 - exp(-7.0 * u)) * (0.55 + 0.45 * u);
  float gust = 0.72 + 0.56 * noiseLo(vec2(t * 0.019, 0.31));
  float a = pin * gust * uWind;

  // A slow belly, the main travelling wave, and two faster riders on it.
  // Wavelengths ≈ 3.1 / 1.5 / 0.85 / 0.5 units on a 2-unit flag, so the
  // cloth always carries one and a half to two folds, as in the footage.
  float w = 0.110 * sin(2.00 * x - 2.10 * t + 0.3)
          + 0.250 * sin(4.20 * x - 4.60 * t + 0.90 * y)
          + 0.080 * sin(7.40 * x - 7.20 * t - 1.30 * y + 1.7)
          + 0.020 * sin(12.6 * x - 10.5 * t + 2.40 * y + 0.4) * u;

  float flutter = (noiseMid(vec2(x * 0.16 - t * 0.11, y * 0.30 + t * 0.017)) - 0.5)
                * 0.13 * u * u * uWind;

  float z = a * w + flutter;

  // Thin creases along the length, like the reference: uneven in strength
  // (noise-gated), strongest a hand's width from the pole.
  float creaseEnv = smoothstep(0.0, 0.10, u) * (1.0 - 0.55 * smoothstep(0.25, 0.95, u));
  float gate = smoothstep(0.35, 0.75, noiseLo(vec2(x * 0.12 - t * 0.015, y * 0.55 + 0.4)));
  float crease = sin(y * 54.0 + 2.2 * sin(x * 1.3 - t * 0.8) + 0.7 * sin(t * 0.33));
  z += crease * 0.0032 * creaseEnv * (0.35 + 0.65 * gate) * uWind;

  // Fine wrinkles riding on the big folds: short waves whose phase is bent
  // by the main wave, so they run with the folds instead of across them.
  // Millimetre amplitude — detail for the light, not extra swing.
  float wr = sin(17.0 * x - 12.5 * t + 4.0 * y + 3.2 * w + 1.1);
  float wrGate = 0.45 + 0.55 * smoothstep(0.30, 0.70, noiseMid(vec2(x * 0.45 - t * 0.05, y * 0.8 + 0.7)));
  z += wr * 0.0075 * smoothstep(0.04, 0.30, u) * wrGate * a;

  float dy = a * 0.07 * sin(2.6 * x - 3.4 * t + 0.6)
           - u * u * (0.025 + 0.11 * (1.28 - gust));
  float dx = -0.30 * z * z - 0.05 * a;

  return vec3(x + dx, y + dy, z);
}

void main() {
  vUv = uv;
  float e = 0.0045;
  vec3 p   = cloth(uv);
  vec3 pxp = cloth(uv + vec2(e, 0.0));
  vec3 pxm = cloth(uv - vec2(e, 0.0));
  vec3 pyp = cloth(uv + vec2(0.0, e));
  vec3 pym = cloth(uv - vec2(0.0, e));
  vec3 du = pxp - pxm;
  vec3 dv = pyp - pym;
  vec3 n = normalize(cross(du, dv));

  float ex = e * uSize.x;
  float ey = e * uSize.y;
  vFold = (pxp.z + pxm.z - 2.0 * p.z) / (ex * ex)
        + (pyp.z + pym.z - 2.0 * p.z) / (ey * ey);

  vec4 wp = modelMatrix * vec4(p, 1.0);
  vPosW = wp.xyz;
  vNormalW = normalize(mat3(modelMatrix) * n);
  vTangentW = normalize(mat3(modelMatrix) * du);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAG = /* glsl */ `
uniform sampler2D uFlag;
uniform vec3 uKeyDir;
uniform vec3 uKeyCol;
uniform vec3 uBackDir;
uniform vec3 uBackCol;
uniform vec3 uSkyCol;
uniform vec3 uGroundCol;
uniform vec3 uRimCol;

varying vec2 vUv;
varying vec3 vPosW;
varying vec3 vNormalW;
varying vec3 vTangentW;
varying float vFold;

void main() {
  vec3 base = texture2D(uFlag, vUv).rgb;

  // Thread weave. Its own derivative fades it out as soon as one thread is
  // under ~4 px, so it never shimmers on a small flag or a phone; it skips
  // the white stars entirely.
  vec2 wv = vUv * vec2(240.0, 120.0);
  float wf = max(fwidth(wv.x), fwidth(wv.y));
  float weave = sin(wv.x * 6.2831853) * sin(wv.y * 6.2831853);
  float notStar = 1.0 - smoothstep(0.80, 0.97, min(min(base.r, base.g), base.b));
  base *= 1.0 + 0.06 * weave * (1.0 - smoothstep(0.25, 0.6, wf)) * notStar;

  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vPosW);
  vec3 L = normalize(uKeyDir);
  vec3 B = normalize(uBackDir);

  // Cloth scatters: wrapped diffuse instead of a hard terminator.
  float ndl = dot(N, L);
  float wrap = 0.12;
  float diff = max(0.0, (ndl + wrap) / (1.0 + wrap));

  // Sky above, the section's navy below.
  vec3 amb = mix(uGroundCol, uSkyCol, N.y * 0.5 + 0.5);

  // Light through the fabric: from the key where a fold turns away from it,
  // and from the warm back light everywhere it reaches the reverse side.
  float transKey = pow(max(0.0, -ndl), 1.4) * 0.18;
  float transBack = pow(max(0.0, dot(-N, B)), 2.2) * (0.25 + 0.45 * pow(max(0.0, dot(V, -B)), 2.0));

  // Sheen: anisotropic highlight along the threads + a tight Blinn core.
  // Kept low, capped, and coloured by the dye below — as a white add it
  // ran the whole length of every fold and washed the blue/yellow pale.
  vec3 T = normalize(vTangentW - N * dot(vTangentW, N));
  vec3 H = normalize(L + V);
  float th = dot(T, H);
  float aniso = pow(sqrt(max(0.0, 1.0 - th * th)), 140.0) * smoothstep(-0.1, 0.3, ndl);
  float blinn = pow(max(0.0, dot(N, H)), 56.0) * step(0.0, ndl);
  float spec = min(aniso * 0.07 + blinn * 0.03, 0.08);

  // Grazing sheen and a copper rim.
  float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
  float rim = fres * (dot(N, B) * 0.5 + 0.5);

  // Creases and valleys hold less light.
  float ao = 1.0 - 0.36 * smoothstep(1.5, 14.0, vFold);

  vec3 col = base * (uKeyCol * diff + amb) * ao;
  col += base * (uKeyCol * transKey + uBackCol * transBack);
  col += base * uKeyCol * spec * ao * 1.6;
  col += uRimCol * rim * 0.12;
  col += base * fres * 0.08;

  // Hem: a slightly darker stitched border.
  float hem = min(min(vUv.x, 1.0 - vUv.x) * 2.0, min(vUv.y, 1.0 - vUv.y));
  col *= mix(0.84, 1.0, smoothstep(0.0035, 0.009, hem));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/* --------------------------------------------------------------- scene */

function webgl2Available(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Builds the flag inside `mount` (an empty, absolutely positioned box).
 * Returns null when WebGL2 is unavailable, so the caller keeps the poster.
 * The canvas is created fresh on every call; dispose() never calls
 * loseContext() (StrictMode trap in CLAUDE.md).
 */
export function createFlag(
  mount: HTMLElement,
  opts: {
    onFirstFrame?: () => void;
    onLost?: () => void;
    /** Keep the drawing buffer so the frame can be read back (poster build). */
    preserve?: boolean;
  } = {},
): FlagHandle | null {
  if (!webgl2Available()) return null;

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.flagCanvas = "";
  canvas.style.cssText =
    "position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 700ms cubic-bezier(0.22,1,0.36,1)";
  mount.appendChild(canvas);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: !!opts.preserve,
    });
  } catch {
    canvas.remove();
    return null;
  }
  if (renderer.capabilities.maxVertexTextures < 1) {
    renderer.dispose();
    canvas.remove();
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.85;

  // Phone / tablet profile: touch-first or a small physical screen.
  const lowEnd =
    (typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches) ||
    Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 700;
  const dprMax = lowEnd ? FLAG.DPR_MAX_LOW : FLAG.DPR_MAX;
  const maxPixels = lowEnd ? FLAG.MAX_PIXELS_LOW : FLAG.MAX_PIXELS;
  /** Governor's share of the target pixel ratio, FLAG.GOV_FLOOR … 1. */
  let quality = 1;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FLAG.FOV, 4 / 3, 0.1, 40);

  const bufferW = mount.clientWidth * Math.min(window.devicePixelRatio || 1, dprMax);
  const flagTex = buildFlagTexture(renderer, pickTexWidth(renderer, bufferW, lowEnd));
  const noiseTex = buildNoise();

  const keyDir = new THREE.Vector3(-0.35, 0.55, 0.76).normalize();
  const backDir = new THREE.Vector3(0.7, 0.35, -0.62).normalize();

  const uniforms = {
    uTime: { value: 0 },
    uWind: { value: FLAG.WIND },
    uNoise: { value: noiseTex },
    uSize: { value: new THREE.Vector2(FLAG.WIDTH, FLAG.HEIGHT) },
    uFlag: { value: flagTex },
    uKeyDir: { value: keyDir },
    uKeyCol: { value: new THREE.Color(1.75, 1.68, 1.56) },
    uBackDir: { value: backDir },
    uBackCol: { value: new THREE.Color(0.95, 0.9, 0.82) },
    uSkyCol: { value: new THREE.Color(0.17, 0.21, 0.3) },
    uGroundCol: { value: new THREE.Color(0.05, 0.07, 0.12) },
    uRimCol: { value: new THREE.Color(0xe0a071) },
  };

  const clothGeo = new THREE.PlaneGeometry(
    1,
    1,
    lowEnd ? FLAG.SEG_X_LOW : FLAG.SEG_X,
    lowEnd ? FLAG.SEG_Y_LOW : FLAG.SEG_Y,
  );
  const clothMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
  });
  const cloth = new THREE.Mesh(clothGeo, clothMat);
  // Positions are computed in the shader; the plane's own bounds mean nothing.
  cloth.frustumCulled = false;

  // Pole: painted white metal, ball finial, two halyard clips.
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0xf2f4f7,
    roughness: 0.38,
    metalness: 0.0,
    emissive: new THREE.Color(0x26344a),
  });
  const POLE_R = 0.026;
  const POLE_X = -0.035;
  const POLE_TOP = 1.12;
  const POLE_BOTTOM = -3.2;
  const poleGeo = new THREE.CylinderGeometry(POLE_R, POLE_R * 1.12, POLE_TOP - POLE_BOTTOM, 40, 1);
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(POLE_X, (POLE_TOP + POLE_BOTTOM) / 2, 0);

  const finialGeo = new THREE.SphereGeometry(0.048, 40, 24);
  const finial = new THREE.Mesh(finialGeo, poleMat);
  finial.position.set(POLE_X, POLE_TOP + 0.04, 0);

  const capGeo = new THREE.CylinderGeometry(0.034, 0.03, 0.03, 40, 1);
  const cap = new THREE.Mesh(capGeo, poleMat);
  cap.position.set(POLE_X, POLE_TOP, 0);

  const clipGeo = new THREE.TorusGeometry(0.036, 0.0065, 12, 40);
  const clipTop = new THREE.Mesh(clipGeo, poleMat);
  clipTop.rotation.x = Math.PI / 2;
  clipTop.position.set(POLE_X, 0.985, 0);
  const clipBottom = new THREE.Mesh(clipGeo, poleMat);
  clipBottom.rotation.x = Math.PI / 2;
  clipBottom.position.set(POLE_X, 0.02, 0);

  const rig = new THREE.Group();
  rig.add(cloth, pole, finial, cap, clipTop, clipBottom);
  rig.position.set(-1.0, -0.45, 0);
  rig.rotation.y = FLAG.YAW;
  scene.add(rig);

  const sun = new THREE.DirectionalLight(0xfff4e6, 2.4);
  sun.position.copy(keyDir).multiplyScalar(5);
  const back = new THREE.DirectionalLight(0xe0a071, 0.8);
  back.position.copy(backDir).multiplyScalar(5);
  const hemi = new THREE.HemisphereLight(0x9fb4d6, 0x0b1b33, 0.9);
  scene.add(sun, back, hemi);

  const look = new THREE.Vector3(-0.18, 0.04, 0);
  const HALF_W = 1.28;
  const HALF_H = 0.82;

  const resize = () => {
    const w = Math.max(1, mount.clientWidth);
    const h = Math.max(1, mount.clientHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, dprMax);
    if (w * h * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (w * h));
    renderer.setPixelRatio(Math.max(0.75, dpr * quality));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(FLAG.FOV / 2));
    const dist = Math.max(HALF_H / tanHalf, HALF_W / (tanHalf * camera.aspect));
    camera.userData.dist = dist;
    camera.updateProjectionMatrix();
  };

  const place = (t: number) => {
    const dist = (camera.userData.dist as number) ?? 3.5;
    camera.position.set(
      look.x + Math.sin(t * 0.07) * FLAG.DRIFT,
      look.y - 0.2 + Math.sin(t * 0.05 + 1.1) * FLAG.DRIFT * 0.4,
      dist,
    );
    camera.lookAt(look);
  };

  let firstFrame = false;
  const draw = (t: number) => {
    uniforms.uTime.value = t;
    place(t);
    renderer.render(scene, camera);
    if (!firstFrame) {
      firstFrame = true;
      canvas.style.opacity = "1";
      opts.onFirstFrame?.();
    }
  };

  let time = 0;
  let raf = 0;
  let last = 0;
  let running = false;

  /* Frame-time governor. Smoothed frame time; ~1 s of slow frames lowers the
     pixel ratio one step, ~4 s of fast ones gives a step back. Hitches over
     100 ms (tab switch, GC) are not samples. Only the live loop uses it; the
     still frame (reduced motion, poster) always renders at full quality. */
  let ema = 16.7;
  let slowFor = 0;
  let fastFor = 0;
  const govern = (ms: number) => {
    if (ms <= 0 || ms > 100) return;
    ema += (ms - ema) * 0.1;
    if (ema > FLAG.GOV_SLOW_MS && quality > FLAG.GOV_FLOOR) {
      fastFor = 0;
      slowFor += ms;
      if (slowFor > 1000) {
        quality = Math.max(FLAG.GOV_FLOOR, quality * 0.85);
        slowFor = 0;
        ema = 16.7;
        resize();
      }
    } else if (ema < FLAG.GOV_FAST_MS && quality < 1) {
      slowFor = 0;
      fastFor += ms;
      if (fastFor > 4000) {
        quality = Math.min(1, quality / 0.85);
        fastFor = 0;
        resize();
      }
    } else {
      slowFor = 0;
      fastFor = 0;
    }
  };

  const tick = (now: number) => {
    if (!running) return;
    const ms = last ? now - last : 0;
    const dt = Math.min(ms / 1000, 0.05);
    last = now;
    govern(ms);
    time += dt * FLAG.SPEED;
    draw(time);
    raf = requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(() => {
    resize();
    if (!running && firstFrame) draw(time);
  });
  ro.observe(mount);
  resize();

  const onLost = (e: Event) => {
    e.preventDefault();
    running = false;
    cancelAnimationFrame(raf);
    canvas.style.opacity = "0";
    opts.onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    renderAt(t: number) {
      time = t;
      draw(t);
    },
    dispose() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      clothGeo.dispose();
      clothMat.dispose();
      poleGeo.dispose();
      finialGeo.dispose();
      capGeo.dispose();
      clipGeo.dispose();
      poleMat.dispose();
      flagTex.dispose();
      noiseTex.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}
