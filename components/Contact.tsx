"use client";

import { useEffect, useRef, useState } from "react";
import { FilePlus2, ArrowRight, X } from "lucide-react";
import { contact, initiativeForm } from "@/content/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";
import InitiativeJourney from "./InitiativeJourney";
import InicijativaForm from "./InicijativaForm";

/* Two routes, deliberately different: the FORM is the formal one — an official
   layout mailed to Kerim — and the CHAT ("Pitajte Kerima") is the quick one.
   This section's button is the ONLY button for the form; it opens below the
   section's two columns. The chat's "Otvorite formular" link opens it too, via
   the "open-initiative-form" event.

   The CONTACT column that used to sit on the right is gone for good: the
   footer directly below carries the same address, phone and e-mail, and
   having them twice within one screen made the page look padded rather than
   thorough. What sits there now answers the question the copy leaves open —
   what actually happens to a proposal once it is sent. */

export default function Contact() {
  const [showForm, setShowForm] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOpen = () => {
      setShowForm(true);
      // Wait a frame so the form is in the DOM before scrolling to it.
      requestAnimationFrame(() =>
        formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    };
    window.addEventListener("open-initiative-form", onOpen);
    return () => window.removeEventListener("open-initiative-form", onOpen);
  }, []);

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
                onClick={() => setShowForm((v) => !v)}
                aria-expanded={showForm}
                aria-controls="inicijativa-forma"
                className="press group inline-flex items-center gap-3 bg-signal px-7 py-4 text-[15px] font-semibold tracking-tight text-white transition-colors duration-200 hover:bg-white hover:text-navy"
              >
                {showForm ? <X size={18} /> : <FilePlus2 size={18} />}
                {showForm ? initiativeForm.closeLabel : contact.ctaLabel}
                {!showForm && (
                  <ArrowRight
                    size={17}
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  />
                )}
              </button>
              <p className="mt-4 max-w-[46ch] text-[14px] leading-relaxed text-white/55">
                {contact.chatNote}
              </p>
            </Reveal>
          </div>

          <Reveal tier="card" delay={0.18}>
            <InitiativeJourney />
          </Reveal>
        </div>

        <div ref={formRef} className="scroll-mt-28">
          {showForm && (
            <div id="inicijativa-forma" className="mx-auto mt-14 max-w-[56rem] text-body">
              <InicijativaForm />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
