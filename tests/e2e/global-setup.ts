import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { NEXT_BUILD_CMD } from "./_helpers";

/* Builds the production bundle once (default distDir .next, with the test form key).
   REBUILD=1 forces a fresh build. Specs that need another build variant
   (e.g. no form key) build it themselves into their own NEXT_DIST_DIR. */
export default async function globalSetup() {
  if (process.env.SKIP_BUILD === "1") return;
  if (existsSync(".next/BUILD_ID") && process.env.REBUILD !== "1") return;
  execSync(NEXT_BUILD_CMD, {
    stdio: "inherit",
    /* The override is pinned too: a developer's .env.local may carry a real
       test key in it, and Next lets .env.local fill in anything not set here. */
    env: {
      ...process.env,
      NEXT_PUBLIC_WEB3FORMS_KEY: process.env.NEXT_PUBLIC_WEB3FORMS_KEY ?? "test-key",
      NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE: process.env.NEXT_PUBLIC_WEB3FORMS_KEY_OVERRIDE ?? "",
    },
  });
}
