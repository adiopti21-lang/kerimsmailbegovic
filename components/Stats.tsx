import type { CSSProperties } from "react";
import Image from "next/image";
import SkyStill from "./SkyStill";

/* STAT — panorama Sarajeva (bila: četiri kartice sa brojevima).
   Panorama je prozirni isječak ilustracije (bez bijele pozadine, boje i
   raspored nepromijenjeni). Refleksija je ISTA slika okrenuta u CSS-u —
   natpis se ne zrcali jer je poseban, živ tekst (slova su zasebni spanovi).
   Boja: slika se u CSS-u prevodi u plavo-sive tonove (siva dominira).
   Ulazna animacija kreće tek kad sekcija uđe u ekran (SkyStill).
   Teme: u tamnoj temi se tonovi obrnu, pa bliži planovi postaju svijetli a
   daleki tamni — sve se slaže sa podlogom.
   Izgled, tema i pokret žive u globals.css pod `.sk-*`. */

const SKY = "/images/sarajevo-skyline-cutout.webp";
const WORD = "SARAJEVO".split("");

const idx = (i: number) => ({ "--i": i }) as CSSProperties;

export default function Stats() {
  return (
    <section className="bg-surface py-16 md:py-24">
      <div className="shell">
        <div className="sk-stage">
          <SkyStill />
          <div
            className="sk-sky"
            role="img"
            aria-label="Panorama Sarajeva: katedrala, Vijećnica, Latinska ćuprija, minareti i moderni tornjevi"
          >
            <Image
              className="sk-img"
              src={SKY}
              alt=""
              width={688}
              height={288}
              sizes="(min-width: 960px) 900px, 100vw"
              priority={false}
            />
          </div>

          <div className="sk-reflect" aria-hidden="true">
            <div className="sk-reflect-drift">
              <Image
                className="sk-img"
                src={SKY}
                alt=""
                width={688}
                height={288}
                sizes="(min-width: 960px) 900px, 100vw"
              />
            </div>
          </div>

          <p className="sk-wordmark">
            <span className="sr-only">Sarajevo</span>
            <span className="sk-rule" aria-hidden="true" />
            <span className="sk-letters" aria-hidden="true">
              {WORD.map((ch, i) => (
                <span key={i} style={idx(i)}>
                  {ch}
                </span>
              ))}
            </span>
            <span className="sk-rule sk-rule-r" aria-hidden="true" />
          </p>
        </div>
      </div>
    </section>
  );
}
