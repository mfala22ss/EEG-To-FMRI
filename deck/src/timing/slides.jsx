import { Divider, RefList } from "../shared/charts.jsx";
import { Head } from "../shared/primitives.jsx";
import { BandsClock, Cleaned, Edges, Files, FindPz, LagCode, Raw, Recorded, RunIt, SpectrumCode, Targets } from "./neurobolt.jsx";
import { Apart, Artefacts, Clock, Conclusion, Confirm, Data, End, Example, Eyes, Heat, Limits, Literature, Method, Spectrum, Title, WhichHz, Windows } from "./timing.jsx";

/* Every citation key used in timing.jsx, for the reference slides. */
const KEYS = ["adrian1934", "allen1998", "allen2000", "berger1929", "boynton1996", "bridwell2013", "buzsaki2012", "cohen2017", "cooley1965",
  "dadi2020", "demunck2007", "feige2005", "friston1998", "gallego2022", "gallego2023", "glover2000", "goldman2002", "harris1978", "hoerl1970",
  "jansen2012", "jiricek2025", "kilner2005", "labounek2019", "laufs2003a", "laufs2003b", "li2024", "liu2018", "mantini2007", "mantini2007b",
  "moosmann2003", "niazy2005", "novelli2026", "olbrich2009", "ozbay2019", "rosa2010", "sclocco2014", "tagliazucchi2014", "wong2013",
  "oostenveld2001", "meirhasson2014", "meirhasson2016", "delorme2004", "moehlman2019", "goodale2021", "virtanen2020", "harris2020", "mckinney2010"];

function Refs({ part }) {
  return (
    <>
      <Head eyebrow={["References", `each checked by its DOI, ${part + 1} of 2`]} title="Sources" size={56} />
      <RefList keys={KEYS} part={part} parts={2} columns={2} top={205} height={640} fontSize={13.5} />
    </>
  );
}

/* Deck order. `steps` is the number of clicks on a slide and must match notes.json. */
export const SLIDES = [
  { id: "title", steps: 1, C: Title, series: "SERIES 00" },
  { id: "data", steps: 1, C: Data, series: "SERIES DATA" },
  { id: "p-neurobolt", steps: 1, series: "SERIES NEUROBOLT", C: () => <Divider n="1b" title="NeuroBOLT, step by step" view="sagittal" size={100} brain={500} sub="How it was recorded and cleaned, what the files hold, how Pz is found, the raw values, every transformation with the code that ran, and how to run it yourself." /> },
  { id: "nb-recorded", steps: 1, C: Recorded, series: "SERIES NEUROBOLT" },
  { id: "nb-cleaned", steps: 1, C: Cleaned, series: "SERIES NEUROBOLT" },
  { id: "nb-files", steps: 1, C: Files, series: "SERIES NEUROBOLT" },
  { id: "nb-pz", steps: 1, C: FindPz, series: "SERIES NEUROBOLT" },
  { id: "nb-raw", steps: 1, C: Raw, series: "SERIES NEUROBOLT" },
  { id: "nb-spectrum", steps: 1, C: SpectrumCode, series: "SERIES NEUROBOLT" },
  { id: "nb-edges", steps: 1, C: Edges, series: "SERIES NEUROBOLT" },
  { id: "nb-bands", steps: 1, C: BandsClock, series: "SERIES NEUROBOLT" },
  { id: "nb-targets", steps: 1, C: Targets, series: "SERIES NEUROBOLT" },
  { id: "nb-lags", steps: 1, C: LagCode, series: "SERIES NEUROBOLT" },
  { id: "nb-run", steps: 1, C: RunIt, series: "SERIES NEUROBOLT" },
  { id: "p-arith", steps: 1, series: "SERIES CLOCK", C: () => <Divider n={2} title="The arithmetic" view="sagittal" size={110} brain={500} sub="From voltages to windows, frequencies, bands and images, with the formula for each step." /> },
  { id: "windows", steps: 2, C: Windows, series: "SERIES EEG" },
  { id: "spectrum", steps: 1, C: Spectrum, series: "SERIES EEG" },
  { id: "clock", steps: 3, C: Clock, series: "SERIES CLOCK" },
  { id: "example", steps: 1, C: Example, series: "SERIES CLOCK" },
  { id: "p-timing", steps: 1, series: "SERIES TIMING", C: () => <Divider n={3} title="The timing" view="sagittal" size={110} brain={500} sub="Which band goes with the fMRI, which way, and how many seconds later." /> },
  { id: "method", steps: 1, C: Method, series: "SERIES TIMING" },
  { id: "heat", steps: 2, C: Heat, series: "SERIES TIMING" },
  { id: "which-hz", steps: 1, C: WhichHz, series: "SERIES TIMING" },
  { id: "confirm", steps: 1, C: Confirm, series: "SERIES TEST" },
  { id: "apart", steps: 1, C: Apart, series: "SERIES TEST" },
  { id: "literature", steps: 1, C: Literature, series: "SERIES LITERATURE" },
  { id: "artefacts", steps: 1, C: Artefacts, series: "SERIES LITERATURE" },
  { id: "eyes", steps: 1, C: Eyes, series: "SERIES LITERATURE" },
  { id: "limits", steps: 1, C: Limits, series: "SERIES LITERATURE" },
  { id: "conclusion", steps: 1, C: Conclusion },
  { id: "refs-1", steps: 1, C: () => <Refs part={0} /> },
  { id: "refs-2", steps: 1, C: () => <Refs part={1} /> },
  { id: "end", steps: 1, C: End, series: "END" },
];
