import { describe, expect, it } from "vitest";
import { canSend, endpoints, env, need, title, TEST_TAG } from "./_env";

/* Web3Forms is what components/InicijativaForm.tsx posts to from the browser.
   These tests post to the same service with the same access key. */

const KEY = () => env("WEB3FORMS_KEY") || env("NEXT_PUBLIC_WEB3FORMS_KEY");

const gKey = need(env("WEB3FORMS_KEY") ? "WEB3FORMS_KEY" : "NEXT_PUBLIC_WEB3FORMS_KEY");
const gSend = canSend(env("WEB3FORMS_KEY") ? "WEB3FORMS_KEY" : "NEXT_PUBLIC_WEB3FORMS_KEY");

describe("form delivery (Web3Forms)", () => {
  it.skipIf(gKey.skip)(title("I1.01", "key looks valid: access key is a UUID", gKey), () => {
    expect(KEY()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it.skipIf(gSend.skip)(title("I1.02", "submits a test initiative", gSend), async () => {
    const ref = `INI-TEST-${Date.now().toString(36).toUpperCase()}`;
    const res = await fetch(endpoints.web3forms(), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: KEY(),
        subject: `${TEST_TAG} Inicijativa ${ref}: provjera isporuke`,
        from_name: `${TEST_TAG} integration check`,
        email: "test@example.com",
        message: `${TEST_TAG} Automated delivery check. No action needed. Ref ${ref}.`,
        botcheck: false,
        ref,
      }),
    });
    const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
    const said = `HTTP ${res.status}: ${data?.message ?? "(no message)"}`;
    if (data?.success !== true && (res.status === 403 || /server|not allowed|plan|upgrade|pro\b/i.test(data?.message ?? ""))) {
      expect.fail(
        `SETUP FINDING: Web3Forms refuses server-side submissions on this plan (${said}). ` +
          `The site form posts from the browser and is unaffected; to run this test, ` +
          `use a plan that allows server-side API use. See docs/SETUP-FORM-CHAT.md.`
      );
    }
    expect(data?.success, `Web3Forms did not accept the submission (${said})`).toBe(true);
  });
});
