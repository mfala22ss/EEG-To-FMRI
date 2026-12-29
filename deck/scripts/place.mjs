// Copy the built single-file decks to the "master thesis" folder under readable names, so they
// open with a double click. The scanner-console design goes at the top; the others in
// "Other designs/<Design>/".
import { copyFileSync, existsSync, mkdirSync, statSync } from "node:fs";

const DESIGNS = { console: "..", recorder: "../Other designs/Chart recorder", atlas: "../Other designs/Anatomy plate" };
const DECKS = [["intro", "1 Thesis introduction.html"], ["results", "2 Methods and results.html"], ["pipeline", "3 From EEG to band power.html"], ["timing", "4 Timing and bands.html"]];

for (const [theme, folder] of Object.entries(DESIGNS)) {
  for (const [deck, name] of DECKS) {
    const from = `dist/${theme}/${deck}/${deck}.html`;
    if (!existsSync(from)) continue;
    mkdirSync(folder, { recursive: true });
    copyFileSync(from, `${folder}/${name}`);
    console.log(`${folder}/${name}  ${(statSync(`${folder}/${name}`).size / 1e6).toFixed(1)} MB`);
  }
}
