import { initiativeForm as t } from "@/content/site";

/* Pure logic of the initiative form: reference number, key routing, validation
   and the Web3Forms payload. No DOM, no network. */

export type FormFields = {
  tip: string;
  ime: string;
  email: string;
  telefon: string;
  adresa: string;
  naslov: string;
  kategorija: string;
  lokacija: string;
  opis: string;
  prijedlog: string;
  obrazlozenje: string;
  consent: boolean;
  captcha: string;
};

export type FormError = "consent" | "captcha" | (typeof REQUIRED)[number];

export type FormEnv = {
  NEXT_PUBLIC_WEB3FORMS_KEY?: string;
  NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE?: string;
};

const REQUIRED = ["tip", "ime", "email", "telefon", "adresa", "naslov", "kategorija", "lokacija", "opis", "prijedlog"] as const;

/* No look-alikes (0/O, 1/I): the reference survives being read out or retyped. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** INI-YYMMDD-XXXX; `rand` returns a number in [0, 1). */
export function makeRef(date: Date, rand: () => number): string {
  const yy = String(date.getFullYear()).slice(2);
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return `INI-${yy}${mm}${dd}-${suffix}`;
}

/** Override key (test mode) beats the deployment key; neither means the form is unavailable. */
export function resolveFormKey(env: FormEnv): { key: string; test: boolean } | null {
  const override = env.NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE?.trim();
  if (override) return { key: override, test: true };
  const key = env.NEXT_PUBLIC_WEB3FORMS_KEY?.trim();
  return key ? { key, test: false } : null;
}

/** Consent first, then captcha, then blank required fields. Empty list = valid. */
export function validate(f: FormFields): FormError[] {
  const errors: FormError[] = [];
  if (!f.consent) errors.push("consent");
  if (!f.captcha.trim()) errors.push("captcha");
  for (const k of REQUIRED) if (!f[k].trim()) errors.push(k);
  return errors;
}

/** Field order here = row order in the e-mail. */
export function buildPayload(
  f: FormFields,
  key: string,
  { test, ref }: { test: boolean; ref: string },
): Record<string, string> {
  return {
    access_key: key,
    subject: `${test ? "[TEST] " : ""}${t.subjectPrefix} ${ref}: ${f.naslov}`,
    from_name: t.fromName,
    "Referentni broj": ref,
    "Tip podnosioca": f.tip,
    name: f.ime,
    email: f.email,
    Telefon: f.telefon,
    "Adresa prebivališta": f.adresa,
    "Naslov inicijative": f.naslov,
    "Kategorija problema": f.kategorija,
    Lokacija: f.lokacija,
    "Opis problema": f.opis,
    "Prijedlog rješenja": f.prijedlog,
    Obrazloženje: f.obrazlozenje || "—",
    "GDPR saglasnost": f.consent ? "Da" : "Ne",
    "h-captcha-response": f.captcha,
  };
}
