import { describe, it, expect } from "vitest";
import { makeRef, resolveFormKey, validate, buildPayload, type FormFields } from "@/lib/inicijativa/payload";

const PLACEHOLDER = "OVDJE_CE_KORISNIK_UBACITI_KLJUC";

const fields = (over: Partial<FormFields> = {}): FormFields => ({
  tip: "Građanin",
  ime: "Test Osoba",
  email: "test@example.com",
  telefon: "061000000",
  adresa: "Testna ulica 1",
  naslov: "Testna inicijativa",
  kategorija: "Komunalna infrastruktura",
  lokacija: "MZ Test",
  opis: "Opis problema",
  prijedlog: "Prijedlog rješenja",
  obrazlozenje: "",
  consent: true,
  captcha: "token",
  ...over,
});

describe("makeRef", () => {
  it("has the form INI-YYMMDD-XXXX", () => {
    expect(makeRef(new Date(2026, 10, 20), () => 0.5)).toMatch(/^INI-\d{6}-[A-Z2-9]{4}$/);
  });

  it("encodes the local date as YYMMDD, zero-padded", () => {
    expect(makeRef(new Date(2026, 10, 20), () => 0).startsWith("INI-261120-")).toBe(true);
    expect(makeRef(new Date(2031, 0, 5), () => 0).startsWith("INI-310105-")).toBe(true);
  });

  it("draws the four characters from rand, in order", () => {
    const seq = [0, 0.999, 0, 0.999];
    let i = 0;
    const ref = makeRef(new Date(2026, 0, 1), () => seq[i++]);
    expect(i).toBe(4);
    const [a, b, c, d] = ref.slice(-4);
    expect(a).toBe(c);
    expect(b).toBe(d);
    expect(a).not.toBe(b);
  });

  it("never uses look-alike characters (0, O, 1, I)", () => {
    for (let n = 0; n < 200; n++) {
      expect(makeRef(new Date(2026, 0, 1), Math.random).slice(-4)).not.toMatch(/[01OI]/);
    }
  });
});

describe("resolveFormKey", () => {
  it("override and key set: override wins, test mode", () => {
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY: "real", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "test-key" })).toEqual({
      key: "test-key",
      test: true,
    });
  });
  it("only override set: override, test mode", () => {
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "test-key" })).toEqual({ key: "test-key", test: true });
  });
  it("only key set: the key, not test", () => {
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY: "real" })).toEqual({ key: "real", test: false });
  });
  it("neither set: null", () => {
    expect(resolveFormKey({})).toBeNull();
  });
  it("empty or blank override falls back to the key", () => {
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY: "real", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "" })).toEqual({ key: "real", test: false });
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY: "real", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "  " })).toEqual({ key: "real", test: false });
  });
  it("empty key and empty override: null", () => {
    expect(resolveFormKey({ NEXT_PUBLIC_WEB3FORMS_KEY: "", NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: "" })).toBeNull();
  });
});

describe("buildPayload", () => {
  const opts = { test: false, ref: "INI-261120-ABCD" };

  it("carries the key and the reference number", () => {
    const p = buildPayload(fields(), "real", opts);
    expect(p.access_key).toBe("real");
    expect(p["Referentni broj"]).toBe("INI-261120-ABCD");
    expect(p.subject).toContain("INI-261120-ABCD");
    expect(p.subject).toContain("Testna inicijativa");
  });

  it("maps consent to Da / Ne from the box", () => {
    expect(buildPayload(fields({ consent: true }), "k", opts)["GDPR saglasnost"]).toBe("Da");
    expect(buildPayload(fields({ consent: false }), "k", opts)["GDPR saglasnost"]).toBe("Ne");
  });

  it("prefixes the subject with [TEST] only in test mode", () => {
    expect(buildPayload(fields(), "k", { ...opts, test: true }).subject.startsWith("[TEST] ")).toBe(true);
    expect(buildPayload(fields(), "k", { ...opts, test: false }).subject).not.toContain("[TEST]");
  });

  it("never contains the placeholder key string", () => {
    for (const test of [true, false]) {
      expect(JSON.stringify(buildPayload(fields(), "k", { ...opts, test }))).not.toContain(PLACEHOLDER);
    }
  });

  it("falls back to a dash for an empty rationale and forwards the captcha token", () => {
    const p = buildPayload(fields({ obrazlozenje: "" }), "k", opts);
    expect(p["Obrazloženje"]).toBe("—");
    expect(p["h-captcha-response"]).toBe("token");
  });
});

describe("validate", () => {
  it("accepts a complete form", () => {
    expect(validate(fields())).toEqual([]);
  });
  it("reports missing consent", () => {
    expect(validate(fields({ consent: false }))).toContain("consent");
  });
  it("reports a missing captcha token", () => {
    expect(validate(fields({ captcha: "" }))).toContain("captcha");
    expect(validate(fields({ captcha: "   " }))).toContain("captcha");
  });
  it("reports blank required fields but not the optional rationale", () => {
    const errs = validate(fields({ ime: " ", opis: "" }));
    expect(errs).toContain("ime");
    expect(errs).toContain("opis");
    expect(validate(fields({ obrazlozenje: "" }))).toEqual([]);
  });
  it("lists consent before captcha", () => {
    expect(validate(fields({ consent: false, captcha: "" })).slice(0, 2)).toEqual(["consent", "captcha"]);
  });
});
