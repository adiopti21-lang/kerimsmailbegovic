"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { contact, initiativeForm as t } from "@/content/site";

/* ============================================================================
   FORMULAR ZA VIJEĆNIČKU INICIJATIVU — the formal route.

   Submits to Web3Forms, which mails the result to Kerim. The chat
   ("Pitajte Kerima") is the quick route; this is the official one.

   The e-mail is a Web3Forms table: one row per field, in the order appended
   below, labelled with the Bosnian keys used here. Web3Forms (free plan) has
   no custom HTML template, so that fixed order IS the template.

   REFERENCE NUMBER: every submission gets INI-YYMMDD-XXXX (subject line + a
   row in the e-mail + shown on /hvala). Attachments travel by separate e-mail
   quoting it, so they can be matched to the right proposal.

   ATTACHMENTS: file upload is a Web3Forms Pro feature. It is off by default;
   flip ATTACHMENTS_ENABLED once the plan is upgraded and the file input
   appears and is sent as "attachment" (5 MB default limit).
   ========================================================================== */

/* TEST ključ (forma kerim-site-test → adi.opti21@gmail.com). Za produkciju:
   napraviti novu formu na Kerimov e-mail i zamijeniti ovaj ključ. */
const WEB3FORMS_ACCESS_KEY = "504c8153-731c-4a81-b0fd-36dc29ceb9bc";
const ATTACHMENTS_ENABLED = false;

const input =
  "w-full border border-line bg-surface-alt px-4 py-3 text-[15px] text-body placeholder:text-muted focus:border-signal focus:outline-none";

function Field({
  id,
  label,
  optional,
  className = "",
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="font-eyebrow mb-2 block text-muted">
        {label}
        {optional && <span className="ml-2 normal-case opacity-70">(opciono)</span>}
      </label>
      {children}
    </div>
  );
}

export default function InicijativaForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");

    if (!WEB3FORMS_ACCESS_KEY) {
      setError(t.notConfigured);
      return;
    }

    const f = new FormData(e.currentTarget);
    const get = (k: string) => String(f.get(k) ?? "").trim();

    /* Reference number: ties a later e-mail attachment to this submission.
       Date + 4 chars without look-alikes (no 0/O, 1/I) so it survives being
       read out or retyped. */
    const d = new Date();
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)))
      .map((n) => alphabet[n % alphabet.length])
      .join("");
    const ref = `INI-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}-${rand}`;

    const out = new FormData();
    out.append("access_key", WEB3FORMS_ACCESS_KEY);
    out.append("subject", `${t.subjectPrefix} ${ref}: ${get("naslov")}`);
    out.append("from_name", t.fromName);
    if (f.get("botcheck")) out.append("botcheck", "true");

    /* Order here = row order in the e-mail. */
    out.append("Referentni broj", ref);
    out.append("Tip podnosioca", get("tip"));
    out.append("name", get("ime"));
    out.append("email", get("email"));
    out.append("Telefon", get("telefon"));
    out.append("Adresa prebivališta", get("adresa"));
    out.append("Naslov inicijative", get("naslov"));
    out.append("Kategorija problema", get("kategorija"));
    out.append("Lokacija", get("lokacija"));
    out.append("Opis problema", get("opis"));
    out.append("Prijedlog rješenja", get("prijedlog"));
    out.append("Obrazloženje", get("obrazlozenje") || "—");
    out.append("GDPR saglasnost", "Da");

    if (ATTACHMENTS_ENABLED) {
      const file = f.get("prilog");
      if (file instanceof File && file.size > 0) out.append("attachment", file);
    }

    setBusy(true);
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: out,
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        router.push(`/hvala?ref=${ref}`);
        return;
      }
      setError(t.error);
    } catch {
      setError(t.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="border border-line bg-surface shadow-sm"
      aria-label={t.title}
    >
      <div className="bg-surface-brand px-6 py-5 text-white md:px-8">
        <h3 className="font-display text-xl leading-snug">{t.title}</h3>
        <p className="mt-1.5 max-w-[60ch] text-[14px] leading-relaxed text-white/70">
          {t.intro}
        </p>
      </div>

      <div className="grid gap-5 p-6 md:grid-cols-2 md:p-8">
        <fieldset className="md:col-span-2">
          <legend className="font-eyebrow mb-3 text-muted">Tip podnosioca</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {t.senderTypes.map((type, i) => (
              <label
                key={type}
                className="flex cursor-pointer items-center gap-2 text-[15px] text-body"
              >
                <input
                  type="radio"
                  name="tip"
                  value={type}
                  defaultChecked={i === 0}
                  required
                  className="h-4 w-4 accent-[var(--color-signal)]"
                />
                {type}
              </label>
            ))}
          </div>
        </fieldset>

        <Field id="if-ime" label="Ime i prezime / Naziv">
          <input id="if-ime" name="ime" type="text" required autoComplete="name" className={input} />
        </Field>
        <Field id="if-email" label="E-mail adresa">
          <input id="if-email" name="email" type="email" required autoComplete="email" className={input} />
        </Field>
        <Field id="if-tel" label="Broj telefona">
          <input id="if-tel" name="telefon" type="tel" required autoComplete="tel" className={input} />
        </Field>
        <Field id="if-adresa" label="Adresa prebivališta">
          <input id="if-adresa" name="adresa" type="text" required autoComplete="street-address" className={input} />
        </Field>

        <Field id="if-naslov" label="Naslov inicijative" className="md:col-span-2">
          <input id="if-naslov" name="naslov" type="text" required className={input} />
        </Field>

        <Field id="if-kat" label="Kategorija problema">
          <select id="if-kat" name="kategorija" required defaultValue="" className={input}>
            <option value="" disabled>
              Odaberite kategoriju
            </option>
            {t.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
        <Field id="if-lok" label="Lokacija (ulica, mjesna zajednica)">
          <input id="if-lok" name="lokacija" type="text" required className={input} />
        </Field>

        <Field id="if-opis" label="Opis problema" className="md:col-span-2">
          <textarea id="if-opis" name="opis" rows={4} required className={`${input} resize-y`} />
        </Field>
        <Field id="if-prij" label="Prijedlog rješenja" className="md:col-span-2">
          <textarea id="if-prij" name="prijedlog" rows={4} required className={`${input} resize-y`} />
        </Field>
        <Field id="if-obr" label="Obrazloženje" optional className="md:col-span-2">
          <textarea id="if-obr" name="obrazlozenje" rows={3} className={`${input} resize-y`} />
        </Field>

        {ATTACHMENTS_ENABLED ? (
          <Field id="if-prilog" label="Prilog" optional className="md:col-span-2">
            <input
              id="if-prilog"
              name="prilog"
              type="file"
              accept="image/*,.pdf"
              className={`${input} file:mr-4 file:border-0 file:bg-signal file:px-4 file:py-1.5 file:text-white`}
            />
          </Field>
        ) : (
          <p className="text-[13px] leading-relaxed text-muted md:col-span-2">
            {t.attachmentNote}
          </p>
        )}

        {/* Honeypot — visually hidden, not display:none, so bots see it. */}
        <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <label htmlFor="if-botcheck">Ne označavajte</label>
          <input id="if-botcheck" name="botcheck" type="checkbox" tabIndex={-1} autoComplete="off" />
        </div>

        <div className="md:col-span-2">
          <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-relaxed text-body">
            <input
              type="checkbox"
              name="gdpr"
              required
              className="mt-1 h-4 w-4 shrink-0 accent-[var(--color-signal)]"
            />
            <span>{t.consentLabel}</span>
          </label>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            {t.privacyNotice}{" "}
            <a href={`mailto:${contact.email}`} className="link-underline font-semibold text-signal-ink">
              {contact.email}
            </a>
          </p>
        </div>

        {error && (
          <p role="alert" className="border-l-2 border-copper bg-copper/10 px-4 py-3 text-[14px] text-body md:col-span-2">
            {error}
          </p>
        )}

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="press inline-flex items-center gap-2 bg-signal px-7 py-3.5 text-[15px] font-semibold text-white transition-colors duration-200 hover:bg-navy disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? t.sendingLabel : t.submitLabel}
            {!busy && <Send size={16} />}
          </button>
        </div>
      </div>
    </form>
  );
}
