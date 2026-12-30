import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The hosted app is also shown at justincornetta.com/neuronetics-model, which
// forwards here. On Vercel, scripts, styles and fonts load from this prefix so
// they work at both addresses (vercel.json maps it back to the real files).
const base = process.env.VERCEL ? "/neuronetics-model/" : "/";

export default defineConfig({
  base,
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react()],
});
