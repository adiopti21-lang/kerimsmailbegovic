import { stats } from "@/content/site";
import Reveal from "./Reveal";

export default function Stats() {
  return (
    <section className="bg-surface py-16 md:py-20">
      <div className="shell">
        <dl className="grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 0.08}
              className="bg-surface p-7 md:p-8"
            >
              <dt className="font-eyebrow mb-4 text-muted">{s.label}</dt>
              <dd>
                <span className="font-display block text-5xl leading-none text-signal md:text-[3.25rem]">
                  {s.value}
                </span>
                <span className="mt-3 block text-sm leading-relaxed text-body/65">
                  {s.note}
                </span>
                <span className="mt-3 block text-[11px] leading-snug text-muted">
                  Izvor: {s.source}
                </span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
