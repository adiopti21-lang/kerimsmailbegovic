"use client";

import { useEffect, useRef } from "react";

/* STAT — javlja siluetu da li se skrola.
   Dok se skrola, na `.sk-stage` stoji `data-moving`; kad skrol stane
   (`scrollend`), atribut nestaje i CSS tiho "smiri" refleksiju (sjaj preko
   vode, malo jasnija refleksija). Atribut se prebacuje direktno na DOM
   čvor: nema stanja, nema re-rendera, nema timera.
   Gdje `scrollend` ne postoji, ili je traženo manje pokreta, ne radi
   ništa — scena ostaje u mirnom stanju. */

export default function SkyStill() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const stage = ref.current?.closest<HTMLElement>(".sk-stage");
    if (!stage || !("onscrollend" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", onEnd);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", onEnd);
      stage.removeAttribute("data-moving");
    };
  }, []);

  return <span ref={ref} hidden />;
}
