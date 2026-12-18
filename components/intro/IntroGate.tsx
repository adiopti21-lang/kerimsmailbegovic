"use client";

/* Decides whether the intro plays at all, and keeps the page from flashing
   behind it while React boots.

   The no-flash trick mirrors the theme script already in layout.tsx: a
   blocking inline script paints an opaque cover before first paint, and this
   component removes it once the real intro has mounted (or immediately, if the
   intro is not playing). Without it the site is visible for a beat before the
   overlay arrives, which ruins the opening. */

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const IntroExperience = dynamic(() => import("./IntroExperience"), { ssr: false });

/* Runs before paint. Kept in sync with shouldPlay() below — if these two ever
   disagree, the cover either lingers or the page flashes. */
export const introInitScript = `
(function(){
  try {
    if (location.pathname !== '/') return;
    var p = new URLSearchParams(location.search).get('intro');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var play = p === '0' || (p !== '1' && reduce) ? false : true;
    if (!play) return;
    document.documentElement.setAttribute('data-intro','1');
    var d = document.createElement('div');
    d.id = 'intro-cover';
    d.setAttribute('aria-hidden','true');
    d.style.cssText = 'position:fixed;inset:0;z-index:199;background:#03070f';
    (document.body || document.documentElement).appendChild(d);
  } catch (e) {}
})();
`;

/* Home page only. A shared link to /kolumne/… or /hvala must open on the
   text, not on a ~9.7 s flight from orbit. */
function shouldPlay() {
  try {
    if (window.location.pathname !== "/") return false;
    const p = new URLSearchParams(location.search).get("intro");
    if (p === "1") return true;
    if (p === "0") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function dropCover() {
  document.getElementById("intro-cover")?.remove();
  document.documentElement.removeAttribute("data-intro");
}

export default function IntroGate() {
  const [playing, setPlaying] = useState(false);
  const [decided, setDecided] = useState(false);

  useEffect(() => {
    const play = shouldPlay();
    setPlaying(play);
    setDecided(true);
    if (!play) dropCover();
  }, []);

  /* Failsafe. The blocking script paints an opaque cover before React boots;
     if the intro's dynamic chunk then fails to arrive — a 404, a slow link, a
     runtime error — the cover has nothing to remove it and the visitor sits
     on a black screen indefinitely. Seen for real when a stale dev chunk
     404'd: cover present, intro never mounted.
     If the sequence has not reached its first stage in 12s, give up on it and
     show the site. */
  useEffect(() => {
    if (!playing) return;
    const bail = setTimeout(() => {
      if (!document.querySelector("[data-intro-stage]")) {
        console.warn("[intro] did not mount in time — revealing the site");
        dropCover();
        setPlaying(false);
      }
    }, 12_000);
    return () => clearTimeout(bail);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [playing]);

  if (!decided || !playing) return null;

  return (
    <IntroExperience
      onDone={() => {
        dropCover();
        setPlaying(false);
        // Land at the top of the page, not wherever the browser restored to.
        window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }}
    />
  );
}
