import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    // Os testes do banco aplicam todas as migrações num Postgres em memória.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
