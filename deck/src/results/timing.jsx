import { motion } from "motion/react";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { TimeAxis } from "../shared/signals.jsx";
import { LagRows, PeakDots } from "./charts.jsx";

/* ------------------------------------------------------------------ per person */
const PERSON_FACTS = [
  { head: "gradCPT, eyes closed", lines: ["typical best peak 8.0 s", "middle half 7.8 to 8.5 s", "range 5.5 to 10.0 s", "r 0.39 at own peak, 0.25 at 5 s"] },
  { head: "NeuroBOLT, eyes closed", lines: ["typical best peak 7.2 s", "middle half 6.5 to 8.0 s", "range 4.5 to 11.0 s", "r 0.40 at own peak, 0.32 at 5 s"] },
];

export function PerPerson({ step }) {
  return (
    <>
      <Head eyebrow={["Results, timing", "way 1: the textbook curve with its peak moved"]} title="Most people peak later than 5 seconds" strand="F" size={64} />
      <div className="abs" style={{ left: 90, top: 256 }}><PeakDots width={900} /></div>
      {PERSON_FACTS.map((f, i) => (
        <motion.div key={f.head} className="card hot" style={{ left: 1040, top: 262 + i * 170, width: 470, height: 152 }} initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} transition={stagger(i, 1.2, 0.15)}>
          <span className="who">{f.head}</span>
          <div className="mono" style={{ fontSize: 15.5, lineHeight: 1.6, color: "var(--fg)", marginTop: 6 }}>{f.lines.map((l) => <div key={l}>{l}</div>)}</div>
        </motion.div>
      ))}
      <motion.div className="card" style={{ left: 1040, top: 602, width: 470, height: 156 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={spring}>
        <span className="who">Read with care</span>
        <p style={{ marginTop: 6 }}>Each peak is picked from that person's own data, so the fit at that peak is flattering. Only 1 of 11 and 3 of 14 people sit within a second of 5 s. Eyes open: 3 of 28 people show a clear response, too few to time.</p>
      </motion.div>
      <Cites keys={["tierney2025", "handwerker2004", "aguirre1998"]} />
    </>
  );
}

/* ------------------------------------------------------------------ every dataset, delay by delay */
export function AllDatasets({ step }) {
  return (
    <>
      <Head eyebrow={["Results, timing", "way 2: no shape assumed, one weight per delay"]} title="Rise and fall after an EEG change" strand="F" size={64} />
      <div className="abs" style={{ left: 90, top: 244 }}><LagRows width={1420} /></div>
      <div className="plot-note" style={{ left: 90, top: 706, width: 1420 }}>
        bright bar: start of the rise to the peak. faint bar: peak back to zero. open circles: half way up and half way down. blue: the dip below the starting level
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 738, width: 1420, fontSize: 19.5 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>Both eyes-closed datasets peak at 8.0 s,</b> three seconds after the textbook curve, then dip to almost half the size of the rise. NatView peaks at 10 s, but its tracking is close to zero (r = +0.03), so that row is weak evidence.
      </motion.p>
      <Cites keys={["li2024", "cha2026", "telesford2023", "tierney2025"]} />
    </>
  );
}

/* ------------------------------------------------------------------ two other clocks */
const DCM_ROWS = [["mPFC", "4.8", "4.4 to 5.3", "48 of 59"], ["PCC", "5.4", "5.0 to 5.6", "45 of 58"], ["Left IPC", "4.9", "4.6 to 5.4", "49 of 59"], ["Right IPC", "4.5", "4.1 to 5.0", "46 of 59"]];
const BLOCK_ROWS = [["Half way up after the start", "5.5 s", "5.3 s"], ["Half way down after the stop", "7.1 s", "5.1 s"], ["Dip after the stop", "4% of the rise", "2%"]];

export function OtherClocks({ step }) {
  return (
    <>
      <Head eyebrow={["Results, timing", "is the extra delay in the blood vessels?"]} title="Two checks that do not use the EEG" size={64} />
      <motion.div className="panel hotedge" style={{ left: 90, top: 256, width: 700, height: 372 }} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={stagger(0, 0.5)}>
        <span className="tag">Fitted resting-state models (spectral DCM), fMRI alone</span>
        <h3 style={{ fontSize: 27 }}>Peak near 5 s, in every group</h3>
        <table className="tbl tight" style={{ marginTop: 6 }}>
          <thead><tr><th>PsiConnect, session 1</th><th className="num">typical peak, s</th><th className="num">middle half</th><th className="num">within 1 s of 5 s</th></tr></thead>
          <tbody>{DCM_ROWS.map(([a, b, c, d]) => <tr key={a}><td>{a}</td><td className="num hotc">{b}</td><td className="num">{c}</td><td className="num">{d}</td></tr>)}</tbody>
        </table>
        <p style={{ marginTop: 12, fontSize: 16.5 }}>Across 17 groups of fitted models and 78 regions (PsiConnect and the UCLA dataset), the typical peak runs from 4.5 to 5.4 s.</p>
      </motion.div>
      <motion.div className="panel hotedge" style={{ left: 810, top: 256, width: 700, height: 372 }} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={stagger(1, 0.5, 0.15)}>
        <span className="tag">Flickering checkerboard, 35 s on and 15 s off, 27 people</span>
        <h3 style={{ fontSize: 27 }}>Visual cortex rises on time</h3>
        <table className="tbl tight" style={{ marginTop: 6 }}>
          <thead><tr><th>Visual cortex (calcarine)</th><th className="num">measured</th><th className="num">textbook curve</th></tr></thead>
          <tbody>{BLOCK_ROWS.map(([a, b, c]) => <tr key={a}><td>{a}</td><td className="num hotc">{b}</td><td className="num">{c}</td></tr>)}</tbody>
        </table>
        <p style={{ marginTop: 12, fontSize: 16.5 }}>Middle half of people: 5.1 to 7.3 s up, 6.4 to 7.8 s down. The power at Pz at the flicker rate showed no clear change.</p>
      </motion.div>
      <motion.div className="abs" style={{ left: 90, top: 650, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={spring}>
        <p className="p" style={{ fontSize: 20 }}>
          <span className="status warn">ANALYSIS</span><b>The blood response itself looks ordinary.</b> So the 8 s delay after an EEG change may not be slow blood flow. It may be a slow change of state, such as drifting alertness, that the EEG index picks up first. The fitted models start from a textbook-like curve and may move only a little, so their agreement with 5 s is partly built in.
        </p>
      </motion.div>
      <Cites keys={["friston2014", "stephan2007", "novelli2026", "poldrack2016", "cha2026", "wong2013"]} />
    </>
  );
}

/* ------------------------------------------------------------------ beside earlier studies */
const LAG_MAX_S = 12;
const OTHERS = [
  { who: "Feige et al., 2005", what: "alpha against thalamus, humans", from: 2.5, to: 2.5, label: "about 2.5 s" },
  { who: "Kwong et al., 1992", what: "rise-time constant of the first human BOLD signals", from: 2.2, to: 6.6, at: 4.4, label: "4.4 s" },
  { who: "Textbook curve (SPM)", what: "peak of the standard response", from: 5, to: 5, label: "5 s" },
  { who: "Shmuel & Leopold, 2008", what: "neural activity against BOLD, monkey visual cortex", from: 6, to: 6, label: "near 6 s" },
  { who: "Schölvinck et al., 2010", what: "gamma activity against whole-brain BOLD, monkeys at rest", from: 6, to: 8, at: 7, label: "6 to 8 s" },
  { who: "Moosmann et al., 2003", what: "alpha against deoxygenated haemoglobin, humans at rest", from: 8, to: 8, label: "about 8 s" },
  { who: "This analysis: NeuroBOLT", what: "EEG index at Pz against whole-brain fMRI, eyes closed", from: 6, to: 8, at: 8, label: "8.0 s", ours: true },
  { who: "This analysis: gradCPT", what: "the same, a second dataset", from: 8, to: 8, label: "8.0 s", ours: true },
  { who: "This analysis: NatView", what: "the same; tracking near zero, so weak", from: 8, to: 12, at: 10, label: "10 s", ours: true, weak: true },
];

export function BesideOthers({ step }) {
  const axisLeft = 540;
  const axisW = 860;
  const x = (t) => axisLeft + (t / LAG_MAX_S) * axisW;
  const rowH = 49;
  return (
    <>
      <Head eyebrow={["Results, timing", "peak delay, in seconds, beside earlier studies"]} title="The 8 seconds among published lags" strand="F" size={62} />
      <div className="abs" style={{ left: 90, top: 236, width: 1420 }}>
        {OTHERS.map((o, i) => {
          const on = !o.ours || step >= 1;
          const colour = o.ours ? "var(--hot-3)" : "var(--grey-1)";
          return (
            <motion.div key={o.who} style={{ position: "absolute", left: 0, top: i * rowH, width: 1420, height: rowH - 4 }}
              initial={{ opacity: 0, x: -14 }} animate={{ opacity: on ? (o.weak ? 0.55 : 1) : 0, x: 0 }} transition={stagger(o.ours ? i - 6 : i, o.ours ? 0 : 0.5, 0.1)}>
              <div style={{ position: "absolute", left: 0, top: 2, width: 430 }}>
                <div style={{ fontSize: 17, fontWeight: 600, color: o.ours ? "var(--hot-3)" : "var(--fg)" }}>{o.who}</div>
                <div style={{ fontSize: 13.5, color: "var(--grey-2)", lineHeight: 1.2 }}>{o.what}</div>
              </div>
              {o.to > o.from && <div style={{ position: "absolute", top: 17, height: 6, left: x(o.from) - 90, width: x(o.to) - x(o.from), background: o.ours ? "var(--hot)" : "var(--grey-3)" }} />}
              <div style={{ position: "absolute", top: 10, left: x(o.at ?? o.from) - 90 - 10, width: 20, height: 20, borderRadius: "50%", background: colour, boxShadow: "0 0 0 4px var(--bg)" }} />
              <div className="mono" style={{ position: "absolute", top: 10, left: x(o.to) - 90 + 18, fontSize: 15, color: colour }}>{o.label}</div>
            </motion.div>
          );
        })}
        <svg style={{ position: "absolute", left: -90, top: OTHERS.length * rowH + 4, overflow: "visible" }} width="1600" height="40">
          <TimeAxis x={x} y={4} t0={0} t1={LAG_MAX_S} every={1} label="seconds from the neural or EEG change to the blood signal's peak" />
        </svg>
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 760, width: 1420, fontSize: 18.5 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <span className="status warn">ANALYSIS</span>Our 8 s sits with the studies that measured spontaneous rhythms at rest, not with the 5 s textbook peak. The quantities differ (one EEG index against the whole brain here; single sites, single bands or haemoglobin there), so this is agreement in range, not a shared mechanism.
      </motion.p>
      <Cites keys={["feige2005", "kwong1992", "tierney2025", "shmuel2008", "scholvinck2010", "moosmann2003"]} />
    </>
  );
}
