/* ============================================================
   Motion tokens — `ANIM.TOK`

   The site had one curve, cubic-bezier(0.22, 1, 0.36, 1), driving forty-odd
   animations at fixed durations. That is correct for choreography: the intro
   sequence and the scroll reveals are played *at* the viewer and nothing
   interrupts them. It is wrong for anything a finger touches, because a
   fixed-duration tween cannot be grabbed mid-flight, cannot inherit the
   speed the hand was already moving at, and cannot be re-aimed without a
   visible seam. Springs can, which is the whole reason for this file.

   Apple states spring behaviour as two numbers rather than mass/stiffness/
   damping: a damping ratio (how much it overshoots) and a response (how
   quickly it arrives, in seconds). Motion's { bounce, duration } maps onto
   that pair directly — bounce 0 is critically damped.

     damping 1.0 / response 0.4  →  { bounce: 0,   duration: 0.4 }
     damping 0.8 / response 0.3  →  { bounce: 0.2, duration: 0.3 }

   Overshoot is not decoration. It reads as correct only when the gesture
   itself carried momentum — a flick, a throw, a drag let go. A menu that
   merely faded in has no momentum to express, so it gets none.

   The tracking and --press-scale halves of this system live in
   app/globals.css. Change the two together.
   ============================================================ */

import type { Transition } from "motion/react";

/** Default for anything that moves without being thrown: opens, closes,
 *  re-flows, settles. Critically damped — arrives and stops. */
export const SPRING_UI: Transition = {
  type: "spring",
  bounce: 0,
  duration: 0.4,
};

/** Sheets and drawers. Reaches for the reader slightly faster and is allowed
 *  a little overshoot, because by the time this runs a drag has usually just
 *  ended and the surface is still carrying that speed. */
export const SPRING_SHEET: Transition = {
  type: "spring",
  bounce: 0.2,
  duration: 0.3,
};

/** Repositioning something the reader is holding or has just released —
 *  snap-back, rubber-band return. No overshoot: the finger is the authority
 *  on where it belongs, so the surface should not argue past the target. */
export const SPRING_TRACK: Transition = {
  type: "spring",
  bounce: 0,
  duration: 0.3,
};

/* ------------------------------------------------------------
   Reveal tiers

   Every reveal on the page used y: 28 / 750ms / expo, roughly thirty
   elements deep, which gave the whole site a single tempo — each section
   arriving with exactly the weight of the one before it, so nothing could
   be emphasised because everything already was.

   These three tiers put the weight back. A heading announces a section and
   travels least; body copy follows it; a card grid is the slowest and
   carries the stagger. The curve stays the project's own expo — this is
   choreography, not gesture, and a tween is the right tool.
   ------------------------------------------------------------ */

export const EASE_EXPO = [0.22, 1, 0.36, 1] as const;

export const REVEAL = {
  /** Section headings and eyebrows. Short travel, quick settle. */
  heading: { y: 18, duration: 0.5 },
  /** Body copy, list rows, single figures. */
  body: { y: 24, duration: 0.55 },
  /** Cards and grids — the slowest tier, and the one that staggers. */
  card: { y: 28, duration: 0.65 },
} as const;

export type RevealTier = keyof typeof REVEAL;

/* ------------------------------------------------------------
   Gesture physics
   ------------------------------------------------------------ */

/** iOS scroll deceleration. 0.998 is the normal feel; 0.99 is snappier and
 *  is what you want for a short, decisive throw rather than a long glide. */
export const DECELERATION = 0.998;

/**
 * Where a flick would come to rest if nothing stopped it.
 *
 * This is the exponential-decay projection UIScrollView uses, not the
 * textbook v²/(2a). The difference matters: snapping to the nearest target
 * measured from the *release point* ignores how hard the throw was, so a
 * hard flick and a lazy nudge land in the same place and the gesture stops
 * feeling like it did anything.
 *
 * @param velocity px/s (or rad/s — the maths is unit-agnostic) at release
 * @returns the distance still to travel, in the same unit
 */
export function project(velocity: number, deceleration = DECELERATION): number {
  return ((velocity / 1000) * deceleration) / (1 - deceleration);
}

/**
 * Per-frame decay matching `project()`, for hand-rolled rAF and useFrame
 * loops where there is no spring to hand the velocity to.
 *
 * @param velocity current velocity
 * @param deltaSeconds frame delta in seconds (what useFrame hands you)
 */
export function decay(
  velocity: number,
  deltaSeconds: number,
  deceleration = DECELERATION,
): number {
  return velocity * Math.pow(deceleration, deltaSeconds * 1000);
}

/**
 * Resistance past a boundary. A hard stop reads as frozen — as though the
 * page stopped listening. Continuous resistance reads as listening, but
 * with nothing further to give.
 *
 * @param overshoot how far past the bound the pointer has gone
 * @param dimension the size of the dragged surface along that axis
 * @param constant 0.55 is the iOS value
 */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant = 0.55,
): number {
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

/**
 * First-order damper rate equivalent to a critically damped spring of a
 * given response.
 *
 * The R3F loops in the intro track the pointer with
 * `x += (target - x) * min(1, delta * k)`, which is a lag filter, not a
 * spring — no velocity state, no overshoot possible. It is fine for what it
 * does, but its `k` was never derived from anything, so it drifted slow:
 * k = 3 settles in about 1.3s, which is why the crest used to feel like it
 * was following the pointer through syrup.
 *
 * Matching 95% settling times: a critically damped spring reaches 95% at
 * about 4.74/ωn where ωn = 2π/response, and a first-order filter at 3/k.
 * Setting those equal gives k ≈ 10 for response 0.4.
 */
export function damperRate(response: number): number {
  return (3 * 2 * Math.PI) / (4.74 * response);
}

/** Pointer-tracking rate for the intro crest: response 0.4s → k ≈ 9.9. */
export const DAMPER_TRACK = damperRate(0.4);
