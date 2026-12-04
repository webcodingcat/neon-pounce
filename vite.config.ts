import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

// Writes version.json into the build output (SPEC.md "Stack").
function versionFile(): Plugin {
  return {
    name: "neon-pounce-version-file",
    apply: "build",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: `${JSON.stringify({ version: pkg.version })}\n`,
      });
    },
  };
}

const base = process.env.BASE_PATH ?? "/neon-pounce/";
// NO_SW=1 builds without service worker registration (SPEC.md "Stack").
const noSw = !!process.env.NO_SW;

export default defineConfig({
  base,
  plugins: [
    versionFile(),
    VitePWA({
      // A new version waits until every window is closed (no refresh handler).
      registerType: "prompt",
      injectRegister: noSw ? false : "auto",
      selfDestroying: noSw,
      includeAssets: ["favicon.svg", "apple-touch-icon-180x180.png"],
      workbox: {
        // Take control of the first visit at once so it works offline afterwards.
        clientsClaim: true,
      },
      manifest: {
        name: "Neon Pounce",
        short_name: "Neon Pounce",
        start_url: base,
        scope: base,
        id: base,
        display: "standalone",
        orientation: "portrait",
        theme_color: "#0b0618",
        background_color: "#0b0618",
        lang: "en",
        icons: [
          { src: "pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "pwa-512x512.png", sizes: "512x512", type: "image/png" },
          {
            src: "maskable-icon-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
    }),
  ],
});
