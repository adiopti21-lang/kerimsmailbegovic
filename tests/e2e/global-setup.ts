import { execSync } from "node:child_process";
import { existsSync } from "node:fs";

/* Builds the production bundle once (default distDir .next, with the test form key).
   REBUILD=1 forces a fresh build. Specs that need another build variant
   (e.g. no form key) build it themselves into their own NEXT_DIST_DIR. */
export default async function globalSetup() {
  if (process.env.SKIP_BUILD === "1") return;
  if (existsSync(".next/BUILD_ID") && process.env.REBUILD !== "1") return;
  execSync("node_modules/.bin/next build", {
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_WEB3FORMS_KEY: process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "test-key" },
  });
}
