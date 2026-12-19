import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "server-only": path.resolve(__dirname, "runtime/server-only-test-stub.ts"),
    },
  },
  test: {
    environment: "node",
  },
});
