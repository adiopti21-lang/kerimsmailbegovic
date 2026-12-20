import { ArrowUpRight } from "lucide-react";
import { initiatives, officialSources } from "@/content/site";
import Reveal from "./Reveal";

/* One block, two columns that are always visible and always side by side —
   including on a phone: "Mandat i sjednice" (the verified mandate record,
   `initiatives.mandate`) on the left, "Gdje provjeriti" (`officialSources`)
   on the right. They are not tabs; nothing switches. A thin `.col-divider`
   runs between them.

   Every card on the right points at a real, checkable destination — useful
   to a citizen today. When Kerim starts publishing posts this becomes the
   news list.

   Type steps down on small screens only as far as the half-width columns
   need: main copy stays at 12px, secondary lines at 11px. `min-w-0` on the
   grid children and `break-words` on titles are what stop a long word from
   pushing the page into horizontal scroll. */

const SOURCES_INTRO =
  "Odluke Vijeća, nadležnosti općine i javni pozivi objavljuju se na zvaničnim adresama. Ovdje su direktni linkovi.";

export default function OfficialSources() {
  return (
    <section
      id="izvori"
      className="overflow-x-clip bg-surface-alt py-14 md:py-28"
    >
      <div className="shell">
        <div className="relative grid grid-cols-2 items-start gap-3 sm:gap-6 lg:gap-16">
          {/* Thin vertical divider, centred in the column gap. Styles and
              the reduced-motion handling live in globals.css. */}
          <span aria-hidden="true" className="col-divider" />

          {/* ------------------------------------------ left: mandate */}
          <div className="min-w-0">
            <Reveal tier="heading">
              <h2 className="font-display break-words text-[length:clamp(1.25rem,3vw,2.5rem)] leading-[1.08] text-body text-center">
                Mandat i sjednice
              </h2>
            </Reveal>

            <ol className="mt-5 border-t border-line md:mt-10">
              {initiatives.mandate.map((item, i) => (
                <Reveal
                  key={`${item.year}-${item.title}`}
                  as="li"
                  tier="body"
                  delay={i * 0.06}
                  className="group border-b border-line py-4 transition-colors duration-300 hover:bg-surface md:py-8"
                >
                  <div className="flex items-center gap-2 md:gap-3">
                    <span
                      aria-hidden="true"
                      className="block h-[3px] w-4 bg-copper transition-all duration-300 group-hover:w-6 md:w-6 md:group-hover:w-10"
                    />
                    <span className="font-display text-lg leading-none text-signal md:text-2xl">
                      {item.year}
                    </span>
                  </div>

                  <h3 className="font-display mt-3 break-words text-[15px] leading-snug text-body md:text-[22px]">
                    {item.title}
                  </h3>
                  <p className="mt-2 max-w-[62ch] break-words text-[12px] leading-relaxed text-body/70 md:mt-3 md:text-[16px]">
                    {item.body}
                  </p>
                  <p className="mt-2 break-words text-[11px] leading-snug text-muted md:mt-3 md:text-[13px]">
                    Izvor: {item.source}
                  </p>
                </Reveal>
              ))}
            </ol>
          </div>

          {/* ------------------------------------ right: where to check */}
          <div className="min-w-0">
            <Reveal tier="heading">
              <h2 className="font-display break-words text-[length:clamp(1.25rem,3vw,2.5rem)] leading-[1.08] text-body text-center">
                Gdje provjeriti
              </h2>
              <p className="mt-4 max-w-[58ch] break-words text-[12px] italic leading-relaxed text-body/70 md:mt-6 md:text-lg">
                {SOURCES_INTRO}
              </p>
            </Reveal>

            <div className="mt-5 grid grid-cols-1 gap-px border border-line bg-line md:mt-10">
              {officialSources.map((item, i) => (
                <Reveal
                  key={item.href}
                  as="article"
                  tier="card"
                  delay={i * 0.08}
                  className="bg-surface transition-colors duration-300 hover:bg-surface-alt"
                >
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex h-full flex-col p-3 sm:p-5 md:p-8"
                  >
                    <div className="flex items-center gap-2 md:gap-3">
                      <span className="font-eyebrow min-w-0 break-words text-[11px] tracking-[0.1em] text-copper md:text-xs md:tracking-[0.18em]">
                        {item.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-px flex-1 bg-line"
                      />
                    </div>

                    <h3 className="font-display mt-3 break-words text-[15px] leading-snug text-body md:mt-5 md:text-xl">
                      {item.title}
                    </h3>

                    <p className="mt-2 flex-1 break-words text-[12px] leading-relaxed text-body/65 md:mt-3 md:text-[15px]">
                      {item.description}
                    </p>

                    <span className="mt-4 inline-flex min-w-0 items-center gap-1 border-t border-line pt-3 text-[12px] font-semibold text-signal-ink md:mt-6 md:gap-1.5 md:pt-5 md:text-[14px]">
                      <span className="min-w-0 break-all">
                        {new URL(item.href).hostname.replace("www.", "")}
                      </span>
                      <ArrowUpRight
                        size={15}
                        className="shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </a>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
