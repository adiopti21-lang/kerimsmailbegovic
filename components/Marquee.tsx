import { profile, mjesneZajednice } from "@/content/site";

/* A slow band naming all 16 mjesne zajednice of Stari Grad. The one piece of
   pure atmosphere on the page, and it earns its place by naming the actual
   neighbourhoods a resident would look for. Pauses on hover; frozen under
   reduced motion via the global media query. */

export default function Marquee() {
  const run = [...mjesneZajednice, ...mjesneZajednice];

  return (
    <section
      aria-label={`Mjesne zajednice Općine ${profile.municipality}`}
      className="overflow-hidden border-y border-line bg-surface-alt py-5"
    >
      <div className="marquee-track flex w-max items-center gap-10 whitespace-nowrap">
        {run.map((name, i) => (
          <span key={i} className="flex items-center gap-10">
            <span className="font-display text-xl text-body/45">{name}</span>
            <span aria-hidden="true" className="h-1.5 w-1.5 bg-copper" />
          </span>
        ))}
      </div>
    </section>
  );
}
