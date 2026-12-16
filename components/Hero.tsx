"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import SarajevoBackdrop from "./SarajevoBackdrop";
import PortraitFrame from "./PortraitFrame";
import { useHeroEntrance } from "./intro/handoff";
import { hero, profile } from "@/content/site";

export default function Hero() {
  const reduce = useReducedMotion();
  const words = hero.headline.split(" ");

  /* Held until the intro hands over, so the elements arrive across the last of
     the dissolve instead of being already in place when it lifts. Without the
     intro this is true on mount and nothing changes. */
  const go = useHeroEntrance();

  /* Each piece enters from the edge it lives nearest: the bar drops from the
     top, the headline comes in from the left it is set against, the portrait
     from the right, the quick-nav up from the bottom. Anything travelling the
     "wrong" way would read as a cut, which is the whole thing being avoided. */
  const enter = (from: "top" | "bottom" | "left" | "right", delay = 0) => {
    if (reduce) return { initial: false as const, animate: { opacity: 1, x: 0, y: 0 } };
    const offset = {
      top: { y: -34, x: 0 },
      bottom: { y: 34, x: 0 },
      left: { x: -56, y: 0 },
      right: { x: 64, y: 0 },
    }[from];
    return {
      initial: { opacity: 0, ...offset },
      animate: go ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, ...offset },
      /* Unhurried to match the longer pull-back. Elements that snap in over a
         slow camera move look like they belong to a different sequence. */
      transition: { duration: 1.25, delay, ease: [0.22, 1, 0.36, 1] as const },
    };
  };

  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ink pt-[72px]">
      <SarajevoBackdrop />

      {/* Identity strip — drops from the top edge.

          Left-aligned, with Mandat pushed to the far right by `ml-auto`. It
          was briefly right-aligned as a whole; that read as a floating cluster
          detached from the headline underneath, so the crest is back on the
          left margin where it lines up with the "V" of VAŠ GLAS. */}
      <motion.div {...enter("top", 0.05)} className="relative z-10 border-b border-white/12">
        <div className="shell flex flex-wrap items-center gap-x-6 gap-y-2 py-2.5 lg:gap-x-10">
          {/* Pulled clear out of the shell to the viewport's left edge.

              `calc(50% - 50vw)` is the full-bleed trick: 50% of this flex
              container's content width minus half the viewport cancels both
              the shell's auto margin AND its padding, at every breakpoint,
              without hard-coding either. The +1cm is the inset that keeps the
              crest off the very edge of the glass — the wordmark above it
              carries the identical offset, so the two share a left edge.

              Safe for the row: Mandat carries `ml-auto`, and an auto margin
              swallows all free space — so widening the gap here cannot drag
              Mandat off its axis. */}
          <div className="flex items-center gap-4 lg:ml-[calc(50%_-_50vw_+_1cm)] lg:gap-6">
            {/* Breathes rather than sits — but with more travel than before:
                a slow drift plus a shallow tilt and a scale that lags behind
                it, so the movement reads as weight rather than as a loop. */}
            <motion.div
              className="shrink-0"
              animate={
                reduce
                  ? undefined
                  : {
                      y: [0, -7, 0, -3, 0],
                      rotate: [0, 1.8, 0, -1.2, 0],
                      scale: [1, 1.045, 1, 1.02, 1],
                    }
              }
              transition={{
                duration: 7.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <Image
                src={hero.grb}
                alt={hero.grbAlt}
                width={1057}
                height={1400}
                className="h-14 w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)] lg:h-[68px]"
              />
            </motion.div>
            <span className="font-eyebrow flex items-center gap-3 italic text-white lg:text-[13px]">
              <motion.span
                className="hidden h-px bg-copper sm:block"
                animate={reduce ? undefined : { width: [32, 46, 32] }}
                transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
                style={{ width: 32 }}
              />
              {hero.eyebrow}
            </span>
          </div>

          {/* Centred under the theme switch above it, not merely right-aligned.
              The switch is the last item in the header row, so its right edge
              IS the shell's content edge and its centre sits 20px in from it;
              the negative margin below is the offset that puts this line's
              centre on the same axis. Measured, not guessed — see
              scripts/check-mandate-axis.mjs, which fails if the two centres
              drift apart.

              Only from 1440px up. The offset overhangs the content edge by
              71px, and below ~1410px that overhang runs past the viewport and
              gets clipped by the hero's own overflow rule — at 1280 the
              measurement caught exactly that. Narrower than 1440 it stays
              plainly right-aligned, which is correct rather than a fallback:
              there is no room there to centre it under anything. */}
          <motion.span
            className="font-eyebrow mandate-glint ml-auto hidden self-center whitespace-nowrap text-[13px] font-bold tracking-[0.2em] md:block lg:mt-[4px] lg:self-start lg:text-[15px] min-[1440px]:-mr-[71px]"
            animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            Mandat 2024–2028
          </motion.span>
        </div>
      </motion.div>

      {/* Phone: pt-4, not py-12 — the headline lifted ~32px so it clears the
          mountain ridge in the backdrop instead of sitting on it (the ridge
          lands ~205px down on a 430px phone; "just above the hill"). */}
      <div className="shell relative z-10 flex flex-1 items-center pb-12 pt-4 md:py-16">
        <div className="grid w-full items-center gap-12 lg:grid-cols-[1.55fr_0.45fr]">
          <div>
            <h1 className="font-display t-mega text-[length:var(--text-mega)] leading-[0.94] text-white">
              {words.map((word, i) => (
                <span
                  key={i}
                  className="mr-[0.22em] inline-block overflow-hidden align-bottom"
                >
                  <motion.span
                    className="inline-block"
                    initial={reduce ? false : { y: "108%" }}
                    animate={go ? { y: 0 } : { y: "108%" }}
                    transition={{
                      duration: 1.15,
                      delay: 0.18 + i * 0.09,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              {...enter("left", 0.5)}
              className="mt-7 max-w-[54ch] text-lg leading-relaxed text-white/85 md:text-xl"
            >
              {hero.sub}
            </motion.p>
          </div>

          {/* Shown on every size now. It used to be lg-only, which left phones
              — most of the audience — with a hero that never showed his face.
              On a single column it sits right-aligned under the text, filling
              the empty stretch above the quick-nav rather than pushing the
              page taller. The -1.5cm lift is desktop-only: on mobile it is
              in normal flow, so a negative top margin would just collide with
              the paragraph above. */}
          <motion.div
            {...enter("right", 0.32)}
            className="ml-auto mr-2 mt-1 w-[62%] max-w-[230px] sm:max-w-[260px] lg:mr-[1.5cm] lg:mt-0 lg:w-full lg:max-w-[280px] lg:-mt-[1.5cm]"
          >
            <PortraitFrame
              src={hero.portrait}
              alt={hero.portraitAlt}
              /* Was `profile.roleShort`, which no longer exists — the field
                 was removed from content/site.ts and this was the only thing
                 reading it, so the build broke. Falls back to the canonical
                 `role`, which says the same thing unabbreviated. Set a short
                 form here if the full title is too long under the portrait. */
              caption={profile.role}
              captionShift="-1cm"
              bare
              priority
            />
          </motion.div>
        </div>
      </div>

      {/* Quick-nav — rises from the bottom edge. */}
      <motion.nav
        aria-label="Brzi pregled"
        {...enter("bottom", 0.62)}
        /* The mobile bottom padding — clearance for the floating chat
           launcher — lives HERE, on the bar, not on the grid inside it. On
           the grid it sat after the last cell but still inside the divided
           run, with no rule under it, so the third row read as half a screen
           taller than the other two. Same pixels, different owner. */
        className="material-quicknav relative z-10 border-t border-white/12 bg-ink/55 backdrop-blur-[12px] backdrop-saturate-[160%]"
      >
        <div data-chat-stop="top-only" aria-hidden="true" className="h-0" />
        {/* border-b closes the run on mobile so all four cells are bounded
            top and bottom; on md the cells sit side by side and the rule
            would just be a stray line under the hero. */}
        <div className="shell grid divide-y divide-white/12 border-b border-white/12 md:grid-cols-4 md:divide-x md:divide-y-0 md:border-b-0">
          {hero.quickNav.map((item, i) => (
            <motion.div
              key={item.href}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={go ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ duration: 0.7, delay: 0.72 + i * 0.09, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* On desktop the arrow follows the text at a fixed offset
                  instead of being pushed to the cell's right edge: pinned
                  right it sat alone in dead space, and the three arrows landed
                  at three different distances from their labels. A fixed text
                  column puts all three at the same place in every cell.
                  Mobile keeps the arrow right — the row is narrow enough that
                  a gap there would read as a mistake. */}
              <Link
                href={item.href}
                className="group flex items-center justify-between gap-4 py-5 transition-colors duration-200 hover:bg-white/[0.06] md:h-full md:gap-3 md:px-4 xl:justify-center xl:gap-6 xl:px-6"
              >
                <span className="min-w-0 xl:w-[12rem]">
                  <span className="font-display block text-lg leading-tight text-white">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-[13px] leading-snug text-white/55">
                    {item.note}
                  </span>
                </span>
                <ArrowRight
                  size={17}
                  className="shrink-0 text-copper transition-transform duration-300 group-hover:translate-x-1"
                />
              </Link>
            </motion.div>
          ))}
        </div>

        {/* MOBILE ONLY. The band under the three cells used to be empty
            clearance for the chat launcher (pb-16). "Mandat 2024–2028" is
            hidden below md because the identity strip has no room for it
            there, so it takes this slot instead: same height as before, the
            launcher still clears it, and the information is no longer lost
            on a phone. Centred in the band with the same glint as on desktop
            plus a hairline either side that breathes with it. */}
        <div className="flex h-16 items-center justify-center gap-4 px-6 md:hidden">
          <motion.span
            aria-hidden="true"
            className="h-px flex-1 max-w-[72px] bg-gradient-to-r from-transparent to-copper/60"
            animate={reduce ? undefined : { scaleX: [0.6, 1, 0.6], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "right" }}
          />
          <motion.span
            className="font-eyebrow mandate-glint whitespace-nowrap text-[13px] font-bold tracking-[0.22em]"
            animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          >
            Mandat 2024–2028
          </motion.span>
          <motion.span
            aria-hidden="true"
            className="h-px flex-1 max-w-[72px] bg-gradient-to-l from-transparent to-copper/60"
            animate={reduce ? undefined : { scaleX: [0.6, 1, 0.6], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: "left" }}
          />
        </div>
      </motion.nav>

      {hero.backdropCredit && (
        <p className="relative z-10 pb-3 pt-2 text-center text-[10px] tracking-wide text-white/35">
          {hero.backdropCredit}
        </p>
      )}
    </section>
  );
}
