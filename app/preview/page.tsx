"use client";

/* Device preview harness — /preview
   ---------------------------------------------------------------------------
   Renders the live site inside a phone-sized frame so the mobile layout can be
   scrolled and navigated on a desktop screen, without a real handset.

   This is a real iframe of "/", not a mockup: what you scroll here is exactly
   what a phone renders, including the chat popout and the theme toggle.

   Development tool only — it is not linked from the site, and the whole
   prototype is already noindex. Delete this folder before launch if you
   would rather it not ship at all. */

import { useState } from "react";
import { notFound } from "next/navigation";
import { RotateCcw, ExternalLink } from "lucide-react";

const DEVICES = [
  { id: "se", label: "iPhone SE", w: 375, h: 667 },
  { id: "14", label: "iPhone 14", w: 390, h: 844 },
  { id: "max", label: "14 Pro Max", w: 430, h: 932 },
  { id: "s21", label: "Galaxy S21", w: 360, h: 800 },
  { id: "pixel", label: "Pixel 7", w: 412, h: 915 },
  { id: "tab", label: "iPad mini", w: 744, h: 1133 },
];

export default function PreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const [deviceId, setDeviceId] = useState("14");
  const [landscape, setLandscape] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const device = DEVICES.find((d) => d.id === deviceId)!;
  const w = landscape ? device.h : device.w;
  const h = landscape ? device.w : device.h;

  /* Scale down if the frame is taller than the viewport allows, so tall
     devices stay fully visible instead of running off the page. */
  const maxH = 760;
  const scale = h > maxH ? maxH / h : 1;

  return (
    <div className="min-h-screen bg-neutral-900 px-6 py-10 text-white">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="font-eyebrow mb-2 text-white/45">Alat za pregled</p>
          <h1 className="font-display text-3xl">Mobilni prikaz</h1>
          <p className="mt-2 max-w-[60ch] text-[15px] leading-relaxed text-white/60">
            Ovo je živa stranica u okviru veličine telefona — skrolajte i
            klikajte kroz nju kao na uređaju.
          </p>
        </header>

        {/* Controls */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDeviceId(d.id)}
              className={`border px-3.5 py-2 text-[13px] font-medium transition-colors ${
                d.id === deviceId
                  ? "border-white bg-white text-neutral-900"
                  : "border-white/25 text-white/70 hover:border-white/60"
              }`}
            >
              {d.label}
              <span className="ml-2 opacity-50">
                {d.w}×{d.h}
              </span>
            </button>
          ))}

          <span className="mx-2 h-6 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => setLandscape((v) => !v)}
            className="inline-flex items-center gap-2 border border-white/25 px-3.5 py-2 text-[13px] font-medium text-white/70 transition-colors hover:border-white/60"
          >
            <RotateCcw size={14} />
            {landscape ? "Uspravno" : "Položeno"}
          </button>

          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="border border-white/25 px-3.5 py-2 text-[13px] font-medium text-white/70 transition-colors hover:border-white/60"
          >
            Osvježi
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 border border-white/25 px-3.5 py-2 text-[13px] font-medium text-white/70 transition-colors hover:border-white/60"
          >
            <ExternalLink size={14} />
            Otvori punu stranicu
          </a>
        </div>

        {/* Phone frame. Scaled as a whole so the bezel stays proportional. */}
        <div className="flex justify-center">
          <div
            style={{
              transform: `scale(${scale})`,
              transformOrigin: "top center",
              marginBottom: scale < 1 ? -(h * (1 - scale)) : 0,
            }}
          >
            <div
              className="relative rounded-[2.6rem] border-[3px] border-neutral-700 bg-neutral-950 p-3 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
              style={{ width: w + 24, height: h + 24 }}
            >
              {/* Notch — cosmetic, so the frame reads as a phone at a glance. */}
              {!landscape && (
                <div className="absolute left-1/2 top-3 z-10 h-6 w-32 -translate-x-1/2 rounded-b-2xl bg-neutral-950" />
              )}

              <iframe
                key={`${deviceId}-${landscape}-${reloadKey}`}
                src="/"
                title="Mobilni prikaz stranice"
                width={w}
                height={h}
                className="block rounded-[1.9rem] bg-white"
                style={{ border: 0 }}
              />
            </div>
          </div>
        </div>

        <p className="mt-10 text-center text-[13px] text-white/35">
          {device.label} · {w}×{h}
          {scale < 1 && ` · prikazano na ${Math.round(scale * 100)}%`}
        </p>
      </div>
    </div>
  );
}
