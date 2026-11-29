import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cmsBackendPlugin } from "./server/viteCmsPlugin.mjs";

export default defineConfig({
  plugins: [react(), tailwindcss(), cmsBackendPlugin(process.cwd())],
  build: {
    rolldownOptions: {
      output: {
        // Long-term cacheable vendor chunks, kept separate from app code.
        codeSplitting: {
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "router", test: /node_modules[\\/](react-router|react-router-dom)[\\/]/ },
            { name: "motion", test: /node_modules[\\/](motion|framer-motion|motion-dom|motion-utils)[\\/]/ },
            { name: "icons", test: /node_modules[\\/]lucide-react[\\/]/ },
          ],
        },
      },
    },
  },
});
