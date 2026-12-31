import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import {fileURLToPath} from "node:url";

export default defineConfig(({mode})=>({
  base: "./",
  plugins: [react(),{name:"patate-build-profile",generateBundle(){this.emitFile({type:"asset",fileName:"build-profile.json",source:JSON.stringify({profile:mode==="revision-candidate"?"revision-candidate":"active"})});}}],
  resolve:mode==="revision-candidate"?{alias:[{find:/^\.\/pilot\.ts$/,replacement:fileURLToPath(new URL("./app/pilot-revision.ts",import.meta.url))}]}:undefined,
  build: {
    target: "chrome111",
    assetsInlineLimit: 0,
    sourcemap: false,
  },
}));
