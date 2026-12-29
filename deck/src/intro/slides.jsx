import { Divider } from "../shared/charts.jsx";
import { Abbreviations, Title } from "./opening.jsx";
import { Compare, EegHistory, EegRecorded, FmriHistory, FmriRecorded, TogetherHistory, TogetherRecorded } from "./history.jsx";
import { HowTimed, Predict, Question, WhyDelay, WhyDifferent } from "./question.jsx";
import { Controls, Criteria, Data, Pipeline, Timing } from "./method.jsx";
import { End, Glossary, References } from "./closing.jsx";

/* Deck order. `steps` is the number of clicks on a slide and must match notes.json. */
export const SLIDES = [
  { id: "title", steps: 1, C: Title, series: "SERIES 00" },
  { id: "abbreviations", steps: 1, C: Abbreviations, series: "SERIES 00" },
  { id: "p-eeg", steps: 1, series: "SERIES EEG", C: () => <Divider n={1} title="EEG" strand="E" view="axial" sub="The electrical signal: where it came from and how it is recorded." /> },
  { id: "eeg-history", steps: 1, C: EegHistory, series: "SERIES EEG", tag: "1875 TO 2012" },
  { id: "eeg-recorded", steps: 3, C: EegRecorded, series: "SERIES EEG" },
  { id: "p-fmri", steps: 1, series: "SERIES FMRI", C: () => <Divider n={2} title="fMRI" strand="F" view="sagittal" sub="The blood signal: a century of groundwork, then ten years that made it." /> },
  { id: "fmri-history", steps: 2, C: FmriHistory, series: "SERIES FMRI", tag: "1890 TO 2001" },
  { id: "fmri-recorded", steps: 3, C: FmriRecorded, series: "SERIES FMRI" },
  { id: "compare", steps: 1, C: Compare, series: "SERIES FMRI" },
  { id: "p-together", steps: 1, series: "SERIES BOTH", C: () => <Divider n={3} title="Both at once" view="coronal" brain={520} sub="Recording electricity inside a magnet, from 1993 to the open datasets of today." /> },
  { id: "together-history", steps: 2, C: TogetherHistory, series: "SERIES BOTH", tag: "1993 TO 2026" },
  { id: "together-recorded", steps: 3, C: TogetherRecorded, series: "SERIES BOTH" },
  { id: "p-question", steps: 1, series: "SERIES QUESTION", C: () => <Divider n={4} title="The question" view="sagittal" sub="What I expect to see when the two signals are laid over each other, and why." /> },
  { id: "question", steps: 3, C: Question, series: "SERIES QUESTION" },
  { id: "why-delay", steps: 2, C: WhyDelay, series: "SERIES QUESTION" },
  { id: "how-timed", steps: 2, C: HowTimed, series: "SERIES QUESTION" },
  { id: "why-different", steps: 2, C: WhyDifferent, series: "SERIES QUESTION" },
  { id: "predict", steps: 2, C: Predict, series: "SERIES QUESTION" },
  { id: "p-method", steps: 1, series: "SERIES METHOD", C: () => <Divider n={5} title="Data and method" view="sagittal" size={112} brain={540} sub="The recordings in hand, and the analysis that will be applied to them." /> },
  { id: "data", steps: 2, C: Data, series: "SERIES METHOD" },
  { id: "pipeline", steps: 3, C: Pipeline, series: "SERIES METHOD" },
  { id: "controls", steps: 2, C: Controls, series: "SERIES METHOD" },
  { id: "timing", steps: 1, C: Timing, series: "SERIES METHOD" },
  { id: "criteria", steps: 1, C: Criteria, series: "SERIES METHOD" },
  { id: "glossary", steps: 1, C: Glossary },
  { id: "refs-1", steps: 1, C: () => <References part={0} /> },
  { id: "refs-2", steps: 1, C: () => <References part={1} /> },
  { id: "end", steps: 1, C: End, series: "END" },
];
