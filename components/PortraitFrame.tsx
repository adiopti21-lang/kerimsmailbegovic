"use client";

/* Portrait slot that adapts to whatever it is given.

   Format-agnostic by design: the frame measures the image's own aspect ratio
   on load and takes that shape, so a square, a 4:5 or a landscape crop all
   sit correctly without anyone re-exporting anything. The `ratio` prop is
   only the reservation used before the image resolves (and for the missing-
   file placeholder), which keeps the layout from jumping.

   The measured ratio is clamped to a sane band so an extreme panorama or a
   very tall crop cannot wreck the column it sits in.

   If the file is absent the frame says which one it wants, rather than
   showing a stock face or an empty box. */

import { useState } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";

type Props = {
  src: string;
  alt: string;
  caption?: string;
  /** Reserved shape until the real ratio is known. */
  ratio?: string;
  tone?: "dark" | "light";
  priority?: boolean;
  /** Clamp band for the measured ratio (w/h). */
  minRatio?: number;
  maxRatio?: number;
  /** Copper corner tick. Off by default — it read as a stray artefact
      floating off the image edge rather than as a deliberate mark. */
  corner?: boolean;
  /** Horizontal nudge for the caption, as a CSS length (e.g. "-1cm").
      A prop rather than a hardcoded offset because this component is shared:
      the hero's caption is optically tuned against a right-aligned column,
      and any other caller should start from centred. */
  captionShift?: string;
  /** Drop the plate and ring. For a portrait whose own alpha edge is already
      feathered, a frame reintroduces exactly the hard rectangle the feather
      exists to remove. */
  bare?: boolean;
};

export default function PortraitFrame({
  src,
  alt,
  caption,
  ratio = "4 / 5",
  tone = "dark",
  priority = false,
  minRatio = 0.62,
  maxRatio = 1.5,
  corner = false,
  captionShift,
  bare = false,
}: Props) {
  const [failed, setFailed] = useState(false);
  const [measured, setMeasured] = useState<number | null>(null);
  const dark = tone === "dark";

  const aspect =
    measured !== null && !failed ? String(measured) : ratio;

  return (
    <figure className="relative">
      <div
        className={`relative transition-[aspect-ratio] duration-500 ${
          bare
            ? ""
            : `overflow-hidden ring-1 ${
                dark ? "bg-ink/80 ring-white/15" : "bg-surface-alt ring-line"
              }`
        }`}
        style={{ aspectRatio: aspect }}
      >
        {!failed ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes="(max-width: 1024px) 100vw, 460px"
            className="object-cover object-top"
            priority={priority}
            onError={() => setFailed(true)}
            onLoad={(e) => {
              const img = e.currentTarget;
              if (!img.naturalWidth || !img.naturalHeight) return;
              const r = img.naturalWidth / img.naturalHeight;
              setMeasured(Math.min(maxRatio, Math.max(minRatio, r)));
            }}
          />
        ) : (
          <div className="absolute inset-0 grid place-content-center gap-3 p-6 text-center">
            <ImageIcon
              size={26}
              className={`mx-auto ${dark ? "text-white/35" : "text-muted"}`}
              aria-hidden="true"
            />
            <p
              className={`font-eyebrow ${dark ? "text-white/55" : "text-muted"}`}
            >
              Nedostaje fotografija
            </p>
            <code
              className={`text-[11px] leading-relaxed ${
                dark ? "text-white/45" : "text-body/50"
              }`}
            >
              public{src}
            </code>
          </div>
        )}

        {corner && (
          <>
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 z-10 h-10 w-[3px] bg-copper"
            />
            <span
              aria-hidden="true"
              className="absolute left-0 top-0 z-10 h-[3px] w-10 bg-copper"
            />
          </>
        )}
      </div>

      {caption && (
        <figcaption
          /* Both the nowrap and the shift are DESKTOP-only. On a phone the
             portrait column is narrow, so a forced single line spilled the
             caption edge to edge, and the 1cm nudge — tuned against a
             right-aligned desktop column — pushed it off-centre. Mobile wraps
             naturally and sits square under the photo. */
          className={`mt-3 text-center font-eyebrow text-[11px] lg:whitespace-nowrap lg:text-xs lg:[transform:translateX(var(--cap-shift,0))] ${
            dark
              ? "text-white/80 [text-shadow:0_1px_3px_rgba(11,27,51,0.9)]"
              : "text-muted"
          }`}
          style={
            captionShift
              ? ({ "--cap-shift": captionShift } as React.CSSProperties)
              : undefined
          }
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
