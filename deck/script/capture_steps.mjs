// Capture named slide steps as they appear when presenting (no "show all"), for checking
// the intermediate states. Usage: node script/capture_steps.mjs intro 6/0 10/0 results 14/0
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SETTLE_MS = 4200;
const out = fileURLToPath(new URL("./thumbs/steps/", import.meta.url));
mkdirSync(out, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist", "--allow-file-access-from-files"], defaultViewport: { width: 1600, height: 900 } });
const page = await browser.newPage();
let deck = "intro";
for (const arg of process.argv.slice(2)) {
  if (arg === "intro" || arg === "results") { deck = arg; continue; }
  await page.goto("about:blank");
  await page.goto(`${new URL(`../dist/${process.env.THEME || "console"}/${deck}/${deck}.html`, import.meta.url).href}#/${arg}`, { waitUntil: "load" });
  await new Promise((r) => setTimeout(r, SETTLE_MS));
  await page.screenshot({ path: `${out}${deck}-${arg.replace("/", "-")}.png` });
}
await browser.close();
console.log("captured", process.argv.slice(2).join(" "));
