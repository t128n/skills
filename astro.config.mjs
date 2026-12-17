import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://t128n.github.io",
  base: "/skills/",
  srcDir: "./src",
  publicDir: "./public",
  trailingSlash: "always",
  build: { format: "directory" },
  markdown: { syntaxHighlight: false },
  compressHTML: false,
});
