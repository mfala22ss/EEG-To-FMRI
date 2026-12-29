import { motion } from "motion/react";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { RefList } from "../shared/charts.jsx";
import { GlassBrain } from "../shared/brain.jsx";

/* ------------------------------------------------------------------ the formal check */
const THEOREMS = [
  ["Adding", "Two EEG inputs added give the two estimates added. No hidden interaction."],
  ["Scaling", "Doubling the input doubles the estimate. No threshold, no saturation."],
  ["Time shift", "Delaying the EEG delays the estimate by the same amount. Nothing depends on when recording began."],
  ["Window", "Only the 12 s before an image matter. Nothing leaks in from outside."],
  ["Causal", "The estimate never depends on the future."],
  ["Separable", "If the weights are a band profile times a time curve, the estimate is exactly one EEG index passed through one curve."],
];

export function Formal() {
  return (
    <>
      <Head eyebrow={["A check of the algebra", "a machine-checked proof"]} title="What the estimator is, proved" />
      <div className="abs" style={{ left: 90, top: 256, width: 880, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 22px" }}>
        {THEOREMS.map(([head, text], i) => (
          <motion.div key={head} className="card" style={{ position: "relative", height: 132 }} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.08)}>
            <b style={{ fontSize: 23 }}>{head}</b><p>{text}</p>
          </motion.div>
        ))}
      </div>
      <motion.div className="panel cooledge" style={{ left: 1000, top: 256, width: 510, height: 420 }} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: 1.1 }}>
        <span className="tag">What a proof does and does not settle</span>
        <div className="fact" style={{ marginTop: 10 }}><b>21 of 21</b><span>declarations proved, with no errors or warnings, as recorded in the project's proof report of 2 October 2026.</span></div>
        <p style={{ marginTop: 16 }}><b style={{ color: "var(--fg)" }}>Settled:</b> these properties hold for every set of weights and every input, not only the cases tested.</p>
        <p style={{ marginTop: 10 }}><b style={{ color: "var(--fg)" }}>Not settled:</b> whether any set of weights predicts any brain. That is an empirical question, answered by held-out data.</p>
      </motion.div>
    </>
  );
}

/* ------------------------------------------------------------------ against the criteria */
const VERDICTS = [
  { what: "A delay", status: "ok", tag: "SUPPORTED", text: "The measured response peaks 8.0 s after the EEG change in both eyes-closed datasets (NeuroBOLT and gradCPT). Per person, typical best peaks are 7.2 and 8.0 s." },
  { what: "A different response", status: "ok", tag: "SUPPORTED, AS A DESCRIPTION", text: "Wider than the textbook curve, back to zero only at 14.5 to 14.7 s, then a dip of 45 to 49% of the rise. Best peaks range from 4.5 to 11 s between people." },
  { what: "Prediction", status: "warn", tag: "WEAK AND NARROW", text: "Frozen weights beat chance on a dataset they never saw, after cleaning: whole-brain r = 0.13, about 2% of the variance. Not region-specific. Gone with eyes open. Near zero on NatView (+0.03)." },
  { what: "The control", status: "ok", tag: "PASSED", text: "Recorded apart, every model scores about zero (-0.04 to +0.01)." },
];

export function Verdicts() {
  return (
    <>
      <Head eyebrow={["Against the criteria set in advance", "state on 2 October 2026"]} title="What holds, and how firmly" />
      <table className="tbl abs" style={{ left: 90, top: 256, width: 1420, fontSize: 20 }}>
        <tbody>
          {VERDICTS.map((v, i) => (
            <motion.tr key={v.what} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.16)}>
              <td style={{ width: 230, padding: "18px 12px 18px 0", fontFamily: "var(--display)", fontSize: 27 }}>{v.what}</td>
              <td style={{ width: 300, padding: "20px 12px 18px 0" }}><span className={`status ${v.status}`}>{v.tag}</span></td>
              <td style={{ padding: "18px 0" }}>{v.text}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.p className="p abs" style={{ left: 90, top: 700, width: 1420, fontSize: 21 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
        <b>In one sentence:</b> at rest with eyes closed, a brain-wide part of the fMRI signal follows the EEG at Pz by about 8 seconds; the link is real, small, and not a general EEG to fMRI converter.
      </motion.p>
    </>
  );
}

/* ------------------------------------------------------------------ limits and what is left */
const LIMITS = [
  "One electrode, one index. A late peak can be a slow change of state and not slow blood flow.",
  "One image every 2.0 or 2.1 s: no time here is good to better than about a second.",
  "The eyes-open drop is confounded: the model was fitted on eyes-closed EEG.",
  "Per-person peaks are picked from each person's own data and describe; they do not test.",
  "The people compared differ between runs, so run-to-run differences are not paired.",
];
const OPEN = [
  ["natview_test.py", "frozen model and cleaning steps on NatView, with the chance check", "written, not run"],
  ["ds003768", "33 people, rest and sleep: needs preprocessing first", "not downloaded"],
  ["Other electrodes", "does Oz or a set of electrodes time the response differently?", "not built"],
  ["Short, spaced events", "the only design that gives the response to one brief event", "not available in these data"],
];

export function Limits({ step }) {
  return (
    <>
      <Head eyebrow={["Limits", "and what has not been run"]} title="What this does not show" />
      <div className="abs" style={{ left: 90, top: 256, width: 680 }}>
        {LIMITS.map((text, i) => (
          <motion.div key={text} style={{ display: "grid", gridTemplateColumns: "44px 1fr", padding: "12px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 0.5, 0.09)}>
            <span className="mono" style={{ color: "var(--hot-3)", fontSize: 14, paddingTop: 4 }}>{String(i + 1).padStart(2, "0")}</span>
            <span style={{ fontSize: 20, lineHeight: 1.36, color: "var(--grey-1)" }}>{text}</span>
          </motion.div>
        ))}
      </div>
      <motion.div className="panel hotedge" style={{ left: 810, top: 256, width: 700, height: 440 }} initial={{ opacity: 0, y: 22 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={spring}>
        <span className="tag">Still open</span>
        <table className="tbl tight" style={{ marginTop: 10 }}>
          <tbody>{OPEN.map(([a, b, c]) => <tr key={a}><td style={{ width: 170 }}>{a}</td><td>{b}</td><td className="hotc mono" style={{ width: 150, fontSize: 12.5 }}>{c}</td></tr>)}</tbody>
        </table>
        <p style={{ marginTop: 16 }}>The strongest next test is the one that could fail: the frozen model, cleaned and chance-checked, on NatView.</p>
      </motion.div>
      <Cites keys={["telesford2023", "gu2023"]} />
    </>
  );
}

/* ------------------------------------------------------------------ references */
export const RESULTS_KEYS = [
  "aguirre1998", "behzadi2007", "boynton1996", "chang2009", "friston1996", "friston2014", "glover2000", "handwerker2004", "hoerl1970", "lancaster2018",
  "meirhasson2014", "meirhasson2016", "stephan2007", "wong2013", "feige2005", "kwong1992", "moosmann2003", "scholvinck2010", "shmuel2008",
];

export function References() {
  return (
    <>
      <Head eyebrow={["References", "methods and literature"]} title="Sources, each checked by its DOI" size={56} />
      <RefList keys={RESULTS_KEYS} columns={2} top={218} height={600} fontSize={15.5} />
    </>
  );
}

export function Software() {
  return (
    <>
      <Head eyebrow={["References", "datasets and software"]} title="Data and software" size={56} />
      <RefList groups={["data"]} columns={2} left={90} top={236} width={1420} height={470} fontSize={15} />
      <motion.div className="abs" style={{ left: 90, top: 712, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
        <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 6 }}>Software</div>
        <RefList keys={["tierney2025"]} columns={1} left={0} top={26} width={1420} height={60} fontSize={15} />
        <p className="refs" style={{ position: "absolute", left: 0, top: 58, fontSize: 15 }}>MATLAB R2026a, The MathWorks, Natick, Massachusetts.</p>
      </motion.div>
    </>
  );
}

/* ------------------------------------------------------------------ glossary and end */
const TERMS = [
  ["r", "Correlation: how closely two series rise and fall together, from -1 to +1. An r of 0.13 shares about 2% of the variance."],
  ["p", "How often chance alone, here the time-shifted data, scores as high. Small is better; 0.001 is the smallest this check can give."],
  ["Frozen model", "Weights fitted once on NeuroBOLT and applied unchanged to another dataset."],
  ["As recorded, cleaned", "Before and after head motion, white matter, fluid and heartbeat are fitted out of both sides."],
  ["Whole-brain signal", "The fMRI signal averaged over the whole brain. The primary target."],
  ["Posterior cingulate", "A midline hub of the default mode network, the network most active at rest."],
  ["Calcarine, Heschl's gyrus", "Primary visual cortex and primary auditory cortex."],
  ["Delay-by-delay response", "One fitted weight for each delay from 0 to 30 s, so the shape is measured and not assumed."],
  ["Half way up, half way down", "When the response reaches half its peak on the rise, and falls back to half afterwards."],
  ["Spectral DCM", "A model of resting fMRI that estimates connections between regions and each region's blood response."],
  ["Partial correlation", "A correlation after a set of other signals has been fitted out of both series."],
  ["Machine-checked proof", "A proof whose every step is checked by a computer, not by a reader."],
];

export function Glossary() {
  return (
    <>
      <Head eyebrow={["For reference", "terms used in this presentation"]} title="Glossary" />
      <dl className="gloss four abs" style={{ left: 90, top: 250, width: 1420, margin: 0 }}>
        {TERMS.map(([term, meaning], i) => (
          <motion.div key={term} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.05)}>
            <dt>{term}</dt><dd>{meaning}</dd>
          </motion.div>
        ))}
      </dl>
    </>
  );
}

export function End() {
  return (
    <>
      <div className="abs" style={{ right: 70, top: 120, opacity: 0.9 }}><GlassBrain view="sagittal" width={640} delay={0.3} label={false} /></div>
      <div className="abs" style={{ inset: 0, background: "var(--fade)", pointerEvents: "none" }} />
      <div className="abs" style={{ left: 90, top: 290, width: 900 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>EEG and fMRI / methods and results</motion.div>
        <motion.h1 style={{ margin: "16px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 140, lineHeight: 0.92 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1, delay: 0.6, ease: [0.3, 0, 0.2, 1] }}>
          Thank you.<br /><span style={{ background: "var(--both)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Questions?</span>
        </motion.h1>
      </div>
    </>
  );
}
