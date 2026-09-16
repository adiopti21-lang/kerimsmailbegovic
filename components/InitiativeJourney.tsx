"use client";

/* The right-hand half of the Inicijativa section.

   Decoration was the wrong answer for that empty column. The one question a
   citizen actually has before writing anything is "and then what happens to
   it?" — so the space earns its keep by answering that: the four stations a
   proposal passes through, drawn as the route it travels.

   HOW IT MOVES. The line no longer runs behind the circles as one rail. It is
   cut into segments that start at one circle's edge and stop at the next
   one's, and the circles fill from the bottom like sand as the run reaches
   them. So the sequence alternates: fill a station, travel to the next, fill
   that one. Nothing is ever drawn crossing a station.

   It loops, but only while on screen, and holds the finished state for two
   ticks before draining so the last station is readable rather than a
   flicker. Under reduced motion the timer never starts and everything is
   drawn full, which is the same information without the movement. */

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { FileText, MessageSquareQuote, ListChecks, Landmark } from "lucide-react";

const STEPS = [
  {
    icon: FileText,
    label: "Vaš prijedlog",
    note: "Opišete problem iz svoje ulice, zgrade ili mjesne zajednice.",
  },
  {
    icon: MessageSquareQuote,
    label: "Vijećnička inicijativa",
    note: "Prijedlog se formuliše kao formalna inicijativa.",
  },
  {
    icon: ListChecks,
    label: "Dnevni red",
    note: "Ulazi u materijal za sjednicu Općinskog vijeća.",
  },
  {
    icon: Landmark,
    label: "Vijeće se izjašnjava",
    note: "O inicijativi se raspravlja, uz obavezan odgovor Općine.",
  },
];

const DIAM = 55; // circle diameter, px — the segment maths depends on it
/* Two ticks per station (fill it, then travel onward) plus two of hold. */
const TICKS = STEPS.length * 2 + 2;
const TICK_MS = 1000;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export default function InitiativeJourney() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const id = setInterval(() => setTick((t) => (t + 1) % TICKS), TICK_MS);
    return () => clearInterval(id);
  }, [reduce, inView]);

  /* Station i fills on tick 2i+1; the segment leaving it fills on tick 2i+2. */
  const circleFill = (i: number) => (reduce ? 1 : clamp01(tick - i * 2));
  const segmentFill = (i: number) => (reduce ? 1 : clamp01(tick - i * 2 - 1));

  return (
    /* Panelled rather than left floating. Unframed, the four rows drifted in
       the middle of a very wide column and the right third of the section
       still read as empty — the thing this was built to fix. */
    <div
      ref={ref}
      data-journey
      className="relative border border-white/10 bg-white/[0.035] p-8 backdrop-blur-[1px] lg:p-10"
    >
      <p className="font-eyebrow-strong mb-7 text-copper">Put inicijative</p>

      <ol className="relative">
        {STEPS.map((step, i) => {
          const fill = circleFill(i);
          const lit = fill > 0;
          const Icon = step.icon;
          const last = i === STEPS.length - 1;

          return (
            /* Fixed row height, not a margin between rows. With `space-y` the
               gap between CIRCLES followed the text: rows whose note wrapped
               to two lines pushed the next circle further down, so the first
               hop looked longer than the rest. A fixed height makes the
               spacing a property of the row, not of the sentence in it. The
               last row needs none — nothing follows it. */
            <li
              key={step.label}
              className={`relative flex items-start gap-5 ${
                last ? "" : "min-h-[124px] sm:min-h-[112px] lg:min-h-[116px]"
              }`}
            >
              {!last && (
                /* Edge to edge: starts where this circle ends and stops where
                   the next one begins, so no line is ever drawn across a
                   station. `bottom-0` IS the next circle's top, because the
                   row's height is the circle-to-circle distance. */
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-[27px] w-px bg-white/15"
                  style={{ top: DIAM }}
                >
                  <motion.span
                    className="absolute inset-0 origin-top bg-copper"
                    initial={false}
                    animate={{ scaleY: segmentFill(i) }}
                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              )}

              <span
                className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full border transition-colors duration-500 ${
                  lit ? "border-copper text-copper" : "border-white/18 text-white/35"
                }`}
                style={{ width: DIAM, height: DIAM }}
              >
                {/* The fill. Pours in from the TOP — the direction the line
                    arrives from — and is clipped to the circle by
                    overflow-hidden. Top-down rather than bottom-up because
                    the segment above delivers into the top of the station;
                    filling from the floor read as the station filling itself
                    rather than being filled. */}
                <motion.span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-full origin-top bg-copper/25"
                  initial={false}
                  animate={{ scaleY: fill }}
                  transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                />
                <Icon size={22} strokeWidth={1.7} className="relative" />
              </span>

              <div className="pt-2.5">
                <p
                  className={`font-display text-[19px] leading-tight transition-colors duration-500 ${
                    lit ? "text-white" : "text-white/45"
                  }`}
                >
                  {step.label}
                </p>
                <p
                  className={`mt-1.5 max-w-[38ch] text-[14px] leading-relaxed transition-colors duration-500 ${
                    lit ? "text-white/65" : "text-white/30"
                  }`}
                >
                  {step.note}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
