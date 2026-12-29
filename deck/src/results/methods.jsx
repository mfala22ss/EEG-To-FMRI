import { motion } from "motion/react";
import DATA from "../shared/data.json";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { Head1020 } from "../shared/charts.jsx";
import { HeatMap, ShiftDemo, Spans } from "./charts.jsx";

/* ------------------------------------------------------------------ step 1: the EEG feature */
const FEATURE_STEPS = [
  ["Electrode", "Pz. In one NatView recording without Pz, the mean of its four neighbours P1, P2, POz and CPz."],
  ["Windows", "1 s long with a Hann taper, moved every 0.5 s."],
  ["Bands", "Ten bands from 1 to 45 Hz. Power is averaged inside each band."],
  ["Scale", "Logarithm; values beyond 4 robust standard deviations are clipped; each band is standardised within the recording."],
];

export function Features() {
  return (
    <>
      <Head eyebrow={["Method, step 1", "from the EEG to ten numbers every half second"]} title="Band power at one electrode" strand="E" />
      <div className="abs" style={{ left: 80, top: 258 }}><Head1020 size={360} /></div>
      <div className="abs" style={{ left: 500, top: 262, width: 1010 }}>
        {FEATURE_STEPS.map(([head, text], i) => (
          <motion.div key={head} style={{ display: "grid", gridTemplateColumns: "150px 1fr", padding: "12px 0", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <span className="eyebrow" style={{ color: "var(--cool-3)", paddingTop: 5 }}>{head}</span>
            <span className="p" style={{ fontSize: 21 }}>{text}</span>
          </motion.div>
        ))}
        <div style={{ display: "flex", gap: 8, marginTop: 26, flexWrap: "wrap" }}>
          {DATA.weights.bands.map((b, i) => (
            <motion.span key={b} className="mono" style={{ fontSize: 14.5, padding: "7px 11px", border: "1px solid var(--cool-3)", color: "var(--cool-3)" }}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 1.1, 0.05)}>{b} Hz</motion.span>
          ))}
        </div>
        <div className="plot-note" style={{ position: "static", marginTop: 12 }}>the ten bands, as stored with the fitted model</div>
      </div>
      <Cites keys={["meirhasson2014", "meirhasson2016"]} />
    </>
  );
}

/* ------------------------------------------------------------------ step 2: the model */
export function Model({ step }) {
  return (
    <>
      <Head eyebrow={["Method, step 2", "ridge regression, 10 bands by 24 delays"]} title="240 weights per target" />
      <div className="eq abs" style={{ left: 90, top: 250 }}>
        <span className="h">estimate</span>(t) = &Sigma;<sub>k = 0..23</sub> &Sigma;<sub>b = 1..10</sub>&nbsp; w<sub>k,b</sub> &times; <span className="c">z</span><sub>b</sub>(t - k)
        <span style={{ fontSize: 15, color: "var(--grey-2)", marginLeft: 28 }}>k counts half-second steps; z is standardised band power</span>
      </div>
      <div className="abs" style={{ left: 90, top: 318, width: 500 }}>
        {[
          ["Fitted on", "NeuroBOLT, 22 people, 29 scans."],
          ["Penalty", "Ridge. Its strength is chosen inside the training data only."],
          ["Targets", "Whole-brain signal (primary), posterior cingulate, calcarine, Heschl's gyrus."],
          ["fMRI side", "Each target detrended and low-passed at 0.15 Hz."],
          ["Frozen", "The fitted weights are saved once and never refitted on test data."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "9px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.08)}>
            <span className="eyebrow" style={{ fontSize: 12 }}>{head}</span>
            <div style={{ fontSize: 18, color: "var(--grey-1)", lineHeight: 1.35, marginTop: 2 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <motion.div className="abs" style={{ left: 620, top: 330 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <div className="eyebrow" style={{ marginBottom: 10, marginLeft: 96 }}>The fitted weights for the whole-brain signal (measured, not a drawing)</div>
        <HeatMap on={step >= 1} />
      </motion.div>
      <Cites keys={["hoerl1970", "meirhasson2014", "li2024"]} />
    </>
  );
}

/* ------------------------------------------------------------------ step 3: cleaning both sides */
const NUISANCE = [
  { head: "Head motion", n: "12 signals", text: "Six movement values and their six rates of change." },
  { head: "White matter and fluid", n: "2 signals", text: "Mean signal of white matter and of cerebrospinal fluid. In NeuroBOLT, the ventricle signal stands in for fluid." },
  { head: "Heartbeat", n: "8 signals", text: "Four values for position in the cardiac cycle, and heart rate at delays of 0, 4, 8 and 12 s." },
];

export function Cleaning({ step }) {
  return (
    <>
      <Head eyebrow={["Method, step 3", "a partial correlation"]} title="Body signals removed from both sides" size={64} />
      {NUISANCE.map((c, i) => (
        <motion.div key={c.head} className="panel hotedge" style={{ left: 90 + i * 480, top: 262, width: 460, height: 212 }} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.12)}>
          <span className="tag">{c.n}</span>
          <h3 style={{ fontSize: 30 }}>{c.head}</h3>
          <p>{c.text}</p>
        </motion.div>
      ))}
      <motion.div className="abs" style={{ left: 90, top: 502, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={spring}>
        {[
          ["Same filter", "Each body signal is detrended and low-passed at 0.15 Hz, exactly like the fMRI targets."],
          ["Both sides", "The body signals are fitted out of the EEG estimate and out of the measured fMRI. What is scored is what is left."],
          ["Heartbeat rule", "Heartbeat is used only if at least 85% of the gaps between beats are 0.4 to 1.5 s long. People without every step are left out and named."],
          ["Order", "As recorded, then motion, then white matter and fluid, then heartbeat. Each step adds to the one before."],
        ].map(([head, text]) => (
          <div key={head} style={{ display: "grid", gridTemplateColumns: "190px 1fr", padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="eyebrow" style={{ paddingTop: 4 }}>{head}</span><span style={{ fontSize: 19.5, color: "var(--grey-1)", lineHeight: 1.35 }}>{text}</span>
          </div>
        ))}
      </motion.div>
      <Cites keys={["friston1996", "behzadi2007", "glover2000", "chang2009"]} />
    </>
  );
}

/* ------------------------------------------------------------------ step 4: chance */
export function Chance() {
  return (
    <>
      <Head eyebrow={["Method, step 4", "what score would chance give?"]} title="Slide the fMRI away and score again" size={64} />
      <motion.p className="p abs" style={{ left: 90, top: 250, width: 1420, fontSize: 21.5 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        Two slow signals correlate by accident. So each person's fMRI is slid round against their own EEG estimate by at least 60 s and the score is recomputed, 1,000 times. A group result counts only if the real mean beats the shifted means.
      </motion.p>
      <motion.div className="abs" style={{ left: 90, top: 400 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
        <ShiftDemo width={1420} />
      </motion.div>
      <div className="plot-note" style={{ left: 90, top: 690, width: 1420 }}>
        real series from one gradCPT person ({DATA.layered.person}), eyes closed, to show the procedure. one person is never evidence: scores are tested across the group
      </div>
      <Cites keys={["lancaster2018"]} />
    </>
  );
}

/* ------------------------------------------------------------------ step 5: one clock for NatView */
export function Clock({ step }) {
  return (
    <>
      <Head eyebrow={["Method, step 5", "NatView: rebuilding the clock"]} title="Which EEG second belongs to which image?" size={62} />
      <div className="abs" style={{ left: 90, top: 256, width: 560 }}>
        {[
          ["The problem", "The authors cut bad stretches out of the cleaned EEG. The recorded lengths of those cuts are wrong by up to 1.7 s, so adding them up misplaces the fMRI."],
          ["The fix", "Two marker trains run through every file: one every 2.1 s, one every 1.0 s. They agree once every 21 s. A piece is trusted only if it fits both within 0.03 s."],
          ["The result", "32 of 40 recordings placed on the fMRI clock. Marker error after the fix: median 0.020 s, largest 0.030 s. 25 recordings from 18 people have 120 or more usable images."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "12px 0 14px", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: -18 }} animate={{ opacity: step >= i ? 1 : 0.12, x: 0 }} transition={spring}>
            <div className="eyebrow" style={{ marginBottom: 5 }}>{head}</div>
            <div className="p" style={{ fontSize: 19.5 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <div className="abs" style={{ left: 700, top: 270 }}>
        <div className="eyebrow" style={{ marginLeft: 20, marginBottom: 12 }}>
          <span style={{ color: "var(--cool-3)" }}>thin: EEG placed on the rebuilt clock</span> / <span style={{ color: "var(--hot-3)" }}>thick: the fMRI run</span>
        </div>
        <Spans width={810} on />
      </div>
      <Cites keys={["telesford2023"]} />
    </>
  );
}
