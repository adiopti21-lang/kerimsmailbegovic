/* The intro's stage machine and timings, in one place.

   Kept out of the components so the 3D scene and the DOM overlay animate to
   the SAME clock. Two timelines drifting apart is how a sequence like this
   stops feeling composed.

   Total budget after the click is ~9.7s. That is longer than the ~8s first
   agreed in PRODUCT.md, and the extra is deliberate: it all sits in the
   arrival, which was slowed twice on request because the hand-over into the
   page was the beat being judged. The crest itself is untimed. */

export type Stage = "crest" | "charging" | "bang" | "descent" | "arrival" | "done";

export const TIMING = {
  /* The crest does NOT auto-advance. It waits for a click, however long that
     takes — a countdown that starts on its own reads as the page doing
     something to you rather than you doing something to it. The Preskoči
     button is the escape hatch, not a timer. */
  chargingMs: 1800,
  bangMs: 500,
  descentMs: 3200,
  /* The arrival does three things — pull back out of Vijećnica, bring the
     page's elements in, and dissolve the overlay — and they must OVERLAP.
     A trace of the live values once showed the pull-back finishing at 6866ms
     and the dissolve only starting at 7183ms: ~320ms of a completely still
     frame between them. That pause is what read as one scene ending and
     another beginning. The length buys room for the three to run into each
     other instead of queueing.

     1900 -> 2400 fixed the still frame; 2400 -> 4200 is the slower finish
     that was asked for afterwards. The last stretch costs nothing visually:
     by then `settle` has reached 1, so the overlay's photograph is pixel-for
     -pixel the one underneath it and the remaining fade has nothing to cut
     between. Slow there is free. */
  arrivalMs: 4200,
} as const;

/** Order of play. */
export const NEXT: Record<Stage, Stage> = {
  crest: "charging",
  charging: "bang",
  bang: "descent",
  descent: "arrival",
  arrival: "done",
  done: "done",
};

export const DURATION: Record<Stage, number> = {
  /* Infinity: the tick loop never advances past the crest on its own. */
  crest: Infinity,
  charging: TIMING.chargingMs,
  bang: TIMING.bangMs,
  descent: TIMING.descentMs,
  arrival: TIMING.arrivalMs,
  done: 0,
};

/* Sarajevo, so the dive lands somewhere real rather than "vaguely Europe". */
export const SARAJEVO = { lat: 43.8563, lon: 18.4131 };

/** Lat/lon to a point on a unit sphere, matching three's sphereGeometry UVs. */
export function latLonToVec3(lat: number, lon: number, r = 1) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return [
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta),
  ] as const;
}

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInCubic = (t: number) => t * t * t;
export const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
