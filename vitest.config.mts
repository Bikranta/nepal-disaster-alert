// Vitest settings.
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Teaches Vitest what "@/lib/..." means (the same shortcut Next.js uses,
  // defined in tsconfig.json).
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node", // pure functions only, so no fake browser needed yet
    include: ["src/**/*.test.ts"],
  },
});
