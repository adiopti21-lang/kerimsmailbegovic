/* Exercises the /api/chat rate limits for real.

   Asserting the code "looks right" is not evidence — this fires actual
   requests and checks the boundary behaves as designed:

     - a valid initiative is accepted
     - a 2nd initiative within 30 days is refused (monthlyInitiative = 1)
     - the refusal tells the citizen WHEN they can send again
     - a short initiative is refused BEFORE it burns the single slot
     - an initiative with no location is refused
     - the burst limit trips on rapid general questions
     - questions still flow after the initiative slot is used (separate tiers)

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

const initiative = (n) => ({
  name: "Test Građanin",
  contact: "test@example.com",
  neighbourhood: "Vratnik",
  message:
    `Stepenište u ulici Testna ${n} je oštećeno i bez rasvjete. ` +
    "Potrebna je sanacija i postavljanje javne rasvjete.",
  origin: "initiative",
});

console.log("\n1. initiative monthly cap (1 / 30 days)");
{
  const ip = "203.0.113.10";
  const first = await post(initiative(1), ip);
  check("first proposal accepted", first.status === 200, `got ${first.status}`);

  const second = await post(initiative(2), ip);
  check("second proposal refused", second.status === 429, `got ${second.status}`);
  check(
    "refusal says 'ovaj mjesec'",
    /ovaj mjesec/i.test(second.json?.error ?? ""),
    JSON.stringify(second.json)
  );
  check(
    "refusal gives a date to return",
    /od \d/.test(second.json?.error ?? ""),
    JSON.stringify(second.json)
  );
}

console.log("\n2. validation runs BEFORE the slot is spent");
{
  const ip = "203.0.113.20";
  const short = await post(
    { ...initiative(1), message: "Popravite ulicu." },
    ip
  );
  check("short proposal refused", short.status === 400, `got ${short.status}`);

  const noLoc = await post({ ...initiative(1), neighbourhood: "" }, ip);
  check("proposal without location refused", noLoc.status === 400, `got ${noLoc.status}`);

  // If either reject had consumed the single slot, this would 429.
  const real = await post(initiative(1), ip);
  check("slot still available after rejects", real.status === 200, `got ${real.status}`);
}

console.log("\n2b. using the initiative slot does not block chat");
{
  const ip = "203.0.113.25";
  const prop = await post(initiative(1), ip);
  check("proposal accepted", prop.status === 200, `got ${prop.status}`);
  const q = await post(
    {
      name: "Test",
      contact: "t@example.com",
      message: "Kada je sljedeća sjednica Vijeća?",
      origin: "chat-widget",
    },
    ip
  );
  check("question still accepted after proposal", q.status === 200, `got ${q.status}`);
}

console.log("\n3. burst limit on general questions (5/min)");
{
  const ip = "203.0.113.30";
  const codes = [];
  for (let i = 0; i < 7; i++) {
    const r = await post(
      {
        name: "Test",
        contact: "t@example.com",
        message: `Pitanje broj ${i} o Starom Gradu.`,
        origin: "chat-widget",
      },
      ip
    );
    codes.push(r.status);
  }
  check(
    "first 5 accepted, then 429",
    codes.slice(0, 5).every((c) => c === 200) && codes[5] === 429,
    codes.join(",")
  );
}

console.log("\n4. limits are per-address, not global");
{
  const r = await post(initiative(1), "203.0.113.99");
  check("fresh address unaffected", r.status === 200, `got ${r.status}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
