"use client";

import { useEffect, useRef, useState } from "react";
import { Sun, Moon } from "lucide-react";

/* Chrome/Edge/Safari ship this; Firefox does not yet. Typed locally rather
   than pulled from lib.dom, whose definition still lags in this TS version. */
type ViewTransitionDocument = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

type Theme = "light" | "dark";

/* Sets the theme before first paint so there is no flash of the wrong one.
   Injected via dangerouslySetInnerHTML in layout.tsx — it must run before
   React hydrates, which rules out doing it in an effect. */
export const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem('theme');
    var system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', stored || system);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default function ThemeToggle({ onDark }: { onDark?: boolean }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const current = (document.documentElement.getAttribute("data-theme") ||
      "light") as Theme;
    setTheme(current);
    setMounted(true);
  }, []);

  function apply(next: Theme) {
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode — the choice just will not persist */
    }
    setTheme(next);
  }

  /* The new theme is wiped in as a circle growing out of this button.

     The point is not the flourish, it is the origin: a change that starts at
     the control that caused it makes the cause legible without a word of
     explanation. Spreading from the centre of the screen — or cross-fading,
     which is what the browser does by default — severs that link, and the
     page just becomes a different colour for no visible reason.

     Radius has to reach the furthest corner from the button, or the old
     theme is left showing in the corner the circle never got to. */
  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";

    const doc = document as ViewTransitionDocument;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!doc.startViewTransition || reduce || !btn.current) {
      apply(next);
      return;
    }

    const r = btn.current.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    const root = document.documentElement;
    root.style.setProperty("--vt-x", `${x}px`);
    root.style.setProperty("--vt-y", `${y}px`);
    root.style.setProperty("--vt-r", `${radius}px`);
    root.classList.add("theme-sweep");

    const transition = doc.startViewTransition(() => apply(next));
    /* Class is what scopes the keyframe to this transition; without removing
       it, any future view transition on the page would inherit the wipe. */
    transition.ready.finally(() => {
      window.setTimeout(() => root.classList.remove("theme-sweep"), 700);
    });
  }

  const label =
    theme === "dark" ? "Uključi svijetlu temu" : "Uključi tamnu temu";

  return (
    <button
      ref={btn}
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`press grid h-10 w-10 place-items-center border transition-colors duration-200 ${
        onDark
          ? "border-white/25 text-white hover:border-white/60 hover:bg-white/10"
          : "border-line text-body hover:border-signal hover:text-signal"
      }`}
    >
      {/* Render nothing until mounted so server and client markup agree. */}
      {mounted ? (
        theme === "dark" ? (
          <Sun size={17} />
        ) : (
          <Moon size={17} />
        )
      ) : (
        <span className="block h-[17px] w-[17px]" />
      )}
    </button>
  );
}
