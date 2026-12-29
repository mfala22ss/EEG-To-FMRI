import { Divider } from "../shared/charts.jsx";
import { Code, Databases, Programs, Rules, Title } from "./overview.jsx";
import { Chance, Cleaning, Clock, Features, Model } from "./methods.jsx";
import { Example, FirstStage, Models, Survives, TogetherApart } from "./findings.jsx";
import { AllDatasets, BesideOthers, OtherClocks, PerPerson } from "./timing.jsx";
import { End, Formal, Glossary, Limits, References, Software, Verdicts } from "./closing.jsx";

/* Deck order. `steps` is the number of clicks on a slide and must match notes.json. */
export const SLIDES = [
  { id: "title", steps: 1, C: Title, series: "SERIES 00" },
  { id: "rules", steps: 1, C: Rules, series: "SERIES 00" },
  { id: "p-data", steps: 1, series: "SERIES DATA", C: () => <Divider n={1} title="Data and programs" view="sagittal" size={104} brain={520} sub="Four open databases, the software, and the code that was run." /> },
  { id: "databases", steps: 2, C: Databases, series: "SERIES DATA" },
  { id: "programs", steps: 1, C: Programs, series: "SERIES DATA" },
  { id: "code", steps: 2, C: Code, series: "SERIES DATA" },
  { id: "p-method", steps: 1, series: "SERIES METHOD", C: () => <Divider n={2} title="The method" view="axial" brain={520} sub="From the EEG at one electrode to a score that has been checked against chance." /> },
  { id: "features", steps: 1, C: Features, series: "SERIES METHOD" },
  { id: "model", steps: 2, C: Model, series: "SERIES METHOD" },
  { id: "cleaning", steps: 2, C: Cleaning, series: "SERIES METHOD" },
  { id: "chance", steps: 1, C: Chance, series: "SERIES METHOD" },
  { id: "clock", steps: 3, C: Clock, series: "SERIES METHOD" },
  { id: "p-tracking", steps: 1, series: "SERIES RESULTS", C: () => <Divider n={3} title="Does EEG track fMRI?" strand="E" view="sagittal" size={96} brain={500} sub="Seven first experiments, then the same link put through cleaning and simpler models." /> },
  { id: "first-stage", steps: 1, C: FirstStage, series: "SERIES RESULTS" },
  { id: "together-apart", steps: 2, C: TogetherApart, series: "SERIES RESULTS" },
  { id: "survives", steps: 2, C: Survives, series: "SERIES RESULTS" },
  { id: "models", steps: 2, C: Models, series: "SERIES RESULTS" },
  { id: "example", steps: 1, C: Example, series: "SERIES RESULTS" },
  { id: "p-timing", steps: 1, series: "SERIES TIMING", C: () => <Divider n={4} title="The delay, in seconds" strand="F" view="sagittal" size={96} brain={500} sub="When the blood signal rises and falls after a change in the EEG." /> },
  { id: "per-person", steps: 2, C: PerPerson, series: "SERIES TIMING" },
  { id: "all-datasets", steps: 2, C: AllDatasets, series: "SERIES TIMING" },
  { id: "beside-others", steps: 2, C: BesideOthers, series: "SERIES TIMING" },
  { id: "other-clocks", steps: 2, C: OtherClocks, series: "SERIES TIMING" },
  { id: "p-holds", steps: 1, series: "SERIES VERDICT", C: () => <Divider n={5} title="What holds" view="coronal" brain={500} sub="The formal check, the verdict against the criteria set in advance, and the limits." /> },
  { id: "formal", steps: 1, C: Formal, series: "SERIES VERDICT" },
  { id: "verdicts", steps: 1, C: Verdicts, series: "SERIES VERDICT" },
  { id: "limits", steps: 2, C: Limits, series: "SERIES VERDICT" },
  { id: "references", steps: 1, C: References },
  { id: "software", steps: 1, C: Software },
  { id: "glossary", steps: 1, C: Glossary },
  { id: "end", steps: 1, C: End, series: "END" },
];
