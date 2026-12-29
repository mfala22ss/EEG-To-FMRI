import { motion } from "motion/react";
import { useTrail, animated } from "@react-spring/web";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { BOLD_COLOR, EegTrace, alphaEnvelope } from "../shared/signals.jsx";

const TOPICS = [
  ["Where each method came from", "EEG from 1875, fMRI from 1890 to 1992"],
  ["How each is recorded", "electrodes on the scalp; images in a magnet"],
  ["How both are recorded at once", "and what the abbreviations mean"],
  ["The research question", "a delay, and a difference in response"],
  ["Why I expect that", "the studies behind the expectation"],
  ["Data and method", "four open datasets and how they will be analysed"],
];
const SLOW_DELAY_S = 5;
const slowSignal = (t) => (alphaEnvelope(t - SLOW_DELAY_S) - 0.55) * 2.6;

export function Title() {
  const trail = useTrail(TOPICS.length, { from: { o: 0, x: 26 }, to: { o: 1, x: 0 }, delay: 900, config: { tension: 150, friction: 20 } });
  return (
    <>
      <div className="abs" style={{ left: 90, top: 132, width: 760 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>Master thesis / introduction to the research question</motion.div>
        <motion.h1 style={{ margin: "18px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 108, lineHeight: 0.92, letterSpacing: "-0.01em" }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, delay: 0.5, ease: [0.3, 0, 0.2, 1] }}>
          Can <span className="cool-text">EEG</span> predict <span className="hot-text">fMRI</span>?
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 26, width: 690 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1.1 }}>
          Two recordings of one resting brain. How the electrical signal and the blood signal differ, how many seconds lie between them, and whether one can be predicted from the other.
        </motion.p>
      </div>
      <motion.div className="abs" style={{ left: 90, top: 560, width: 700 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4, duration: 0.8 }}>
        <EegTrace width={700} height={92} seconds={10} gain={1.2} />
        <EegTrace width={700} height={92} seconds={10} fn={slowSignal} color={BOLD_COLOR} strokeWidth={3} gain={1.3} />
        <div className="plot-note" style={{ left: 0, top: 196 }}>a drawing, not data: a fast electrical signal above, a slow blood signal below</div>
      </motion.div>
      <div className="abs" style={{ left: 900, top: 150, width: 610 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>This presentation covers</motion.div>
        <ol className="topics" style={{ marginTop: 14 }}>
          {TOPICS.map(([head, sub], i) => (
            <animated.li key={head} style={{ opacity: trail[i].o, transform: trail[i].x.to((x) => `translateX(${x}px)`) }}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <span><b>{head}</b><br />{sub}</span>
            </animated.li>
          ))}
        </ol>
      </div>
      <div className="hint" style={{ left: 900, bottom: 96 }}>press right or click</div>
    </>
  );
}

const ABBREVIATIONS = [
  ["EEG", "electroencephalography", "Electro: electrical. Encephalo: brain. Graphy: writing. A recording of the brain's electrical activity from the scalp."],
  ["MRI", "magnetic resonance imaging", "Pictures of the body made with a strong magnet and radio waves."],
  ["fMRI", "functional MRI", "A series of MRI pictures over time that shows where blood oxygenation changes."],
  ["BOLD", "blood oxygenation level dependent", "The contrast fMRI measures: the signal depends on how much oxygen the blood carries."],
  ["HRF", "haemodynamic response function", "The curve the blood signal follows after a brief burst of neural activity."],
  ["TR", "repetition time", "Time from one fMRI image to the next: 2.0 to 2.1 s in the data used here."],
  ["Hz", "hertz", "Cycles per second. EEG rhythms are named by rate; alpha is 8 to 12 Hz."],
  ["Pz", "parietal, midline", "One electrode toward the back of the top of the head. P for parietal, z for zero: the midline."],
  ["ROI", "region of interest", "A chosen part of the brain whose signal is averaged into one time course."],
];

export function Abbreviations() {
  return (
    <>
      <Head eyebrow={["Before anything else", "the words"]} title="What the abbreviations mean" />
      <dl className="gloss abs" style={{ left: 90, top: 262, width: 1420, margin: 0 }}>
        {ABBREVIATIONS.map(([short, long, meaning], i) => (
          <motion.div key={short} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.5, 0.07)}>
            <dt><span className={i < 1 || i === 7 ? "cool-text" : i < 6 ? "hot-text" : ""}>{short}</span><em>{long}</em></dt>
            <dd>{meaning}</dd>
          </motion.div>
        ))}
      </dl>
      <Cites keys={["ogawa1990", "goldman2002", "oostenveld2001"]} />
    </>
  );
}
