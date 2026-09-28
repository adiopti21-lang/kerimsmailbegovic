"use client";

/* Scroll-triggered reveal. One shared primitive so timing is consistent
   across the whole page rather than ad-hoc per section.

   Consistent is not the same as uniform, though, and for a long time this
   was uniform: every one of the ~30 reveals on the page used y: 28 / 750ms,
   so a section heading arrived with exactly the weight of the paragraph
   under it and the card grid under that. When everything is emphasised,
   nothing is. `tier` puts the hierarchy back — a heading announces and
   travels least, body copy follows it, cards are slowest and carry the
   stagger. Values live in lib/motion.ts.

   The curve stays the project's expo. This is choreography, not gesture:
   nothing interrupts a reveal, so a tween is the right tool and a spring
   would only add overshoot nobody asked for. */

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_EXPO, REVEAL, type RevealTier } from "@/lib/motion";

type Props = {
  children: ReactNode;
  delay?: number;
  /** Explicit override. Prefer `tier` — this exists for the odd one-off. */
  y?: number;
  tier?: RevealTier;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "header";
};

export default function Reveal({
  children,
  delay = 0,
  y,
  tier = "body",
  className,
  as = "div",
}: Props) {
  const reduce = useReducedMotion();
  const MotionTag = motion[as];
  const step = REVEAL[tier];
  const travel = y ?? step.y;

  return (
    <MotionTag
      className={className}
      initial={reduce ? false : { opacity: 0, y: travel }}
      whileInView={{ opacity: 1, y: 0 }}
      /* `amount: "some"` + a pixel rootMargin, deliberately not percentages.
         Percentage margins failed to fire the observer on a programmatic jump,
         which left anchor-linked sections stuck invisible when arriving from
         the nav. Pixel margins keep the delayed-entry feel and always fire. */
      viewport={{ once: true, amount: "some", margin: "0px 0px -80px 0px" }}
      transition={{
        duration: step.duration,
        delay,
        ease: EASE_EXPO,
      }}
    >
      {children}
    </MotionTag>
  );
}
