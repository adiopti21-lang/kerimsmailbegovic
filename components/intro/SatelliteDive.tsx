"use client";

/* The descent, on real satellite imagery.

   Replaces the 3D globe. A stylised sphere ran out of texture long before the
   dive reached a city — it zoomed into an empty patch and the destination was
   only a label. These are actual Esri World Imagery frames, each centred on
   Vijećnica, so every step of the fall shows the real place.

   How the continuous zoom works: each level is 2x the scale of the one above
   it. Holding level N at scale s and level N+1 at scale s/2 means both show
   the same ground area, so cross-fading between them is invisible — the eye
   reads one unbroken dive from orbit to a rooftop.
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

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{ opacity: visible ? 1 : 0 }}
    >
      {frames.map(({ z, i }) => {
        const d = i - pos;

        /* Each level is only worth drawing within one step either side.
           Anything further is either invisibly small or blown up past its
           own resolution. */
        if (d < -1.15 || d > 1.15) return null;

        // Two levels apart in the ladder = 4x ground scale (z steps by 2).
        const scale = Math.pow(4, -d);

        const opacity =
          d <= 0
            ? clamp01(1 + d * 0.9) // fading out as we pass through it
            : clamp01(1 - d * 0.75); // fading in from below

        return (
          <img
            key={z}
            src={SRC(z)}
            alt=""
            decoding="async"
            className="absolute left-1/2 top-1/2 max-w-none"
            style={{
              /* 128vmax, not max(100vw,100vh). The frames are square; sized to
                 the viewport they letterboxed on a wide screen and the level
                 below showed through as a seam down the side. vmax keys to the
                 LARGER axis, and the extra 28% covers the gap that appears
                 mid-cross-fade when the incoming level is still under-scaled. */
              width: "128vmax",
              height: "128vmax",
              transform: `translate(-50%, -50%) scale(${scale})`,
              opacity,
              objectFit: "cover",
              willChange: "transform, opacity",
            }}
          />
        );
      })}

      {/* THE DARK WEDGES AT THE SIDES. Each satellite frame is square and the
          cross-fade holds the incoming level under-scaled for a moment, so on
          a wide viewport there is an instant per step where the outgoing
          frame's edge is inside the screen and the ground behind it is the
          next level still fading in — read as a dark band down each side.
          The 128vmax oversizing narrows it; it cannot remove it without
          blowing every frame past its own resolution.

          So it is covered instead, by what would be there anyway on a fall
          through the atmosphere: thin high cloud. Three translucent layers,
          sparse, drifting at different speeds, strongest at the edges where
          the wedges live and clearing to nothing in the centre so the
          destination stays sharp. They thin out as the ground approaches —
          below ~2km there is no cloud to fall through — and reach zero just
          before Vijećnica fills the frame. */}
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
            "radial-gradient(circle at 50% 50%, transparent 38%, rgba(200,127,74,0.20) 78%, rgba(11,27,51,0.85) 100%)",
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
