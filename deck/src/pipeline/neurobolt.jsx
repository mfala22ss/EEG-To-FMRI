import { motion } from "motion/react";
import DATA from "../shared/data.json";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { RefList, Stages } from "../shared/charts.jsx";
import { GlassBrain } from "../shared/brain.jsx";
import { HeatMap, LagRows } from "../results/charts.jsx";
import { BandSpectrum } from "./process.jsx";

/* ------------------------------------------------------------------ the delay that comes out */
export function Delay({ step }) {
  return (
    <>
      <Head eyebrow={["What step 5 produces", "the fMRI against each look-back, every person, averaged"]} title="The best look-back is the delay" size={62} />
      <div className="abs" style={{ left: 90, top: 244 }}><LagRows width={1420} /></div>
      <motion.p className="p abs" style={{ left: 90, top: 712, width: 1420, fontSize: 19.5 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>Read a row left to right:</b> after a change in the EEG, the whole-brain fMRI starts to rise, is half way up (open circle), peaks (filled), falls to half and returns to zero, then dips (blue). All in seconds. Both eyes-closed datasets peak at 8 s; the textbook curve peaks at 5 s.
      </motion.p>
      <Cites keys={["li2024", "cha2026", "telesford2023", "tierney2025"]} />
    </>
  );
}

/* ------------------------------------------------------------------ what was learned from NeuroBOLT */
const LEARNED = [
  ["The ten band edges", "Where to cut 1 to 45 Hz into ten bands."],
  ["The fMRI target recipe", "Which brain signals to predict, and how they are extracted."],
  ["The 240-weight fingerprint", "How 12 s of ten bands predict each target: used for the tracking tests."],
  ["The ten timing weights", "How to add the ten bands into one EEG index: used for the timing."],
  ["The first evidence", "That the link exists, how strong it is, and when the fMRI follows."],
];

export function LearnedOverview() {
  return (
    <>
      <Head eyebrow={["What was learned from NeuroBOLT", "and why that dataset"]} title="One dataset to learn from, others to test on" size={62} />
      <motion.div className="panel cooledge" style={{ left: 90, top: 256, width: 600, height: 470 }} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={stagger(0, 0.5)}>
        <span className="tag">The NeuroBOLT dataset</span>
        <h3 style={{ fontSize: 30 }}>22 people, 29 scans, eyes closed</h3>
        <p>EEG and fMRI recorded together at rest. Each scan runs 1,207.5 s: 575 fMRI images, one every 2.1 s. The EEG arrives already cleaned by the dataset's authors, and the fMRI arrives as ready-made region signals.</p>
        <p style={{ marginTop: 12 }}>It was published with a deep-network study that synthesises fMRI from EEG. Here it is used for something simpler: to learn every setting once, before any other dataset is looked at.</p>
        <p style={{ marginTop: 12, color: "var(--fg)" }}>Why learn on one dataset and test on others: a number fitted and tested on the same data flatters itself.</p>
      </motion.div>
      <div className="abs" style={{ left: 730, top: 256, width: 780 }}>
        {LEARNED.map(([head, text], i) => (
          <motion.div key={head} style={{ display: "grid", gridTemplateColumns: "56px 1fr", padding: "14px 0", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.7, 0.1)}>
            <span className="mono" style={{ fontSize: 15, color: "var(--hot-3)", paddingTop: 5 }}>{String(i + 1).padStart(2, "0")}</span>
            <span><b style={{ fontFamily: "var(--display)", fontSize: 26, fontWeight: 600, color: "var(--fg)" }}>{head}</b><span className="p" style={{ display: "block", fontSize: 18 }}>{text}</span></span>
          </motion.div>
        ))}
      </div>
      <Cites keys={["li2024"]} />
    </>
  );
}

/* 1. band edges */
export function LearnedBands() {
  return (
    <>
      <Head eyebrow={["Learned from NeuroBOLT, 1 of 5", "where to cut the spectrum"]} title="Ten bands of equal area" size={64} />
      <div className="abs" style={{ left: 90, top: 270 }}><BandSpectrum width={760} height={300} /></div>
      <div className="abs" style={{ left: 920, top: 262, width: 590 }}>
        {[
          ["How", "For every scan, the log power at Pz is averaged over time; the 29 scans are averaged. The area between this curve and its lowest point is split into ten equal parts. Each part is one band."],
          ["In symbols", "S(f) = average of log P(f); a(f) = S(f) minus its minimum; a band edge goes where the running total of a(f) reaches 10%, 20% ... 90% of the whole."],
          ["Result", "1-2, 3-5, 6-7, 8-9, 10-12, 13-14, 15-18, 19-22, 23-28, 29-45 Hz."],
          ["Why", "Bands are narrow where the spectrum is rich and wide where it is flat, so no band is empty and none dominates. Fixed once, they are applied unchanged to every other dataset."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.6, 0.12)}>
            <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 3 }}>{head}</div>
            <div className="p" style={{ fontSize: 17.5 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <div className="plot-note" style={{ left: 90, top: 660, width: 760 }}>real data: the NeuroBOLT average spectrum at Pz and the ten edges cut from it. this equal-area rule comes from the EEG fingerprint method</div>
      <Cites keys={["meirhasson2016", "li2024"]} />
    </>
  );
}

/* 2. targets */
export function LearnedTargets() {
  return (
    <>
      <Head eyebrow={["Learned from NeuroBOLT, 2 of 5", "what to predict, and how it is made"]} title="The fMRI target recipe" size={64} />
      <div className="abs" style={{ left: 60, top: 250 }}><GlassBrain view="sagittal" width={520} delay={0.3} label={false} /></div>
      <div className="abs" style={{ left: 640, top: 256, width: 870 }}>
        {[
          ["Atlas", "The DiFuMo atlas: 64 soft, overlapping brain regions learned from a large collection of fMRI data. NeuroBOLT's region signals were cut with it, so every dataset here is cut with the same atlas."],
          ["Four targets", "The whole-brain signal (primary), posterior cingulate, visual cortex (calcarine) and auditory cortex (Heschl's gyrus)."],
          ["Whole-brain signal", "The average of every voxel inside a brain mask, with the six head-motion values regressed out, then standardised. This is NeuroBOLT's own 'global signal clean'."],
          ["Copied to the others", "gradCPT and NatView are extracted the same way: same atlas, motion regressed out, a low-pass below 0.15 Hz (the setting stated for NeuroBOLT), standardised."],
          ["Why", "If the targets were made differently in each dataset, a difference in results could be a difference in recipe, not in brains."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ display: "grid", gridTemplateColumns: "200px 1fr", padding: "11px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <span className="eyebrow" style={{ color: "var(--hot-3)", paddingTop: 4 }}>{head}</span>
            <span className="p" style={{ fontSize: 18 }}>{text}</span>
          </motion.div>
        ))}
      </div>
      <Cites keys={["dadi2020", "li2024", "friston1996"]} />
    </>
  );
}

/* 3. the 240-weight fingerprint */
export function LearnedFingerprint({ step }) {
  return (
    <>
      <Head eyebrow={["Learned from NeuroBOLT, 3 of 5", "used for the tracking tests"]} title="The 240-weight fingerprint" size={64} />
      <div className="abs eq" style={{ left: 90, top: 250, fontSize: 20 }}>
        <span className="h">fMRI</span>(image) = sum over 24 half-second steps and 10 bands of&nbsp; weight x <span className="c">band</span>(12 s before ... now)
      </div>
      <div className="abs" style={{ left: 90, top: 316, width: 520 }}>
        {[
          ["How", "Ridge regression on all NeuroBOLT people at once. The penalty strength is chosen inside the training data only, then the weights are saved and frozen."],
          ["Within each scan", "Predicting held-out time: whole brain r = 0.44, posterior cingulate 0.29. For posterior cingulate it beats a fixed-delay model (0.20) and a theta to alpha ratio (0.13)."],
          ["New people", "Each person predicted by a model fitted on the others: whole brain 0.36, posterior cingulate 0.22."],
          ["New dataset", "Frozen and applied to gradCPT: whole brain 0.22."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 3 }}>{head}</div>
            <div className="p" style={{ fontSize: 17.5 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <motion.div className="abs" style={{ left: 640, top: 330 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
        <div className="eyebrow" style={{ marginBottom: 10, marginLeft: 96 }}>The frozen weights for the whole-brain signal (real)</div>
        <HeatMap />
      </motion.div>
      <motion.p className="p abs" style={{ left: 640, top: 724, width: 870, fontSize: 17.5 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>Not used for the timing.</b> 240 free weights can bend themselves to any delay; to measure the delay fairly, the timing uses the simpler index on the next slide.
      </motion.p>
      <Cites keys={["meirhasson2014", "hoerl1970"]} />
    </>
  );
}

/* 4. the ten timing weights */
const WEIGHTS = [["1-2", 0.13], ["3-5", 0.36], ["6-7", 0.02], ["8-9", -0.07], ["10-12", -0.06], ["13-14", -0.07], ["15-18", -0.15], ["19-22", -0.25], ["23-28", -0.01], ["29-45", 0.19]];

export function LearnedWeights({ step }) {
  const max = 0.4;
  return (
    <>
      <Head eyebrow={["Learned from NeuroBOLT, 4 of 5", "used for the timing"]} title="Ten weights make one EEG index" size={64} />
      <div className="abs" style={{ left: 90, top: 256, width: 640 }}>
        {[
          ["Smear", "Each band's series is passed through the textbook blood curve (peak 5 s, 32 s long), giving what the fMRI would look like if it followed that band."],
          ["Fit", "Least squares finds the ten weights that best turn the ten smeared bands into the whole-brain fMRI, over all 22 people together."],
          ["Fair", "A NeuroBOLT person is always timed with weights fitted without them. gradCPT and NatView use the weights from all 22, unchanged."],
          ["Then", "index = w1 x band1 + ... + w10 x band10, every half second, with no smearing. The timing is measured from this."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 3 }}>{head}</div>
            <div className="p" style={{ fontSize: 17.5 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <div className="abs" style={{ left: 800, top: 270, width: 710 }}>
        <div className="eyebrow" style={{ marginBottom: 10 }}>The ten weights for the whole-brain signal (real)</div>
        {WEIGHTS.map(([band, w], i) => (
          <div key={band} style={{ display: "grid", gridTemplateColumns: "90px 1fr 70px", alignItems: "center", height: 36, borderBottom: "1px solid var(--line)" }}>
            <span className="mono" style={{ fontSize: 13.5, color: "var(--grey-1)" }}>{band} Hz</span>
            <div style={{ position: "relative", height: 14 }}>
              <div style={{ position: "absolute", left: "50%", top: -8, bottom: -8, width: 1, background: "var(--grey-3)" }} />
              <motion.div style={{ position: "absolute", top: 0, height: 14, background: w >= 0 ? "var(--hot-3)" : "var(--cool-2)", left: w >= 0 ? "50%" : undefined, right: w < 0 ? "50%" : undefined }}
                initial={{ width: 0 }} animate={{ width: `${(Math.abs(w) / max) * 50}%` }} transition={{ ...spring, delay: 0.5 + i * 0.07 }} />
            </div>
            <span className="mono" style={{ fontSize: 14, textAlign: "right", color: "var(--fg)" }}>{w >= 0 ? "+" : ""}{w.toFixed(2)}</span>
          </div>
        ))}
        <motion.p className="p" style={{ marginTop: 14, fontSize: 17 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
          More 3-5 Hz and 29-45 Hz power: a higher whole-brain signal later. More 15-22 Hz: a lower one. The curve used to fit them peaks at 5 s, so if anything it pulls the measured delay toward 5 s, not 8.
        </motion.p>
      </div>
      <Cites keys={["boynton1996", "tierney2025"]} />
    </>
  );
}

/* 5. first evidence, and what NeuroBOLT could not give */
export function LearnedEvidence() {
  const nb = DATA.timing.find((r) => r.dataset.startsWith("NeuroBOLT"));
  return (
    <>
      <Head eyebrow={["Learned from NeuroBOLT, 5 of 5", "the first evidence, and its gaps"]} title="What NeuroBOLT showed on its own" size={62} />
      <div className="abs" style={{ left: 90, top: 262, width: 1420, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 20 }}>
        {[["starts rising", nb.start_s], ["half way up", nb.half_up_s], ["peak", nb.peak_s], ["half way down", nb.half_down_s], ["back to zero", nb.zero_s]].map(([label, v], i) => (
          <motion.div key={label} className="fact" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <b>{v.toFixed(1)} s</b><span>{label}, after an EEG change</span>
          </motion.div>
        ))}
      </div>
      <motion.div className="panel cooledge" style={{ left: 90, top: 420, width: 700, height: 300 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1 }}>
        <span className="tag">What it showed</span>
        <p style={{ marginTop: 8 }}>EEG at Pz tracks the whole-brain fMRI in new people: r = +0.22 on average with the simple index, positive in 19 of 22 people.</p>
        <p style={{ marginTop: 10 }}>Per person, the best-fitting peak is typically 7.2 s (middle half 6.5 to 8.0 s); 14 of 22 people show a clear response.</p>
        <p style={{ marginTop: 10 }}>After removing fluid and heartbeat signals, the fingerprint's whole-brain score moves only from 0.36 to 0.33.</p>
      </motion.div>
      <motion.div className="panel hotedge" style={{ left: 810, top: 420, width: 700, height: 300 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1.15 }}>
        <span className="tag">What it could not give</span>
        <p style={{ marginTop: 8 }}>No head-motion values and no white matter signal are shipped, so cleaning inside NeuroBOLT is partial: a ventricle region stands in for fluid.</p>
        <p style={{ marginTop: 10 }}>One laboratory, one scanner, eyes closed only. That is why every setting learned here is tested unchanged on gradCPT and NatView.</p>
      </motion.div>
      <Cites keys={["li2024", "behzadi2007", "glover2000"]} />
    </>
  );
}

/* ------------------------------------------------------------------ the whole path in one line */
const PATH = [
  { title: "Voltages", text: "5,000 per second at Pz, plus a marker for every fMRI image." },
  { title: "Pieces", text: "1 s long, every 0.5 s." },
  { title: "Fourier", text: "Each piece becomes 45 rhythm strengths." },
  { title: "Ten bands", text: "Summed, logged, capped, rescaled." },
  { title: "One index", text: "Ten bands weighted by NeuroBOLT's ten weights." },
  { title: "fMRI clock", text: "Look back 0 to 30 s from each image; the best look-back is the delay.", hot: true },
];

export function OneLine() {
  return (
    <>
      <Head eyebrow={["Summary", "the whole path"]} title="Voltage in, delay out" />
      <Stages items={PATH.map((p, i) => ({ ...p, at: i }))} step={PATH.length} top={300} height={250} />
      <motion.p className="p abs" style={{ left: 90, top: 620, width: 1420, fontSize: 22 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
        About 2 million voltages per person become a few hundred rows of ten numbers, then one index, then 16 weights per person, one for each look-back. Averaged over people, those weights rise to a peak 8 seconds after the EEG changes.
      </motion.p>
    </>
  );
}

/* ------------------------------------------------------------------ references and end */
export const PIPELINE_KEYS = [
  "allen2000", "behzadi2007", "boynton1996", "cha2026", "cooley1965", "dadi2020", "delorme2004", "friston1996", "glover2000", "harris1978",
  "hoerl1970", "li2024", "meirhasson2014", "meirhasson2016", "oostenveld2001", "telesford2023", "tierney2025",
];

export function References() {
  return (
    <>
      <Head eyebrow={["References", "each checked by its DOI"]} title="Sources" size={56} />
      <RefList keys={PIPELINE_KEYS} columns={2} top={218} height={600} fontSize={15} />
    </>
  );
}

export function End() {
  return (
    <>
      <div className="abs" style={{ right: 70, top: 120, opacity: 0.9 }}><GlassBrain view="sagittal" width={640} delay={0.3} label={false} /></div>
      <div className="abs" style={{ inset: 0, background: "var(--fade)", pointerEvents: "none" }} />
      <div className="abs" style={{ left: 90, top: 290, width: 900 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>EEG and fMRI / the method, slowly</motion.div>
        <motion.h1 style={{ margin: "16px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 140, lineHeight: 0.92 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1, delay: 0.6, ease: [0.3, 0, 0.2, 1] }}>
          Thank you.<br /><span style={{ background: "var(--both)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Questions?</span>
        </motion.h1>
      </div>
    </>
  );
}
