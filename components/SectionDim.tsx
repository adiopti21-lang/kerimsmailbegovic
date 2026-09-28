"use client";

/* A light section receding as a dark one arrives.

   The Biography → Prioriteti boundary is a hard cut: warm off-white on one
   line, deep navy on the next. Apple's phrasing for this is "dim to focus" —
   what you are leaving should fall back rather than simply stop, so the thing
   arriving reads as coming forward instead of as a different page.

   Deliberately conservative. This is the one change on the page that alters
   how existing content looks rather than how it moves, so it tops out at 0.38
   and only over the last stretch of the section — enough to feel the handoff,
   not enough to make anyone think the text has been greyed out. It is also
   the first thing to remove if it reads as a bug rather than as depth.

   Placed inside the light section, not the dark one: Prioriteti sets
   overflow-hidden for its lattice, so anything reaching up out of it would be
   clipped at its own top edge. */

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";

export default function SectionDim() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  /* Nothing until the band is well up the viewport — dimming while it is
     still the thing being read would just look like the page going dark. */
  const opacity = useTransform(scrollYProgress, [0.5, 1], [0, 0.38]);

  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      style={{ opacity: reduce ? 0 : opacity }}
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] bg-gradient-to-b from-transparent to-ink"
    />
  );
}
