import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { contact, initiativeForm } from "@/content/site";

export const metadata: Metadata = {
  title: "Inicijativa je poslana",
};

/* Only render a reference that matches the format the form generates — the
   value comes from the URL, so it is never trusted as-is. */
const REF = /^INI-\d{6}-[A-Z2-9]{4}$/;

export default async function HvalaPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string | string[] }>;
}) {
  const { thanks } = initiativeForm;
  const raw = (await searchParams).ref;
  const ref = typeof raw === "string" && REF.test(raw) ? raw : null;

  return (
    <section className="relative flex min-h-[80vh] items-center justify-center bg-surface-alt px-4 pb-16 pt-32">
      {/* The header's wordmark and nav are white (they sit on the hero photo
          elsewhere), so without a dark band they vanish on this light page. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[72px] bg-surface-brand"
      />
      <div className="relative w-full max-w-md border border-line bg-surface p-8 text-center shadow-lg md:p-10">
        <CheckCircle
          size={56}
          strokeWidth={1.75}
          className="mx-auto text-green-600"
          aria-hidden="true"
        />
        <h1 className="font-display mt-6 text-2xl leading-snug text-body">
          {thanks.title}
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-body/70">
          {thanks.body}
        </p>

        {ref && (
          <div className="mt-6 border border-line bg-surface-alt px-5 py-4 text-left">
            <p className="font-eyebrow text-muted">{thanks.refLabel}</p>
            <p className="mt-1 select-all font-mono text-[18px] font-semibold tracking-wide text-body">
              {ref}
            </p>
            <p className="mt-3 text-[13px] leading-relaxed text-body/65">
              {thanks.attachHint}{" "}
              <a
                href={`mailto:${contact.email}?subject=${encodeURIComponent(`Prilog ${ref}`)}`}
                className="link-underline font-semibold text-signal-ink"
              >
                {contact.email}
              </a>
            </p>
          </div>
        )}

        <Link
          href="/"
          className="press mt-8 inline-flex items-center justify-center bg-signal px-7 py-3.5 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-navy"
        >
          {thanks.back}
        </Link>
      </div>
    </section>
  );
}
