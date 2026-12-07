import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  root: ".",
  publicDir: "public",
  build: { outDir: "dist", assetsDir: "assets", sourcemap: false },
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  server: {
    port: 5173,
    // API dev proxy: run `npm run dev:api` in a second terminal (wrangler dev on 8787).
    // changeOrigin stays false so the worker sees the browser's Host (localhost:5173)
    // and its Origin/Host CSRF check passes during local dev.
    proxy: { "/api": { target: "http://127.0.0.1:8787", changeOrigin: false } },
  },
});
