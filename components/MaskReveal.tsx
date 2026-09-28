"use client";

/* Type that rises into place from behind its own edge.

   The hero headline already does this (Hero.tsx — each word in an
   overflow-hidden span, translated up from 108%), and it is the most
   distinctive move on the site. It was also the only place it appeared, so
   it read as a one-off hero treatment rather than as the page's voice.

   This is that idiom extracted, and it is deliberately used sparingly: the
   four figures in Stats are the only other large numerals on the page, which
   makes them the only other place where a mask reveal is legible rather than
   fussy. Everything else keeps the plain Reveal tiers. One move repeated
   twice with intent beats the same move sprinkled everywhere. */

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { EASE_EXPO } from "@/lib/motion";

export default function MaskReveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    /* align-bottom + inline-block: without it the mask box sits on the text
       baseline and clips the descenders of anything that has them. */
    <span className={`inline-block overflow-hidden align-bottom ${className ?? ""}`}>
      <motion.span
        className="block"
        /* 108%, not 100% — a glyph's ink usually stops short of its box, so
           at exactly 100% the tallest letters are still peeking over the
           edge on the first frame. */
        initial={reduce ? false : { y: "108%" }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, margin: "0px 0px -60px 0px" }}
        transition={{ duration: 0.9, delay, ease: EASE_EXPO }}
      >
        {children}
      </motion.span>
    </span>
  );
}
