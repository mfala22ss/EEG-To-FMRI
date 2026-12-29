import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Two decks share one source tree. DECK picks which page is built and THEME which design; each build gives one
// self-contained HTML file (fonts, images and code inlined) so the deck opens from Finder.
const DECKS = ["intro", "results", "pipeline", "timing"];
const deck = DECKS.includes(process.env.DECK) ? process.env.DECK : "intro";
const THEMES = ["console", "recorder", "atlas"];
const theme = THEMES.includes(process.env.THEME) ? process.env.THEME : "console";

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { __THEME__: JSON.stringify(theme) },
  resolve: { alias: { "@theme": fileURLToPath(new URL(`src/shared/themes/${theme}.css`, import.meta.url)) } },
  build: {
    outDir: `dist/${theme}/${deck}`,
    assetsInlineLimit: 100000000,
    rollupOptions: { input: `${deck}.html` },
  },
});
