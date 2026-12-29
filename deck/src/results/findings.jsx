import { motion } from "motion/react";
import DATA from "../shared/data.json";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { Bars } from "../shared/charts.jsx";
import { Layered } from "./charts.jsx";

const fmt = (v) => (Math.abs(v) < 0.005 ? "0.00" : `${v < 0 ? "-" : "+"}${Math.abs(v).toFixed(2)}`);
const pText = (p) => (p <= 0.001 ? "0.001" : p.toFixed(p < 0.1 ? 3 : 2));

/* ------------------------------------------------------------------ the first experiments */
const FIRST = [
  { n: 1, what: "Connectivity models of EEG and of fMRI compared (DCM)", data: "PsiConnect, recorded apart", result: "49 of 65 fMRI fits, 6 of 62 EEG fits", verdict: "warn", tag: "UNFINISHED", read: "no group comparison was run" },
  { n: 2, what: "Per-person fingerprint against fMRI connectivity", data: "PsiConnect, 62 people", result: "r = -0.07, p = 0.15", verdict: "no", tag: "NULL", read: "nothing found" },
  { n: 3, what: "Slow EEG envelope connectivity against fMRI connectivity", data: "PsiConnect, 62 people", result: "rho = -0.13, p = 0.34", verdict: "no", tag: "NULL", read: "nothing found" },
  { n: 4, what: "Fingerprint fitted and tested within each scan", data: "NeuroBOLT, 29 scans", result: "whole brain 0.44; cingulate 0.29; calcarine 0.40; Heschl 0.43", verdict: "ok", tag: "FOUND", read: "for cingulate it beats a fixed-delay model (0.20) and a theta to alpha ratio (0.13)" },
  { n: 5, what: "One shared model, each person left out in turn", data: "NeuroBOLT, 22 people", result: "whole brain 0.36; cingulate 0.22; calcarine 0.34; Heschl 0.38", verdict: "ok", tag: "FOUND", read: "carries over to new people" },
  { n: 6, what: "The frozen model on a second dataset", data: "gradCPT eyes closed, 28 people", result: "whole brain 0.22; cingulate 0.07; calcarine 0.20; Heschl 0.28", verdict: "ok", tag: "FOUND", read: "carries over to another laboratory, weaker" },
  { n: 7, what: "Recorded together against recorded apart", data: "gradCPT against PsiConnect, 28 each", result: "whole brain 0.22 against 0.01, p below 0.0001", verdict: "ok", tag: "FOUND", read: "the link needs the same moment; next person's fMRI gives 0.03" },
];

export function FirstStage() {
  return (
    <>
      <Head eyebrow={["Results, first stage", "seven experiments, in the order they were run"]} title="From nothing, to a weak link that travels" size={60} />
      <table className="tbl tight abs" style={{ left: 90, top: 244, width: 1420 }}>
        <thead><tr><th style={{ width: 30 }} /><th style={{ width: 380 }}>Experiment</th><th style={{ width: 230 }}>Data</th><th style={{ width: 400 }}>Mean correlation</th><th>Reading</th></tr></thead>
        <tbody>
          {FIRST.map((f, i) => (
            <motion.tr key={f.n} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.1)}>
              <td className="mono dim" style={{ fontWeight: 400 }}>{f.n}</td><td style={{ color: "var(--fg)", fontWeight: 600 }}>{f.what}</td><td>{f.data}</td>
              <td className="mono" style={{ fontSize: 14 }}>{f.result}</td>
              <td><span className={`status ${f.verdict}`}>{f.tag}</span>{f.read}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.p className="p abs" style={{ left: 90, top: 712, width: 1420, fontSize: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>
        <b>These seven were scored as recorded,</b> before any body signals were removed. The next slides ask what survives cleaning.
      </motion.p>
      <Cites keys={["meirhasson2014", "li2024", "cha2026", "novelli2026"]} />
    </>
  );
}

/* ------------------------------------------------------------------ together against apart */
const TOGETHER = [
  { label: "Whole-brain signal", together: 0.218, apart: 0.006, p: "below 0.0001" },
  { label: "Heschl's gyrus (auditory)", together: 0.295, apart: 0.011, p: "below 0.0001" },
  { label: "Calcarine (visual)", together: 0.167, apart: 0.02, p: "0.014" },
  { label: "Posterior cingulate", together: 0.073, apart: 0.007, p: "0.11" },
];

export function TogetherApart({ step }) {
  const rows = TOGETHER.flatMap((t) => [
    { label: t.label, v: t.together },
    { label: `recorded apart   (difference p ${t.p})`, v: step >= 1 ? t.apart : 0, dim: true, cool: true },
  ]);
  return (
    <>
      <Head eyebrow={["Results", "the same model, the same scoring, two kinds of recording"]} title="Together it tracks. Apart it does not." size={64} />
      <div className="abs" style={{ left: 90, top: 262 }}>
        <Bars rows={rows} width={900} max={0.32} labelW={360} rowH={50} format={fmt} />
      </div>
      <motion.div className="panel cooledge" style={{ left: 1040, top: 262, width: 470, height: 400 }} initial={{ opacity: 0, x: 24 }} animate={{ opacity: step >= 1 ? 1 : 0, x: 0 }} transition={spring}>
        <span className="tag">What this rules out</span>
        <h3 style={{ fontSize: 30 }}>A general habit of slow signals</h3>
        <p>If the score came from two slow series simply resembling each other, it would appear when EEG and fMRI were recorded on separate occasions. It does not: 0.01 against 0.22 for the whole-brain signal.</p>
        <p style={{ marginTop: 12 }}>Posterior cingulate is the exception: its difference is not reliable (p 0.11).</p>
      </motion.div>
      <div className="plot-note" style={{ left: 90, top: 690, width: 1300 }}>mean r across 28 people. together: gradCPT eyes closed, frozen model. apart: PsiConnect EEG and fMRI from separate occasions, 28 people</div>
      <Cites keys={["cha2026", "novelli2026"]} />
    </>
  );
}

/* ------------------------------------------------------------------ what survives cleaning */
const NEUROBOLT_ROWS = [
  { target: "Whole-brain signal", recorded: 0.36, cleaned: 0.33, p: 0.001 },
  { target: "Posterior cingulate", recorded: 0.22, cleaned: 0.17, p: 0.001 },
  { target: "Visual cortex (calcarine)", recorded: 0.34, cleaned: 0.3, p: 0.001 },
  { target: "Auditory cortex (Heschl's gyrus)", recorded: 0.38, cleaned: 0.34, p: 0.001 },
];
const GROUPS = [
  { name: "NeuroBOLT, eyes closed", note: "22 of 22 people; each left out in turn", rows: NEUROBOLT_ROWS, at: 0 },
  ...["gradCPT, eyes closed rest", "gradCPT, eyes open rest", "gradCPT, flickering checkerboard"].map((name, i) => {
    const rows = DATA.tracking.filter((r) => r.dataset === name);
    return { name: name.replace(" rest", "").replace("flickering ", ""), note: `${rows[0].people} people; frozen model`, at: i === 0 ? 0 : 1, rows: rows.map((r) => ({ target: r.target, recorded: r.recorded, cleaned: r.heart, p: r.p_cleaned })) };
  }),
];
const ORDER = ["Whole-brain", "Posterior cingulate", "Visual", "Auditory"];
const SHORT = ["Whole brain", "Post. cingulate", "Visual", "Auditory"];

export function Survives({ step }) {
  return (
    <>
      <Head eyebrow={["Results", "motion, white matter, fluid and heartbeat removed from both sides"]} title="What survives cleaning" />
      {GROUPS.map((g, gi) => (
        <motion.div key={g.name} className={`panel ${gi < 2 ? "cooledge" : "hotedge"}`} style={{ left: 90 + gi * 358, top: 250, width: 344, height: 420, padding: "18px 18px" }}
          initial={{ opacity: 0, y: 22 }} animate={{ opacity: step >= g.at ? 1 : 0, y: 0 }} transition={stagger(g.at === 0 ? gi : gi - 2, g.at === 0 ? 0.5 : 0, 0.12)}>
          <h3 style={{ fontSize: 25, margin: "0 0 2px" }}>{g.name}</h3>
          <span className="tag" style={{ fontSize: 11 }}>{g.note}</span>
          <table className="tbl tight" style={{ marginTop: 16 }}>
            <thead><tr><th /><th className="num">recorded</th><th className="num">cleaned</th><th className="num">p</th></tr></thead>
            <tbody>
              {ORDER.map((key, k) => {
                const r = g.rows.find((row) => row.target.startsWith(key));
                const dead = r.p > 0.05;
                return (
                  <tr key={key}><td style={{ fontSize: 14.5 }}>{SHORT[k]}</td><td className="num dim">{fmt(r.recorded)}</td>
                    <td className="num" style={{ color: dead ? "var(--grey-2)" : "var(--hot-3)", fontWeight: 600 }}>{fmt(r.cleaned)}</td><td className="num" style={{ color: dead ? "var(--hot-2)" : "var(--grey-1)" }}>{pText(r.p)}</td></tr>
                );
              })}
            </tbody>
          </table>
        </motion.div>
      ))}
      <motion.p className="p abs" style={{ left: 90, top: 692, width: 1420, fontSize: 19.5 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>Eyes closed: the whole-brain link survives in both datasets (0.33 and 0.13).</b> Posterior cingulate does not survive in gradCPT. Eyes open: the whole-brain link is gone. Checkerboard: the visual score is driven by the stimulus, a shared cause.
      </motion.p>
      <Cites keys={["li2024", "cha2026", "friston1996", "behzadi2007", "glover2000", "chang2009"]} />
    </>
  );
}

/* ------------------------------------------------------------------ how much model is needed */
const MODELS = [
  { name: "Hand-set weights on 5 bands, textbook blood curve", fitted: 0, grad: 0.163, clean: 0.17, bolt: 0.15, apart: -0.042 },
  { name: "Fitted weights on 5 bands, textbook blood curve", fitted: 5, grad: 0.173, clean: 0.169, bolt: 0.216, apart: -0.015 },
  { name: "Fitted weights on 10 bands, textbook blood curve", fitted: 10, grad: 0.168, clean: 0.217, bolt: 0.216, apart: null },
  { name: "Fitted on 10 bands, curve peak chosen on NeuroBOLT (9 s)", fitted: 11, grad: 0.18, clean: 0.21, bolt: 0.326, apart: null },
  { name: "The trained model: 240 free weights", fitted: 240, grad: 0.225, clean: 0.13, bolt: 0.359, apart: 0.006 },
];

export function Models({ step }) {
  return (
    <>
      <Head eyebrow={["Results", "whole-brain signal, mean r"]} title="How much model does it take?" />
      <table className="tbl abs" style={{ left: 90, top: 256, width: 1420, fontSize: 18.5 }}>
        <thead><tr><th>Model</th><th className="num">fitted<br />numbers</th><th className="num">NeuroBOLT<br />person left out</th><th className="num">gradCPT<br />as recorded</th><th className="num">gradCPT<br />cleaned</th><th className="num">PsiConnect<br />recorded apart</th></tr></thead>
        <tbody>
          {MODELS.map((m, i) => (
            <motion.tr key={m.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.1)}>
              <td style={{ padding: "13px 12px 13px 0" }}>{m.name}</td><td className="num dim">{m.fitted}</td><td className="num">{fmt(m.bolt)}</td><td className="num">{fmt(m.grad)}</td>
              <td className="num hotc" style={{ fontWeight: 600 }}>{fmt(m.clean)}</td><td className="num dim">{m.apart === null ? "not run" : fmt(m.apart)}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.div className="abs" style={{ left: 90, top: 584, width: 1420, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 30 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={spring}>
        <p className="p" style={{ fontSize: 19.5 }}><b>After cleaning, the simple model does as well as the large one.</b> Ten fitted band weights passed through a textbook curve score 0.22; the 240-weight model falls from 0.23 to 0.15 on the same 23 people. The differences between models are not reliable on gradCPT (paired p 0.07 to 0.68).</p>
        <p className="p" style={{ fontSize: 19.5 }}><b>The fitted band weights:</b> delta +0.28, theta +0.24, alpha -0.18, beta -0.30, gamma +0.18. More slow and very fast power goes with a higher whole-brain signal; more alpha and beta power with a lower one.</p>
      </motion.div>
      <Cites keys={["tierney2025", "boynton1996"]} />
    </>
  );
}

/* ------------------------------------------------------------------ what one person looks like */
export function Example() {
  return (
    <>
      <Head eyebrow={["Results", "the two signals laid over each other"]} title="One recording, second by second" />
      <div className="abs" style={{ left: 90, top: 250 }}>
        <div className="eyebrow">
          <span style={{ color: "var(--hot-3)" }}>measured whole-brain fMRI</span> / <span style={{ color: "var(--cool-3)" }}>estimate from the EEG at Pz, frozen model</span> / both in standard units
        </div>
        <Layered width={1420} height={350} />
      </div>
      <motion.div className="abs" style={{ left: 90, top: 640, width: 1420, display: "grid", gridTemplateColumns: "300px 1fr", gap: 30 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.4 }}>
        <div className="fact"><b>r = +{DATA.layered.r.toFixed(2)}</b><span>gradCPT {DATA.layered.person}, eyes closed, as recorded</span></div>
        <p className="p" style={{ fontSize: 19.5 }}>
          <b>This is an above-average person, shown to make the result visible.</b> The group mean is 0.22, and people range from -0.11 to +0.54. A single recording settles nothing in either direction: one prediction scored up to +0.30 against <b>other</b> people's fMRI, and +0.46 when the best of 31 shifts was picked.
        </p>
      </motion.div>
    </>
  );
}
