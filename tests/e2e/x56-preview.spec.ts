import { test, expect } from "@playwright/test";
import { startNext, evidence, shot, type NextServer } from "./_helpers";

/* X5: the dev-only device preview page must not be served in production. */

let server: NextServer;
test.beforeAll(async () => { server = await startNext(3207); });
test.afterAll(async () => { await server?.stop(); });

test("W1.10 preview page is not served in production", async ({ page }, testInfo) => {
  const r = await fetch(server.url + "/preview", { redirect: "manual" });
  expect(r.status).toBe(404);
  await evidence(page, {
    id: "W1.10", title: "GET /preview is 404 on next start (production)", ok: true,
    rows: [["GET", "/preview"], ["status", String(r.status)], ["x-frame-options", r.headers.get("x-frame-options") ?? ""]],
  });
  await shot(page, testInfo);
});
