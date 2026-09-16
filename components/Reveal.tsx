"use client";

/* Scroll-triggered reveal. One shared primitive so timing is consistent
   across the whole page rather than ad-hoc per section. */

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "header";
};

export default function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
  as = "div",
}: Props) {
  const reduce = useReducedMotion();
  const MotionTag = motion[as];

  return (
    <MotionTag
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      /* `amount: "some"` + a pixel rootMargin, deliberately not percentages.
         Percentage margins failed to fire the observer on a programmatic jump,
         which left anchor-linked sections stuck invisible when arriving from
         the nav. Pixel margins keep the delayed-entry feel and always fire. */
      viewport={{ once: true, amount: "some", margin: "0px 0px -80px 0px" }}
      transition={{
        duration: 0.75,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </MotionTag>
  );
}
