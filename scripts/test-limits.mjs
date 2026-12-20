/* Exercises the /api/chat rate limits for real.

   Asserting the code "looks right" is not evidence — this fires actual
   requests and checks the boundary behaves as designed:

     - a short message is refused BEFORE it spends a slot
     - the burst limit trips on rapid messages (5/min)
     - limits are per-address, not global

   (Formal initiatives no longer go through this endpoint — they use the form.)

   Run: node scripts/test-limits.mjs */

const BASE = process.env.BASE ?? "http://localhost:3002";

let pass = 0;
let fail = 0;

function check(label, cond, detail = "") {
  if (cond) {
    pass++;
    console.log(`  PASS  ${label}`);
  } else {
    fail++;
    console.log(`  FAIL  ${label} ${detail}`);
  }
}

async function post(body, ip) {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const question = (n) => ({
  name: "Test",
  contact: "t@example.com",
  message: `Pitanje broj ${n} o Starom Gradu.`,
  origin: "chat-widget",
});

console.log("\n1. validation runs BEFORE the slot is spent");
{
  const ip = "203.0.113.20";
  let firstStatus = 0;
  for (let i = 0; i < 6; i++) {
    const short = await post({ ...question(i), message: "Ne" }, ip);
    if (i === 0) firstStatus = short.status;
  }
  check("short message refused", firstStatus === 400, `got ${firstStatus}`);

  // If the six rejects had burned slots, this would 429.
  const real = await post(question(1), ip);
  check("slot still available after rejects", real.status === 200, `got ${real.status}`);
}

console.log("\n2. burst limit (5/min)");
{
  const ip = "203.0.113.30";
  const codes = [];
  for (let i = 0; i < 7; i++) {
    const r = await post(question(i), ip);
    codes.push(r.status);
  }
  check(
    "first 5 accepted, then 429",
    codes.slice(0, 5).every((c) => c === 200) && codes[5] === 429,
    codes.join(",")
  );
}

console.log("\n3. limits are per-address, not global");
{
  const r = await post(question(1), "203.0.113.99");
  check("fresh address unaffected", r.status === 200, `got ${r.status}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
