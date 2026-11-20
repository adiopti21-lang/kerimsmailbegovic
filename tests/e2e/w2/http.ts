import { request } from "node:http";

export type Raw = { status: number; body: string; headers: Record<string, string | string[] | undefined> };

/** POST with full control over headers and framing (Playwright/fetch would normalise Content-Length and chunking).
 *  `chunks` are written one by one; `chunked: true` sends no Content-Length (Transfer-Encoding: chunked). */
export function rawPost(
  port: number,
  path: string,
  opts: { headers?: Record<string, string>; chunks: Buffer[]; chunked?: boolean },
): Promise<Raw> {
  return new Promise((resolve, reject) => {
    const total = opts.chunks.reduce((n, c) => n + c.length, 0);
    const headers: Record<string, string> = { ...(opts.headers ?? {}) };
    if (!opts.chunked && !("content-length" in headers)) headers["content-length"] = String(total);
    const req = request({ host: "127.0.0.1", port, path, method: "POST", headers }, (res) => {
      let b = "";
      res.on("data", (d) => (b += d));
      res.on("end", () => resolve({ status: res.statusCode ?? 0, body: b, headers: res.headers }));
    });
    let answered = false;
    req.on("response", () => (answered = true));
    // The server may answer 413 and hang up before we finish writing: that is the behaviour under test, not an error.
    req.on("error", (e) => { if (!answered) reject(e); });
    for (const c of opts.chunks) req.write(c);
    req.end();
  });
}

export const VALID = {
  name: "Test Građanin",
  contact: "test@example.com",
  neighbourhood: "Baščaršija",
  message: "Poruka za test 12345", // 20 characters
  website: "",
  origin: "chat-widget",
};
