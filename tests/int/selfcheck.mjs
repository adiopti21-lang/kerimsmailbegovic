// Proves the .int tests work without real services: starts local stubs, runs
// the int project against them and prints the summary.
//
//   node tests/int/selfcheck.mjs          stubs answer like the real services
//   node tests/int/selfcheck.mjs fail     stubs answer with failures (tests must go red)
//   node tests/int/selfcheck.mjs plan     Web3Forms refuses server-side use (I1.02 must say so)
//
// Needs a Node that strips TypeScript types (22.18+ / 23.6+).

import { spawn } from "node:child_process";
import { startStubs } from "./_stubs.ts";

const mode = ["fail", "plan"].includes(process.argv[2]) ? process.argv[2] : "ok";
const stubs = await startStubs(mode);

const env = { ...process.env, ...stubs.env };
delete env.NEXT_PUBLIC_WEB3FORMS_KEY;
delete env.NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE;

const child = spawn("npx", ["vitest", "run", "--project", "int", "--reporter=verbose"], {
  env,
  stdio: ["ignore", "pipe", "pipe"],
});

let out = "";
child.stdout.on("data", (d) => (out += d));
child.stderr.on("data", (d) => (out += d));

const code = await new Promise((resolve) => child.on("close", resolve));
await stubs.close();

const plain = out.replace(/\x1b\[[0-9;]*m/g, "");
const lines = plain.split("\n").filter((l) => /I1\.\d\d|Tests |Test Files|FAIL|Error/.test(l));
console.log(lines.join("\n"));
console.log(`\nselfcheck mode=${mode}  stub hits: ${JSON.stringify(stubs.hits)}  vitest exit=${code}`);

if (mode === "plan") {
  const finding = /SETUP FINDING/.test(plain) && /1 failed \| 7 passed/.test(plain);
  console.log(finding ? "OK: only I1.02 failed, with the SETUP FINDING message" : "UNEXPECTED result for plan mode");
  process.exit(finding ? 0 : 1);
}
if (mode === "fail") {
  console.log(code === 0 ? "UNEXPECTED: tests stayed green against failing stubs" : "RED as expected");
  process.exit(code === 0 ? 1 : 0);
}
const want = { web3forms: 1, slack: 2, telegram: 1, site: 2 };
const hitsOk = Object.entries(want).every(([k, n]) => stubs.hits[k] === n);
if (!hitsOk) console.log(`UNEXPECTED stub hits, wanted ${JSON.stringify(want)}`);
process.exit(code || (hitsOk ? 0 : 1));
