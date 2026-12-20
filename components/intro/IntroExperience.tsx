"use client";

/* ============================================================================
   Intro orchestrator: owns the clock, the DOM overlay, and the hand-off.

   The 3D scene and the satellite dive both read `stage` and `progress` from
   here, so nothing can drift out of sync.

   Rules from PRODUCT.md:
     · once per session — a resident reporting a broken staircase never watches
       it twice
     · always skippable
     · skipped entirely under prefers-reduced-motion
     · lighter render on mobile
     · the crest waits for a click; nothing starts on its own
   ========================================================================== */

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  DURATION,
  NEXT,
  TIMING,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  type Stage,
} from "./stages";
import SatelliteDive, { preloadZoomStack } from "./SatelliteDive";
import SpaceBackdrop from "./SpaceBackdrop";
import SarajevoBackdrop from "../SarajevoBackdrop";
import { fireHandoff } from "./handoff";
import { hero } from "@/content/site";
import { project } from "@/lib/motion";

const IntroScene = dynamic(() => import("./IntroScene"), { ssr: false });

type Props = { onDone: () => void };

export default function IntroExperience({ onDone }: Props) {
  const [stage, setStage] = useState<Stage>("crest");
  const [progress, setProgress] = useState(0);
  /* Starts left, not centred. The crest maps pointer.x across a half-turn —
     Stari Grad at the left, Kanton Sarajevo at the right — so a centred
     default would rest the shield edge-on and show neither. */
  const [pointer, setPointer] = useState({ x: -0.75, y: 0 });
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  const [touch, setTouch] = useState(false);
  /* True from the instant a throw is released until the next touch. The
     crest follows the pointer tightly while it is held and coasts slowly
     once it is let go — one flag, two follow rates (see CrestDiamond). */
  const [gliding, setGliding] = useState(false);

  const stageRef = useRef<Stage>("crest");
  const startedAt = useRef<number>(performance.now());
  const rafRef = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    const small = window.matchMedia("(max-width: 820px)").matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    setLight(small || cores <= 4);
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  }, [onDone]);

  const advance = useCallback(
    (to: Stage) => {
      stageRef.current = to;
      startedAt.current = performance.now();
      setStage(to);
      setProgress(0);
      if (to === "done") finish();
    },
    [finish]
  );

  /* Release the hero's entrance partway through the arrival, not at the end.
     Fired just before the overlay begins to dissolve, so the page's elements
     slide in ACROSS the fade rather than after it — which is what stops the
     hand-off reading as a new screen.

     On a TIMER, not on `progress`. Watching progress meant the release waited
     for a React commit, and during the arrival the scene is still rendering:
     a trace on software WebGL showed frames ~300ms apart there, which pushed
     the release a full second late and bunched the whole entrance into the
     tail of the fade. The timer fires on wall-clock regardless of how slow
     the frames are, which is exactly the guarantee this beat needs. */
  const handedOff = useRef(false);
  useEffect(() => {
    if (stage !== "arrival" || handedOff.current) return;
    handedOff.current = true;
    const t = setTimeout(fireHandoff, TIMING.arrivalMs * 0.26);
    return () => clearTimeout(t);
  }, [stage]);

  useEffect(() => {
    const tick = () => {
      const s = stageRef.current;
      if (s !== "done") {
        const dur = DURATION[s];
        // crest has Infinity duration: it never advances without a click.
        if (Number.isFinite(dur)) {
          const p = clamp01((performance.now() - startedAt.current) / dur);
          setProgress(p);
          if (p >= 1) advance(NEXT[s]);
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [advance]);

  /* Pointer → crest. On a mouse, position is enough. On a finger it is not:
     a thumb covers maybe a third of the screen width, so mapping position
     across the full half-turn left the crest barely turning. Touch moves are
     therefore RELATIVE — each drag adds its delta, scaled up ~2.2x, to the
     last value — so a short swipe turns the crest right round. The pointer
     is clamped to ±1 either way, and `pointerdown` (not `touchstart`) so the
     same listener covers pen and touch.

     Passive listeners: nothing here calls preventDefault, so the page can
     scroll underneath if it ever needs to. */
  useEffect(() => {
    let last: { x: number; y: number } | null = null;
    /* Short history rather than a single last-delta. One frame's delta is
       noisy — a finger that has already begun lifting reports a near-zero
       move on its final event, and a throw would register as a stop. Four
       samples over ~60ms is enough to read intent and short enough not to
       average a direction change away. */
    let history: { x: number; t: number }[] = [];
    const clamp = (n: number) => Math.max(-1, Math.min(1, n));

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        setTouch(true);
        setGliding(false);
        last = { x: e.clientX, y: e.clientY };
        history = [{ x: e.clientX, t: e.timeStamp }];
      }
    };

    /* Release is where a gesture usually dies on the web: the finger lifts,
       the transform stops on the exact pixel it was on, and every bit of
       speed the hand had is thrown away. Here the release speed instead
       chooses a new target — the point the crest would coast to if nothing
       stopped it — and the existing damper carries it there, at a slower
       rate so it reads as a glide rather than a snap. */
    const onUp = () => {
      const from = history[0];
      const to = history[history.length - 1];
      last = null;
      if (!from || !to) return;
      const dt = to.t - from.t;
      history = [];
      // Too slow to be a throw, or the samples are stale: treat it as a stop.
      if (dt < 8 || dt > 180) return;
      // px/ms → pointer-units/s, through the same ×3 amplification the drag uses.
      const vx = ((to.x - from.x) / dt) * 1000 * (2 / window.innerWidth) * 3;
      if (Math.abs(vx) < 0.35) return;
      // 0.99 rather than 0.998: the crest is a held object being spun, not a
      // scroll view — it should coast a beat, not drift for a second and a half.
      const throwTo = project(vx, 0.99);
      setGliding(true);
      setPointer((p) => ({ ...p, x: clamp(p.x + throwTo) }));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        setPointer({
          x: (e.clientX / window.innerWidth) * 2 - 1,
          y: (e.clientY / window.innerHeight) * 2 - 1,
        });
        return;
      }
      if (!last) return;
      // ×3: a thumb-width swipe (~a quarter of the screen) now turns the
      // crest about a half-turn. 2.2 still needed two swipes to see the back.
      const dx = ((e.clientX - last.x) / window.innerWidth) * 2 * 3;
      const dy = ((e.clientY - last.y) / window.innerHeight) * 2 * 3;
      last = { x: e.clientX, y: e.clientY };
      history.push({ x: e.clientX, t: e.timeStamp });
      if (history.length > 4) history.shift();
      setPointer((p) => ({ x: clamp(p.x + dx), y: clamp(p.y + dy) }));
    };

    /* Cancel is not a release. The browser takes the pointer away mid-gesture
       (a scroll won, the pen left the digitiser) and the user never let go of
       anything — throwing the crest on that would be the page inventing an
       intent nobody had. It only clears the tracking state. */
    const onCancel = () => {
      last = null;
      history = [];
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finish]);

  // Start fetching + decoding the satellite frames as soon as the intro mounts
  // (the crest can wait for a click indefinitely) — on a phone the decode is
  // the slow part, and the loader alone is not always enough time for it.
  useEffect(() => {
    preloadZoomStack();
  }, []);

  const launch = useCallback(() => {
    if (stageRef.current !== "crest") return;
    // Pull the satellite frames now, during the loader, so the dive does not
    // stutter on its first cross-fade.
    preloadZoomStack();
    advance("charging");
  }, [advance]);

  /* ------------------------------------------------------------- overlay */

  const pct = stage === "charging" ? Math.round(progress * 100) : 0;
  const R = 46;
  const C = 2 * Math.PI * R;

  /* Burst: a white-hot core and a copper shockwave. The earlier version put a
     blue ring in the middle of the flash, which fought the copper accent and
     made the explosion read as a UI element rather than as light. */
  const bangT = stage === "bang" ? progress : stage === "descent" && progress < 0.12 ? 1 : -1;
  const coreFlash =
    stage === "bang" ? Math.max(0, 1 - Math.abs(progress - 0.18) * 3.4) :
    stage === "descent" && progress < 0.1 ? 1 - progress / 0.1 :
    0;
  const shock = stage === "bang" ? progress : -1;

  const diveT =
    stage === "descent" ? progress :
    stage === "arrival" ? 1 :
    0;

  /* The handover. The site underneath already shows this exact photograph, so
     the last act is to match its framing and then dissolve — a cut is
     invisible when both sides are the same image in the same place.
     Settle first (0 → 0.55), hold, then fade the overlay (0.62 → 1). */
  /* The three motions overlap deliberately.

     settle   0 ......... 0.82   the pull-back out of Vijećnica
     handoff        0.26         elements begin sliding in
     dissolve    0.34 ...... 1   the overlay fades

     The dissolve starts while the photograph is still moving. That is the
     whole point: a cross-fade between a moving layer and the settled one
     underneath reads as motion, whereas fading only after the movement has
     stopped reads as a cut. Nothing is ever frozen on screen.

     The dissolve owns two thirds of the arrival because it is the beat that
     was asked to be slower — the actual moment of handover. At 4200ms that is
     ~2.8s of fade, with the photograph still easing under it for most of it. */
  const settle = stage === "arrival" ? easeOutCubic(clamp01(progress / 0.82)) : 0;
  const overlayFade =
    stage === "arrival" ? 1 - easeInOutCubic(clamp01((progress - 0.34) / 0.66)) : 1;

  return (
    <div
      className="fixed inset-0 z-[200] overflow-hidden"
      role="dialog"
      aria-label="Uvodna animacija"
      data-intro-stage={stage}
      style={{
        opacity: overlayFade,
        backgroundColor: stage === "arrival" ? "transparent" : "#03070f",
      }}
    >
      {/* Behind the transparent canvas: nebula depth and the lit planet edge.
          Fades out once the dive starts, since the satellite imagery becomes
          the world at that point. */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{ opacity: stage === "descent" || stage === "arrival" ? 0 : 1 }}
      >
        <SpaceBackdrop
          intensity={stage === "charging" ? progress * 0.9 : stage === "bang" ? 1 : 0}
          parallax={pointer}
        />
      </div>

      <IntroScene
        stage={stage}
        progress={progress}
        pointer={pointer}
        light={light}
        touch={touch}
        gliding={gliding}
        onReady={() => setReady(true)}
      />

      <SatelliteDive t={diveT} visible={stage === "descent" || stage === "arrival"} />

      {/* Final metres, anchored ON Vijećnica.

          The satellite dive ends looking straight down at the building, dead
          centre. The hero photograph shows the same building from the hillside.
          Cutting between them was the "obvious end of one, start of another"
          problem: two different viewpoints swapped in one frame.

          So the photograph enters ALREADY zoomed into Vijećnica, positioned so
          the building sits exactly where the satellite left it — screen centre
          — and then pulls back to the site's own framing. The camera never
          cuts; it climbs out of the building it just fell onto.

          VIJECNICA_ON_SCREEN is where the building lands once the photo is at
          rest with the hero's own `object-position: 50% 18%`. */}
      {(() => {
        const VX = 55; // % across — where Vijećnica lands once settled
        const VY = 74; // % down
        const k = 1 - settle; // 1 the instant it appears, 0 when settled
        return (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              opacity: stage === "arrival" ? Math.min(1, progress * 3.4) : 0,
              transformOrigin: `${VX}% ${VY}%`,
              transform:
                `translate(${(50 - VX) * k}%, ${(50 - VY) * k}%) ` +
                `scale(${1 + 2.6 * k})`,
            }}
          >
            {/* The SITE's own backdrop component, frozen. Not a copy of the
                photograph: an inset-0 background-image had different geometry
                and none of the scrims, so the picture visibly changed the
                instant the overlay dissolved. Rendering the same component
                means the two sides of the hand-off are identical by
                construction. */}
            <SarajevoBackdrop frozen />
          </div>
        );
      })()}

      {/* Copper shockwave ring. */}
      {shock >= 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2"
          style={{
            width: "40vmax",
            height: "40vmax",
            marginLeft: "-20vmax",
            marginTop: "-20vmax",
            borderRadius: "50%",
            border: `${Math.max(1, 14 * (1 - shock))}px solid rgba(224,160,113,${0.9 * (1 - shock)})`,
            transform: `scale(${0.05 + shock * 3.4})`,
            boxShadow: `0 0 ${60 * (1 - shock)}px rgba(224,160,113,${0.6 * (1 - shock)})`,
          }}
        />
      )}

      {/* White-hot core. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, #ffffff 0%, #ffe4c4 26%, rgba(200,127,74,0.55) 52%, transparent 74%)",
          opacity: coreFlash,
        }}
      />

      {/* Crest affordance — the only thing that starts the sequence.

          Three-part stack, centred on the crest which sits at scene y=0 —
          i.e. the viewport's vertical centre: the NAME above, the shield, the
          two tiers of government below. All of it is one button so a tap
          anywhere on the stack launches.

          Landscape: the crest (SIZE 0.72) spans roughly the middle 38vh, so
          the name sits 11vh from the top and the tiers 11vh from the bottom —
          mirrored about the centre, ~12vh of clear air above and below the
          shield. Widened on request: at 16vh the text nearly touched it.

          Portrait: the crest is capped by WIDTH (see CrestDiamond) and comes
          out shorter, so the text sits further in — 19vh / 17vh — and still
          has ~10vh of air. `portrait:` is Tailwind's orientation variant. */}
      {stage === "crest" && (
        <button
          type="button"
          onClick={launch}
          data-intro-launch
          className="group absolute inset-0 z-20 cursor-pointer focus:outline-none"
          aria-label="Pokrenite uvod"
        >
          {/* Above. Large, bold, italic, with the same slow copper glint as
              HERO.MDT so the intro and the page share a voice.

              ONE span, no per-letter children. The first cut split the name
              into animated letter spans inside the glint element, and on a
              real desktop GPU the name did not render at all — only in the
              software-rendered screenshots. `background-clip: text` paints
              the gradient through the element's OWN text; children that
              carry a transform animation are composited as separate layers,
              fall outside that clip, and with `color: transparent` inherited
              they are simply invisible. The entrance now lives on the parent
              wrapper (opacity + rise), which is a transformed ANCESTOR of the
              glint — that direction is safe. */}
          <span
            data-intro-name
            className="absolute inset-x-0 top-[11vh] flex justify-center px-4 portrait:top-[19vh]"
            style={{
              opacity: ready ? 1 : 0,
              transform: ready ? "translateY(0)" : "translateY(16px)",
              transition: "opacity 700ms ease 200ms, transform 900ms cubic-bezier(0.22,1,0.36,1) 200ms",
            }}
          >
            <span className="font-display mandate-glint whitespace-nowrap text-[clamp(24px,5.6vmin,48px)] font-bold italic tracking-tight">
              {hero.introName}
            </span>
          </span>

          {/* Below: the two tiers, then the hint. */}
          <span
            data-intro-tiers
            /* 2cm lower than the mirror position (11vh / 17vh) on request; the
               max() keeps it on-screen on very short landscape windows. */
            className="absolute inset-x-0 bottom-[max(8px,calc(11vh_-_2cm))] flex flex-col items-center gap-3 px-4 portrait:bottom-[max(8px,calc(17vh_-_2cm))]"
            style={{ opacity: ready ? 1 : 0, transition: "opacity 600ms ease 450ms" }}
          >
            {/* Lifted toward the crest on request (mb ≈ 8vh): the tiers
                line reads as the crest's caption, "Kliknite grb" stays where
                it was as the call to action at the foot. */}
            <span className="font-eyebrow mb-[8vh] text-center text-[clamp(10px,1.7vmin,13px)] italic tracking-[0.22em] text-white/80">
              {hero.introTiers}
            </span>
            {/* The hit area is the whole viewport, so it cannot scale itself —
                that would move the entire overlay. It carries `group` and the
                visible call to action answers the press instead. This is the
                first interaction anyone has with the site, and until now it
                had no pressed state at all: you clicked the crest and nothing
                acknowledged it until the loader appeared. */}
            <span className="font-display text-[15px] tracking-tight text-white/90 transition-transform duration-100 ease-out group-active:scale-[0.97]">
              <span className="inline-block animate-pulse">Kliknite grb</span>
            </span>
          </span>
        </button>
      )}

      {/* Loader. Replaces the flat ring-and-percentage.

          What it is now: a copper arc that fills around a faint track, a
          second, thinner arc counter-rotating inside it, a soft pulse of
          light behind the whole thing that swells with progress, and the
          number in the middle with a tick-marked rim. Same information, but
          it reads as an instrument charging rather than a progress bar.

          BELOW the crest, not on it. A first pass centred the ring on the
          shield so it would "frame the thing being charged"; in practice the
          number and the tick rim sat on top of the coat of arms and neither
          could be read. The earlier loader had learned the same lesson. */}
      {stage === "charging" && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[5vh] flex justify-center">
          <div className="relative grid place-items-center" style={{ width: 152, height: 152 }}>
            {/* Glow that grows with progress. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(224,160,113,0.55) 0%, rgba(224,160,113,0.18) 38%, transparent 70%)",
                opacity: 0.25 + progress * 0.75,
                transform: `scale(${1 + progress * 0.9})`,
                filter: "blur(6px)",
              }}
            />
            <svg width="100%" height="100%" viewBox="0 0 176 176" className="absolute inset-0">
              {/* Tick rim — 60 marks, lit up to progress. */}
              {Array.from({ length: 60 }, (_, i) => {
                const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
                const lit = i / 60 <= progress;
                const r1 = 80;
                const r2 = i % 5 === 0 ? 72 : 75;
                return (
                  <line
                    key={i}
                    x1={88 + Math.cos(a) * r1}
                    y1={88 + Math.sin(a) * r1}
                    x2={88 + Math.cos(a) * r2}
                    y2={88 + Math.sin(a) * r2}
                    stroke={lit ? "#e0a071" : "rgba(255,255,255,0.14)"}
                    strokeWidth={i % 5 === 0 ? 1.6 : 1}
                    strokeLinecap="round"
                  />
                );
              })}
              {/* Main arc. */}
              <g className="-rotate-90" style={{ transformOrigin: "88px 88px" }}>
                <circle cx="88" cy="88" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
                <circle
                  cx="88" cy="88" r={R}
                  fill="none" stroke="#e0a071" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - progress)}
                  style={{ filter: "drop-shadow(0 0 6px rgba(224,160,113,0.7))" }}
                />
              </g>
              {/* Inner counter-rotating arc: thinner, faster, the other way. */}
              <g style={{ transformOrigin: "88px 88px", transform: `rotate(${-progress * 520}deg)` }}>
                <circle
                  cx="88" cy="88" r={R - 12}
                  fill="none" stroke="rgba(224,160,113,0.55)" strokeWidth="1.2"
                  strokeDasharray={`${(R - 12) * 1.1} ${(R - 12) * 5.2}`}
                  strokeLinecap="round"
                />
              </g>
            </svg>
            <div className="relative flex flex-col items-center">
              <span className="font-display text-[26px] leading-none tabular-nums text-white">
                {pct}
                <span className="text-[14px] text-white/70">%</span>
              </span>
              <span className="font-eyebrow mt-1.5 text-[9px] tracking-[0.24em] text-white/55">
                {progress < 0.5 ? "Punjenje" : progress < 0.9 ? "Spremno" : "Lansiranje"}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Where the fall is heading. */}
      {(stage === "descent" || stage === "arrival") && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[11vh] text-center">
          <span
            className="font-eyebrow text-white/75"
            style={{
              textShadow: "0 1px 6px rgba(0,0,0,0.8)",
              opacity: stage === "descent" ? Math.min(1, progress * 2.6) : 1 - progress,
            }}
          >
            {stage === "arrival" || progress > 0.78
              ? "Vijećnica · Stari Grad"
              : progress > 0.45
                ? "Sarajevo"
                : progress > 0.2
                  ? "Bosna i Hercegovina"
                  : "Evropa"}
          </span>
        </div>
      )}

      {/* The visible Preskoči button is gone on request. Escape still exits
          (wired above) and the intro still plays once per session, so no one
          is ever trapped in it — the escape hatch is just no longer a
          rectangle in the corner. Kept in the DOM only for assistive tech:
          a keyboard or screen-reader user needs a focusable way out that is
          not a hidden key binding. */}
      <button
        type="button"
        onClick={finish}
        className="sr-only focus:not-sr-only focus:absolute focus:right-5 focus:top-5 focus:z-30 focus:border focus:border-white/60 focus:bg-black/60 focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-white"
      >
        Preskoči uvod
      </button>
    </div>
  );
}
