import { defineConfig } from "astro/config";

// PREVIEW=1 builds a copy that loads three, gsap and lenis from a CDN (used only for the claude.ai preview).
const preview = process.env.PREVIEW === "1";

export default defineConfig({
  // set PUBLIC_SITE_URL in the host (Cloudflare) once the final domain is known
  site: process.env.PUBLIC_SITE_URL || "https://jose-villa-site.vercel.app",
  outDir: preview ? "./dist-preview" : "./dist",
  vite: {
    // three.js is loaded lazily in its own chunk, so a larger chunk is expected
    build: {
      chunkSizeWarningLimit: 800,
      ...(preview ? { rolldownOptions: { external: [/^three(\/.*)?$/, /^gsap(\/.*)?$/, /^lenis$/] } } : {}),
    },
  },
});
