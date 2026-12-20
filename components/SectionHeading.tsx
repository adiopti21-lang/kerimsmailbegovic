import Reveal from "./Reveal";

/* Shared section opener. The eyebrow always names the section's role in the
   page, never decorates it — structure as information. */

export default function SectionHeading({
  eyebrow,
  title,
  intro,
  tone = "light",
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";

  return (
    <Reveal tier="heading" className="max-w-3xl">
      <p
        className={`font-eyebrow mb-5 flex items-center gap-3 ${
          dark ? "text-signal-soft" : "text-muted"
        }`}
      >
        <span className="block h-px w-8 bg-copper" />
        {eyebrow}
      </p>
      <h2
        className={`font-display t-display text-[length:var(--text-display)] leading-[1.02] ${
          dark ? "text-white" : "text-body"
        }`}
      >
        {title}
      </h2>
      {intro && (
        <p
          className={`mt-6 max-w-[58ch] text-lg leading-relaxed ${
            dark ? "text-white/70" : "text-body/70"
          }`}
        >
          {intro}
        </p>
      )}
    </Reveal>
  );
}
