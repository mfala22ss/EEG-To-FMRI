import { useMemo, useRef } from "react";
import { motion, useAnimationFrame } from "motion/react";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { RecordingBars, Stages } from "../shared/charts.jsx";
import { BOLD_COLOR, EEG_COLOR, TimeAxis, alphaEnvelope, hrfPeakAt, pathOf } from "../shared/signals.jsx";

/* ------------------------------------------------------------------ the data in hand */
const DATASETS = [
  { name: "NeuroBOLT", people: "22", note: "29 scans", how: "together, eyes closed", length: "1,207.5 s", tr: "2.1 s", role: "fit the model", cite: "Li et al., 2024" },
  { name: "gradCPT", people: "28", note: "OpenNeuro ds006040", how: "together: eyes closed, eyes open, flickering checkerboard", length: "380 s", tr: "2.0 s", role: "test the frozen model", cite: "Cha et al., 2026" },
  { name: "NatView", people: "22", note: "40 rest recordings", how: "together, at rest", length: "604.8 s", tr: "2.1 s", role: "second test; timing", cite: "Telesford et al., 2023" },
  { name: "PsiConnect", people: "62", note: "OpenNeuro ds006110", how: "apart: EEG and fMRI on separate occasions", length: "", tr: "", role: "the control that should score zero", cite: "Novelli et al., 2026" },
];
const RECORDINGS = [
  { label: "NeuroBOLT", seconds: 1207.5, tr: 2.1, note: "575 images x 2.1 s = 1,207.5 s (20 min 7.5 s)" },
  { label: "NatView", seconds: 604.8, tr: 2.1, note: "288 images x 2.1 s = 604.8 s (10 min 4.8 s)" },
  { label: "gradCPT", seconds: 380, tr: 2.0, note: "190 images x 2.0 s = 380 s (6 min 20 s)" },
];

export function Data({ step }) {
  return (
    <>
      <Head eyebrow={["The data in hand", "four open datasets"]} title="Three recorded together, one recorded apart" size={62} />
      <table className="tbl abs" style={{ left: 90, top: 250, width: 1420 }}>
        <thead><tr><th>Dataset</th><th>People</th><th>How EEG and fMRI were recorded</th><th className="num">One recording</th><th className="num">An image every</th><th>Role here</th><th>Described in</th></tr></thead>
        <tbody>
          {DATASETS.map((d, i) => (
            <motion.tr key={d.name} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.1)}>
              <td>{d.name}<div className="mono dim" style={{ fontSize: 11.5, fontWeight: 400 }}>{d.note}</div></td>
              <td className="num" style={{ textAlign: "left" }}>{d.people}</td>
              <td className={d.name === "PsiConnect" ? "hotc" : ""}>{d.how}</td>
              <td className="num">{d.length}</td><td className="num">{d.tr}</td><td>{d.role}</td><td className="dim">{d.cite}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.div className="abs" style={{ left: 90, top: 548, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 0.4 }}>
        <RecordingBars rows={RECORDINGS} width={1420} on={step >= 1} />
      </motion.div>
      <Cites keys={["li2024", "cha2026", "telesford2023", "novelli2026"]} />
    </>
  );
}

/* ------------------------------------------------------------------ the method */
const STAGES = [
  { title: "One electrode", text: "EEG at Pz, the midline parietal electrode, after each dataset's own artefact removal.", at: 0 },
  { title: "Ten rhythm bands", text: "Power from 1 to 45 Hz in ten bands, in 1 s windows moved every 0.5 s. Logarithm, then standardised within the recording.", at: 0 },
  { title: "Twelve seconds of history", text: "For each fMRI image, the band power over the 12 s before it: 24 steps of 10 bands, 240 numbers.", at: 1 },
  { title: "A weighted sum", text: "Ridge regression gives each number one weight. The weights are fitted on one dataset and then frozen.", at: 1 },
  { title: "Predicted fMRI", text: "Compared with the measured signal: whole brain first, then posterior cingulate, visual and auditory cortex.", at: 2, hot: true },
];
const WIN_W = 1420;
const WIN_H = 170;
const WIN_SECONDS = 60;
const HISTORY_S = 12;
const SWEEP_S = 9;
const bandPower = (t) => alphaEnvelope(t * 1.6) - 0.55;
const pictureBold = (t) => -1.2 * (alphaEnvelope((t - 6) * 1.6) - 0.55);

/* The 12 s window slides along the EEG band power; the prediction is written at its right edge. */
function WindowDemo({ on }) {
  const x = (t) => (t / WIN_SECONDS) * WIN_W;
  const band = useMemo(() => pathOf(bandPower, { t0: 0, t1: WIN_SECONDS, n: 400, x, y: (v) => 44 - v * 56 }), []);
  const bold = useMemo(() => pathOf(pictureBold, { t0: 0, t1: WIN_SECONDS, n: 400, x, y: (v) => 124 - v * 44 }), []);
  const rect = useRef(null);
  const clip = useRef(null);
  const dot = useRef(null);
  useAnimationFrame((ms) => {
    const t = HISTORY_S + (((ms / 1000) % SWEEP_S) / SWEEP_S) * (WIN_SECONDS - HISTORY_S);
    rect.current?.setAttribute("x", x(t - HISTORY_S));
    clip.current?.setAttribute("width", x(t));
    dot.current?.setAttribute("cx", x(t));
    dot.current?.setAttribute("cy", 124 - pictureBold(t) * 44);
  });
  return (
    <motion.svg className="abs" style={{ left: 90, top: 556, overflow: "visible" }} width={WIN_W} height={WIN_H + 50} initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }}>
      <defs><clipPath id="written"><rect ref={clip} x="0" y="80" width="0" height="100" /></clipPath></defs>
      <text className="axis-label" x="0" y="8" style={{ fill: EEG_COLOR }}>BAND POWER AT Pz</text>
      <path d={band} fill="none" stroke={EEG_COLOR} strokeWidth="1.8" />
      <rect ref={rect} x="0" y="14" width={x(HISTORY_S)} height="62" fill="color-mix(in srgb, var(--cool-3) 12%, transparent)" stroke={EEG_COLOR} strokeWidth="1" />
      <text className="axis-label" x="0" y="100" style={{ fill: BOLD_COLOR }}>PREDICTED fMRI</text>
      <path d={bold} fill="none" stroke={BOLD_COLOR} strokeWidth="3" clipPath="url(#written)" />
      <circle ref={dot} r="6" fill="var(--hot-4)" />
      <TimeAxis x={x} y={WIN_H} t0={0} t1={WIN_SECONDS} every={12} minor={2} label="seconds. the box is the 12 s of EEG that feed one fMRI image. a drawing of the method, not data" />
    </motion.svg>
  );
}

export function Pipeline({ step }) {
  return (
    <>
      <Head eyebrow={["The method that will be used", "from EEG to a predicted fMRI signal"]} title="Five steps, 240 weights" />
      <Stages items={STAGES} step={step} top={270} height={212} />
      <motion.div className="eq abs" style={{ left: 90, top: 506 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <span className="h">predicted fMRI</span>(t) = sum over delays k and bands b of&nbsp; w<sub>k,b</sub> x <span className="c">band power</span><sub>b</sub>(t - k)
      </motion.div>
      <WindowDemo on={step >= 2} />
      <Cites keys={["meirhasson2014", "hoerl1970"]} />
    </>
  );
}

/* ------------------------------------------------------------------ what makes a result trustworthy */
const CHECKS = [
  { head: "New people, new dataset", text: "Weights fitted on NeuroBOLT are applied unchanged to gradCPT and NatView. Inside NeuroBOLT, each person is predicted by a model fitted on everyone else." },
  { head: "Shared body signals removed", text: "Head movement, white matter and cerebrospinal fluid signals, and heartbeat are fitted out of both the prediction and the fMRI before scoring." },
  { head: "Chance, measured", text: "The fMRI is slid against the EEG by at least 60 s, a thousand times. A score counts only if it beats those shifted scores.", hot: true },
  { head: "A control that should fail", text: "The same model on EEG and fMRI recorded on separate occasions. If it scores there too, the method is fooling itself.", hot: true },
];

export function Controls({ step }) {
  return (
    <>
      <Head eyebrow={["The method that will be used", "how a result will be trusted"]} title="Four guards against a false positive" size={64} />
      {CHECKS.map((c, i) => (
        <motion.div key={c.head} className={`panel ${c.hot ? "hotedge" : "cooledge"}`} style={{ left: 90 + (i % 2) * 720, top: 262 + Math.floor(i / 2) * 212, width: 700, height: 194 }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: step >= Math.floor(i / 2) ? 1 : 0, y: 0 }} transition={stagger(i % 2, Math.floor(i / 2) === 0 ? 0.5 : 0, 0.12)}>
          <span className="tag">Guard {i + 1}</span>
          <h3 style={{ fontSize: 31 }}>{c.head}</h3>
          <p>{c.text}</p>
        </motion.div>
      ))}
      <motion.p className="p abs" style={{ left: 90, top: 706, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ delay: 0.4 }}>
        <b>One rule over all four:</b> each analysis is written down before its result is seen, and is not adjusted afterwards.
      </motion.p>
      <Cites keys={["friston1996", "behzadi2007", "glover2000", "chang2009", "lancaster2018"]} />
    </>
  );
}

/* ------------------------------------------------------------------ measuring the delay */
const PLOT_W = 640;
const PLOT_H = 330;
const T_MAX = 30;
const PEAK_FROM = 2;
const PEAK_TO = 12;
const DELAYS = Array.from({ length: 16 }, (_, i) => i * 2);

function MovingPeak() {
  const x = (t) => 16 + (t / T_MAX) * (PLOT_W - 32);
  const y = (v) => 20 + (1 - (v + 0.25) / 1.3) * (PLOT_H - 66);
  const path = useRef(null);
  const label = useRef(null);
  useAnimationFrame((ms) => {
    const peak = (PEAK_FROM + PEAK_TO) / 2 + ((PEAK_TO - PEAK_FROM) / 2) * Math.sin(ms / 1500);
    path.current?.setAttribute("d", pathOf((t) => hrfPeakAt(t, peak), { t0: 0, t1: T_MAX, x, y }));
    if (label.current) { label.current.textContent = `peak at ${peak.toFixed(1)} s`; label.current.setAttribute("x", x(peak) + 10); }
  });
  return (
    <svg width={PLOT_W} height={PLOT_H} style={{ display: "block", overflow: "visible" }}>
      <line x1={x(0)} x2={x(T_MAX)} y1={y(0)} y2={y(0)} stroke="var(--grey-3)" strokeDasharray="2 5" />
      <path d={pathOf((t) => hrfPeakAt(t, 5), { t0: 0, t1: T_MAX, x, y })} fill="none" stroke="var(--grey-3)" strokeWidth="1.5" strokeDasharray="5 5" />
      <path ref={path} fill="none" stroke={BOLD_COLOR} strokeWidth="3" />
      <text ref={label} y={y(1) - 10} fill="var(--fg)" fontFamily="var(--mono)" fontSize="14" />
      <TimeAxis x={x} y={PLOT_H - 46} t0={0} t1={T_MAX} label="seconds after the EEG change" />
    </svg>
  );
}

function EmptyDelays() {
  const x = (t) => 16 + (t / T_MAX) * (PLOT_W - 32);
  const base = PLOT_H - 150;
  return (
    <svg width={PLOT_W} height={PLOT_H} style={{ display: "block", overflow: "visible" }}>
      <line x1={x(0)} x2={x(T_MAX)} y1={base} y2={base} stroke="var(--grey-3)" strokeDasharray="2 5" />
      {DELAYS.map((d, i) => (
        <motion.g key={d} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.9, 0.05)}>
          <line x1={x(d)} x2={x(d)} y1={base - 90} y2={base + 60} stroke={EEG_COLOR} strokeDasharray="3 5" strokeOpacity="0.7" />
          <circle cx={x(d)} cy={base} r="5" fill="var(--bg)" stroke={EEG_COLOR} strokeWidth="1.5" />
        </motion.g>
      ))}
      <text x={x(15)} y={base - 104} textAnchor="middle" fill="var(--fg)" fontFamily="var(--mono)" fontSize="14">one weight per delay, each to be measured</text>
      <TimeAxis x={x} y={PLOT_H - 46} t0={0} t1={T_MAX} label="seconds after the EEG change" />
    </svg>
  );
}

export function Timing() {
  return (
    <>
      <Head eyebrow={["The method that will be used", "measuring the delay and the shape"]} title="Two ways to time the blood signal" size={64} />
      <motion.div className="panel hotedge" style={{ left: 90, top: 262, width: 700, height: 500 }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={stagger(0, 0.5)}>
        <span className="tag">Way 1: assume the shape, move the peak</span>
        <p style={{ margin: "8px 0 4px" }}>The EEG index is passed through the textbook curve with its peak moved from {PEAK_FROM} to {PEAK_TO} s. For each person: which peak lines the EEG up best with their own fMRI?</p>
        <MovingPeak />
      </motion.div>
      <motion.div className="panel cooledge" style={{ left: 810, top: 262, width: 700, height: 500 }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={stagger(1, 0.5, 0.15)}>
        <span className="tag">Way 2: assume no shape at all</span>
        <p style={{ margin: "8px 0 4px" }}>The fMRI signal is regressed on the EEG index at every delay from 0 to 30 s. The weights trace the response: when it starts to rise, peaks, falls to half, returns to zero, and how far it dips.</p>
        <EmptyDelays />
      </motion.div>
      <Cites keys={["boynton1996", "tierney2025", "demunck2007"]} />
    </>
  );
}

/* ------------------------------------------------------------------ decided in advance */
const CRITERIA = [
  ["A delay", "the delay-by-delay response peaks seconds after the EEG change, in two or more datasets", "the peak sits at zero, or moves around from one dataset to the next"],
  ["A different response", "the response is wider than the EEG change, dips below the start, and the best peak varies between people", "one fixed curve fits every person equally well"],
  ["Prediction", "frozen weights beat shifted-time chance in a dataset they have never seen, after the body signals are removed", "the score vanishes after cleaning, or the recorded-apart control scores as high"],
];

export function Criteria() {
  return (
    <>
      <Head eyebrow={["Before the results", "what would count"]} title="Decided in advance" />
      <table className="tbl abs" style={{ left: 90, top: 268, width: 1420, fontSize: 21 }}>
        <thead><tr><th style={{ width: 240 }}>Expectation</th><th style={{ color: "var(--cool-3)" }}>Supported if</th><th style={{ color: "var(--hot-2)" }}>Not supported if</th></tr></thead>
        <tbody>
          {CRITERIA.map(([what, yes, no], i) => (
            <motion.tr key={what} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.55, 0.16)}>
              <td style={{ padding: "22px 12px 22px 0" }}>{what}</td><td style={{ padding: "22px 30px 22px 0" }}>{yes}</td><td style={{ padding: "22px 0" }}>{no}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.p className="p abs" style={{ left: 90, top: 690, width: 1300 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ ...spring, delay: 1.4 }}>
        <b>A weak link is still a finding. So is none.</b> The second presentation reports what was run and what it showed.
      </motion.p>
    </>
  );
}
