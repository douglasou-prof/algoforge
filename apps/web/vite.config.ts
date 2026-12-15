import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    allowedHosts: true,
  },
  build: {
    target: "es2022",
  },
});
