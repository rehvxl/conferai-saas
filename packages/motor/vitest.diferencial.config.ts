import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/diferencial.test.ts", "test/simples/diferencial.test.ts"],
    testTimeout: 120_000,
  },
});
