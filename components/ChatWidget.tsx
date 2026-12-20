"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { SPRING_SHEET } from "@/lib/motion";
import { MessageSquare, X, Send, Check, AlertCircle } from "lucide-react";
import { chatbot, profile } from "@/content/site";
import { MAX_MESSAGE_CHARS, WARN_REMAINING_CHARS } from "@/lib/chat/limits";

/* ============================================================================
   PITAJTE KERIMA — the QUICK channel: a conversational message to Kerim.
   The formal route (a vijećnička inicijativa) is the form in the Inicijative
   section; the line under the greeting points there.

   Two-step by design: the question first, contact details second. Asking a
   stranger for their phone number before they have said anything is the
   fastest way to lose them.

   Opens from its own launcher or from anywhere via
   window.dispatchEvent(new CustomEvent("open-chat")).

   Messages POST to /api/chat, which relays to Slack or Telegram.
   ========================================================================== */

type Step = "question" | "details" | "sent" | "error";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("question");
  const [question, setQuestion] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [neighbourhood, setNeighbourhood] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState("");

  const firstFieldRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  /* Below sm the panel is a bottom sheet, above it a corner popover. They are
     genuinely different objects — a sheet is held and thrown, a popover is
     opened and dismissed — so the drag, the origin and the entry differ. */
  const [isSheet, setIsSheet] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const sync = () => setIsSheet(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* The launcher keeps clear of any band marked [data-chat-stop] — the hero's
     quick-nav on load, the footer divider at the end. Measured against those
     zero-height markers and fed back as a CSS variable, so the responsive
     `bottom` values stay in CSS; writing `bottom` inline would have meant
     duplicating the md: breakpoint in JS. A transform was not an option:
     Framer Motion owns this element's transform for the entry animation and
     would overwrite it. */
  const [lift, setLift] = useState(0);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const stops = document.querySelectorAll<HTMLElement>("[data-chat-stop]");
      if (!stops.length) return;

      const gap = window.matchMedia("(min-width: 768px)").matches ? 28 : 20;
      const anchorBottom = window.innerHeight - gap;

      /* Two kinds of rest line, and they must behave differently.

         "top-only" (the hero quick-nav): holds the launcher clear only while
         the page is at rest at the top. It is released the moment scrolling
         starts. Tracking it continuously was wrong — as the marker rises,
         anchorBottom - top GROWS, so the launcher climbed the screen and then
         snapped back down when the marker left the viewport. One clean
         release beats that back-and-forth.

         default (the footer divider): tracked continuously. It converges
         instead of climbing, because the page cannot scroll past it. */
      const atTop = window.scrollY <= 8;

      let needed = 0;
      for (const stop of stops) {
        const mode = stop.dataset.chatStop;
        const top = stop.getBoundingClientRect().top;

        if (mode === "top-only") {
          if (atTop) needed = Math.max(needed, anchorBottom - top);
          continue;
        }

        if (top < 0) continue;
        needed = Math.max(needed, anchorBottom - top);
      }
      setLift(Math.max(0, Math.round(needed)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    /* Scroll alone is not enough. At the top of the page no scroll event ever
       fires, so the only reading would be the one taken at mount — and the
       hero is still settling then (webfont swap, image decode), which left the
       launcher landing 20px short of its rest line.
       ResizeObserver does not help either: it reports size changes, and what
       moves here is POSITION. So this simply re-measures every frame for a
       bounded settling window, then stops and hands over to the listeners.
       ~2s of rAF once per mount is cheap and converges whatever the cause. */
    const settleUntil = performance.now() + 2000;
    const settle = () => {
      measure();
      if (performance.now() < settleUntil) settleFrame = requestAnimationFrame(settle);
    };
    let settleFrame = requestAnimationFrame(settle);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      cancelAnimationFrame(settleFrame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const liftVar = { "--chat-lift": `${lift}px` } as React.CSSProperties;

  useEffect(() => {
    if (open && step === "question") {
      const t = setTimeout(() => firstFieldRef.current?.focus(), 320);
      return () => clearTimeout(t);
    }
  }, [open, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onOpen = () => {
      setStep("question");
      setOpen(true);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("open-chat", onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("open-chat", onOpen);
    };
  }, []);

  /* Dismiss by clicking away. The panel claims role="dialog" and until now
     the only ways out were Escape and the launcher — which meant a reader who
     opened it by accident had to find the one button that closes it. The
     launcher is excluded because it is a toggle and would otherwise close and
     reopen in the same gesture. */
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t)) return;
      if (launcherRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  /* Focus trap. A dialog that lets Tab walk out into the page behind it is a
     dialog only to sighted mouse users; for anyone on a keyboard the page is
     still there, still reachable, and there is no way to tell that it is
     supposed to be blocked. Focus returns to the launcher on close, so the
     keyboard does not get dropped at the top of the document. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      launcherRef.current?.focus();
    };
  }, [open]);

  const copy = {
    title: chatbot.title,
    greeting: chatbot.greeting,
    placeholder: chatbot.placeholder,
    sendLabel: chatbot.sendLabel,
    success: chatbot.successMessage,
    fieldLabel: "Vaše pitanje",
  };

  /* Hand over to the formal route: close the chat, then ask the form (in the
     Kontakt section) to open and scroll into view. */
  function openForm() {
    setOpen(false);
    window.dispatchEvent(new CustomEvent("open-initiative-form"));
  }

  async function submit() {
    setBusy(true);
    setErrorText("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          contact,
          neighbourhood,
          message: question,
          website,
          origin: "chat-widget",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorText(data?.error || chatbot.errorMessage);
        setStep("error");
      } else {
        setStep("sent");
      }
    } catch {
      setErrorText(chatbot.errorMessage);
      setStep("error");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setStep("question");
    setQuestion("");
    setName("");
    setContact("");
    setNeighbourhood("");
    setErrorText("");
  }

  return (
    <>
      <motion.button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? "Zatvori razgovor" : chatbot.title}
        initial={reduce ? false : { scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileTap={{ scale: 0.97 }}
        transition={{ delay: 1.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={liftVar}
        /* Transition `bottom` too, so moving between rest lines glides rather
           than snapping as you scroll past the hero. */
        className="fixed bottom-[calc(1.25rem+var(--chat-lift,0px))] right-5 z-[60] flex items-center gap-2.5 bg-signal px-4 py-3.5 text-white shadow-[0_10px_40px_-8px_rgba(11,27,51,0.55)] transition-[background-color,bottom] duration-200 ease-out hover:bg-navy sm:px-5 sm:py-4 md:bottom-[calc(1.75rem+var(--chat-lift,0px))] md:right-7"
      >
        {open ? <X size={20} /> : <MessageSquare size={20} />}
        <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">
          {open ? "Zatvori" : chatbot.title}
        </span>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            /* Height was a hard cut between steps: question → details swapped
               the content and the panel jumped to its new size in one frame.
               Off while dragging — layout projection and a live drag both
               want to own the transform, and letting them fight produces a
               visible stutter under the thumb. */
            layout={!dragging && !reduce}
            id="chat-panel"
            role="dialog"
            aria-modal="true"
            aria-label={chatbot.title}
            data-lenis-prevent
            /* A sheet rises from the edge it is attached to; a popover grows
               out of the button that opened it. Entering one way and leaving
               another is what makes a panel feel like it came from nowhere,
               so exit mirrors entry in both cases. */
            initial={
              reduce
                ? { opacity: 0 }
                : isSheet
                  ? { y: "100%" }
                  : { opacity: 0, y: 24, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce
                ? { opacity: 0 }
                : isSheet
                  ? { y: "100%" }
                  : { opacity: 0, y: 16, scale: 0.98 }
            }
            transition={reduce ? { duration: 0.2 } : SPRING_SHEET}
            drag={isSheet && !reduce ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            /* Asymmetric on purpose. Downward is the way out, so it follows
               the thumb almost freely; upward there is nothing to reveal, so
               0.03 gives the near-immovable resistance that says "this is the
               end" without the dead stop that reads as the page freezing. */
            dragElastic={{ top: 0.03, bottom: 0.55 }}
            dragMomentum={false}
            onDragStart={() => setDragging(true)}
            onDragEnd={(_, info) => {
              setDragging(false);
              /* Velocity decides, not position. Judging by distance alone
                 means a fast flick that only travelled 40px snaps back —
                 which feels like the sheet ignored you — while a slow drag
                 parked past halfway closes even though the hand stopped and
                 clearly changed its mind. Distance is only the fallback for
                 a release that carries no speed at all. */
              const flung = info.velocity.y > 420;
              const parked = info.velocity.y > -120 && info.offset.y > 130;
              if (flung || parked) setOpen(false);
            }}
            style={{
              ...liftVar,
              transformOrigin: isSheet ? "50% 100%" : "100% 100%",
            }}
            className="fixed inset-x-0 bottom-0 z-[60] flex max-h-[86svh] w-full flex-col overflow-hidden bg-surface shadow-[0_24px_80px_-12px_rgba(0,0,0,0.65)] ring-1 ring-white/15 sm:inset-x-auto sm:bottom-[calc(6rem+var(--chat-lift,0px))] sm:right-5 sm:max-h-[min(600px,calc(100svh-8rem))] sm:w-[400px] md:bottom-[calc(7rem+var(--chat-lift,0px))] md:right-7"
          >
            {/* Grabber. It is the whole affordance for the drag — without it
                nothing tells you the sheet can be thrown away, and a gesture
                nobody discovers may as well not exist. Hidden on the popover,
                which is not draggable. */}
            {isSheet && (
              <div
                aria-hidden="true"
                className="flex shrink-0 justify-center bg-navy pt-2.5 sm:hidden"
              >
                <span className="block h-1 w-10 rounded-full bg-white/30" />
              </div>
            )}

            <div className="shrink-0 border-b border-white/10 bg-navy px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center bg-signal font-display text-sm text-white">
                  KS
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] leading-tight text-white">
                    {copy.title}
                  </p>
                  <p className="truncate text-[12px] text-white/55">
                    {profile.role}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {step === "question" && (
                <>
                  <p className="mb-5 border-l-2 border-copper pl-4 text-[15px] leading-relaxed text-body/75">
                    {copy.greeting}
                  </p>
                  <label
                    htmlFor="cw-q"
                    className="font-eyebrow mb-2 block text-muted"
                  >
                    {copy.fieldLabel}
                  </label>
                  <textarea
                    id="cw-q"
                    ref={firstFieldRef}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    rows={5}
                    maxLength={MAX_MESSAGE_CHARS}
                    placeholder={copy.placeholder}
                    className="w-full resize-none border border-line bg-surface-alt px-4 py-3 text-[15px] text-body placeholder:text-muted focus:border-signal focus:outline-none"
                  />
                  <p
                    data-warn={
                      question.length >= MAX_MESSAGE_CHARS - WARN_REMAINING_CHARS
                        ? "true"
                        : "false"
                    }
                    className="mt-1 text-right text-[12px] tabular-nums text-muted data-[warn=true]:font-semibold data-[warn=true]:text-copper"
                  >
                    {`${question.length} / ${MAX_MESSAGE_CHARS}`}
                  </p>
                  <p className="mt-4 text-[13px] leading-relaxed text-muted">
                    {chatbot.formHint}{" "}
                    <button
                      type="button"
                      onClick={openForm}
                      className="link-underline font-semibold text-signal-ink"
                    >
                      {chatbot.formHintCta}
                    </button>
                  </p>
                </>
              )}

              {step === "details" && (
                <>
                  <p className="mb-5 text-[15px] leading-relaxed text-body/75">
                    Gdje da pošaljemo odgovor?
                  </p>
                  <div className="space-y-4">
                    <MiniField
                      id="cw-name"
                      label="Ime i prezime"
                      value={name}
                      onChange={setName}
                    />
                    <MiniField
                      id="cw-contact"
                      label="E-mail ili telefon"
                      value={contact}
                      onChange={setContact}
                    />
                    <MiniField
                      id="cw-mz"
                      label="Ulica ili mjesna zajednica"
                      value={neighbourhood}
                      onChange={setNeighbourhood}
                      optional
                    />
                  </div>

                  {/* Honeypot — visually hidden, not display:none, so bots see it. */}
                  <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
                    <label htmlFor="cw-website">Website</label>
                    <input
                      id="cw-website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                    />
                  </div>

                  <p className="mt-5 text-[12px] leading-relaxed text-muted">
                    {chatbot.consentNote}
                  </p>
                </>
              )}

              {step === "sent" && (
                <div className="py-6 text-center">
                  <span className="mx-auto mb-4 grid h-12 w-12 place-items-center bg-signal/12 text-signal">
                    <Check size={24} />
                  </span>
                  <p className="font-display text-lg text-body">Poslano</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-body/65">
                    {copy.success}
                  </p>
                  <button
                    type="button"
                    onClick={reset}
                    className="link-underline mt-6 text-[14px] font-semibold text-signal"
                  >
                    Postavite još jedno pitanje
                  </button>
                </div>
              )}

              {step === "error" && (
                <div className="py-6 text-center">
                  <span className="mx-auto mb-4 grid h-12 w-12 place-items-center bg-copper/15 text-copper">
                    <AlertCircle size={24} />
                  </span>
                  <p className="font-display text-lg text-body">Nije poslano</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-body/65">
                    {errorText}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep("details")}
                    className="link-underline mt-6 text-[14px] font-semibold text-signal"
                  >
                    Pokušajte ponovo
                  </button>
                </div>
              )}
            </div>

            {(step === "question" || step === "details") && (
              <div className="shrink-0 border-t border-line bg-surface-alt px-6 py-4">
                {step === "question" ? (
                  <button
                    type="button"
                    disabled={question.trim().length < 5}
                    onClick={() => setStep("details")}
                    className="press inline-flex w-full items-center justify-center gap-2 bg-signal px-5 py-3.5 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-navy disabled:cursor-not-allowed disabled:bg-line disabled:text-body/45"
                  >
                    Nastavite
                  </button>
                ) : (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep("question")}
                      className="press px-4 py-3.5 text-[15px] font-semibold text-body/70 transition-colors hover:text-body"
                    >
                      Nazad
                    </button>
                    <button
                      type="button"
                      disabled={busy || !contact.trim() || !name.trim()}
                      onClick={submit}
                      className="press inline-flex flex-1 items-center justify-center gap-2 bg-signal px-5 py-3.5 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-navy disabled:cursor-not-allowed disabled:bg-line disabled:text-body/45"
                    >
                      {busy ? "Šalje se…" : copy.sendLabel}
                      {!busy && <Send size={15} />}
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function MiniField({
  id,
  label,
  value,
  onChange,
  optional,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  optional?: boolean;
}) {
  return (
    <div>
      <label htmlFor={id} className="font-eyebrow mb-1.5 block text-muted">
        {label}
        {optional && (
          <span className="ml-1 normal-case tracking-normal">(opcionalno)</span>
        )}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-line bg-surface-alt px-4 py-2.5 text-[15px] text-body focus:border-signal focus:outline-none"
      />
    </div>
  );
}
