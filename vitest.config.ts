import path from "node:path";
import { defineConfig } from "vitest/config";

/**
 * The tests run in node, against the real SQL of the core.
 *
 * `expo-sqlite` and `expo-crypto` are native modules, so they are replaced by
 * stubs: the database of the tests is `node:sqlite` and the ids come from
 * `node:crypto`. Everything else — the schema, the repositories and the
 * handlers — is the code of the app.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "expo-sqlite": path.resolve(__dirname, "test/stubs/expo-sqlite.ts"),
      "expo-crypto": path.resolve(__dirname, "test/stubs/expo-crypto.ts"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
