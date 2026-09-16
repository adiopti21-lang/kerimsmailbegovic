"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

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

  useEffect(() => {
    const current = (document.documentElement.getAttribute("data-theme") ||
      "light") as Theme;
    setTheme(current);
    setMounted(true);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* private mode — the choice just will not persist */
    }
    setTheme(next);
  }

  const label =
    theme === "dark" ? "Uključi svijetlu temu" : "Uključi tamnu temu";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`grid h-10 w-10 place-items-center border transition-colors duration-200 ${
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
