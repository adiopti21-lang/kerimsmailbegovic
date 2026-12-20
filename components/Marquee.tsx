"use client";

import { useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { profile, mjesneZajednice } from "@/content/site";

/* A slow band naming all 16 mjesne zajednice of Stari Grad. The one piece of
   pure atmosphere on the page, and it earns its place by naming the actual
   neighbourhoods a resident would look for.

   It used to be a CSS keyframe loop: 46s, linear, forever, indifferent to
   everything around it. Now it is coupled to the scroll — the band speeds up
   as you read down the page, slows as you slow, and reverses when you scroll
   back up. Nothing about the content changes; what changes is that the page
   stops being a stack of independent widgets and starts behaving like one
   physical thing that the scroll is moving through.

   Coupling scroll velocity to something visible is also the one place the
   site can show velocity at all — everything else here is either static or
   plays on a timer. */

/* Percent of track travelled per second at rest. The track holds the list
   twice, so it wraps at -50%; 50/46 matches the old 46s loop exactly, which
   means the resting speed is unchanged and only the response is new. */
const BASE_PCT_PER_S = 50 / 46;

/* Modulo that works for negatives — JS `%` keeps the sign, so -55 % 50 is -5
   rather than the 45 the wrap needs. */
function wrap(min: number, max: number, v: number) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

export default function Marquee() {
  const run = [...mjesneZajednice, ...mjesneZajednice];
  const reduce = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);

  /* The raw velocity is spiky — a trackpad emits bursts and the band would
     stutter on every one. Smoothing it is the difference between "reacts to
     scrolling" and "reacts to each individual scroll event". */
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 400,
  });

  /* clamp:false on purpose — a hard flick should be allowed past the mapped
     range and genuinely throw the band, rather than hitting a ceiling that
     makes fast and very fast feel identical. */
  const velocityFactor = useTransform(smoothVelocity, [0, 1200], [0, 4], {
    clamp: false,
  });

  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    if (reduce || paused) return;

    let moveBy = direction.current * BASE_PCT_PER_S * (delta / 1000);

    /* Direction follows the scroll, not the other way round. Scrolling up
       turns the band around; letting go leaves it running whichever way it
       was last pushed, which is what keeps the reversal from feeling like a
       glitch that corrects itself. */
    const v = velocityFactor.get();
    if (v < 0) direction.current = -1;
    else if (v > 0) direction.current = 1;

    moveBy += direction.current * moveBy * Math.abs(v);
    baseX.set(baseX.get() + moveBy);
  });

  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  return (
    <section
      aria-label={`Mjesne zajednice Općine ${profile.municipality}`}
      className="overflow-hidden border-y border-line bg-surface-alt py-5"
    >
      <motion.div
        className="flex w-max items-center gap-10 whitespace-nowrap"
        style={reduce ? undefined : { x }}
        /* Hover still parks it, same as the old CSS rule — the names are
           there to be read, and a moving target is not readable. */
        onHoverStart={() => setPaused(true)}
        onHoverEnd={() => setPaused(false)}
      >
        {run.map((name, i) => (
          <span key={i} className="flex items-center gap-10">
            <span className="font-display text-xl text-body/55">{name}</span>
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-copper" />
          </span>
        ))}
      </motion.div>
    </section>
  );
}
