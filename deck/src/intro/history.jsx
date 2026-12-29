import { motion } from "motion/react";
import { Anno, Cites, Head, Timeline, keysOf, spring, stagger } from "../shared/primitives.jsx";
import { Head1020 } from "../shared/charts.jsx";
import { EegTrace, HrfPlot } from "../shared/signals.jsx";

const TR_S = 2.1;

/* ------------------------------------------------------------------ events (every one checked by DOI) */
const EEG_EVENTS = [
  { y: 1875, d: "1875", t: "Caton reports electrical currents from animal brains", k: ["haas2003"] },
  { y: 1929, d: "1929", t: "Berger publishes the human electroencephalogram", k: ["berger1929"], big: true },
  { y: 1934, d: "1934", t: "Adrian and Matthews confirm the Berger rhythm", k: ["adrian1934"] },
  { y: 2001, d: "2001", t: "Five percent system: positions for dense caps", k: ["oostenveld2001"] },
  { y: 2004, d: "2004", t: "EEGLAB: open analysis software", k: ["delorme2004"] },
  { y: 2012, d: "2012", t: "Review: where scalp fields come from", k: ["buzsaki2012"] },
];
const EEG_VIEW = [1866, 2022];

const FMRI_EVENTS = [
  { y: 1890, d: "1890", t: "Roy and Sherrington: the brain regulates its own blood supply", k: ["roy1890"] },
  { y: 1936, d: "1936", t: "Pauling and Coryell: haemoglobin's magnetism depends on oxygen", k: ["pauling1936"] },
  { y: 1973, d: "1973", t: "Lauterbur: images from magnetic resonance", k: ["lauterbur1973"], big: true },
  { y: 1977, d: "1977", t: "Mansfield: fast multi-planar imaging", k: ["mansfield1977"] },
  { y: 1982, d: "1982", t: "Thulborn: oxygenation changes the MR signal of blood", k: ["thulborn1982"] },
  { y: 1990.9, d: "1990", t: "Ogawa: BOLD contrast, in rodents", k: ["ogawa1990"], big: true },
  { y: 1991.8, d: "1991", t: "Belliveau: human visual cortex mapped by MRI", k: ["belliveau1991"] },
  { y: 1992.5, d: "1992", t: "Human BOLD: three groups in one year", k: ["kwong1992", "ogawa1992", "bandettini1992"], big: true },
  { y: 1995.6, d: "1995", t: "Biswal: the resting brain fluctuates in step", k: ["biswal1995"] },
  { y: 1996.5, d: "1996", t: "Boynton: the response behaves as a linear system", k: ["boynton1996"] },
  { y: 1998.4, d: "1998", t: "Buxton: the balloon model and the undershoot", k: ["buxton1998"] },
  { y: 2001.5, d: "2001", t: "Logothetis: BOLD follows local field potentials", k: ["logothetis2001"] },
];
const FMRI_VIEWS = [[1882, 1988], [1989.6, 2003.2]];

const TOGETHER_EVENTS = [
  { y: 1993.3, d: "1993", t: "Ives: EEG recorded during MRI", k: ["ives1993"], big: true },
  { y: 1998.6, d: "1998", t: "Allen: the heartbeat artefact, and how to subtract it", k: ["allen1998"] },
  { y: 2000.6, d: "2000", t: "Allen: the imaging artefact removed; continuous recording", k: ["allen2000"], big: true },
  { y: 2002.9, d: "2002", t: "Goldman: the alpha rhythm mapped with fMRI", k: ["goldman2002"] },
  { y: 2003.6, d: "2003", t: "Laufs; Moosmann: rhythms against resting networks", k: ["laufs2003a", "laufs2003b", "moosmann2003"] },
  { y: 2005.7, d: "2005", t: "Niazy: artefact removal with basis sets", k: ["niazy2005"] },
  { y: 2007.4, d: "2007", t: "de Munck; Mantini: timing, and network signatures", k: ["demunck2007", "mantini2007"] },
  { y: 2010.4, d: "2010", t: "Schölvinck: a neural basis for the whole-brain signal", k: ["scholvinck2010"] },
  { y: 2014.2, d: "2014", t: "Meir-Hasson: an EEG fingerprint of fMRI", k: ["meirhasson2014"], big: true },
  { y: 2023.6, d: "2023", t: "NatView: open simultaneous data", k: ["telesford2023"] },
  { y: 2024.8, d: "2024", t: "NeuroBOLT: EEG to fMRI by deep network", k: ["li2024"] },
  { y: 2026.2, d: "2026", t: "gradCPT and PsiConnect datasets", k: ["cha2026", "novelli2026"] },
];
const TOGETHER_VIEWS = [[1992, 2009], [2009.4, 2028]];

/* ------------------------------------------------------------------ EEG */
export function EegHistory() {
  return (
    <>
      <Head eyebrow={["1875 to 2012", "the electrical signal"]} title="EEG: a century and a half of brain electricity" strand="E" size={60} />
      <Timeline events={EEG_EVENTS} view={EEG_VIEW} axisY={560} tickStep={25} color="var(--cool-3)" />
      <Anno x={520} y={270} width={420} cool>the first rhythm described: 8 to 12 Hz,<br />present when awake with the eyes closed</Anno>
      <Cites keys={[...keysOf(EEG_EVENTS, EEG_VIEW), "goldman2002"]} />
    </>
  );
}

const BANDS = [["delta", "below 4 Hz", 2], ["theta", "4 to 8 Hz", 6], ["alpha", "8 to 12 Hz", 10], ["beta", "13 to 30 Hz", 20], ["gamma", "above 30 Hz", 40]];
const sine = (hz, w, h) => Array.from({ length: 241 }, (_, i) => `${i === 0 ? "M" : "L"}${((i / 240) * w).toFixed(1)} ${(h / 2 - Math.sin((2 * Math.PI * hz * i) / 240) * (h / 2 - 3)).toFixed(1)}`).join("");

const EEG_FACTS = [
  ["What is measured", "Voltage between electrodes on the scalp, in millionths of a volt, sampled hundreds to thousands of times a second."],
  ["What makes it", "Currents across the membranes of many neurons active together. The largest share comes from synapses."],
  ["How it is read", "As rhythms: how strong each frequency band is, second by second. This analysis reads one electrode, Pz."],
];

export function EegRecorded({ step }) {
  return (
    <>
      <Head eyebrow={["EEG", "how it is recorded"]} title="Voltage at the scalp, read as rhythms" strand="E" size={62} />
      <div className="abs" style={{ left: 80, top: 268 }}><Head1020 size={420} showHighlight={step >= 2} /></div>
      <div className="plot-note" style={{ left: 120, top: 700, width: 380 }}>schematic of the international 10-20 layout, seen from above</div>
      <div className="abs" style={{ left: 560, top: 262, width: 950 }}>
        {EEG_FACTS.map(([head, text], i) => (
          <motion.div key={head} style={{ display: "grid", gridTemplateColumns: "210px 1fr", padding: "13px 0", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: 20 }} animate={{ opacity: step >= i ? 1 : 0.12, x: 0 }} transition={spring}>
            <span className="eyebrow" style={{ color: "var(--cool-3)", paddingTop: 5 }}>{head}</span>
            <span className="p" style={{ fontSize: 21 }}>{text}</span>
          </motion.div>
        ))}
      </div>
      <motion.div className="abs" style={{ left: 560, top: 566, width: 950 }} animate={{ opacity: step >= 2 ? 0 : 1 }}>
        <EegTrace width={950} height={150} seconds={5} gain={1.25} />
        <div className="plot-note" style={{ left: 0, top: 158 }}>a drawing of a resting trace, five seconds wide, not a recording</div>
      </motion.div>
      <motion.div className="abs" style={{ left: 560, top: 560, width: 950 }} initial={{ opacity: 0 }} animate={{ opacity: step >= 2 ? 1 : 0 }}>
        {BANDS.map(([name, range, hz], i) => (
          <div key={name} style={{ display: "grid", gridTemplateColumns: "110px 150px 1fr", alignItems: "center", height: 37 }}>
            <span style={{ fontFamily: "var(--display)", fontWeight: 600, fontSize: 24, color: name === "alpha" ? "var(--cool-3)" : "var(--fg)" }}>{name}</span>
            <span className="mono" style={{ fontSize: 13, color: "var(--grey-2)" }}>{range}</span>
            <svg width="640" height="30"><motion.path d={sine(hz, 640, 30)} fill="none" stroke={name === "alpha" ? "var(--cool-3)" : "var(--grey-1)"} strokeWidth="1.4"
              initial={{ pathLength: 0 }} animate={{ pathLength: step >= 2 ? 1 : 0 }} transition={{ duration: 0.9, delay: 0.15 * i }} /></svg>
          </div>
        ))}
        <div className="plot-note" style={{ left: 0, top: 196 }}>one second of each rhythm. band limits are a convention and differ between laboratories</div>
      </motion.div>
      <Cites keys={["buzsaki2012", "allen2000", "oostenveld2001", "goldman2002"]} />
    </>
  );
}

/* ------------------------------------------------------------------ fMRI */
export function FmriHistory({ step }) {
  const view = FMRI_VIEWS[step];
  return (
    <>
      <Head eyebrow={[step === 0 ? "1890 to 1982" : "1990 to 2001", "the blood signal"]} title={step === 0 ? "fMRI: a hundred years of groundwork" : "fMRI: then ten years that made it"} strand="F" size={62} />
      <Timeline events={FMRI_EVENTS} view={view} axisY={540} tickStep={step === 0 ? 20 : 2} color="var(--hot-3)" />
      <Cites keys={keysOf(FMRI_EVENTS, view)} />
    </>
  );
}

const FMRI_FACTS = [
  ["What is measured", "One image of the whole brain every repetition time, about every two seconds, built with a strong magnet and radio pulses."],
  ["What makes it", "Blood without oxygen is magnetic and dims the signal. Active tissue receives more oxygenated blood than it uses, so the signal rises: by about 2% in visual cortex in the first human study, 5 to 20% at 4 tesla."],
  ["How it is read", "As a slow curve. After a brief burst of activity the textbook response peaks at 5 s, then dips below where it started."],
];

export function FmriRecorded({ step }) {
  return (
    <>
      <Head eyebrow={["fMRI", "how it is recorded"]} title="Oxygen in the blood, one image at a time" strand="F" size={62} />
      <div className="abs" style={{ left: 90, top: 262, width: 690 }}>
        {FMRI_FACTS.map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "13px 0 15px", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: step >= i ? 1 : 0.12, x: 0 }} transition={spring}>
            <div className="eyebrow" style={{ color: "var(--hot-3)", marginBottom: 6 }}>{head}</div>
            <div className="p" style={{ fontSize: 21 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <div className="abs" style={{ left: 850, top: 280 }}>
        <HrfPlot width={660} height={400} tmax={30} draw={step >= 2} delay={0.2} sampleEvery={TR_S} showSamples={step >= 0}
          markers={[
            { t: 5, label: "peak: 5 s", on: step >= 2, dx: 10, dy: -8 },
            { t: 15.6, label: "dip below the start", on: step >= 2, color: "var(--hot-3)", dx: -30, dy: 26 },
          ]} />
        <div className="plot-note" style={{ left: 16, top: 408, width: 640 }}>curve: the textbook response used in SPM. open circles: where images land when one is taken every {TR_S} s</div>
      </div>
      <Cites keys={["pauling1936", "ogawa1990", "kwong1992", "ogawa1992", "tierney2025"]} />
    </>
  );
}

/* ------------------------------------------------------------------ side by side */
const COMPARE = [
  ["It measures", "voltage from currents in many neurons at once", "oxygen level of the blood near active tissue"],
  ["Its speed", "thousandths of a second", "one image about every 2 s; the response takes 10 s or more to unfold"],
  ["Its reach", "the scalp; where the sources lie is ambiguous", "the whole brain, deep structures included, at millimetre scale"],
  ["Link to neurons", "direct: it is their electrical activity", "indirect: through blood flow, closest to local field potentials"],
  ["In practice", "portable and widely available", "costly, and the person must lie still in a magnet"],
];

export function Compare() {
  return (
    <>
      <Head eyebrow={["EEG beside fMRI", "the difference"]} title="Fast and blurred, slow and sharp" />
      <table className="tbl abs" style={{ left: 90, top: 270, width: 1420, fontSize: 22 }}>
        <thead><tr><th style={{ width: 220 }} /><th style={{ color: "var(--cool-3)", fontSize: 14 }}>EEG</th><th style={{ color: "var(--hot-3)", fontSize: 14 }}>fMRI</th></tr></thead>
        <tbody>
          {COMPARE.map(([row, eeg, fmri], i) => (
            <motion.tr key={row} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.55, 0.12)}>
              <td style={{ padding: "17px 12px 17px 0" }}>{row}</td><td style={{ padding: "17px 24px 17px 0" }}>{eeg}</td><td style={{ padding: "17px 0" }}>{fmri}</td>
            </motion.tr>
          ))}
        </tbody>
      </table>
      <motion.p className="p abs" style={{ left: 90, top: 740, width: 1300 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>
        <b>Each has what the other lacks.</b> That is the reason to record them together, and the reason to ask how one maps onto the other.
      </motion.p>
      <Cites keys={["buzsaki2012", "ogawa1990", "logothetis2001", "li2024"]} />
    </>
  );
}

/* ------------------------------------------------------------------ recorded together */
export function TogetherHistory({ step }) {
  const view = TOGETHER_VIEWS[step];
  return (
    <>
      <Head eyebrow={[step === 0 ? "1993 to 2007" : "2010 to 2026", "both at once"]} title={step === 0 ? "Putting an EEG cap inside the scanner" : "From maps of rhythms to prediction"} size={62} />
      <Timeline events={TOGETHER_EVENTS} view={view} axisY={540} tickStep={2} />
      <Cites keys={keysOf(TOGETHER_EVENTS, view)} />
    </>
  );
}

/* A drawing of the cleaning step: the artefact repeats with every image, so its average can be subtracted. */
const DEMO_W = 720;
const DEMO_SECONDS = 4 * TR_S;
const IMAGING_SHARE = 0.86;
const cleanEeg = (t) => 0.5 * Math.sin(2 * Math.PI * 10 * t) * (0.6 + 0.4 * Math.sin(1.3 * t)) + 0.22 * Math.sin(2 * Math.PI * 4.3 * t + 1) + 0.14 * Math.sin(2 * Math.PI * 21 * t);
const artefact = (t) => {
  const phase = (t % TR_S) / TR_S;
  const gradient = phase < IMAGING_SHARE ? 3.2 * Math.sign(Math.sin(2 * Math.PI * 14 * phase)) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 3 * phase)) : 0;
  const beat = (t % 0.95) / 0.95;
  return gradient + 0.9 * Math.exp(-((beat - 0.3) ** 2) / 0.008);
};
const demoPath = (fn, mid, scale) => Array.from({ length: 1201 }, (_, i) => {
  const t = (i / 1200) * DEMO_SECONDS;
  return `${i === 0 ? "M" : "L"}${((i / 1200) * DEMO_W).toFixed(1)} ${(mid - fn(t) * scale).toFixed(1)}`;
}).join("");
const RAW = demoPath((t) => cleanEeg(t) + artefact(t), 68, 13);
const TEMPLATE = demoPath(artefact, 206, 13);
const CLEAN = demoPath(cleanEeg, 338, 40);

const TOGETHER_FACTS = [
  ["The problem", "The scanner's switching magnetic fields induce voltages far larger than the EEG, and every heartbeat adds a pulse artefact."],
  ["The fix", "Both artefacts repeat. An average of the artefact is built and subtracted, image by image and beat by beat."],
  ["The shared clock", "The scanner writes a marker into the EEG file for every image it takes. That puts both recordings on one clock."],
];

export function TogetherRecorded({ step }) {
  return (
    <>
      <Head eyebrow={["EEG and fMRI", "how both are recorded at once"]} title="Recording electricity inside a magnet" size={62} />
      <div className="abs" style={{ left: 90, top: 262, width: 610 }}>
        {TOGETHER_FACTS.map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "13px 0 15px", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: -20 }} animate={{ opacity: step >= i ? 1 : 0.12, x: 0 }} transition={spring}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>{head}</div>
            <div className="p" style={{ fontSize: 21 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <svg className="abs" style={{ left: 780, top: 262, overflow: "visible" }} width={DEMO_W} height="430">
        <text className="axis-label" x="0" y="-2">EEG AS RECORDED DURING IMAGING</text>
        <motion.path d={RAW} fill="none" stroke="var(--grey-1)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.6 }} />
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 0.5 }}>
          <text className="axis-label" x="0" y="140" style={{ fill: "var(--hot-3)" }}>MINUS THE AVERAGE ARTEFACT</text>
          <motion.path d={TEMPLATE} fill="none" stroke="var(--hot-3)" strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: step >= 1 ? 1 : 0 }} transition={{ duration: 1.2 }} />
          <text className="axis-label" x="0" y="282" style={{ fill: "var(--cool-3)" }}>LEAVES THE EEG</text>
          <motion.path d={CLEAN} fill="none" stroke="var(--cool-3)" strokeWidth="1.5" initial={{ pathLength: 0 }} animate={{ pathLength: step >= 1 ? 1 : 0 }} transition={{ duration: 1.4, delay: 0.8 }} />
        </motion.g>
        {[0, 1, 2, 3].map((k) => (
          <motion.g key={k} initial={{ opacity: 0 }} animate={{ opacity: step >= 2 ? 1 : 0 }} transition={{ delay: step >= 2 ? k * 0.15 : 0 }}>
            <line x1={(k * TR_S / DEMO_SECONDS) * DEMO_W} x2={(k * TR_S / DEMO_SECONDS) * DEMO_W} y1="20" y2="410" stroke="var(--fg)" strokeDasharray="2 5" />
            <text className="axis-label" x={(k * TR_S / DEMO_SECONDS) * DEMO_W + 6} y="424" style={{ fill: "var(--fg)" }}>IMAGE {k + 1}</text>
          </motion.g>
        ))}
      </svg>
      <div className="plot-note" style={{ left: 780, top: 716, width: 720 }}>a drawing of the idea, {DEMO_SECONDS.toFixed(1)} seconds wide, not a recording</div>
      <Cites keys={["ives1993", "allen1998", "allen2000", "niazy2005", "ritter2006"]} />
    </>
  );
}
