import { Divider } from "../shared/charts.jsx";
import { Arrives, BandTable, Bands, Chop, Clock, Fourier, Title } from "./process.jsx";
import { Delay, End, LearnedBands, LearnedEvidence, LearnedFingerprint, LearnedOverview, LearnedTargets, LearnedWeights, OneLine, References } from "./neurobolt.jsx";

/* Deck order. `steps` is the number of clicks on a slide and must match notes.json. */
export const SLIDES = [
  { id: "title", steps: 1, C: Title, series: "SERIES 00" },
  { id: "arrives", steps: 2, C: Arrives, series: "SERIES EEG", tag: "STEP 1" },
  { id: "chop", steps: 1, C: Chop, series: "SERIES EEG", tag: "STEP 2" },
  { id: "fourier", steps: 3, C: Fourier, series: "SERIES EEG", tag: "STEP 3" },
  { id: "bands", steps: 2, C: Bands, series: "SERIES EEG", tag: "STEP 4" },
  { id: "band-table", steps: 1, C: BandTable, series: "SERIES EEG" },
  { id: "clock", steps: 3, C: Clock, series: "SERIES CLOCK", tag: "STEP 5" },
  { id: "delay", steps: 2, C: Delay, series: "SERIES CLOCK" },
  { id: "p-learned", steps: 1, series: "SERIES NEUROBOLT", C: () => <Divider n={2} title="Learned from NeuroBOLT" view="sagittal" size={88} brain={500} sub="Five things were fixed on one dataset before any other dataset was used." /> },
  { id: "learned-overview", steps: 1, C: LearnedOverview, series: "SERIES NEUROBOLT" },
  { id: "learned-bands", steps: 1, C: LearnedBands, series: "SERIES NEUROBOLT", tag: "1 OF 5" },
  { id: "learned-targets", steps: 1, C: LearnedTargets, series: "SERIES NEUROBOLT", tag: "2 OF 5" },
  { id: "learned-fingerprint", steps: 2, C: LearnedFingerprint, series: "SERIES NEUROBOLT", tag: "3 OF 5" },
  { id: "learned-weights", steps: 2, C: LearnedWeights, series: "SERIES NEUROBOLT", tag: "4 OF 5" },
  { id: "learned-evidence", steps: 1, C: LearnedEvidence, series: "SERIES NEUROBOLT", tag: "5 OF 5" },
  { id: "one-line", steps: 1, C: OneLine },
  { id: "references", steps: 1, C: References },
  { id: "end", steps: 1, C: End, series: "END" },
];
