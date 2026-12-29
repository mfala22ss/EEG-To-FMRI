import { motion } from "motion/react";
import { animated, useSprings } from "@react-spring/web";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { DelayDemo, TimeAxis } from "../shared/signals.jsx";

/* ------------------------------------------------------------------ the question */
export function Question({ step }) {
  return (
    <>
      <Head eyebrow={["The research question", "what I expect to see"]} title="A delay, and a different response" />
      <div className="abs" style={{ left: 90, top: 266, width: 640 }}>
        <motion.div className="panel cooledge" style={{ position: "relative", marginBottom: 16 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={stagger(0, 0.5)}>
          <span className="tag">Question 1</span>
          <p style={{ fontSize: 22, color: "var(--fg)", marginTop: 6 }}>How does the fMRI signal differ from the EEG signal when both are recorded from the same resting brain at the same moment?</p>
        </motion.div>
        <motion.div className="panel hotedge" style={{ position: "relative", marginBottom: 16 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={stagger(1, 0.5, 0.15)}>
          <span className="tag">Question 2</span>
          <p style={{ fontSize: 22, color: "var(--fg)", marginTop: 6 }}>Can the fMRI signal be predicted from the EEG signal?</p>
        </motion.div>
        <motion.div style={{ padding: "8px 2px" }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 0.5 }}>
          <div className="eyebrow" style={{ color: "var(--hot-3)" }}>Thesis</div>
          <p className="p" style={{ marginTop: 8, fontSize: 23 }}>
            The fMRI signal follows the EEG signal with <b>a delay of several seconds</b>, and with <b>a different response</b>: slower, wider, dipping afterwards, and not the same in every person.
          </p>
        </motion.div>
      </div>
      <div className="abs" style={{ left: 790, top: 280 }}>
        <DelayDemo width={730} height={420} step={step} />
        <div className="plot-note" style={{ left: 20, top: 432, width: 700 }}>the burst is a drawing. the curve is the textbook blood response</div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ why a delay */
const LAG_MAX_S = 10;
const LAGS = [
  { from: 2.2, to: 6.6, at: 4.4, label: "4.4 s", who: "Kwong et al., 1992", text: "rise-time constant of the first human BOLD signals (give or take 2.2 s)" },
  { from: 5, to: 5, at: 5, label: "5 s", who: "the textbook curve in SPM", text: "peak of the standard response used to analyse most fMRI" },
  { from: 6, to: 8, at: 7, label: "6 to 8 s", who: "Schölvinck et al., 2010", text: "blood signal behind gamma-band activity, monkeys at rest" },
  { from: 8, to: 8, at: 8, label: "about 8 s", who: "Moosmann et al., 2003", text: "alpha rhythm against deoxygenated haemoglobin, humans at rest" },
];
const AXIS_LEFT = 560;
const AXIS_W = 900;
const lagX = (t) => AXIS_LEFT + (t / LAG_MAX_S) * AXIS_W;

export function WhyDelay({ step }) {
  const springs = useSprings(LAGS.length, LAGS.map((l, i) => ({ from: { w: 0, o: 0 }, to: { w: 1, o: 1 }, delay: 700 + i * 320, config: { tension: 80, friction: 18 } })));
  return (
    <>
      <Head eyebrow={["Why I expect a delay", "reported lags, in seconds"]} title="Blood answers seconds later" strand="F" />
      <div className="abs" style={{ left: 90, top: 256, width: 1420, height: 300 }}>
        {LAGS.map((l, i) => (
          <animated.div key={l.who} style={{ position: "absolute", left: 0, top: i * 70, width: 1420, height: 64, opacity: springs[i].o }}>
            <div style={{ position: "absolute", left: 0, top: 4, width: 440 }}>
              <div className="eyebrow" style={{ fontSize: 12 }}>{l.who}</div>
              <div style={{ fontSize: 16.5, color: "var(--grey-1)", lineHeight: 1.25, marginTop: 2 }}>{l.text}</div>
            </div>
            <animated.div style={{ position: "absolute", top: 22, height: 8, background: "var(--hot)", left: lagX(l.from) - 90, width: springs[i].w.to((w) => Math.max(lagX(l.to) - lagX(l.from), 0) * w) }} />
            <div style={{ position: "absolute", top: 15, left: lagX(l.at) - 90 - 11, width: 22, height: 22, borderRadius: "50%", background: "var(--hot-3)", boxShadow: "0 0 0 4px var(--bg)" }} />
            <div className="mono" style={{ position: "absolute", top: 16, left: lagX(l.to) - 90 + 22, fontSize: 17, color: "var(--fg)" }}>{l.label}</div>
          </animated.div>
        ))}
        <svg style={{ position: "absolute", left: -90, top: 284, overflow: "visible" }} width="1600" height="50">
          <TimeAxis x={lagX} y={4} t0={0} t1={LAG_MAX_S} every={1} label="seconds after the neural or EEG change" />
        </svg>
      </div>
      <motion.div className="card hot" style={{ left: 90, top: 618, width: 690, height: 150 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={spring}>
        <span className="who">Aguirre et al., 1998</span>
        <b>Delayed, and spread out in time</b>
        <p>The response to a brief event arrives late and lasts longer than the event. The shape varied between people more than within one person.</p>
      </motion.div>
      <motion.div className="card hot" style={{ left: 820, top: 618, width: 690, height: 150 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={{ ...spring, delay: 0.12 }}>
        <span className="who">de Munck et al., 2007</span>
        <b>The delay is not one number</b>
        <p>With no shape assumed, the response to the alpha rhythm peaked a few seconds earlier in the thalamus than in occipital and parietal cortex.</p>
      </motion.div>
      <Cites keys={["kwong1992", "tierney2025", "scholvinck2010", "moosmann2003", "aguirre1998", "demunck2007"]} />
    </>
  );
}

/* ------------------------------------------------------------------ why a different response */
const DIFFERENT = [
  { who: "Goldman et al., 2002", head: "More alpha, less signal", text: "Eleven people, eyes closed. More alpha power went with lower signal in occipital, temporal, frontal and cingulate cortex, and with higher signal in thalamus and insula." },
  { who: "Laufs et al., 2003", head: "Different rhythms, different regions", text: "Alpha power: lower signal in frontal and parietal cortex. Beta power at 17 to 23 Hz: higher signal in retrosplenial, temporo-parietal and dorsomedial prefrontal cortex." },
  { who: "Mantini et al., 2007", head: "Each network has its own mix", text: "Six resting networks, each tied to its own combination of delta, theta, alpha, beta and gamma power." },
  { who: "Scheeringa et al., 2011", head: "Opposite signs at once", text: "During a task the signal rose with gamma power at 60 to 80 Hz and fell with alpha and beta power. The two contributed independently." },
  { who: "Handwerker et al., 2004", head: "People differ", text: "In 20 people the shape of the response varied more between people than between brain regions." },
  { who: "Logothetis et al., 2001", head: "Not the same quantity", text: "The blood signal followed local field potentials better than spiking, and its response differed by animal and by recording site." },
];
const CARD_W = 460;
const CARD_H = 228;

export function WhyDifferent({ step }) {
  return (
    <>
      <Head eyebrow={["Why I expect a different response", "what earlier recordings showed"]} title="Not a slower copy of the EEG" />
      {DIFFERENT.map((c, i) => {
        const row = Math.floor(i / 3);
        return (
          <motion.div key={c.who} className={`card${row === 1 ? " hot" : ""}`} style={{ left: 90 + (i % 3) * (CARD_W + 20), top: 258 + row * (CARD_H + 18), width: CARD_W, height: CARD_H }}
            initial={{ opacity: 0, y: 22 }} animate={{ opacity: step >= row ? 1 : 0, y: 0 }} transition={stagger(i % 3, row === 0 ? 0.5 : 0, 0.1)}>
            <span className="who">{c.who}</span>
            <b>{c.head}</b>
            <p>{c.text}</p>
          </motion.div>
        );
      })}
      <Cites keys={["goldman2002", "laufs2003b", "mantini2007", "scheeringa2011", "handwerker2004", "logothetis2001"]} />
    </>
  );
}

/* ------------------------------------------------------------------ can it be predicted */
export function Predict({ step }) {
  return (
    <>
      <Head eyebrow={["Can fMRI be predicted from EEG?", "what has been tried"]} title="Two attempts, and the case against" size={64} />
      <motion.div className="card" style={{ left: 90, top: 262, width: 690, height: 196 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={stagger(0, 0.5)}>
        <span className="who">Meir-Hasson et al., 2014</span>
        <b>The EEG fingerprint</b>
        <p>A ridge regression on the time and frequency content of one electrode predicted activity in the amygdala, a deep region, better than the usual ratio of theta to alpha power.</p>
      </motion.div>
      <motion.div className="card" style={{ left: 90, top: 476, width: 690, height: 196 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={stagger(1, 0.5, 0.14)}>
        <span className="who">Li et al., 2024</span>
        <b>NeuroBOLT</b>
        <p>A deep network trained to produce resting fMRI signals from EEG. The authors name the obstacles themselves: the path from neural activity to blood flow is complex, and scalp EEG is ambiguous about where its sources lie.</p>
      </motion.div>
      <motion.div className="panel hotedge" style={{ left: 820, top: 262, width: 690, height: 410 }} initial={{ opacity: 0, y: 26 }} animate={{ opacity: step >= 1 ? 1 : 0, y: 0 }} transition={spring}>
        <span className="tag">The case against</span>
        <h3>The blood signal is not only neural</h3>
        <p style={{ fontSize: 20 }}>Heartbeat, breathing and head movement move the fMRI signal too, and heartbeat and movement also leave traces in the EEG. A predictor could score well by riding on those shared body signals, with no brain activity involved.</p>
        <p style={{ fontSize: 20, marginTop: 14, color: "var(--fg)" }}>So every test in this thesis removes those signals from both sides first, and includes a control that should score zero.</p>
      </motion.div>
      <motion.p className="p abs" style={{ left: 90, top: 706, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ delay: 0.3 }}>
        <b>What this thesis adds:</b> a small model whose every weight can be read, tested on people and datasets it has never seen.
      </motion.p>
      <Cites keys={["meirhasson2014", "li2024", "glover2000", "chang2009", "friston1996", "allen1998"]} />
    </>
  );
}

/* ------------------------------------------------------------------ how others timed it */
const APPROACHES = [
  { how: "Pass EEG power through the textbook curve", assumes: "the shape of the response, peaking near 5 to 6 s", gives: "where the link is, not when it happens", who: "Goldman 2002; Laufs 2003; Feige 2005" },
  { how: "Slide one signal past the other", assumes: "nothing about shape", gives: "the lag of best alignment", who: "Moosmann 2003: about 8 s. Shmuel and Leopold 2008: peak near 6 s. Schölvinck 2010: 6 to 8 s for gamma, near 0 s for 2 to 15 Hz" },
  { how: "Let the data draw the response", assumes: "nothing about shape", gives: "the whole response, from rise to dip", who: "de Munck 2007: thalamus a few seconds before cortex. Wu 2010: eyes open removed many responses" },
  { how: "Several curves, or a window around each event", assumes: "a family of shapes", gives: "early and late responses", who: "Feige 2005: thalamus at about 2.5 s. Lee 2022: from 9 s before to 9 s after epileptic spikes, some responses before the spike" },
  { how: "Trial by trial", assumes: "events with a clear onset", gives: "which EEG change goes with which fMRI response", who: "Debener 2005; Scheeringa 2011; Mullinger 2017: post-stimulus alpha with the undershoot" },
  { how: "Person by person", assumes: "nothing extra", gives: "how much the link varies", who: "Gonçalves 2006: in 7 people the sign differed between people and between states" },
];

export function HowTimed({ step }) {
  return (
    <>
      <Head eyebrow={["How earlier studies compared the timing", "six approaches"]} title="Measuring the gap between the two signals" size={60} />
      <table className="tbl abs" style={{ left: 90, top: 240, width: 1420, fontSize: 18.5 }}>
        <thead><tr><th style={{ width: 300 }}>Approach</th><th style={{ width: 250 }}>What it assumes</th><th style={{ width: 250 }}>What it gives</th><th>Studies and what they reported</th></tr></thead>
        <tbody>
          {APPROACHES.map((a, i) => (
            <motion.tr key={a.how} initial={{ opacity: 0, y: 12 }} animate={{ opacity: i < 3 || step >= 1 ? 1 : 0, y: 0 }} transition={stagger(i % 3, i < 3 ? 0.5 : 0, 0.12)}>
              <td style={{ fontSize: 19.5 }}>{a.how}</td><td>{a.assumes}</td><td>{a.gives}</td><td className="dim" style={{ color: "var(--grey-1)" }}>{a.who}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.p className="p abs" style={{ left: 90, top: 752, width: 1420, fontSize: 19.5 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <b>This thesis uses three of them:</b> the textbook curve with its peak moved, the response drawn from the data with no shape assumed, and comparison person by person.
      </motion.p>
      <Cites keys={["goldman2002", "laufs2003a", "feige2005", "moosmann2003", "shmuel2008", "scholvinck2010", "demunck2007", "wu2010", "lee2022", "debener2005", "scheeringa2011", "mullinger2017", "goncalves2006"]} />
    </>
  );
}
