import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const alias = { "@": root };

/* Four test projects:
   unit        pure modules, node                 tests/unit/**
   component   React components, jsdom            tests/component/**
   integration route handlers with mocked fetch   tests/integration/**
   int         REAL services (Web3Forms, Slack, Telegram); each test skips itself
               unless its credentials are in the environment   tests/int/** */
export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", environment: "node", include: ["tests/unit/**/*.test.ts"] } },
      {
        plugins: [react()],
        resolve: { alias },
        test: { name: "component", environment: "jsdom", include: ["tests/component/**/*.test.tsx"] },
      },
      { resolve: { alias }, test: { name: "integration", environment: "node", include: ["tests/integration/**/*.test.ts"] } },
      {
        resolve: { alias },
        test: { name: "int", environment: "node", include: ["tests/int/**/*.int.test.ts"], testTimeout: 60_000, fileParallelism: false },
      },
    ],
  },
});
