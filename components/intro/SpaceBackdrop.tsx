"use client";

/* The vacuum behind the crest.

   Reference: space.ethz.ch — what makes that read as real space is not the
   stars, it is (a) layered nebula depth rather than flat black, and (b) the
   lit curve of a planet's edge low in the frame. Dots on black always look
   generated; a horizon does the heavy lifting.

   All CSS. Gradients this large are smoother and vastly cheaper painted by
   the compositor than rendered as geometry, and they sit behind a transparent
   WebGL canvas so the stars still parallax over them.
*/

export default function SpaceBackdrop({
  /** Drifts and brightens as the sequence advances. */
  intensity = 0,
  parallax = { x: 0, y: 0 },
}: {
  intensity?: number;
  parallax?: { x: number; y: number };
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Deep field. Not pure black — space photography never is. */}
      <div className="absolute inset-0 bg-[#080d18]" />

      {/* Nebula, two offset clouds so the field has a direction. Moves a
          little against the stars, which is what sells the depth. */}
      <div
        className="absolute inset-0"
        style={{
          transform: `translate3d(${parallax.x * -14}px, ${parallax.y * -10}px, 0)`,
          background: `
            radial-gradient(58% 44% at 22% 30%, rgba(47,107,255,0.27) 0%, transparent 64%),
            radial-gradient(46% 38% at 78% 22%, rgba(120,86,200,0.21) 0%, transparent 68%),
            radial-gradient(70% 50% at 62% 78%, rgba(200,127,74,0.13) 0%, transparent 70%)
          `,
        }}
      />

      {/* Faint dust band across the frame — the Milky Way read, kept very low
          so it never competes with the crest. */}
      <div
        className="absolute inset-0 opacity-[0.62]"
        style={{
          transform: `translate3d(${parallax.x * -6}px, ${parallax.y * -4}px, 0) rotate(-14deg) scale(1.4)`,
          background:
            "linear-gradient(100deg, transparent 30%, rgba(140,170,235,0.09) 46%, rgba(190,200,255,0.05) 54%, transparent 70%)",
          filter: "blur(18px)",
        }}
      />

      {/* The planet edge. A huge circle pushed mostly off the bottom, so only
          its lit rim shows — this is the single element that turns a starfield
          into "in orbit above somewhere". */}
      <div
        className="absolute left-1/2 -translate-x-1/2"
        style={{
          bottom: "-108vmax",
          width: "150vmax",
          height: "150vmax",
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 50% 8%, rgba(47,107,255,0.30) 0%, rgba(11,27,51,0.92) 38%, #060c18 62%)",
          boxShadow:
            "0 0 140px 30px rgba(47,107,255,0.18), inset 0 14px 60px rgba(160,200,255,0.16)",
          transform: `translate3d(calc(-50% + ${parallax.x * 6}px), ${parallax.y * 4}px, 0)`,
        }}
      />

      {/* Atmospheric rim light, sitting ON that edge.
          It must share the planet's geometry: offset independently it became a
          second arc slicing across the upper frame. The planet spans
          bottom:-108 + 150vmax, so its edge is at 42vmax — this circle is 2vmax
          larger and 1vmax lower, which leaves exactly a rim. */}
      <div
        className="absolute left-1/2 -translate-x-1/2"
        style={{
          bottom: "-109vmax",
          width: "152vmax",
          height: "152vmax",
          borderRadius: "50%",
          border: "1.5px solid rgba(150,195,255,0.20)",
          boxShadow: "0 0 70px 8px rgba(110,170,255,0.14)",
          transform: `translate3d(calc(-50% + ${parallax.x * 6}px), ${parallax.y * 4}px, 0)`,
        }}
      />

      {/* Warms through the charge, so the burst feels like it has been
          building rather than arriving from nowhere. */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(circle at 50% 46%, rgba(224,160,113,0.22) 0%, transparent 55%)",
          opacity: intensity,
        }}
      />

      {/* Vignette. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 45%, rgba(3,6,14,0.75) 100%)",
        }}
      />
    </div>
  );
}
