import "./setup-rtl";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import InicijativaForm from "@/components/InicijativaForm";
import { initiativeForm as t } from "@/content/site";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("next/script", () => ({ default: () => null }));

const fetchMock = vi.fn();

beforeEach(() => {
  push.mockReset();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("NEXT_PUBLIC_WEB3FORMS_KEY", "real-key");
  vi.stubEnv("NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const form = (c: HTMLElement) => c.querySelector("form") as HTMLFormElement;
const q = (c: HTMLElement, sel: string) => c.querySelector(sel) as HTMLInputElement;

async function fillAll(c: HTMLElement) {
  const u = userEvent.setup();
  await u.type(q(c, '[name="ime"]'), "Test Osoba");
  await u.type(q(c, '[name="email"]'), "test@example.com");
  await u.type(q(c, '[name="telefon"]'), "061000000");
  await u.type(q(c, '[name="adresa"]'), "Testna ulica 1");
  await u.type(q(c, '[name="naslov"]'), "Testna inicijativa");
  await u.selectOptions(q(c, '[name="kategorija"]'), t.categories[0]);
  await u.type(q(c, '[name="lokacija"]'), "MZ Test");
  await u.type(q(c, '[name="opis"]'), "Opis problema");
  await u.type(q(c, '[name="prijedlog"]'), "Prijedlog rješenja");
  return u;
}

/* What the Web3Forms client script does: puts the token field into the captcha box. */
function setCaptcha(c: HTMLElement, token: string) {
  const ta = document.createElement("textarea");
  ta.name = "h-captcha-response";
  ta.value = token;
  c.querySelector(".h-captcha")!.appendChild(ta);
}

const submit = (u: ReturnType<typeof userEvent.setup>) => u.click(screen.getByRole("button", { name: t.submitLabel }));

describe("InicijativaForm", () => {
  it("unticked consent: nothing is sent and the consent error is visible", async () => {
    const { container } = render(<InicijativaForm />);
    const u = await fillAll(container);
    setCaptcha(container, "token");
    await submit(u);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect((await screen.findByTestId("gdpr-error")).textContent).toMatch(/saglasnost/i);
  });

  it("no key: the submit button is disabled and the form says it is unavailable", () => {
    vi.stubEnv("NEXT_PUBLIC_WEB3FORMS_KEY", "");
    render(<InicijativaForm />);
    expect((screen.getByRole("button", { name: t.submitLabel }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId("form-unavailable").textContent).toMatch(/nije dostupan/i);
  });

  it("captcha unsolved: submit is blocked with the captcha error", async () => {
    const { container } = render(<InicijativaForm />);
    const u = await fillAll(container);
    setCaptcha(container, "");
    await u.click(q(container, 'input[name="gdpr"]'));
    await submit(u);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(await screen.findByTestId("captcha-error")).toBeTruthy();
  });

  it("honeypot filled: no request, still goes to the thank-you page", async () => {
    const { container } = render(<InicijativaForm />);
    const u = await fillAll(container);
    setCaptcha(container, "token");
    await u.click(q(container, 'input[name="gdpr"]'));
    await u.click(q(container, 'input[name="botcheck"]'));
    await submit(u);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][0]).toMatch(/^\/hvala\?ref=INI-\d{6}-[A-Z2-9]{4}$/);
  });

  it("override set: the request carries the override key and a [TEST] subject", async () => {
    vi.stubEnv("NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE", "override-key");
    const { container } = render(<InicijativaForm />);
    const u = await fillAll(container);
    setCaptcha(container, "token");
    await u.click(q(container, 'input[name="gdpr"]'));
    await submit(u);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = fetchMock.mock.calls[0][1].body as FormData;
    expect(body.get("access_key")).toBe("override-key");
    expect(String(body.get("subject"))).toMatch(/^\[TEST\] /);
    expect(body.get("GDPR saglasnost")).toBe("Da");
    await waitFor(() => expect(push).toHaveBeenCalled());
  });

  it("no override: the request carries the real key and no [TEST] prefix", async () => {
    const { container } = render(<InicijativaForm />);
    const u = await fillAll(container);
    setCaptcha(container, "token");
    await u.click(q(container, 'input[name="gdpr"]'));
    await submit(u);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = fetchMock.mock.calls[0][1].body as FormData;
    expect(body.get("access_key")).toBe("real-key");
    expect(String(body.get("subject"))).not.toContain("[TEST]");
  });
});
