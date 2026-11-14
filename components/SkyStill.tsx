"use client";

import { useEffect, useRef } from "react";

/* STAT — upravlja scenom siluete preko atributa na `.sk-stage`.

   1. ULAZ: na mount postavi `data-armed` (CSS tada sakrije scenu), pa kad
      je ~35% sekcije u ekranu postavi `data-inview` jednom i zauvijek —
      ulazna animacija kreće tek tada, ne pri učitavanju stranice.
      Bez JS-a nema `data-armed`, pa je scena odmah vidljiva.
   2. SMIRIVANJE: dok se skrola stoji `data-moving`; na `scrollend` nestaje
      i CSS tiho "smiri" refleksiju.
   Atributi idu direktno na DOM čvor: nema stanja, nema re-rendera. Pod
   "manje pokreta" scena je odmah vidljiva i mirna. */

export default function SkyStill() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = ref.current?.closest<HTMLElement>(".sk-stage");
    if (!stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !("IntersectionObserver" in window)) {
      stage.setAttribute("data-inview", "");
      return;
    }

    stage.setAttribute("data-armed", "");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          stage.setAttribute("data-inview", "");
          io.disconnect();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(stage);

    let moving = false;
    const onScroll = () => {
      if (moving) return;
      moving = true;
      stage.setAttribute("data-moving", "");
    };
    const onEnd = () => {
      moving = false;
      stage.removeAttribute("data-moving");
    };

    /* `window`, ne `document`: Chrome šalje `scrollend` viewporta na window
       (izmjereno), a gdje ga šalju na document, on bubbla do window. */
    const hasScrollEnd = "onscrollend" in window;
    if (hasScrollEnd) {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("scrollend", onEnd);
    }

    return () => {
      io.disconnect();
      if (hasScrollEnd) {
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("scrollend", onEnd);
      }
      stage.removeAttribute("data-moving");
    };
  }, []);

  return <span ref={ref} hidden />;
}
