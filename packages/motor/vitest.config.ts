import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    exclude: ["test/diferencial.test.ts", "test/simples/diferencial.test.ts"],
  },
});
