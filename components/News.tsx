"use client";

/* NEWS — "Novosti". A wheel of recent work turning right-to-left.

   Sits between Biografija and Prioriteti, on the same deep navy as
   Prioriteti, so the ANIM.DIM handoff (light section receding into dark)
   still lands on a dark section.

   What makes it move (ANIM.NEWS):
     - The band is a 3D wheel: the card in the middle faces the reader at
       full size; cards either side turn away (rotateY), shrink, sink back in
       z and fall under a dark veil. Only the middle card shows its excerpt
       and the copper rule under it. Every value is a function of ONE number
       per card — its distance from the centre, in cards — so the whole wheel
       stays coherent at any speed and in any direction.
     - At rest it turns slowly, forever. Three copies of the list sit side by
       side and the offset wraps inside the middle copy, so there is never an
       empty edge and never a visible jump.
     - No entrance move. On mount the first card is centred (measure(), in a
       layout effect, before the first paint) and the drift starts on the very
       next frame — whether or not the section is on screen. There used to be
       a sweep in from the right on first view (raw parked 3.5 cards away and
       sprung home over 1.7 s, then RESUME_MS of stillness): that was the
       sudden jump, the fast catch-up and the long wait. Arriving by the nav
       link or by scrolling now finds the same wheel at the same speed.
     - Mouse over it, finger on it or keyboard focus inside it → it stops; it
       picks up RESUME_MS after the last touch. It only ever moves `raw` —
       nothing here scrolls the page.
     - Drag / swipe carries it; on release it is thrown with the hand's
       velocity (lib/motion `project`, the short 0.99 deceleration) and lands
       with a card centred. A click on a side card centres it instead of
       opening it.
     - Inside each card the cover drifts against the card's travel (parallax)
       and is slightly zoomed off-centre, settling to 1:1 in the middle.
     - prefers-reduced-motion: none of the above; a plain horizontal scroller
       with snap, all cards flat, the arrows scroll it.

   Text lives in content/site.ts → `news`. Covers are held to a sharpness
   and size rule: scripts/check-news-images.mjs, run before every build. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  FocusEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  Ref,
  RefObject,
} from "react";
import Image from "next/image";
import {
  animate,
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { news, type NewsItem } from "@/content/site";
import { EASE_EXPO, SPRING_UI, project } from "@/lib/motion";

/** Resting turn of the wheel, px per second. */
const DRIFT_PX_PER_S = 38;
/** Quiet time after any interaction before the wheel turns again. */
const RESUME_MS = 3200;
/** Gap between cards, px — must match the track's `gap-6`. */
const GAP = 24;

/* The wheel's shape. `d` is a card's distance from the centre, in cards. */
const TILT_DEG = 16; // rotateY per card of distance
const TILT_MAX = 42;
const SHRINK = 0.08; // scale lost per card of distance
const SINK_PX = 70; // pushed back in z per card of distance
const PULL_PX = 26; // drawn toward the centre per card, closes the gaps scale opens
const VEIL = 0.34; // dark veil gained per card of distance
const PARALLAX_PX = 30; // cover slides against the card's travel
const PERSPECTIVE = 1100;

/* lib/motion SPRING_UI (damping 1.0 / response 0.4), unpacked because
   animate() on a MotionValue takes the plain options, not a Transition. */
const SPRING_UI_BOUNCE = (SPRING_UI as { bounce?: number }).bounce ?? 0;
const SPRING_UI_DURATION = (SPRING_UI as { duration?: number }).duration ?? 0.4;

/** Modulo that keeps negatives in range (JS `%` keeps the sign). */
function wrap(min: number, max: number, v: number) {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
}

function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}. ${m}. ${y}.`;
}

type Geometry = {
  /** card width + gap */
  step: number;
  /** one full copy of the list */
  setW: number;
  /** left offset that puts a card's centre on the band's centre */
  offset: number;
};

export default function News() {
  const items = news.items;
  const n = items.length;
  const reduce = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const firstCardRef = useRef<HTMLAnchorElement>(null);

  const geo = useRef<Geometry>({ step: 400, setW: 400 * n, offset: 0 });
  const [ready, setReady] = useState(false);

  /* Unbounded position; the rendered x is wrapped from it. */
  const raw = useMotionValue(0);
  const x = useTransform(raw, (v) => {
    const g = geo.current;
    return wrap(-2 * g.setW, -g.setW, v) + g.offset;
  });

  /* Interaction state lives in refs — the rAF loop reads them every frame and
     none of them should cost a re-render. */
  const hovering = useRef(false);
  const holding = useRef(false);
  const focusInside = useRef(false);
  const dragged = useRef(false);
  const resumeAt = useRef(0);
  const anim = useRef<AnimationPlaybackControls | null>(null);

  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  /* ---------------------------------------------------------- geometry */
  const measure = useCallback(() => {
    const vp = viewportRef.current;
    const card = firstCardRef.current;
    if (!vp || !card) return;
    const cardW = card.offsetWidth;
    const step = cardW + GAP;
    const prev = geo.current;
    // Keep the same card in the middle when the width changes.
    const idx = (-wrap(-2 * prev.setW, -prev.setW, raw.get()) - prev.setW) / prev.step;
    geo.current = { step, setW: step * n, offset: vp.offsetWidth / 2 - cardW / 2 };
    raw.set(-geo.current.setW - idx * step);
    setReady(true);
  }, [n, raw]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (firstCardRef.current) ro.observe(firstCardRef.current);
    return () => ro.disconnect();
  }, [measure, reduce]);

  /* ------------------------------------------------------- active card */
  useMotionValueEvent(raw, "change", (v) => {
    const g = geo.current;
    const i = mod(Math.round((-wrap(-2 * g.setW, -g.setW, v) - g.setW) / g.step), n);
    if (i !== activeRef.current) {
      activeRef.current = i;
      setActive(i);
    }
  });

  const hold = () => {
    resumeAt.current = performance.now() + RESUME_MS;
  };

  /* Spring to an absolute raw value, optionally carrying the hand's speed. */
  const glide = useCallback(
    (target: number, velocity = 0) => {
      anim.current?.stop();
      /* SPRING_UI for arrows and ticks; a throw gets a little more room and
         a touch of overshoot, because the hand already gave it momentum. */
      const controls = animate(raw, target, {
        type: "spring",
        bounce: velocity ? 0.14 : SPRING_UI_BOUNCE,
        duration: velocity ? 0.7 : SPRING_UI_DURATION + 0.15,
        velocity,
      });
      anim.current = controls;
      controls.then(() => {
        if (anim.current !== controls) return;
        anim.current = null;
        const g = geo.current;
        raw.set(wrap(-2 * g.setW, -g.setW, raw.get()));
        hold();
      });
    },
    [raw],
  );

  /** Card i of the middle copy, centred, from wherever we are now. */
  const goTo = useCallback(
    (i: number) => {
      const g = geo.current;
      const t = -g.setW - mod(i, n) * g.step;
      const cur = raw.get();
      glide(t + Math.round((cur - t) / g.setW) * g.setW);
    },
    [glide, n, raw],
  );

  /* ------------------------------------------------------------- drift */
  /* Runs from the first frame after measure(), not from first view: the
     wheel is already turning, at the same speed, wherever the reader comes
     from. A hidden tab gets no frames, and the clamp below keeps the return
     from leaping.
     Elapsed time comes from the frame timestamp, not from Motion's `delta`:
     Motion caps `delta` at 40 ms, so on any slower frame (smooth scroll after
     a nav click, image decode, a weak phone) the wheel lost distance and
     visibly slowed down. The speed is now the same at any frame rate. */
  const lastT = useRef<number | null>(null);
  useAnimationFrame((t) => {
    const prevT = lastT.current;
    lastT.current = t;
    if (reduce || !ready || prevT === null) return;
    if (hovering.current || holding.current || focusInside.current || anim.current) return;
    if (performance.now() < resumeAt.current) return;
    const g = geo.current;
    // A tab coming back from the background reports seconds.
    const d = Math.min(t - prevT, 250); // ≤ 9.5 px, never a visible jump
    raw.set(wrap(-2 * g.setW, -g.setW, raw.get() - (DRIFT_PX_PER_S * d) / 1000));
  });

  /* ---------------------------------------------- reduced-motion scroll */
  const scrollByCards = (dir: 1 | -1) => {
    const vp = viewportRef.current;
    if (vp) vp.scrollBy({ left: dir * geo.current.step, behavior: "auto" });
  };

  const next = () => (reduce ? scrollByCards(1) : goTo(activeRef.current + 1));
  const prev = () => (reduce ? scrollByCards(-1) : goTo(activeRef.current - 1));
  const jump = (i: number) => {
    if (!reduce) return goTo(i);
    viewportRef.current?.scrollTo({ left: i * geo.current.step, behavior: "auto" });
  };
  const onNativeScroll = () => {
    const vp = viewportRef.current;
    if (!vp || !reduce) return;
    setActive(Math.min(n - 1, Math.round(vp.scrollLeft / geo.current.step)));
  };

  /* ---------------------------------------------------------- gestures */
  const onPanStart = () => {
    anim.current?.stop();
    anim.current = null;
    holding.current = true;
    dragged.current = true;
  };
  const onPan = (_: PointerEvent, info: { delta: { x: number } }) => {
    raw.set(raw.get() + info.delta.x);
  };
  const onPanEnd = (_: PointerEvent, info: { velocity: { x: number } }) => {
    holding.current = false;
    const g = geo.current;
    const v = info.velocity.x;
    const landing = raw.get() + project(v, 0.99);
    const snapped = -g.setW - Math.round((-landing - g.setW) / g.step) * g.step;
    glide(snapped, v);
  };

  /* A drag that ends over a card must not also open it. */
  const onPointerDownCapture = () => {
    dragged.current = false;
  };
  const onClickCapture = (e: ReactMouseEvent) => {
    if (dragged.current) {
      e.preventDefault();
      e.stopPropagation();
      dragged.current = false;
    }
  };

  /* A side card is a target to bring forward, not a link yet. */
  const onSideClick = (i: number, distance: number, e: ReactMouseEvent) => {
    if (Math.abs(distance) > 0.5) {
      e.preventDefault();
      goTo(i);
    }
  };

  useEffect(() => () => anim.current?.stop(), []);

  const copies = reduce ? [0] : [0, 1, 2];
  const words = news.heading.split(" ");

  return (
    <section
      ref={sectionRef}
      id="novosti"
      aria-label={news.eyebrow}
      className="relative overflow-hidden border-b border-white/10 bg-surface-deep py-20 text-white md:py-28"
    >
      {/* Ambient light: two soft colour fields that wander slowly. Radial
          gradients only — `filter: blur` on layers this size is a GPU bill
          the phone pays (CLAUDE.md, zamke). */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[20%]"
        style={{
          background:
            "radial-gradient(38% 34% at 22% 18%, rgba(200,127,74,0.20), transparent 70%), radial-gradient(34% 40% at 82% 78%, rgba(47,107,255,0.20), transparent 70%)",
        }}
        animate={reduce ? undefined : { x: ["0%", "4%", "-3%", "0%"], y: ["0%", "-3%", "2%", "0%"] }}
        transition={{ duration: 26, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="shell relative">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div className="max-w-3xl">
            <p className="font-eyebrow mb-5 flex items-center gap-3 text-signal-soft">
              <motion.span
                className="block h-px w-8 origin-left bg-copper"
                initial={reduce ? false : { scaleX: 0 }}
                whileInView={{ scaleX: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: EASE_EXPO }}
              />
              {news.eyebrow}
            </p>
            <h2 className="font-display t-display text-[length:var(--text-display)] leading-[1.02] text-white">
              {words.map((w, i) => (
                <span key={i} className="mr-[0.24em] inline-block overflow-hidden pb-[0.08em] align-bottom">
                  <motion.span
                    className="inline-block"
                    initial={reduce ? false : { y: "110%" }}
                    whileInView={{ y: "0%" }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.95, delay: 0.08 * i, ease: EASE_EXPO }}
                  >
                    {w}
                  </motion.span>
                </span>
              ))}
            </h2>
            <motion.p
              className="mt-6 max-w-[58ch] text-lg leading-relaxed text-white/70"
              initial={reduce ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.25, ease: EASE_EXPO }}
            >
              {news.intro}
            </motion.p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={prev}
              aria-label="Prethodna novost"
              className="press flex h-12 w-12 items-center justify-center border border-white/20 text-white transition-colors duration-200 hover:border-copper hover:bg-white/[0.06]"
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Sljedeća novost"
              className="press flex h-12 w-12 items-center justify-center border border-white/20 text-white transition-colors duration-200 hover:border-copper hover:bg-white/[0.06]"
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* The band. */}
      <div className="relative mt-12 md:mt-16">
        {/* Stage light under the middle card — the wheel's focal point. */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 -bottom-10 top-1/3"
            style={{
              background:
                "radial-gradient(26% 46% at 50% 62%, rgba(111,154,255,0.22), transparent 72%)",
            }}
            animate={{ opacity: [0.65, 1, 0.65] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          />
        )}

        <div
          ref={viewportRef}
          role="region"
          aria-roledescription="karusel"
          aria-label="Novosti"
          onScroll={reduce ? onNativeScroll : undefined}
          className={
            reduce
              ? "flex snap-x snap-mandatory gap-6 overflow-x-auto px-5 pb-4"
              : "relative overflow-hidden py-6"
          }
          style={
            reduce
              ? undefined
              : {
                  WebkitMaskImage:
                    "linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%)",
                  maskImage: "linear-gradient(90deg, transparent 0, #000 12%, #000 88%, transparent 100%)",
                }
          }
          onPointerEnter={(e: ReactPointerEvent) => {
            if (e.pointerType === "mouse") hovering.current = true;
          }}
          onPointerLeave={() => {
            if (hovering.current) hold();
            hovering.current = false;
          }}
          onFocus={() => {
            focusInside.current = true;
          }}
          onBlur={(e: FocusEvent<HTMLDivElement>) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              focusInside.current = false;
              hold();
            }
          }}
        >
          {reduce ? (
            items.map((item, i) => (
              <NewsCard key={item.id} item={item} ref={i === 0 ? firstCardRef : undefined} className="snap-center" />
            ))
          ) : (
            <motion.div
              className="flex w-max cursor-grab gap-6 active:cursor-grabbing"
              style={{ x, touchAction: "pan-y", opacity: ready ? 1 : 0 }}
              onPanStart={onPanStart}
              onPan={onPan}
              onPanEnd={onPanEnd}
              onPointerDownCapture={onPointerDownCapture}
              onClickCapture={onClickCapture}
            >
              {copies.map((c) =>
                items.map((item, i) => {
                  const live = c === 1;
                  return (
                    <WheelCard
                      key={`${c}-${item.id}`}
                      item={item}
                      cardRef={live && i === 0 ? firstCardRef : undefined}
                      hidden={!live}
                      /* Centred card and its two neighbours are on screen
                         from the first frame; the rest load lazily as the
                         drift brings them in. */
                      eager={live && (i === 0 || i === 1 || i === n - 1)}
                      raw={raw}
                      geo={geo}
                      slot={c * n + i}
                      onFocus={live ? () => goTo(i) : undefined}
                      onSideClick={(dist, e) => onSideClick(i, dist, e)}
                    />
                  );
                }),
              )}
            </motion.div>
          )}

        </div>
      </div>

      {/* Ticks — position and a way to jump. */}
      <div className="shell relative mt-10 flex justify-center">
        <div className="flex items-center gap-2" role="group" aria-label="Izaberite novost">
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => jump(i)}
              aria-label={`Novost ${i + 1}: ${item.title}`}
              aria-current={i === active ? "true" : undefined}
              className="group flex h-8 items-center"
            >
              <span
                className={`block h-[3px] transition-all duration-500 ${
                  i === active ? "w-10 bg-copper" : "w-4 bg-white/20 group-hover:bg-white/45"
                }`}
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ wheel card */

function WheelCard({
  item,
  cardRef,
  hidden,
  eager,
  raw,
  geo,
  slot,
  onFocus,
  onSideClick,
}: {
  item: NewsItem;
  cardRef?: Ref<HTMLAnchorElement>;
  hidden: boolean;
  eager: boolean;
  raw: MotionValue<number>;
  geo: RefObject<Geometry>;
  slot: number;
  onFocus?: () => void;
  onSideClick: (distance: number, e: ReactMouseEvent) => void;
}) {
  /* Distance from the centre, in cards. Everything below derives from it. */
  const d = useTransform(raw, (v) => {
    const g = geo.current;
    return (wrap(-2 * g.setW, -g.setW, v) + slot * g.step) / g.step;
  });
  const ad = useTransform(d, (v) => Math.abs(v));

  const rotateY = useTransform(d, (v) => clamp(-v * TILT_DEG, -TILT_MAX, TILT_MAX));
  const scale = useTransform(ad, (v) => 1 - Math.min(v, 2.5) * SHRINK);
  const z = useTransform(ad, (v) => -Math.min(v, 3) * SINK_PX);
  const pullX = useTransform(d, (v) => -Math.sign(v) * Math.min(Math.abs(v), 3) * PULL_PX);
  const veil = useTransform(ad, (v) => Math.min(v, 2) * VEIL);
  const excerpt = useTransform(ad, (v) => 1 - clamp((v - 0.15) / 0.45, 0, 1));
  const excerptY = useTransform(ad, (v) => clamp(v, 0, 1) * 14);
  const rule = useTransform(ad, (v) => 1 - clamp(v / 0.5, 0, 1));
  const coverX = useTransform(d, (v) => clamp(-v * PARALLAX_PX, -PARALLAX_PX * 1.4, PARALLAX_PX * 1.4));
  const coverScale = useTransform(ad, (v) => 1 + Math.min(v, 2) * 0.05);

  return (
    <motion.a
      ref={cardRef}
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}
      onFocus={onFocus}
      onClick={(e) => onSideClick(d.get(), e)}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      style={{ rotateY, scale, z, x: pullX, transformPerspective: PERSPECTIVE }}
      className="group relative block aspect-[3/4] w-[72vw] max-w-[380px] shrink-0 overflow-hidden bg-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] sm:w-[330px] xl:w-[370px]"
    >
      <CardBody item={item} eager={eager} coverX={coverX} coverScale={coverScale} excerpt={excerpt} excerptY={excerptY} rule={rule} />
      <motion.span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[#050b16]" style={{ opacity: veil }} />
    </motion.a>
  );
}

/* Flat card for reduced motion — same face, nothing derived from position. */
function NewsCard({ item, ref, className = "" }: { item: NewsItem; ref?: Ref<HTMLAnchorElement>; className?: string }) {
  return (
    <a
      ref={ref}
      href={item.href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group relative block aspect-[3/4] w-[72vw] max-w-[380px] shrink-0 overflow-hidden bg-ink sm:w-[330px] xl:w-[370px] ${className}`}
    >
      <CardBody item={item} />
    </a>
  );
}

function CardBody({
  item,
  eager = false,
  coverX,
  coverScale,
  excerpt,
  excerptY,
  rule,
}: {
  item: NewsItem;
  eager?: boolean;
  coverX?: MotionValue<number>;
  coverScale?: MotionValue<number>;
  excerpt?: MotionValue<number>;
  excerptY?: MotionValue<number>;
  rule?: MotionValue<number>;
}) {
  return (
    <>
      {/* Cover. 14% wider than the card so the parallax never shows an edge.
          Motion owns this wrapper's transform; the hover zoom lives on the
          <img> inside — two elements, so neither overwrites the other. */}
      <motion.div className="absolute inset-y-0 -left-[7%] -right-[7%]" style={{ x: coverX, scale: coverScale }}>
        <Image
          src={item.image}
          alt={item.imageAlt}
          fill
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          /* Generous on purpose: the cover is drawn up to ~1.2× the card
             (parallax margin + off-centre zoom), so a card-sized request
             would be upscaled — the softness the cover rule forbids. */
          sizes="(min-width: 640px) 560px, 110vw"
          style={{ objectPosition: item.focus ?? "50% 40%" }}
          className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.045]"
        />
      </motion.div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050b16] from-[8%] via-[#050b16]/60 via-[38%] to-transparent to-[66%]"
      />
      <span className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" aria-hidden="true" />

      <span className="font-eyebrow absolute left-5 top-5 bg-ink/70 px-2.5 py-1.5 text-[10px] text-white backdrop-blur-sm">
        {item.tag}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-6 md:p-7">
        <time dateTime={item.date} className="font-eyebrow text-[11px] text-copper-lift">
          {formatDate(item.date)}
        </time>
        <h3 className="font-display mt-2.5 text-[22px] leading-[1.12] text-white md:text-[24px]">{item.title}</h3>
        <motion.div style={excerpt ? { opacity: excerpt, y: excerptY } : undefined}>
          <p className="mt-3 line-clamp-3 text-[14.5px] leading-relaxed text-white/75">{item.excerpt}</p>
          <span className="mt-4 flex items-center gap-2 text-[13px] font-medium text-signal-soft transition-colors duration-200 group-hover:text-white">
            {item.href.includes("instagram.com") ? "Pogledajte objavu" : "Pročitajte vijest"}
            <ArrowUpRight
              size={15}
              aria-hidden="true"
              className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </span>
        </motion.div>
      </div>

      {/* Copper rule — drawn only under the card in the middle. */}
      <motion.span
        aria-hidden="true"
        className="absolute bottom-0 left-0 h-[3px] w-full origin-left bg-copper"
        style={rule ? { scaleX: rule } : { scaleX: 0 }}
      />
    </>
  );
}
