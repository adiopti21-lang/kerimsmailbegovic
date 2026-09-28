"use client";

import { FilePlus2, ArrowRight } from "lucide-react";
import { contact } from "@/content/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import InitiativeJourney from "./InitiativeJourney";

/* One inbox, one code path — there is no separate form. This section opens
   the chat widget in "initiative" mode, so a proposal arrives tagged as a
   proposal rather than as a general question.

   The CONTACT column that used to sit on the right is gone for good: the
   footer directly below carries the same address, phone and e-mail, and
   having them twice within one screen made the page look padded rather than
   thorough. What sits there now answers the question the copy leaves open —
   what actually happens to a proposal once it is sent. */

export function openInitiative() {
  window.dispatchEvent(
    new CustomEvent("open-chat", { detail: { mode: "initiative" } })
  );
}

export default function Contact() {
  return (
    <section id="kontakt" className="bg-surface-brand py-20 text-white md:py-28">
      <div className="shell">
        {/* Two columns from `lg`. Each half is held to a readable measure —
            a single column across 1700px would leave the CTA stranded. */}
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-20">
          <div className="max-w-[46rem]">
            <SectionHeading
              eyebrow="Inicijativa"
              title={contact.heading}
              intro={contact.intro}
              tone="dark"
            />

            <Reveal delay={0.1} className="mt-10">
              <button
                type="button"
                onClick={openInitiative}
                className="press group inline-flex items-center gap-3 bg-signal px-7 py-4 text-[15px] font-semibold tracking-tight text-white transition-colors duration-200 hover:bg-white hover:text-navy"
              >
                <FilePlus2 size={18} />
                {contact.ctaLabel}
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1"
                />
              </button>
              <p className="mt-4 max-w-[46ch] text-[14px] leading-relaxed text-white/55">
                {contact.limitNote}
              </p>
            </Reveal>
          </div>

          <Reveal tier="card" delay={0.18}>
            <InitiativeJourney />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
