import { ArrowUpRight } from "lucide-react";
import { officialSources } from "@/content/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

/* Replaces the placeholder news feed. Every card here points at a real,
   checkable destination — useful to a citizen today. When Kerim starts
   publishing posts this becomes the news list. */

export default function OfficialSources() {
  return (
    <section id="izvori" className="bg-surface-alt py-20 md:py-28">
      <div className="shell">
        <SectionHeading
          eyebrow="Zvanični izvori"
          title="Gdje provjeriti"
          intro="Odluke Vijeća, nadležnosti općine i javni pozivi objavljuju se na zvaničnim adresama. Ovdje su direktni linkovi."
        />

        <div className="mt-14 grid gap-px border border-line bg-line md:grid-cols-3">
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
                className="group flex h-full flex-col p-7 md:p-8"
              >
                <div className="flex items-center gap-3">
                  <span className="font-eyebrow text-copper">{item.label}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-line" />
                </div>

                <h3 className="font-display mt-5 text-xl leading-snug text-body">
                  {item.title}
                </h3>

                <p className="mt-3 flex-1 text-[15px] leading-relaxed text-body/65">
                  {item.description}
                </p>

                <span className="mt-6 inline-flex items-center gap-1.5 border-t border-line pt-5 text-[14px] font-semibold text-signal-ink">
                  {new URL(item.href).hostname.replace("www.", "")}
                  <ArrowUpRight
                    size={15}
                    className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
