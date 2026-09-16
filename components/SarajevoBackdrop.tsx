"use client";

/* ============================================================================
   Hero backdrop: Sarajevo at dusk — the Miljacka, the lit bridges, the old
   town rising toward the ridgeline.

   Scroll behaviour is the point: the photograph drifts down and closes in as
   the page moves over it, so the city recedes rather than sitting flat.

   Geometry note: the moving layer is 124% of the hero height and offset -12%,
   rather than relying on `scale` to cover the translation. Scale-only cover
   is fragile — a large enough drift exposes an empty strip at the top on
   short viewports. Oversizing the layer guarantees full bleed at every point
   of the travel, which is what keeps the edges clean.

   Colour note: the earlier navy `mix-blend-color` wash is deliberately gone.
   It pulled the whole frame toward brand blue and drained the sunset, which
   is this photograph's entire character. Legibility now comes from a
   directional scrim instead — heavy under the headline on the left, clearing
   to the right so the sky stays intact.

   Decorative: aria-hidden, and it holds still under reduced motion.
   ========================================================================== */

import { useRef } from "react";
import Image from "next/image";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from "motion/react";
import { hero } from "@/content/site";

/**
 * `frozen` renders the at-rest state with no scroll response.
 *
 * The intro uses it for its final frame so the hand-off is between two
 * IDENTICAL renders. Previously the intro drew its own copy of the photograph
 * — different box geometry (inset-0 vs -7%/114%) and none of the scrims — so
 * the moment the overlay dissolved the picture visibly changed. Sharing one
 * component is the only way to guarantee they match.
 */
export default function SarajevoBackdrop({ frozen = false }: { frozen?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const still = (reduce ?? false) || frozen;

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  const p = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 24,
    restDelta: 0.001,
  });

  /* The city sinks and closes in as the page travels over it.
     Drift is kept to 7%: a downward parallax needs matching headroom above,
     and every percent of headroom is a percent of sky hidden at rest. The
     sunset is the reason for this photograph, so the travel is tuned to the
     largest value that still leaves the sky band intact. */
  const y = useTransform(p, [0, 1], ["0%", still ? "0%" : "7%"]);
  const scale = useTransform(p, [0, 1], [1, still ? 1 : 1.06]);
  /* Vijećnica sits low in the frame, so the bottom scrim was covering the
     building the photo is worth looking at. It now starts lighter and only
     deepens once the page begins to move away. */
  const footScrim = useTransform(p, [0, 0.5], [0.5, still ? 0.5 : 1]);
  // Scrim deepens on scroll so the section below meets a dark edge.
  const scrim = useTransform(p, [0, 1], [0.72, still ? 0.72 : 0.94]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-ink"
    >
      {/* Headroom exactly matches the 7% drift, so the layer covers the hero
          at every point of the travel with no wasted crop.

          PHONE: the layer starts 6% DOWN instead of 7% up. On a portrait
          viewport `cover` is bound by height — the photo (1920×1366) is
          scaled until its height fills the layer and the width overflows —
          so object-position's Y component does nothing at all there; the
          first fix tried exactly that and moved nothing. The only lever that
          shifts the ridgeline down, out from under the identity strip, is
          the layer's own offset. A 13% shift is ~120px on a 915px phone,
          which carries the ridge from inside the strip to ~40px below it.
          The 6% of hero it uncovers at the top sits under the header scrim,
          which is lengthened on phones for that reason (below). */}
      <motion.div
        style={{ y, scale }}
        /* Phone layer is 100% tall, not 114%: `cover` binds to the layer's
           height, so a shorter layer means a smaller photo — the ridge stays
           just under the identity strip (6% + 12% of the photo ≈ 165px) and
           the city, which the 114% layer pushed 20% below the hero, comes
           back into view. The bottom stays covered through the 7% drift
           (layer spans 6%→106% at rest, 13%→113% at full travel). */
        className="absolute inset-x-0 top-[6%] h-full will-change-transform md:-top-[7%] md:h-[114%]"
      >
        {/* object-position is top-biased, and that is load-bearing.
            On a short window the layer is taller than it is wide relative to
            the photo, cover scales down, and the whole image height fits —
            all the sky shows. On a tall/fullscreen viewport cover scales UP
            and crops vertically; centred, half that crop comes straight off
            the sunset, which is the band the picture exists for.
            At 10% the crop is taken almost entirely from the foreground
            instead, so the sky survives at every viewport height. */}
        <Image
          src={hero.backdrop}
          alt=""
          fill
          priority
          quality={85}
          sizes="100vw"
          /* 18%, up from 10%. Ten kept the maximum sky but pushed the city —
             Vijećnica, the bridges, the river — toward the scrimmed bottom
             edge on tall viewports. Eighteen still takes most of the vertical
             crop off the foreground, so the sunset survives, while letting
             more of the old town sit clear of the bottom band. */
          /* One value for every width. A phone override was tried here and
             did nothing — see the layer comment above for why. */
          className="object-cover [object-position:50%_18%]"
        />
      </motion.div>

      {/* Light multiply for depth only — kept well short of desaturating. */}
      <div className="absolute inset-0 bg-ink/15 mix-blend-multiply" />

      {/* Directional scrim: heaviest under the headline, clearing right so the
          sunset and the ridgeline stay readable as a picture. */}
      <motion.div
        style={{ opacity: scrim }}
        className="absolute inset-0 bg-gradient-to-r from-ink via-ink/72 to-transparent"
      />

      {/* Top band keeps the header legible over bright sky, then clears fast
          so the sunset is not smothered immediately below the nav. Shortened
          from h-32: on a tall viewport the sky band is thinner in absolute
          terms, so a fixed-height scrim eats proportionally more of it. */}
      <div className="absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-ink via-ink/55 to-transparent md:h-24 md:from-ink/90 md:via-ink/45" />

      {/* Bottom band hands off to the page so the section edge is not a seam.
          Shorter and lighter than before (was h-64 at full strength): that
          version darkened the whole lower third, which is exactly where
          Vijećnica and the lit bridges are. The quick-nav no longer depends
          on this for contrast — it carries its own backing. */}
      <motion.div
        style={{ opacity: footScrim }}
        className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink via-ink/55 to-transparent"
      />

      {/* Vignette — pulls the eye to the centre and stops the corners glaring. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 45%, transparent 42%, rgba(11,27,51,0.45) 100%)",
        }}
      />
    </div>
  );
}
