import { motion } from "motion/react";
import { animated, useTrail } from "@react-spring/web";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { BOLD_COLOR, EegTrace, alphaEnvelope } from "../shared/signals.jsx";

const CONTENTS = [
  ["Data and programs", "four datasets, the software, the code"],
  ["The method, step by step", "features, model, cleaning, the chance check"],
  ["Results: does EEG track fMRI?", "together against apart, before and after cleaning"],
  ["Results: the delay, in seconds", "per person, per dataset, rise and fall"],
  ["What holds and what does not", "against the criteria set in advance"],
  ["References", "every source, checked by its DOI"],
];
const slowSignal = (t) => (alphaEnvelope(t - 8) - 0.55) * 2.6;

export function Title() {
  const trail = useTrail(CONTENTS.length, { from: { o: 0, x: 26 }, to: { o: 1, x: 0 }, delay: 900, config: { tension: 150, friction: 20 } });
  return (
    <>
      <div className="abs" style={{ left: 90, top: 132, width: 760 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>Master thesis / methods and results</motion.div>
        <motion.h1 style={{ margin: "18px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 100, lineHeight: 0.92, letterSpacing: "-0.01em" }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, delay: 0.5, ease: [0.3, 0, 0.2, 1] }}>
          <span className="cool-text">EEG</span> to <span className="hot-text">fMRI</span>: what was run, and what it showed
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 26, width: 690 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1.1 }}>
          Every dataset, program and analysis so far, with the numbers each one produced. State of the work on 2 October 2026.
        </motion.p>
      </div>
      <motion.div className="abs" style={{ left: 90, top: 610, width: 700 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.8 }}>
        <EegTrace width={700} height={80} seconds={10} gain={1.2} />
        <EegTrace width={700} height={80} seconds={10} fn={slowSignal} color={BOLD_COLOR} strokeWidth={3} gain={1.3} />
        <div className="plot-note" style={{ left: 0, top: 170 }}>a drawing, not data</div>
      </motion.div>
      <div className="abs" style={{ left: 900, top: 150, width: 610 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>Contents</motion.div>
        <ol className="topics" style={{ marginTop: 14 }}>
          {CONTENTS.map(([head, sub], i) => (
            <animated.li key={head} style={{ opacity: trail[i].o, transform: trail[i].x.to((x) => `translateX(${x}px)`) }}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <span><b>{head}</b><br />{sub}</span>
            </animated.li>
          ))}
        </ol>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ the question and the rules */
const RULES = [
  ["One primary test", "The whole-brain signal, after all cleaning, in each dataset. Everything else is secondary."],
  ["Designs before results", "Each analysis was fixed before its numbers were seen and was not tuned afterwards."],
  ["Chance is measured", "Every score is compared with scores from the same data slid apart in time."],
  ["Groups, never one person", "No single-person score and no best-of-several-shifts score is reported as evidence."],
];

export function Rules() {
  return (
    <>
      <Head eyebrow={["The question, restated", "and the rules it was tested under"]} title="A delay, a different response, a prediction" size={60} />
      <motion.p className="p abs" style={{ left: 90, top: 250, width: 1380, fontSize: 25 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
        Does the fMRI signal follow the EEG signal with <b>a delay of several seconds</b> and <b>a different response</b>, and can it be <b>predicted</b> from the EEG in people and datasets the model has never seen?
      </motion.p>
      {RULES.map(([head, text], i) => (
        <motion.div key={head} className={`panel ${i % 2 ? "hotedge" : "cooledge"}`} style={{ left: 90 + (i % 2) * 720, top: 380 + Math.floor(i / 2) * 190, width: 700, height: 172 }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.8, 0.12)}>
          <span className="tag">Rule {i + 1}</span>
          <h3 style={{ fontSize: 30 }}>{head}</h3>
          <p>{text}</p>
        </motion.div>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ databases */
const DATABASES = [
  { name: "NeuroBOLT", where: "Hugging Face, NeurdyLab/NeuroBOLT", people: "22 people, 29 scans", rec: "1,207.5 s, image every 2.1 s", state: "eyes closed", cleaned: "fMRI ships with head motion already removed. No motion values, no white matter signal.", used: "fit the model; leave one person out", cite: "Li et al., 2024" },
  { name: "gradCPT", where: "OpenNeuro ds006040", people: "28 people", rec: "380 s per run, image every 2.0 s", state: "eyes closed, eyes open, flickering checkerboard", cleaned: "Authors' cleaned EEG with heartbeat markers. Motion, white matter, fluid and heartbeat signals built here.", used: "test of the frozen model", cite: "Cha et al., 2026" },
  { name: "NatView", where: "FCP-INDI bucket, NATVIEW_EEGFMRI", people: "22 people, 40 rest recordings", rec: "604.8 s, image every 2.1 s", state: "rest", cleaned: "Regions ship already cleaned of motion, white matter and fluid. Cleaned EEG has stretches cut out.", used: "timing; 25 recordings from 18 people usable", cite: "Telesford et al., 2023" },
  { name: "PsiConnect", where: "OpenNeuro ds006110", people: "62 published; 28 used as control", rec: "EEG and fMRI on separate occasions", state: "rest", cleaned: "Multi-echo fMRI. Prepared here with SPM.", used: "the control that should score zero", cite: "Novelli et al., 2026" },
];
const NOT_USED = [
  ["ds003768", "33 people, rest and sleep, raw only, 312.9 GB: does not fit on disk", "Gu et al., 2023"],
  ["Gallego-Rudolf", "simultaneous and separate EEG and MRI, raw", "Gallego-Rudolf et al., 2023"],
  ["van der Meer", "eyes open and eyes closed, with motion sensors", "van der Meer et al., 2016"],
];

export function Databases({ step }) {
  return (
    <>
      <Head eyebrow={["Data", "where each recording came from and how it arrived"]} title="Four open databases" />
      <table className="tbl tight abs" style={{ left: 90, top: 246, width: 1420 }}>
        <thead><tr><th style={{ width: 150 }}>Database</th><th style={{ width: 150 }}>People</th><th style={{ width: 200 }}>One recording</th><th style={{ width: 170 }}>Condition</th><th>How it arrived cleaned</th><th style={{ width: 210 }}>Used for</th></tr></thead>
        <tbody>
          {DATABASES.map((d, i) => (
            <motion.tr key={d.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.1)}>
              <td>{d.name}<div className="mono dim" style={{ fontSize: 11, fontWeight: 400, lineHeight: 1.4 }}>{d.where}<br />{d.cite}</div></td>
              <td>{d.people}</td><td className={d.name === "PsiConnect" ? "hotc" : ""}>{d.rec}</td><td>{d.state}</td><td>{d.cleaned}</td><td>{d.used}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.div className="abs" style={{ left: 90, top: 642, width: 1420 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={spring}>
        <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 6 }}>Recorded together, open, not yet used</div>
        <table className="tbl tight"><tbody>
          {NOT_USED.map(([name, what, cite]) => <tr key={name}><td style={{ width: 150 }}>{name}</td><td>{what}</td><td className="dim" style={{ width: 260 }}>{cite}</td></tr>)}
        </tbody></table>
      </motion.div>
      <Cites keys={["li2024", "cha2026", "telesford2023", "novelli2026", "gu2023", "gallego2023", "vandermeer2016"]} />
    </>
  );
}

/* ------------------------------------------------------------------ software */
const PROGRAMS = [
  { name: "MATLAB", version: "R2026a", use: "Every analysis in this work was run from MATLAB, in the order shown on the next slide." },
  { name: "SPM", version: "25.01.02", use: "Statistical Parametric Mapping: fMRI preparation, the textbook blood response curve, and the spectral DCM fits." },
];

export function Programs() {
  return (
    <>
      <Head eyebrow={["Software", "what the analysis ran on"]} title="MATLAB and SPM" />
      {PROGRAMS.map((p, i) => (
        <motion.div key={p.name} className={`panel ${i ? "hotedge" : "cooledge"}`} style={{ left: 90 + i * 720, top: 280, width: 700, height: 340 }}
          initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.15)}>
          <span className="tag">Version {p.version}</span>
          <h3 style={{ fontSize: 64, margin: "14px 0 18px" }}>{p.name}</h3>
          <p style={{ fontSize: 22 }}>{p.use}</p>
        </motion.div>
      ))}
      <Cites keys={["tierney2025"]} />
    </>
  );
}

/* ------------------------------------------------------------------ the code */
const CODE = [
  { stage: "Get the data", files: ["get_data.sh", "download.sh", "gradcpt_download.sh"], text: "Download each dataset; print sizes first." },
  { stage: "Prepare", files: ["efp_prepare.py", "gradcpt_prepare.py", "prepare_runs.py", "natview_prepare.py"], text: "Band power at Pz and region signals, one file per recording, on one clock." },
  { stage: "Body signals", files: ["build_nuisance.py"], text: "Head motion, white matter and fluid, heartbeat, per recording." },
  { stage: "Model", files: ["efp_model.py", "efp_transfer.py", "efp_function.py"], text: "Fit the 240 weights; leave one person out; freeze the reference." },
  { stage: "Test", files: ["gradcpt_test.py", "together_vs_apart.py", "track.py", "converter_test.py", "bridge_test.py"], text: "Apply the frozen model; clean; time-shift chance check." },
  { stage: "Timing", files: ["hrf_by_person.py", "all_datasets_timing.py", "checker_timing.py", "hrf_from_dcm.m"], text: "Best peak per person; delay by delay; block timing; fitted DCMs." },
  { stage: "Report", files: ["wording.py", "export_person.py", "EfpKernel.lean"], text: "Plain-words reports, per-person tables, the formal proof." },
];

export function Code({ step }) {
  const w = 190;
  return (
    <>
      <Head eyebrow={["Code", "seven stages, each a small script"]} title="What was run, in order" />
      <svg className="abs" style={{ left: 90, top: 252, overflow: "visible", pointerEvents: "none" }} width="1420" height="2">
        <motion.line x1="0" x2="1420" y1="1" y2="1" stroke="var(--cool-3)" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.8, delay: 0.5 }} />
      </svg>
      {CODE.map((c, i) => (
        <motion.div key={c.stage} className="stagebox" style={{ left: 90 + i * (w + 15), top: 270, width: w, height: 430, borderTop: `3px solid ${i >= 4 ? "var(--hot-3)" : "var(--cool-3)"}` }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.12)}>
          <span className="n">{String(i + 1).padStart(2, "0")}</span>
          <b>{c.stage}</b>
          <p>{c.text}</p>
          <div className="mono" style={{ marginTop: 14, fontSize: 11.5, lineHeight: 1.75, color: "var(--cool-3)", wordBreak: "break-all" }}>
            {c.files.map((f) => <div key={f}>{f}</div>)}
          </div>
        </motion.div>
      ))}
      <motion.p className="p abs" style={{ left: 90, top: 722, width: 1420, fontSize: 20 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>Outputs are written for a reader:</b> each run writes a plain-words report (REPORT.txt, TIMING.txt and so on) beside its table of numbers and one figure.
      </motion.p>
    </>
  );
}
