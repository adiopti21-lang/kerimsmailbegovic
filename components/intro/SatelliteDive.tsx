"use client";

/* The descent, on real satellite imagery.

   Replaces the 3D globe. A stylised sphere ran out of texture long before the
   dive reached a city — it zoomed into an empty patch and the destination was
   only a label. These are actual Esri World Imagery frames, each centred on
   Vijećnica, so every step of the fall shows the real place.

   How the continuous zoom works: each ladder step is 4x the scale of the one
   above it. Holding level N at scale s and level N+1 at scale s/4 means both
   show the same ground area, so blending between them is invisible — the eye
   reads one unbroken dive from orbit to a rooftop. The level we are in is
   always fully opaque; the next one blooms in over it (see BASE + INCOMING).
*/

import { useMemo } from "react";
import { clamp01 } from "./stages";

/* Built by scripts/build-zoom-stack.mjs. Orbit → building. */
const LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18];
const SRC = (z: number) => `/images/zoom/z${String(z).padStart(2, "0")}.jpg`;

export function preloadZoomStack() {
  if (typeof window === "undefined") return;
  for (const z of LEVELS) {
    const img = new Image();
    img.src = SRC(z);
  }
}

export default function SatelliteDive({
  /** 0 at the top of the dive, 1 on the rooftop. */
  t,
  visible,
}: {
  t: number;
  visible: boolean;
}) {
  const p = clamp01(t);

  /* Position along the ladder. Eased so the fall accelerates like a fall
     rather than crawling at a constant rate. */
  const pos = Math.pow(p, 1.35) * (LEVELS.length - 1);

  const frames = useMemo(() => LEVELS.map((z, i) => ({ z, i })), []);

  /* BASE + INCOMING. The old version faded every frame (outgoing 1→0.1,
     incoming 0.25→1), so the two opacities did not sum to 1 and whatever was
     behind them — the opaque #03070f overlay — showed through as black, and
     the small incoming square sat on top with a hard edge: stacked cards.

     Now there are only ever two visible levels:
       base     = the level we are in. ALWAYS opacity 1, never masked. It is
                  at scale >= 1 (128vmax square), so it covers the whole
                  screen — nothing dark can show through, by construction.
       incoming = the next level, the same ground at 4x detail. It is a
                  smaller square on top (scale 0.25 → 1) that fades in with a
                  soft radial mask, so it blooms out of the centre without any
                  edge. Once its edges have left the screen it opens to fully
                  opaque and takes over as base — nothing pops at the hand-off.
     A third level is mounted at opacity 0 purely so its JPEG is decoded
     before it is needed. Frames keep their `key`, so an element moves from
     incoming to base without remounting. */
  const base = Math.min(Math.floor(pos), LEVELS.length - 1);
  const u = pos - base; // 0 → 1 across the current step
  const smooth = (x: number) => x * x * (3 - 2 * x);
  const fadeIn = smooth(clamp01(u / 0.55));
  /* The feather lives inside the patch (solid to 38%, gone by 70% of the way
     to the corner — the edge midpoint is at 70.7%). From u≈0.82 on, the
     patch's edges are off-screen on both axes, so the mask can open up to
     fully solid for the hand-off. */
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

        // Two levels apart in the ladder = 4x ground scale (z steps by 2).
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
              /* 128vmax, not max(100vw,100vh). The frames are square; vmax
                 keys to the LARGER axis, so even the base at scale 1 covers
                 the whole screen on a wide or a tall viewport. */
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

      {/* CLOUD VEIL. A bank of cloud the camera passes through around the
          middle of the fall (p ≈ 0.34 → 0.68, peak at 0.5). It thickens over
          the zoom change, covers the centre as well as the edges, then
          thins out and reveals the next level. Same white radial blobs and
          `cloud-drift` keyframes as the layers below — no new assets. Two
          sheets drift in opposite directions so it never reads as one flat
          fill. Driven by `p`, so it tracks the dive and is gone before the
          landing. */}
      {(() => {
        const rise = smooth(clamp01((p - 0.34) / 0.16));
        const fall = 1 - smooth(clamp01((p - 0.52) / 0.16));
        const veil = rise * fall;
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

      {/* EDGE CLOUDS. Left over from when the stacked frames left dark wedges
          down each side. With a full-screen base frame there are no wedges
          any more, so these are now just atmosphere: three translucent
          layers drifting at different speeds, strongest at the edges and
          clearing in the centre so the destination stays sharp. They thin out
          as the ground approaches — below ~2km there is no cloud to fall
          through — and reach zero just before Vijećnica fills the frame. */}
      {/* Constant edge haze — the guarantee. Whatever the blobs are doing,
          the outer 16% each side is never darker than this. */}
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

      {/* Falling THROUGH cloud decks. Four full-width decks, each one passes
          the camera once during the fall: it swells from small to past the
          frame and fades as it goes by, staggered so there is always one
          coming. Driven by `p`, not by time, so it tracks the dive exactly
          and nothing keeps animating after landing. */}
      {[0.06, 0.26, 0.46, 0.64].map((start, i) => {
        const t = clamp01((p - start) / 0.26); // 0 → 1 across this deck's pass
        if (t <= 0 || t >= 1) return null;
        const swell = 0.75 + t * 2.1;
        const fade = Math.sin(t * Math.PI);
        return (
          <div
            key={`deck-${i}`}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-[80vh] w-[140vw] will-change-transform"
            style={{
              background:
                "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0.4) 28%, rgba(255,255,255,0.1) 55%, transparent 72%)",
              // Clear middle so the target stays readable; decks are the edges passing.
              maskImage:
                "radial-gradient(ellipse at 50% 50%, transparent 18%, #000 48%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at 50% 50%, transparent 18%, #000 48%)",
              transform: `translate(-50%, -50%) translate(${(i % 2 ? 1 : -1) * (1 - t) * 9}vw, ${(i % 3 - 1) * 6}vh) scale(${swell})`,
              opacity: 0.78 * fade,
            }}
          />
        );
      })}

      {[
        { w: 150, h: 72, x: -10, y: 10, d: 11, delay: 0, a: 0.88 },
        { w: 170, h: 80, x: 24, y: 44, d: 14, delay: -5, a: 0.78 },
        { w: 140, h: 70, x: -18, y: 66, d: 9, delay: -2.5, a: 0.84 },
      ].map((c, i) => (
        <div
          key={i}
          aria-hidden="true"
          className="absolute will-change-transform"
          style={{
            width: `${c.w}vw`,
            height: `${c.h}vh`,
            left: `${c.x}vw`,
            top: `${c.y}vh`,
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.45) 30%, rgba(255,255,255,0.12) 58%, transparent 78%)",
            /* Dense across the outer 30% each side, clear through the
               middle. The outgoing frame's edge — the seam the clouds exist
               to cover — sits at roughly 21% / 79% of the width on a 16:9
               screen and drifts as the frame scales, so the dense band has
               to reach well past it; at 22% it stopped right on the seam. */
            maskImage:
              "linear-gradient(to right, #000 0%, #000 30%, transparent 44%, transparent 56%, #000 70%, #000 100%)",
            WebkitMaskImage:
              "linear-gradient(to right, #000 0%, #000 30%, transparent 44%, transparent 56%, #000 70%, #000 100%)",
            /* No filter: blur. The radial stops are already soft enough, and
               a blur on three ~150vw layers was the single most expensive
               thing in the whole intro — it stalled software rendering
               outright and would cost a real phone GPU the same way. */
            /* Holds near full strength through the upper half of the fall,
               then thins fast and is gone by p≈0.87 — just before the
               Vijećnica frame, which has to arrive clean. The first cut
               (0.4 alpha, fading from the start) was invisible against the
               wedges it was meant to cover. */
            opacity: c.a * clamp01(1.5 - p * 1.7),
            animation: `cloud-drift ${c.d}s linear ${c.delay}s infinite alternate`,
          }}
        />
      ))}

      {/* Atmosphere warms as the fall bites — entry heat, in the site's
          copper rather than a generic blue. */}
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
