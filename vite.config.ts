import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const devPort = Number.parseInt(process.env.ZJ_TEST_PORT ?? "5173", 10);

export default defineConfig({
  plugins: [react()],
  cacheDir: process.env.ZJ_VITE_CACHE_DIR,
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "examples/vanilla/basic/index.html",
        "examples/vanilla/chat/index.html",
        "examples/vanilla/studio/index.html",
      ],
    },
  },
  server: {
    // 避免并行编辑样张时，热更新打断另一页面上的浏览器断言。
    watch: process.env.ZJ_BROWSER_TEST === "1" ? null : undefined,
    host: "127.0.0.1",
    port: devPort,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
    strictPort: true,
  },
});
