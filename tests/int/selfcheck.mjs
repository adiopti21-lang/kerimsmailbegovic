// Proves the .int tests work without real services: starts local stubs, runs
// the int project against them and prints the summary.
//
//   node tests/int/selfcheck.mjs          stubs answer like the real services
//   node tests/int/selfcheck.mjs fail     stubs answer with failures (tests must go red)
//
// Needs a Node that strips TypeScript types (22.18+ / 23.6+).

import { spawn } from "node:child_process";
import { startStubs } from "./_stubs.ts";

const mode = process.argv[2] === "fail" ? "fail" : "ok";
const stubs = await startStubs(mode);

const env = { ...process.env, ...stubs.env };
delete env.NEXT_PUBLIC_WEB3FORMS_KEY;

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

if (mode === "fail") {
  console.log(code === 0 ? "UNEXPECTED: tests stayed green against failing stubs" : "RED as expected");
  process.exit(code === 0 ? 1 : 0);
}
process.exit(code);
