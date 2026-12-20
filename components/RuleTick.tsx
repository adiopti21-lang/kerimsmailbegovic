"use client";

/* The rule that separates every major section: a hairline carrying a copper
   tick at its left edge. It was a CSS border plus a ::before, and it simply
   appeared along with whatever faded in behind it.

   It draws itself now. This is the site's own structural signature — the
   hairline grid is what the whole layout is built from — so it is the one
   thing worth animating: the page assembles itself out of the same rules it
   is made of, and no new visual element had to be invented to say so. The
   copper tick leads and the line follows out of it, left to right, which is
   the direction the eye is already travelling.

   Left origin on both, deliberately. Drawing from the centre outward would
   read as decoration; drawing from the margin reads as construction. */

import { motion, useReducedMotion } from "motion/react";
import { EASE_EXPO } from "@/lib/motion";

export default function RuleTick() {
  const reduce = useReducedMotion();

  /* Once, and a little before the rule is centred — a section separator that
     waits until you are looking straight at it has already missed its cue. */
  const viewport = { once: true, margin: "0px 0px -60px 0px" } as const;

  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 block h-[3px]"
    >
      <motion.span
        className="absolute left-0 top-0 block h-px w-full origin-left bg-line"
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={viewport}
        transition={{ duration: 0.9, ease: EASE_EXPO, delay: 0.06 }}
      />
      <motion.span
        className="absolute left-0 top-0 block h-[3px] w-14 origin-left bg-copper"
        initial={reduce ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={viewport}
        transition={{ duration: 0.45, ease: EASE_EXPO }}
      />
    </span>
  );
}
