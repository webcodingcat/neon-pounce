import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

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

export default defineConfig({
  base: process.env.BASE_PATH ?? "/neon-pounce/",
  plugins: [versionFile()],
});
