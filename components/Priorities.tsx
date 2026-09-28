"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { priorities } from "@/content/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

export default function Priorities() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // A copper index line grows down the left rail as the section is read —
  // a scroll progress indicator that doubles as the section's spine.
  const railScale = useTransform(scrollYProgress, [0.1, 0.85], [0, 1]);

  return (
    <section
      ref={ref}
      id="prioriteti"
      className="relative overflow-hidden bg-surface-deep py-20 text-white md:py-28"
    >
      {/* Ćilim-derived lattice: the geometry of a Bosnian kilim, reduced to a
          faint grid so it reads as texture rather than pattern. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(45deg, #fff 1px, transparent 1px), linear-gradient(-45deg, #fff 1px, transparent 1px)",
          backgroundSize: "34px 34px",
        }}
      />

      <div className="shell relative">
        <SectionHeading
          eyebrow="Prioriteti"
          title="Četiri stvari koje mjerim"
          intro="Vijeće odlučuje o budžetu, prostornom uređenju i komunalnim uslugama. Ovo su oblasti u kojima tražim rezultat i po kojima me možete mjeriti."
          tone="dark"
        />

        <div className="relative mt-16 grid gap-px bg-white/12 md:grid-cols-2">
          <motion.span
            aria-hidden="true"
            style={{ scaleY: reduce ? 1 : railScale, transformOrigin: "top" }}
            className="absolute -left-5 top-0 hidden h-full w-[3px] bg-copper md:block"
          />

          {priorities.map((item, i) => (
            <Reveal
              key={item.id}
              as="article"
              tier="card"
              delay={(i % 2) * 0.1}
              className="group relative bg-surface-deep p-8 transition-colors duration-300 hover:bg-white/[0.04] md:p-10"
            >
              <span className="font-display mb-6 block text-5xl leading-none text-white/15 transition-colors duration-300 group-hover:text-copper/60">
                {item.index}
              </span>

              <h3 className="font-display text-2xl leading-tight text-white md:text-[28px]">
                {item.title}
              </h3>

              <p className="mt-4 text-[17px] leading-relaxed text-white/65">
                {item.summary}
              </p>

              <ul className="mt-7 space-y-3 border-t border-white/12 pt-6">
                {item.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <Check
                      size={16}
                      className="mt-1 shrink-0 text-signal-soft"
                      aria-hidden="true"
                    />
                    <span className="text-[15px] leading-relaxed text-white/75">
                      {point}
                    </span>
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
