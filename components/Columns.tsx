"use client";

/* COL — "Kolumne". Between Prioriteti and Novosti, on the same deep navy.

   Left: the BiH flag in the wind (ANIM.FLAG, components/flag). It is the
   section's permanent picture, so a new column never needs a new image.
   Right: a vertical timeline, newest first — date + title, each a link to
   its own reading page /kolumne/[slug] (COL.READ). A copper line grows down
   the rail as the list is scrolled, the same device as the Prioriteti rail.

   Phone: flag on top, timeline under it.
   prefers-reduced-motion: the rail is drawn full, the flag is a still frame.

   Text lives in content/site.ts → `columns`. */

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight } from "lucide-react";
import { columns } from "@/content/site";
import {
  columnDescription,
  formatColumnDate,
  sortedColumns,
} from "@/lib/columns";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import FlagStage from "./flag/FlagStage";

export default function Columns() {
  const listRef = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const items = sortedColumns();

  const { scrollYProgress } = useScroll({
    target: listRef,
    offset: ["start 85%", "end 55%"],
  });
  const railScale = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <section
      id="kolumne"
      /* overflow-x-clip, not overflow-hidden: hidden would make the section a
         scroll container and break the flag's lg:sticky. */
      className="relative overflow-x-clip border-t border-white/10 bg-surface-deep py-20 text-white md:py-28"
    >
      <div className="shell relative">
        <SectionHeading
          eyebrow={columns.eyebrow}
          title={columns.heading}
          intro={columns.intro}
          tone="dark"
        />
        <div aria-hidden="true" className="mt-10 h-px w-full bg-white/15" />

        <div className="mt-10 grid items-start gap-12 lg:grid-cols-12 lg:gap-14">
          <Reveal tier="card" className="lg:sticky lg:top-28 lg:col-span-7">
            <FlagStage />
          </Reveal>

          <div className="lg:col-span-5 lg:pt-6">
            {items.length === 0 ? (
              <Reveal tier="body">
                <p className="flex items-center gap-4 text-[17px] text-white/60">
                  <span aria-hidden="true" className="block h-[15px] w-[15px] shrink-0 rounded-full border-2 border-copper/60" />
                  {columns.empty}
                </p>
              </Reveal>
            ) : (
              <ol ref={listRef} className="relative">
                {/* Rail: a faint track, and the copper line that grows over it. */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 left-[7px] top-3 w-px bg-white/15"
                />
                <motion.span
                  aria-hidden="true"
                  style={{ scaleY: reduce ? 1 : railScale, transformOrigin: "top" }}
                  className="absolute bottom-3 left-[6px] top-3 w-[3px] bg-copper"
                />

                {items.map((item, i) => (
                  <Reveal
                    key={item.id}
                    as="li"
                    tier="card"
                    delay={Math.min(i, 4) * 0.08}
                    className="relative pb-12 pl-11 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 top-[3px] block h-[15px] w-[15px] rounded-full border-2 border-copper ${
                        i === 0 ? "bg-copper shadow-[0_0_0_5px_rgba(200,127,74,0.18)]" : "bg-surface-deep"
                      }`}
                    />
                    <time
                      dateTime={item.date}
                      className="font-eyebrow block leading-[21px] text-signal-soft"
                    >
                      {formatColumnDate(item.date)}
                    </time>

                    <Link
                      href={`/kolumne/${item.slug}`}
                      className="group mt-3 block outline-none"
                    >
                      <h3 className="font-display text-2xl leading-tight text-white transition-colors duration-300 group-hover:text-copper-lift group-focus-visible:text-copper-lift md:text-[28px]">
                        {item.title}
                      </h3>
                      <p className="mt-4 line-clamp-3 text-[16px] leading-relaxed text-white/60">
                        {columnDescription(item, 220)}
                      </p>
                      <span className="mt-6 inline-flex items-center gap-2 text-[14px] font-semibold text-copper-lift">
                        <span className="link-underline">{columns.readLabel}</span>
                        <ArrowRight
                          size={16}
                          aria-hidden="true"
                          className="transition-transform duration-300 group-hover:translate-x-1"
                        />
                      </span>
                    </Link>
                  </Reveal>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
