// Pre-build gate. The build stops if any source file contains a banned character, cites a
// reference that is not in the verified list, or if the introduction deck names a tool that
// the author asked to keep out of it.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const cites = JSON.parse(readFileSync("src/shared/cites.json", "utf8"));
const BANNED = { "—": "em dash", "–": "en dash", "·": "middle dot" };
const INTRO_BANNED = /\b(Claude|Anthropic|AI|A\.I\.|artificial intelligence|language model|chatbot|LLM)\b/;
const KEY = /["'`]([a-z]+[0-9]{4}[a-z]?)["'`]/g;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "brain" ? [] : walk(path);
    return /\.(jsx?|css|json)$/.test(name) ? [path] : [];
  });
}

let bad = 0;
const fail = (message) => { console.error(message); bad += 1; };

for (const file of walk("src")) {
  const text = readFileSync(file, "utf8");
  for (const [ch, name] of Object.entries(BANNED)) if (text.includes(ch)) fail(`${file}: contains ${name}`);
  if ((file.includes("/intro/") || file.includes("/pipeline/") || file.includes("/timing/")) && INTRO_BANNED.test(text)) fail(`${file}: names a tool that must stay out of the introduction (${text.match(INTRO_BANNED)[0]})`);
  if (file.endsWith("data.json") || file.endsWith("refs.json") || file.endsWith("cites.json") || file.endsWith("pipeline.json")) continue;
  for (const match of text.matchAll(KEY)) if (!(match[1] in cites)) fail(`${file}: unverified citation key ${match[1]}`);
}

if (bad) process.exit(1);
console.log("check passed: no banned characters, all citation keys verified, introduction wording clean");
