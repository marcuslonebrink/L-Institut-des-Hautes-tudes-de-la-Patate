import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    target: "chrome111",
    assetsInlineLimit: 0,
    sourcemap: false,
  },
});
