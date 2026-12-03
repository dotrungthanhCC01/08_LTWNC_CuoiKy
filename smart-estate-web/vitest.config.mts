import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      // Thư mục logic chính của FE: phân quyền, hook dùng chung, store, hàm xử lý bộ lọc / lỗi API
      include: [
        "src/lib/permissions.ts",
        "src/lib/axios.ts",
        "src/types/**/*.ts",
        "src/hooks/**/*.ts",
        "src/features/*/store/**/*.ts",
        "src/features/*/lib/**/*.ts",
        "src/components/common/ProtectedRoute.tsx",
        "src/components/common/withRole.tsx",
      ],
      exclude: ["**/*.test.{ts,tsx}"],
      thresholds: { lines: 50, statements: 50, functions: 50, branches: 50 },
    },
  },
});
