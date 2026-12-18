import { ArrowUpRight, Check, Clock } from "lucide-react";
import { initiatives } from "@/content/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import RuleTick from "./RuleTick";
/* The initiatives list renders only when there is something in it. See the
   note in content/site.ts: an empty "no initiatives filed" state on his own
   site would say exactly the wrong thing.

   The verified mandate record ("Mandat i sjednice", chronological because a
   mandate genuinely is a sequence) no longer lives here — it sits beside the
   official sources in OfficialSources.tsx. */

export default function Initiatives() {
  const hasItems = initiatives.items.length > 0;

  return (
    <section
      id="inicijative"
      className="relative bg-surface py-20 md:py-28"
    >
      <RuleTick />
      <div className="shell">
        <SectionHeading
          eyebrow="Inicijative"
          title={initiatives.heading}
          intro={initiatives.intro}
        />

        <Reveal delay={0.1} className="mt-7">
          <a
            href={initiatives.registerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 text-[15px] font-semibold text-signal-ink"
          >
            <span className="link-underline">
              {initiatives.registerLabel}
            </span>
            <ArrowUpRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </a>
        </Reveal>

<Reveal delay={0.16} className="mt-4">
  <p className="text-[15px] font-semibold text-signal-ink">
    REALIZOVANE INICIJATIVE
    <span className="ml-2 text-[13px] font-normal text-muted">
      (novi ažurirani spisak u pripremi)
    </span>
  </p>
</Reveal>

<Reveal delay={0.22} className="mt-4">
  <p className="initiative-note max-w-[72ch] text-[14px] leading-relaxed text-body/70">
    Za svaku inicijativu pojedinačno, kao i za informacije o njenoj realizaciji
    i statusu, možete mi pisati na e-mail ili se direktno javiti putem opcije
    „Pitajte Kerima“ u donjem desnom uglu ekrana.
  </p>
</Reveal>
        {hasItems && (
          <ul className="mt-14 grid gap-px border border-line bg-line md:grid-cols-2">
            {initiatives.items.map((item, i) => (
              <Reveal
                key={item.title}
                as="li"
                tier="card"
                delay={(i % 2) * 0.08}
                className="bg-surface p-7 md:p-8"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                      item.status === "usvojena"
                        ? "bg-signal/12 text-signal"
                        : "bg-copper/15 text-copper"
                    }`}
                  >
                    {item.status === "usvojena" ? (
                      <Check size={12} />
                    ) : (
                      <Clock size={12} />
                    )}
                    {item.status === "usvojena" ? "Usvojena" : "U proceduri"}
                  </span>
                  {item.session && (
                    <span className="text-[13px] text-muted">
                      {item.session}
                    </span>
                  )}
                </div>

                <h3 className="font-display mt-5 text-xl leading-snug text-body">
                  {item.title}
                </h3>

                <p className="mt-3 text-[16px] leading-relaxed text-body/70">
                  {item.outcome}
                </p>

                <p className="mt-4 text-[13px] text-muted">
                  {item.date}
                  {item.source ? ` · ${item.source}` : ""}
                </p>
              </Reveal>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
