import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://t128n.github.io",
  base: "/skills/",
  srcDir: "./src",
  trailingSlash: "always",
  build: { format: "directory", inlineStylesheets: "never" },
  markdown: { syntaxHighlight: false },
  compressHTML: false,
});
