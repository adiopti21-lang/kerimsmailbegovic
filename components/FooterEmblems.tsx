"use client";

/* The two institutional crests in the desktop footer — Kanton Sarajevo and
   Općina Stari Grad, the order of his tiers — mirroring the pair at the foot
   of the phone menu. Each is a link to the institution's site.

   They drift the way the Stari Grad crest does at the top of the Hero, but
   at roughly half the travel and slower ("animiraj kao grb na vrhu HERO,
   samo nek budu više statični"): the footer is a resting place, the motion
   should be felt more than seen. The second crest runs a beat behind the
   first so the pair never bob in lockstep. */

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { hero, emblems } from "@/content/site";

/* Kanton · NiP · Općina — the party wordmark sits between the two crests,
   as it heads the phone menu. It is a wide mark, not a shield, so it has no
   caption (the mark IS the name) and is vertically centred on the crests'
   height rather than hung from their top. */
const ITEMS = [
  {
    ...emblems.kanton,
    src: "/images/grb-kanton-sarajevo-menu.png",
    alt: hero.grbKantonAlt,
    w: 1100,
    h: 1404,
    wide: false,
  },
  {
    ...emblems.party,
    src: "/images/nip-logo-dark.svg",
    alt: "Narod i Pravda",
    w: 585,
    h: 167,
    wide: true,
  },
  { ...emblems.opcina, src: hero.grb, alt: hero.grbAlt, w: 1057, h: 1400, wide: false },
];

export default function FooterEmblems() {
  const reduce = useReducedMotion();

  return (
    <div className="hidden items-start justify-center gap-9 md:flex">
      {ITEMS.map((e, i) => (
        <a
          key={e.href}
          href={e.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${e.label} — zvanična stranica`}
          className={
            e.wide
              ? "group flex h-[58px] items-center"
              : "group flex w-[104px] flex-col items-center gap-2"
          }
        >
          <motion.div
            animate={
              reduce
                ? undefined
                : {
                    y: [0, -3, 0, -1.5, 0],
                    rotate: [0, 0.9, 0, -0.6, 0],
                    scale: [1, 1.02, 1, 1.01, 1],
                  }
            }
            transition={{
              duration: 9.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 1.1,
            }}
          >
            <Image
              src={e.src}
              alt={e.alt}
              width={e.w}
              height={e.h}
              sizes={e.wide ? "150px" : "64px"}
              className={
                e.wide
                  ? "h-[38px] w-auto opacity-90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-[transform,opacity] duration-300 group-hover:scale-105 group-hover:opacity-100"
                  : "h-[58px] w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-105"
              }
            />
          </motion.div>
          {!e.wide && (
            <span className="font-eyebrow text-center text-[8px] leading-snug tracking-[0.16em] text-white/45 transition-colors group-hover:text-white/85">
              {e.label}
            </span>
          )}
        </a>
      ))}
    </div>
  );
}
