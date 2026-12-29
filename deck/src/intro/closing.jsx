import { motion } from "motion/react";
import { Head, stagger } from "../shared/primitives.jsx";
import { RefList } from "../shared/charts.jsx";
import { GlassBrain } from "../shared/brain.jsx";

const TERMS = [
  ["Band power", "How strong one rhythm is in the EEG over a short window, here one second."],
  ["Alpha rhythm", "EEG activity at 8 to 12 Hz, present when awake with the eyes closed."],
  ["Local field potential", "The electrical signal recorded inside the brain near a group of neurons."],
  ["Whole-brain signal", "The fMRI signal averaged over the whole brain. The primary target in this thesis."],
  ["Posterior cingulate", "A midline region toward the back of the brain, a hub of the network most active at rest."],
  ["Ridge regression", "A weighted sum fitted to data, with a penalty that keeps the weights small and stable."],
  ["Correlation, r", "How closely two series rise and fall together: from -1 through 0 (no relation) to +1."],
  ["Confound", "A third signal, such as heartbeat, that moves both measurements and can fake a link."],
  ["Time-shift check", "Sliding one series against the other to measure what score chance alone produces."],
  ["Frozen model", "Weights fitted once on one dataset and applied unchanged to another."],
  ["Recorded apart", "EEG and fMRI from the same people on separate occasions. No true moment-to-moment link can exist."],
  ["Undershoot", "The dip of the blood signal below its starting level after the main rise."],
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

/* Every source cited on a slide of this deck. scripts/check.mjs fails the build on a key that is
   not in the verified list; this list decides which of them are printed here. */
export const INTRO_KEYS = [
  "adrian1934", "aguirre1998", "allen1998", "allen2000", "bandettini1992", "behzadi2007", "belliveau1991", "berger1929", "biswal1995", "boynton1996",
  "buxton1998", "buzsaki2012", "cha2026", "chang2009", "delorme2004", "demunck2007", "friston1996", "glover2000", "goldman2002", "haas2003",
  "handwerker2004", "hoerl1970", "ives1993", "kwong1992", "lancaster2018", "laufs2003a", "laufs2003b", "lauterbur1973", "li2024", "logothetis2001",
  "mansfield1977", "mantini2007", "meirhasson2014", "moosmann2003", "niazy2005", "novelli2026", "ogawa1990", "ogawa1992", "oostenveld2001", "pauling1936",
  "ritter2006", "roy1890", "scheeringa2011", "scholvinck2010", "telesford2023", "thulborn1982", "tierney2025",
  "debener2005", "feige2005", "goncalves2006", "lee2022", "mullinger2017", "shmuel2008", "wu2010",
];

export function References({ part }) {
  return (
    <>
      <Head eyebrow={["References", `page ${part + 1} of 2`]} title="Sources, each checked by its DOI" size={56} />
      <RefList keys={INTRO_KEYS} part={part} parts={2} top={218} height={612} fontSize={14.4} />
    </>
  );
}

export function End() {
  return (
    <>
      <div className="abs" style={{ right: 70, top: 120, opacity: 0.9 }}><GlassBrain view="sagittal" width={640} delay={0.3} label={false} /></div>
      <div className="abs" style={{ inset: 0, background: "var(--fade)", pointerEvents: "none" }} />
      <div className="abs" style={{ left: 90, top: 290, width: 900 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>EEG and fMRI / thesis introduction</motion.div>
        <motion.h1 style={{ margin: "16px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 140, lineHeight: 0.92 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1, delay: 0.6, ease: [0.3, 0, 0.2, 1] }}>
          Thank you.<br /><span style={{ background: "var(--both)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Questions?</span>
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 28 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>Next: methods and results.</motion.p>
      </div>
    </>
  );
}
