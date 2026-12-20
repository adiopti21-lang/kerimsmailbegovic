"use client";

/* ANIM.FLAG — the React side. Owns WHEN the flag exists; flagScene.ts owns
   what it looks like.

   - three.js is imported only when the box comes within NEAR_MARGIN of the
     viewport (IntersectionObserver), so the home page's first paint never
     pays for it.
   - It renders only while the box is on screen and the tab is visible;
     everywhere else the loop is stopped (not throttled — stopped).
   - prefers-reduced-motion: one still frame at FLAG.POSTER_T, no loop.
   - No WebGL2 (or the context is lost): the poster image stays. The poster
     is also what shows while three.js is loading, and the canvas fades in
     over it on its first frame, so the box is never empty.
   - ?flagT=<seconds> freezes the flag at that moment. Used by
     scripts/build-flag-poster.mjs to render the poster from the real shader.

   The canvas is never larger than this box — no full-screen layer is scaled
   per frame (CLAUDE.md, INTRO.DIVE trap on phones). */

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { columns } from "@/content/site";

export const FLAG_POSTER = "/images/kolumne/zastava-poster.webp";
const NEAR_MARGIN = "600px 0px";

type State = "poster" | "loading" | "live";

export default function FlagStage({
  className = "",
  sizes = "(min-width: 1024px) 58vw, 100vw",
}: {
  className?: string;
  sizes?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    const el = box.current;
    const target = mount.current;
    if (!el || !target) return;

    let disposed = false;
    let visible = false;
    let handle: import("./flagScene").FlagHandle | null = null;

    const raw = new URLSearchParams(window.location.search).get("flagT");
    const parsed = raw === null ? NaN : Number(raw);
    const freezeAt = Number.isFinite(parsed) ? parsed : null;
    const still = !!reduce || freezeAt !== null;

    const sync = () => {
      if (!handle || still) return;
      if (visible && !document.hidden) handle.start();
      else handle.stop();
    };

    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        import("./flagScene")
          .then((mod) => {
            if (disposed) return;
            handle = mod.createFlag(target, {
              onFirstFrame: () => {
                if (!disposed) setState("live");
              },
              onLost: () => {
                if (!disposed) setState("poster");
              },
              preserve: freezeAt !== null,
            });
            if (!handle) {
              setState("poster");
              return;
            }
            if (still) handle.renderAt(freezeAt ?? mod.FLAG.POSTER_T);
            sync();
          })
          .catch(() => {
            if (!disposed) setState("poster");
          });
      },
      { rootMargin: NEAR_MARGIN },
    );

    const seen = new IntersectionObserver(
      (entries) => {
        visible = entries.some((e) => e.isIntersecting);
        sync();
      },
      { rootMargin: "80px 0px" },
    );

    near.observe(el);
    seen.observe(el);
    document.addEventListener("visibilitychange", sync);

    return () => {
      disposed = true;
      near.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", sync);
      handle?.dispose();
      handle = null;
    };
  }, [reduce]);

  return (
    <div
      ref={box}
      role="img"
      aria-label={columns.flagLabel}
      data-flag-state={state}
      className={`relative isolate aspect-[4/3] w-full ${className}`}
    >
      {/* Soft glow behind the cloth. Static CSS, so it costs nothing per
          frame. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-8%] -z-10"
        style={{
          background:
            "radial-gradient(55% 50% at 52% 42%, rgba(111,154,255,0.22), rgba(111,154,255,0) 70%), radial-gradient(40% 35% at 78% 62%, rgba(200,127,74,0.14), rgba(200,127,74,0) 70%)",
        }}
      />

      <Image
        src={FLAG_POSTER}
        alt=""
        aria-hidden="true"
        fill
        sizes={sizes}
        className={`object-contain transition-opacity duration-700 ${
          state === "live" ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* flagScene appends its canvas here. No React children on purpose. */}
      <div ref={mount} className="absolute inset-0" />
    </div>
  );
}
