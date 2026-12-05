// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://fudio101.com",
  // nginx answers /fb with a real 301 (see nginx.conf); this HTML fallback
  // covers `astro preview` and any server that only serves dist/.
  redirects: {
    "/fb": "https://www.facebook.com/1.fudio",
  },
  build: { format: "directory" },
  // Vite inlines small fonts as data: URIs, which the nginx CSP (font-src 'self')
  // blocks. Emitting every asset as a file keeps the CSP strict.
  vite: { build: { assetsInlineLimit: 0 } },
});
