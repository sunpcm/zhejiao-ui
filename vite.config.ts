import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const devPort = Number.parseInt(process.env.ZJ_TEST_PORT ?? "5173", 10);

export default defineConfig({
  plugins: [react()],
  server: {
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
