"use client";

/* The hand-off contract between the intro and the hero.

   THE PROBLEM THIS SOLVES: the hero mounts underneath the intro overlay and
   runs its entrance immediately. By the time the overlay dissolves, every
   element has already arrived — so the reveal reads as "a new screen appeared"
   rather than as the same shot continuing.

   So the hero holds its entrance until the intro says go, and the intro says
   go BEFORE it has finished fading. The elements slide in over the last of the
   dissolve, across a frame that never changes. No cut, no empty beat.

   When no intro plays, `shouldHold()` is false and everything animates on
   mount exactly as before. */

import { useEffect, useState } from "react";
import { INTRO_SESSION_KEY } from "./IntroExperience";

export const HANDOFF_EVENT = "intro-handoff";

/** Mirrors IntroGate.shouldPlay(). If these disagree the hero either holds
    forever or animates behind the overlay — the bug this file exists to fix. */
export function shouldHold() {
  if (typeof window === "undefined") return false;
  try {
    const p = new URLSearchParams(location.search).get("intro");
    if (p === "1") return true;
    if (p === "0") return false;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return sessionStorage.getItem(INTRO_SESSION_KEY) !== "1";
  } catch {
    return false;
  }
}

export function fireHandoff() {
  window.dispatchEvent(new CustomEvent(HANDOFF_EVENT));
}

/**
 * True once the hero is allowed to animate in.
 * Immediately true when there is no intro; otherwise waits for the hand-off.
 */
export function useHeroEntrance() {
  const [go, setGo] = useState(false);

  useEffect(() => {
    if (!shouldHold()) {
      setGo(true);
      return;
    }
    const on = () => setGo(true);
    window.addEventListener(HANDOFF_EVENT, on);

    /* Safety net. If the intro errors out or is torn down without firing,
       the hero must not be left invisible forever. */
    const bail = setTimeout(() => setGo(true), 20_000);

    return () => {
      window.removeEventListener(HANDOFF_EVENT, on);
      clearTimeout(bail);
    };
  }, []);

  return go;
}
