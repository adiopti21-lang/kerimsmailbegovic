import { biography, profile } from "@/content/site";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";
import PortraitFrame from "./PortraitFrame";
import RuleTick from "./RuleTick";
import SectionDim from "./SectionDim";

export default function Biography() {
  return (
    <section
      id="biografija"
      className="relative bg-surface py-20 md:py-28"
    >
      <RuleTick />
      <div className="shell">
        <SectionHeading eyebrow="Biografija" title={biography.heading} />

        <div className="mt-14 grid gap-14 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <Reveal tier="card">
            <div className="lg:sticky lg:top-28">
              <PortraitFrame
                src={biography.portrait}
                alt={`${profile.fullName}, ${profile.role}`}
                ratio="3 / 4"
                tone="light"
              />

              <div className="mt-6 border-t border-line pt-6">
                <p className="font-eyebrow mb-2 text-muted">Funkcija</p>
                <p className="font-display text-lg leading-snug text-body">
                  {profile.role}
                </p>
                <p className="mt-1 text-sm text-body/60">
                  Općina {profile.municipality}
                </p>
              </div>
            </div>
          </Reveal>

          <div>
            <div className="space-y-7">
              {biography.paragraphs.map((p, i) => (
                <Reveal key={i} delay={i * 0.06}>
                  <p
                    className={
                      i === 0
                        ? "text-xl leading-relaxed text-body md:text-2xl"
                        : "text-lg leading-relaxed text-body/75"
                    }
                  >
                    {p}
                  </p>
                                    {i === 0 && (
                    <div className="mx-auto mt-5 flex max-w-[65ch] flex-col items-center gap-2 text-center">
                      {biography.academicLinks.map((link) => (
                        <a
                          key={link.href}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="initiative-note link-underline block w-full text-center text-[13px] font-medium italic leading-relaxed text-signal-ink hover:text-signal md:text-[14px]"
                        >
                          {link.label}
                        </a>
                      ))}
                    </div>
                  )}
                </Reveal>
              ))}
            </div>

            {/* Pull quote — the thesis of the whole site, set once, large. */}
            <Reveal tier="heading" className="mt-14">
              <blockquote className="border-l-2 border-copper pl-7">
                <p className="font-display t-headline text-[length:var(--text-headline)] leading-[1.15] text-signal">
                  {profile.tagline}
                </p>
              </blockquote>
            </Reveal>
          </div>
        </div>
      </div>
      <SectionDim />
    </section>
  );
}
