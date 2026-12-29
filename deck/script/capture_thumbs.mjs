// Capture one thumbnail per slide (every step shown) from the built single-file decks.
// Usage: node script/capture_thumbs.mjs [intro|results] [first-last]
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const THEME = process.env.THEME || "console";
const SETTLE_MS = 3600; // springs, path drawing and the 3D view need this long to come to rest
const decks = process.argv[2] ? [process.argv[2]] : ["intro", "results", "pipeline", "timing"];
const [first, last] = (process.argv[3] ?? "").split("-").map(Number);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist", "--allow-file-access-from-files"], defaultViewport: { width: 1600, height: 900 } });
const errors = [];
for (const deck of decks) {
  const count = JSON.parse(readFileSync(new URL(`../src/${deck}/notes.json`, import.meta.url))).length;
  const out = fileURLToPath(new URL(`./thumbs/${THEME === "console" ? "" : `${THEME}-`}${deck}/`, import.meta.url));
  mkdirSync(out, { recursive: true });
  const base = new URL(`../dist/${THEME}/${deck}/${deck}.html`, import.meta.url).href;
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(`${deck}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`${deck}: ${m.text()}`); });
  for (let i = (first || 1) - 1; i < (last || count); i += 1) {
    await page.goto("about:blank");
    await page.goto(`${base}?all#/${i}/0`, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, SETTLE_MS));
    await page.screenshot({ path: `${out}slide-${String(i + 1).padStart(2, "0")}.png` });
  }
  await page.close();
  console.log(`${deck}: captured slides ${first || 1} to ${last || count}`);
}
await browser.close();
if (errors.length) { console.error("page errors:", errors); process.exit(1); }
