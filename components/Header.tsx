"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { nav, profile, hero, emblems } from "@/content/site";
import ThemeToggle from "./ThemeToggle";
import { useHeroEntrance } from "./intro/handoff";

/* The wordmark is set per-character so it can assemble itself letter by
   letter at the hand-off and lift under the cursor. Split for VISUAL reasons
   only — the Link carries the whole name as its accessible label and the
   pieces are hidden from assistive tech, so a screen reader still hears one
   name rather than eighteen letters. */
const WORDMARK = [...profile.fullName];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  /* Drops in with the rest of the hero at hand-off, rather than being already
     present the moment the intro lifts. */
  const go = useHeroEntrance();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Over the photo hero the bar is transparent with white type; once scrolled
  // it picks up the page surface and flips to body colour.
  const onDark = !scrolled;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-signal focus:px-4 focus:py-2 focus:text-white"
      >
        Preskoči na sadržaj
      </a>

      <header
        /* z-80 / menu z-70 / chat launcher z-60. The order matters: the
           menu must sit above the chat launcher (it used to be z-40 and the
           launcher poked through the overlay), and the header must sit
           above the menu so the X that closes it stays reachable. */
        className={`fixed inset-x-0 top-0 z-[80] transition-colors duration-300 ${
          scrolled
            ? "material-chrome border-b border-line bg-surface/65 backdrop-blur-[20px] backdrop-saturate-[180%]"
            : "border-b border-transparent"
        }`}
        style={{
          transform: go ? "translateY(0)" : "translateY(-110%)",
          opacity: go ? 1 : 0,
          transition:
            "transform 1200ms cubic-bezier(0.22,1,0.36,1), opacity 950ms ease, background-color 300ms, border-color 300ms",
        }}
      >
        {/* `relative` so the nav can be centred against this box rather than
            merely placed by justify-between. The shell is itself centred in
            the viewport (auto margins, symmetric padding), so its midpoint
            IS the screen's midpoint. */}
        <div className="shell relative flex h-[72px] items-center justify-between gap-6">
          <Link
            href="/"
            aria-label={profile.fullName}
            /* Set on the same left edge as the crest in the strip below, so
               the two read as one stacked block rather than two independent
               rows — same `calc(50% - 50vw)` full-bleed offset, same inset.

               `relative`/`left`, NOT a margin. The header row is
               justify-between, so shrinking the wordmark's margin box would
               hand free space to the distribution and drag the nav — and the
               theme switch — sideways with it. A relative offset moves the
               paint without touching the layout, which leaves the switch on
               the axis Mandat is measured against. */
            className={`group font-display t-wordmark shrink-0 text-[19px] leading-none transition-colors max-[359px]:text-[16px] md:text-[22px] lg:relative lg:left-[calc(50%_-_50vw_+_1cm)] lg:text-[25px] ${
              onDark ? "text-white" : "text-body"
            }`}
          >
            {/* Two nested spans per letter on purpose: the outer one is driven
                by Motion (entrance), the inner by CSS (hover). Putting both on
                one element would let Motion's inline transform overwrite the
                Tailwind translate the moment it settles. */}
            <span aria-hidden="true" className="inline-flex">
              {WORDMARK.map((ch, i) => (
                <motion.span
                  key={i}
                  className="inline-block"
                  initial={reduce ? false : { opacity: 0, y: -18 }}
                  animate={go ? { opacity: 1, y: 0 } : { opacity: 0, y: -18 }}
                  transition={{
                    duration: 0.6,
                    delay: 0.34 + i * 0.035,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <span
                    className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-[3px]"
                    style={{ transitionDelay: `${i * 22}ms` }}
                  >
                    {ch === " " ? " " : ch}
                  </span>
                </motion.span>
              ))}
            </span>
          </Link>

          {/* Taken out of the flex flow and pinned to the centre of the bar.
              In flow, justify-between only ever placed it wherever the two
              flanking blocks left room, so it drifted whenever the wordmark
              or the switch changed width — it was never actually centred.

              Removing it from the flow does NOT move the switch: with two
              items left, justify-between still parks them on the two content
              edges, which is where they already were. That matters because
              the switch is the axis "Mandat 2024–2028" is aligned to.

              The 10px offset keeps it a touch below the optical centre, which
              pulls it toward the identity strip and reads as one block.

              DELIBERATELY STILL. It briefly carried a staggered entrance and a
              continuous drift; both were rejected. The bar itself already
              slides down as one piece, so the items ride in with it — that is
              the only movement this row should have. Do not re-add per-item
              motion here.

              The links are plain now, styled exactly like the footer's
              Stranica list: hover sweeps the underline and lifts the colour,
              nothing moves.

              THE BAR: a translucent panel rather than a painted colour, so it
              takes its tint from whatever part of the hero photograph is
              behind it — warm where the sunset is, cold over the city. That
              is what makes it sit ON the image instead of over it. Squared
              off, not a pill: nothing else on this site is rounded.

              `pointer-events-none` stays on the panel and `auto` on the links,
              so the bar is visible without becoming a 700px-wide dead zone
              across the hero. scripts/check-nav-clickable.mjs guards it. */}
          <nav
            /* `lg:mt-[10px]` only while over the hero photograph — there it
               pulls the bar toward the identity strip below so the two read
               as one block. Once scrolled, the strip is gone and the bar has
               a solid surface; the offset then just looks like the nav
               sitting low. So it is dropped to true centre the moment the
               bar switches. */
            className={`pointer-events-none absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 items-center gap-5 border px-5 py-[6px] transition-[colors,margin] duration-300 lg:flex xl:gap-7 ${
              scrolled ? "lg:mt-0" : "lg:mt-[10px]"
            } ${
              onDark
                ? "material-pill border-white/15 bg-white/[0.07] backdrop-blur-[20px] backdrop-saturate-[180%]"
                : "border-line bg-transparent"
            }`}
          >
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                /* background-size must be named in the transition list or the
                   underline snaps in instead of sweeping: `.link-underline`
                   declares its own transition, and any `transition-*` utility
                   on the same element replaces it wholesale. */
                className={`link-underline pointer-events-auto inline-block text-[15px] font-medium italic transition-[color,background-size] duration-300 xl:text-[16px] ${
                  onDark
                    ? "text-white hover:text-copper-lift"
                    : "text-body hover:text-signal"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3 max-[359px]:gap-2">
            <ThemeToggle onDark={onDark} />

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-label={open ? "Zatvori meni" : "Otvori meni"}
              className={`press grid h-10 w-10 place-items-center transition-colors lg:hidden ${
                onDark ? "text-white" : "text-body"
              }`}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[70] flex flex-col bg-surface-deep pt-[72px] lg:hidden"
          >
            {/* The links and the crest, centred as ONE group in the space
                under the 72px bar. This panel is the scroller, not the
                overlay: it starts below the header, so on a short screen the
                links scroll inside it instead of sliding under the wordmark.

                Centred with auto margins (nav mt-auto, crest mb-auto), NOT
                justify-center: when the group is taller than the panel,
                justify-center pushes it past BOTH edges and the top becomes
                unreachable — that is how "Početna" ended up jammed against
                the bar and the crest cut off at the bottom. Auto margins
                collapse to zero instead and the panel simply scrolls.

                The nav→crest gap shrinks with the screen height (it was a
                fixed gap-9 + 1.5cm ≈ 93px, kept as the ceiling for tall
                phones). Bottom padding clears the home-indicator safe area. */}
            <div
              className="shell flex min-h-0 flex-1 flex-col gap-[clamp(1.5rem,6dvh,5.75rem)] overflow-y-auto overscroll-contain"
              style={{
                paddingTop: "1.25rem",
                paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))",
              }}
            >
              {/* Middle: the page links. Letter-by-letter rise, subtle —
                  "slightly animate", not a show. */}
              <nav className="mt-auto flex flex-col gap-1">
                {nav.map((item, i) => (
                  <motion.div
                    key={item.href}
                    initial={reduce ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.06 * i + 0.1, duration: 0.4 }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setOpen(false)}
                      aria-label={item.label}
                      /* Row rhythm follows the screen height so a typical
                         phone fits links + crest without scrolling; the
                         ceiling is the old py-3.5. Rows stay ≥ 50px tall. */
                      className="block border-b border-white/10 py-[clamp(0.375rem,1.4dvh,0.875rem)] font-display text-[28px] leading-[1.2] text-white"
                    >
                      <span aria-hidden="true" className="inline-flex">
                        {[...item.label].map((ch, j) => (
                          <motion.span
                            key={j}
                            className="inline-block"
                            initial={reduce ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              delay: 0.06 * i + 0.12 + j * 0.022,
                              duration: 0.45,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                          >
                            {ch === " " ? " " : ch}
                          </motion.span>
                        ))}
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </nav>

              {/* Below: Kanton Sarajevo left, Općina Stari Grad right — the
                  order of the tiers. STATIC on request (no float), set off
                  from the links by the panel's height-scaled gap (up to the
                  old 1.5cm drop), and sharper: larger render box plus explicit `sizes`
                  so next/image serves a 3x asset on a 3x phone. The Kanton
                  image is the menu variant — official shape, gold ring
                  recoloured white; the stars are charges and stay. */}
              <motion.div
                className="mb-auto flex shrink-0 items-start justify-center gap-12"
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42, duration: 0.5 }}
              >
                {[
                  { ...emblems.opcina, src: hero.grb, alt: hero.grbAlt, w: 1057, h: 1400 },
                ].map((e) => (
                  <a
                    key={e.href}
                    href={e.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${e.label} — zvanična stranica`}
                    onClick={() => setOpen(false)}
                    className="group flex w-[124px] flex-col items-center gap-2.5"
                  >
                    <Image
                      src={e.src}
                      alt={e.alt}
                      width={e.w}
                      height={e.h}
                      /* No `quality` prop: Next 15.5 throws at runtime for
                         any value not listed in images.qualities, and the
                         default is plenty for a ~90px render of a 1100px
                         source. */
                      sizes="90px"
                      className="h-[84px] w-auto drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="font-eyebrow text-center text-[9px] leading-snug tracking-[0.18em] text-white/60 transition-colors group-hover:text-white">
                      {e.label}
                    </span>
                  </a>
                ))}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
