import { motion } from "motion/react";
import { useTrail, animated } from "@react-spring/web";
import T from "../shared/timing.json";
import { cite, Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { GlassBrain } from "../shared/brain.jsx";
import { HrfPlot } from "../shared/signals.jsx";

const fade = (i, base = 0.5, gap = 0.08) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: stagger(i, base, gap) });
const shown = (on) => ({ animate: { opacity: on ? 1 : 0.08 }, transition: { duration: 0.5 } });

/* A row of label + text, the deck's list style. */
function Rows({ rows, left, top, width, labelW = 190, size = 20, base = 0.5 }) {
  return (
    <div className="abs" style={{ left, top, width }}>
      {rows.map(([head, text], i) => (
        <motion.div key={head} style={{ display: "grid", gridTemplateColumns: `${labelW}px 1fr`, padding: "11px 0", borderBottom: "1px solid var(--line)" }} {...fade(i, base)}>
          <span className="eyebrow" style={{ color: "var(--cool-3)", paddingTop: 5 }}>{head}</span>
          <span className="p" style={{ fontSize: size }}>{text}</span>
        </motion.div>
      ))}
    </div>
  );
}

/* An equation line with a plain-words gloss under it. */
function Eq({ left, top, width = 700, children, gloss, i = 0, on = true, size = 24 }) {
  return (
    <motion.div className="abs" style={{ left, top, width }} initial={{ opacity: 0, x: -10 }} animate={{ opacity: on ? 1 : 0.08, x: 0 }} transition={stagger(i, 0.5, 0.12)}>
      <div className="eq" style={{ fontSize: size }}>{children}</div>
      {gloss && <div className="p small" style={{ marginTop: 6, fontSize: 17 }}>{gloss}</div>}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ 1. title */
const PARTS = [
  ["The data", "three resting datasets, two recorded together, one apart"],
  ["The arithmetic", "windows, frequencies, bands, images, delays"],
  ["The timing", "which band goes with the fMRI, and how many seconds later"],
  ["The test", "a frozen model on a dataset it never saw"],
  ["The literature", "what is agreed, what is contested, what gets in the way"],
];

export function Title() {
  const trail = useTrail(PARTS.length, { from: { o: 0, x: 26 }, to: { o: 1, x: 0 }, delay: 900, config: { tension: 150, friction: 20 } });
  return (
    <>
      <div className="abs" style={{ left: 90, top: 140, width: 780 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>EEG and fMRI / timing and bands</motion.div>
        <motion.h1 style={{ margin: "18px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 88, lineHeight: 0.95 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, delay: 0.5, ease: [0.3, 0, 0.2, 1] }}>
          Which <span className="cool-text">EEG rhythms</span> go with the <span className="hot-text">blood signal</span>, and when
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 26, width: 700 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1.1 }}>
          How each second of EEG is matched to each fMRI image, how the delay of the haemodynamic response is measured band by band, what that shows in 29 resting scans, and how it sits against the literature and its known problems.
        </motion.p>
      </div>
      <div className="abs" style={{ left: 920, top: 160, width: 600 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>Five parts</motion.div>
        <ol className="topics" style={{ marginTop: 14 }}>
          {PARTS.map(([head, sub], i) => (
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

/* ------------------------------------------------------------------ 2. the data */
const DATASETS = [
  ["NeuroBOLT", "22 people, 29 scans", "together", "eyes closed", "2.1 s", "575", "250", "learn and measure the timing"],
  ["Gallego-Rudolf", "14 of 20 usable", "together", "eyes closed", "2.0 s", "300", "1,000 to 250", "test a frozen model"],
  ["PsiConnect", "1 shown here", "apart", "baseline rest", "0.91 s", "504", "500", "control: no shared clock"],
];

export function Data() {
  return (
    <>
      <Head eyebrow={["Part 1", "the data"]} title="Three resting datasets" size={64} />
      <motion.table className="tbl abs" style={{ left: 90, top: 250, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <thead><tr><th>Dataset</th><th>People</th><th>EEG and fMRI</th><th>Condition</th><th className="num">Image every</th><th className="num">Images</th><th className="num">EEG samples per s</th><th>Role here</th></tr></thead>
        <tbody>
          {DATASETS.map((r, i) => (
            <motion.tr key={r[0]} {...fade(i, 0.6)}>
              <td>{r[0]}</td><td>{r[1]}</td><td className={r[2] === "apart" ? "hotc" : "coolc"}>{r[2]}</td><td>{r[3]}</td>
              <td className="num">{r[4]}</td><td className="num">{r[5]}</td><td className="num">{r[6]}</td><td>{r[7]}</td>
            </motion.tr>
          ))}
        </tbody>
      </motion.table>
      <Rows left={90} top={500} width={1420} labelW={230} size={19} base={0.9} rows={[
        ["fMRI signal", "64 DiFuMo brain regions per image. Targets: the mean of 11 default mode regions (DMN), the whole brain, and the DMN with the whole-brain part removed."],
        ["EEG signal", "One electrode, Pz, at the back of the top of the head, over the parietal default mode region."],
        ["Gallego-Rudolf", "Raw scans re-processed in SPM (realign, coregister, segment, normalise to MNI 2 mm); EEG timing recovered from the scanner artefact; heartbeat artefact removed."],
      ]} />
      <Cites keys={["li2024", "gallego2023", "novelli2026", "dadi2020"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 3. windows */
export function Windows({ step }) {
  const nb = T.neurobolt, pc = T.psiconnect;
  return (
    <>
      <Head eyebrow={["Part 2", "from voltage to windows"]} title="How many windows, and where they sit" size={60} />
      <motion.svg className="abs" style={{ left: 90, top: 250 }} width="700" height="150" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <line x1="0" x2="640" y1="20" y2="20" stroke="var(--cool-3)" strokeWidth="2" />
        <text className="axis-label" x="0" y="12">VOLTAGE, 250 OR 500 SAMPLES PER SECOND</text>
        {[0, 1, 2].map((k) => (
          <g key={k}>
            <motion.rect x={k * 120} y={36 + k * 26} width="240" height="20" fill="none" stroke="var(--hot-3)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={stagger(k, 0.7, 0.15)} />
            <circle cx={k * 120 + 120} cy={46 + k * 26} r="3.5" fill="var(--hot-3)" />
            <text className="axis-label" x={k * 120 + 250} y={50 + k * 26}>window {k + 1}, centre {(0.5 + 0.5 * k).toFixed(1)} s</text>
          </g>
        ))}
      </motion.svg>
      <div className="plot-note" style={{ left: 90, top: 410 }}>each window is 1 s long; the next starts 0.5 s later, so neighbours share half their data</div>
      <Eq left={800} top={250} width={720} i={0} gloss="L = window length 1 s, H = step 0.5 s, T = recording length.">
        N<sub>windows</sub> = floor( (T <span className="c">-</span> L) / H ) + 1
      </Eq>
      <Eq left={800} top={350} width={720} i={1} gloss="Centre of window k, the time printed against it.">
        c<sub>k</sub> = L/2 + (k <span className="c">-</span> 1) H
      </Eq>
      <motion.table className="tbl tight abs" style={{ left: 800, top: 470, width: 720 }} {...shown(step >= 1)}>
        <thead><tr><th>Recording</th><th className="num">T (s)</th><th className="num">Worked</th><th className="num">Windows</th></tr></thead>
        <tbody>
          <tr><td>NeuroBOLT sub01, whole scan</td><td className="num">{nb.seconds}</td><td className="num">floor(1206.5/0.5)+1</td><td className="num">{nb.windows}</td></tr>
          <tr><td>NeuroBOLT sub01, first 500 images</td><td className="num">1050</td><td className="num">centres 0.5 to 1049.5</td><td className="num">{nb.windows_first500}</td></tr>
          <tr><td>PsiConnect sub-PC002</td><td className="num">{pc.seconds}</td><td className="num">floor(298.986/0.5)+1</td><td className="num">{pc.windows}</td></tr>
        </tbody>
      </motion.table>
      <motion.p className="p abs" style={{ left: 90, top: 470, width: 640, fontSize: 19.5 }} {...shown(step >= 1)}>
        <b>Why the "+1":</b> the steps count the moves, but the first window exists before any move, like fence posts and gaps. <b>Why floor:</b> a final window that would run past the end of the recording is not made.
      </motion.p>
      <Cites keys={["harris1978", "cooley1965"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 4. spectrum to bands */
export function Spectrum() {
  const labels = T.band_labels;
  return (
    <>
      <Head eyebrow={["Part 2", "from one window to ten numbers"]} title="45 frequencies, then 10 bands" size={60} />
      <Eq left={90} top={250} width={760} i={0} size={20} gloss="Remove the window's mean, taper it with a Hann window w, Fourier transform, square: the power at each whole frequency f.">
        P(f) = 2 |FFT[ w (x <span className="c">-</span> mean x) ](f)|<sup>2</sup> / ( f<sub>s</sub> Σ w<sup>2</sup> )
      </Eq>
      <Eq left={90} top={385} width={760} i={1} gloss="Frequency spacing is 1 / window length: a 1 s window gives one value per hertz. 1 to 45 Hz kept: 45 numbers.">
        Δf = 1 / L = 1 Hz
      </Eq>
      <Eq left={90} top={490} width={760} i={2} gloss="Band b: power summed over its frequencies, then the log, then standardised over the whole recording.">
        B<sub>b</sub>(k) = z( log Σ<sub>f in b</sub> P<sub>k</sub>(f) )
      </Eq>
      <Eq left={90} top={605} width={760} i={3} gloss="For reading the tables only: each band as a share of all 1 to 45 Hz power in that window; the ten shares add to 100.">
        share<sub>b</sub>(k) = 100 Σ<sub>f in b</sub> P<sub>k</sub>(f) / Σ<sub>1..45</sub> P<sub>k</sub>(f)
      </Eq>
      <div className="abs" style={{ left: 920, top: 255, width: 590 }}>
        <motion.div className="eyebrow" {...fade(0, 0.6)}>The ten bands (Hz): equal area under the mean Pz spectrum, fixed on NeuroBOLT</motion.div>
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          {labels.map((b, i) => (
            <motion.span key={b} className="mono" style={{ fontSize: 15, padding: "7px 11px", border: `1px solid ${i < 3 ? "var(--grey-2)" : i < 5 ? "var(--cool-3)" : i < 9 ? "var(--hot-3)" : "var(--hot-2)"}`, color: "var(--fg)" }} {...fade(i, 0.8, 0.05)}>{b}</motion.span>
          ))}
        </div>
        <Rows left={0} top={140} width={590} labelW={150} size={17.5} base={1.2} rows={[
          ["1 to 7 Hz", "delta and theta: slow waves, drowsiness, also eye and head movement"],
          ["8 to 12 Hz", "alpha: the eyes-closed resting rhythm, strongest at the back of the head"],
          ["13 to 28 Hz", "beta: alert, active cortex"],
          ["29 to 45 Hz", "low gamma: small at the scalp, easily mixed with muscle"],
          ["Why 1 to 45", "below 1 Hz is drift and sweat; above 45 Hz in a scanner is mostly muscle and residual scanner noise"],
        ]} />
      </div>
      <Cites keys={["cooley1965", "harris1978", "buzsaki2012", "cohen2017"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 5. clock */
export function Clock({ step }) {
  return (
    <>
      <Head eyebrow={["Part 2", "onto the fMRI clock"]} title="Matching windows to images" size={60} />
      <Eq left={90} top={250} width={720} i={0} gloss="The scanner writes a marker into the EEG file at every image; t0 is image 1 on the EEG clock.">
        t<sub>j</sub> = t<sub>0</sub> + (j <span className="c">-</span> 1) TR
      </Eq>
      <Eq left={90} top={355} width={720} i={1} gloss="A window belongs to the image its centre falls in.">
        j = floor( (c<sub>k</sub> <span className="c">-</span> t<sub>0</sub>) / TR ) + 1
      </Eq>
      <Eq left={90} top={460} width={720} i={2} gloss={`NeuroBOLT 2.1 / 0.5 = 4.2: four windows, or five in ${T.neurobolt.images_with_5} of 575 images. Gallego-Rudolf 2.0 / 0.5 = 4 exactly. PsiConnect 0.91 / 0.5 = 1.82.`}>
        windows per image = TR / H
      </Eq>
      <div className="abs" style={{ left: 880, top: 250, width: 630 }}>
        <motion.div className="eyebrow" {...fade(0, 0.6)}>Three delays, only one of them biology</motion.div>
        {[
          ["Inside a window", "plus or minus 0.5 s", "a window labelled 22.0 s summarises 21.5 to 22.5 s"],
          ["Inside an image", "up to one TR", "an image is acquired slice by slice over 2 s; it is stamped at its centre"],
          ["Haemodynamic", "about 5 s, plus an undershoot", "blood flow follows neural activity late: rise, peak near 5 s, undershoot, back by about 25 s"],
        ].map(([a, b, c], i) => (
          <motion.div key={a} className={`panel ${i === 2 ? "hotedge" : "cooledge"}`} style={{ position: "relative", marginTop: 14, padding: "14px 20px" }} {...shown(step >= (i === 2 ? 1 : 0))}>
            <span className="tag">{a}</span>
            <h3 style={{ fontSize: 26, margin: "4px 0 4px" }}>{b}</h3>
            <p style={{ fontSize: 16.5 }}>{c}</p>
          </motion.div>
        ))}
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 640, width: 720, fontSize: 19.5 }} {...shown(step >= 2)}>
        <b>So a row of EEG and the fMRI in the same row are simultaneous, not cause and effect.</b> The blood response to that EEG appears two to three images (about 5 s) further down.
      </motion.p>
      <Cites keys={["allen2000", "glover2000", "friston1998", "boynton1996"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 6. one image, real numbers */
export function Example() {
  const im = T.neurobolt.image11;
  const labels = T.band_labels;
  const order = labels.map((_, i) => labels.length - 1 - i);
  const nbTot = T.neurobolt.total_share, pcTot = T.psiconnect.total_share;
  const bar = (v) => `${Math.max(2, v * 4.2)}px`;
  return (
    <>
      <Head eyebrow={["Part 2", "real numbers, one image"]} title="One fMRI image, five EEG windows" size={60} />
      <motion.table className="tbl tight abs" style={{ left: 90, top: 240, width: 700 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <thead><tr><th>Band (Hz)</th>{im.centres.map((c) => <th key={c} className="num">{c.toFixed(1)} s</th>)}</tr></thead>
        <tbody>
          {order.map((b) => (
            <tr key={labels[b]}><td>{labels[b]}</td>{im.share.map((row, i) => <td key={i} className={`num ${row[b] > 25 ? "hotc" : row[b] < 2 ? "dim" : ""}`}>{row[b].toFixed(1)}%</td>)}</tr>
          ))}
        </tbody>
      </motion.table>
      <div className="plot-note" style={{ left: 90, top: 690 }}>NeuroBOLT sub01, image 11 ({im.start} to {(im.start + 2.1).toFixed(1)} s), Pz, % of 1 to 45 Hz power; each column sums to 100</div>
      <div className="abs" style={{ left: 860, top: 240, width: 650 }}>
        <motion.div className="eyebrow" {...fade(0, 0.6)}>Whole recording, mean share per band</motion.div>
        <table className="tbl tight" style={{ marginTop: 10 }}>
          <thead><tr><th>Band (Hz)</th><th>NeuroBOLT sub01, 575 images</th><th>PsiConnect sub-PC002, 300 s</th></tr></thead>
          <tbody>
            {order.map((b) => (
              <tr key={labels[b]}>
                <td>{labels[b]}</td>
                <td style={{ whiteSpace: "nowrap" }}><span style={{ display: "inline-block", width: bar(nbTot[b]), height: 10, background: "var(--cool-3)", marginRight: 8 }} /><span className="mono" style={{ fontSize: 13 }}>{nbTot[b]}%</span></td>
                <td style={{ whiteSpace: "nowrap" }}><span style={{ display: "inline-block", width: bar(pcTot[b]), height: 10, background: "var(--hot-3)", marginRight: 8 }} /><span className="mono" style={{ fontSize: 13 }}>{pcTot[b]}%</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        <motion.p className="p" style={{ marginTop: 14, fontSize: 17 }} {...fade(2, 1.1)}>
          Both are dominated by alpha (8 to 12 Hz): two thirds of the power in NeuroBOLT sub01, half in PsiConnect sub-PC002, whose alpha sits lower and whose EEG here is uncleaned.
        </motion.p>
      </div>
      <Cites keys={["li2024", "novelli2026"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 7. timing method */
export function Method() {
  return (
    <>
      <Head eyebrow={["Part 3", "how the delay is measured"]} title="Shift the fMRI, correlate, repeat" size={60} />
      <Eq left={90} top={250} width={760} i={0} gloss="Band power averaged over the windows of image j, compared with the fMRI d images later; d = 0 to 10 images, 0 to 21 s. Done for every band, every scan, then averaged over the 29 scans.">
        r<sub>b</sub>(d) = corr( B<sub>b</sub>(j), Y(j + d) )
      </Eq>
      <Eq left={90} top={410} width={760} i={1} gloss="The canonical haemodynamic response used by SPM: a gamma peaking near 5 s minus a smaller, later one, the undershoot.">
        h(t) = t<sup>5</sup>e<sup>-t</sup>/5! <span className="c">-</span> (1/6) t<sup>15</sup>e<sup>-t</sup>/15!
      </Eq>
      <Eq left={90} top={545} width={760} i={2} gloss="The prediction models: one learned weight per band and delay (0 to 20 s), so a peak, an undershoot or a negative response can be found rather than assumed. Weights by ridge regression; tested on people left out.">
        Y(t<sub>j</sub>) = Σ<sub>b</sub> Σ<sub>d</sub> w<sub>b,d</sub> B<sub>b</sub>(t<sub>j</sub> <span className="c">-</span> d) + e
      </Eq>
      <div className="abs" style={{ left: 900, top: 250 }}><HrfPlot width={600} height={300} tmax={30} /></div>
      <motion.p className="p abs" style={{ left: 900, top: 590, width: 610, fontSize: 18.5 }} {...fade(1, 1.2)}>
        <b>Reading the result:</b> a positive r at delay d means the fMRI tends to be high d seconds after that band was strong; a negative r means it tends to be low. The shape of r against d is the band's response curve.
      </motion.p>
      <Cites keys={["friston1998", "glover2000", "hoerl1970", "goldman2002"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 8. heat maps */
const CW = 36, CH = 30;
function LagHeat({ target, max = 0.2, on = true }) {
  const { r, positive } = T.lag.targets[target];
  const bands = T.lag.bands, delays = T.lag.delays_s;
  const colour = (v) => (v >= 0 ? `color-mix(in srgb, var(--hot-3) ${Math.min(100, Math.round((v / max) * 100))}%, transparent)` : `color-mix(in srgb, var(--cool-2) ${Math.min(100, Math.round((-v / max) * 100))}%, transparent)`);
  const left = 70;
  return (
    <svg width={left + delays.length * CW + 4} height={bands.length * CH + 50} style={{ display: "block", overflow: "visible" }}>
      {bands.map((b, i) => <text key={b} className="axis-label" x={left - 8} y={(bands.length - 1 - i) * CH + CH / 2 + 4} textAnchor="end">{b}</text>)}
      {r.map((row, i) => row.map((v, k) => {
        const agree = v >= 0 ? positive[i][k] : 29 - positive[i][k];
        return (
          <motion.rect key={`${i}-${k}`} x={left + k * CW} y={(bands.length - 1 - i) * CH} width={CW - 2} height={CH - 2} fill={colour(v)}
            stroke={agree >= 24 ? "var(--fg)" : "var(--line)"} strokeWidth={agree >= 24 ? 1.2 : 1}
            initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0.05 }} transition={{ duration: 0.3, delay: on ? 0.3 + k * 0.05 : 0 }} />
        );
      }))}
      {delays.map((d, k) => k % 2 === 0 && <text key={d} className="axis-label" x={left + k * CW + CW / 2} y={bands.length * CH + 18} textAnchor="middle">{d}</text>)}
      <text className="axis-label" x={left} y={bands.length * CH + 40}>SECONDS AFTER THE EEG</text>
    </svg>
  );
}

export function Heat({ step }) {
  return (
    <>
      <Head eyebrow={["Part 3", "result, 29 NeuroBOLT scans"]} title="When the fMRI follows each band" size={60} />
      {["whole brain", "DMN", "DMN minus whole"].map((t, i) => (
        <motion.div key={t} className="abs" style={{ left: 60 + i * 505, top: 250 }} {...shown(i === 0 || step >= 1)}>
          <div className="eyebrow" style={{ marginBottom: 12, color: i === 2 ? "var(--hot-3)" : "var(--grey-2)" }}>{t}</div>
          <LagHeat target={t} />
        </motion.div>
      ))}
      <motion.p className="p abs" style={{ left: 90, top: 680, width: 1420, fontSize: 18.5 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
        Mean correlation of band power at Pz with the fMRI that many seconds later. <span style={{ color: "var(--hot-3)" }}>Warm: the fMRI tends to be higher</span>; <span style={{ color: "var(--cool-2)" }}>cool: lower</span>; full scale r = 0.2. A white outline marks cells where at least 24 of the 29 scans share the sign.
      </motion.p>
      <Cites keys={["li2024", "goldman2002", "laufs2003a", "mantini2007"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 9. which Hz */
const HZ = [
  ["10 to 12 Hz (alpha)", "whole brain", "falls; lowest at 8 to 10 s", "r -0.21", "27 of 29", "cool"],
  ["15 to 22 Hz (beta)", "whole brain", "falls; lowest at 8 to 10 s", "r -0.23", "26 of 29", "cool"],
  ["10 to 12 Hz (alpha)", "DMN minus whole", "rises from 2 s; highest 4 to 6 s; gone by 15 s", "r +0.08", "25 of 29", "hot"],
  ["15 to 22 Hz (beta)", "DMN minus whole", "rises; highest 6 to 8 s", "r +0.07", "24 of 29", "hot"],
  ["1 to 5 Hz (delta, theta)", "whole brain", "rises at 0 to 4 s, falls after 13 s", "r +0.14", "27 of 29", "dim"],
  ["29 to 45 Hz (gamma)", "DMN minus whole", "slightly lower at 0 to 4 s", "r -0.05", "", "dim"],
];

export function WhichHz() {
  return (
    <>
      <Head eyebrow={["Part 3", "result in words"]} title="Which hertz, which way, how late" size={60} />
      <motion.table className="tbl abs" style={{ left: 90, top: 250, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <thead><tr><th>Band</th><th>fMRI target</th><th>What the fMRI does after the band rises</th><th className="num">Strongest</th><th className="num">Scans agreeing</th></tr></thead>
        <tbody>
          {HZ.map((r, i) => (
            <motion.tr key={i} {...fade(i, 0.6)}>
              <td>{r[0]}</td><td>{r[1]}</td><td className={r[5] === "hot" ? "hotc" : r[5] === "cool" ? "coolc" : "dim"}>{r[2]}</td><td className="num">{r[3]}</td><td className="num">{r[4]}</td>
            </motion.tr>
          ))}
        </tbody>
      </motion.table>
      <motion.p className="p abs" style={{ left: 90, top: 640, width: 1420, fontSize: 19 }} {...fade(0, 1.2)}>
        <b>Alpha and beta are the bands with a haemodynamic-shaped link</b>: the brain-wide signal falls about 8 to 10 s after they rise, and the default mode network, once the brain-wide part is removed, rises with a peak near 5 to 8 s. <b>The early delta and theta rise is too early to be blood flow</b> (under 5 s) and is more likely movement, eyes or breathing reaching both signals at once.
      </motion.p>
      <Cites keys={["goldman2002", "laufs2003b", "mantini2007", "moosmann2003", "feige2005"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 10. Gallego-Rudolf */
export function Confirm() {
  const pick = (m, t) => T.gallego.find((g) => g.model.startsWith(m) && g.target === t);
  const rows = [["PRIMARY M2", "25 electrodes, delays 0 to 20 s"], ["M1", "Pz, delays 0 to 20 s"], ["M0", "Pz, canonical response"]];
  const targets = ["DMN", "whole brain", "DMN minus whole brain", "posterior cingulate"];
  return (
    <>
      <Head eyebrow={["Part 4", "a frozen model on an untouched dataset"]} title="Gallego-Rudolf: weak, and not DMN-specific" size={58} />
      <motion.table className="tbl tight abs" style={{ left: 90, top: 245, width: 920 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <thead><tr><th>Model (trained on NeuroBOLT only)</th>{targets.map((t) => <th key={t} className="num">{t}</th>)}</tr></thead>
        <tbody>
          {rows.map(([m, d]) => (
            <tr key={m}><td>{m}<br /><span className="dim" style={{ fontWeight: 400, fontSize: 13.5 }}>{d}</span></td>
              {targets.map((t) => { const g = pick(m, t); return <td key={t} className={`num ${g.p < 0.05 ? (g.r > 0 ? "hotc" : "coolc") : "dim"}`}>{g.r.toFixed(3)}<br /><span style={{ fontSize: 12 }}>{g.pos}/{g.n}, p {g.p < 0.001 ? "<0.001" : g.p.toFixed(3)}</span></td>; })}
            </tr>
          ))}
        </tbody>
      </motion.table>
      <div className="plot-note" style={{ left: 90, top: 600, width: 920 }}>mean r per person against the measured fMRI; chance (fMRI shifted 60 s or more) about 0; bar set in advance: DMN r 0.50</div>
      <Rows left={1060} top={245} width={450} labelW={120} size={17} base={0.8} rows={[
        ["Verdict", "Bar not met: DMN r 0.15, about 2% of the variance."],
        ["Transfers", "the brain-wide link, weakly (r 0.21)."],
        ["Does not", "the DMN-specific link: NeuroBOLT +0.20, here about 0 or slightly negative."],
        ["Caveats", "image timing recovered, not recorded; different cap (EGI 32), reference (Cz), scanner (GE); heartbeat removal here is template subtraction, which this dataset's authors found distorts all bands."],
        ["Found and fixed", "the first run read fMRI saved as whole numbers (int16 truncation); the numbers shown are the corrected run."],
      ]} />
      <Cites keys={["gallego2023", "gallego2022", "allen1998", "niazy2005"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 11. PsiConnect */
export function Apart() {
  const pc = T.psiconnect;
  return (
    <>
      <Head eyebrow={["Part 4", "the control"]} title="PsiConnect: same people, no shared clock" size={60} />
      <div className="panel cooledge" style={{ left: 90, top: 250, width: 660, height: 250 }}>
        <span className="tag">EEG, sub-PC002, baseline rest</span>
        <h3>{pc.seconds.toFixed(0)} s at {pc.rate} samples per second</h3>
        <p>{pc.windows} windows of 1 s every 0.5 s, 45 frequencies each, then the same ten bands. Raw as recorded (reference FCz), not cleaned.</p>
      </div>
      <div className="panel hotedge" style={{ left: 850, top: 250, width: 660, height: 250 }}>
        <span className="tag">fMRI, the same person, another session</span>
        <h3>{pc.fmri_volumes} images, one every {pc.fmri_tr} s</h3>
        <p>Four default mode regions (medial prefrontal, posterior cingulate, left and right inferior parietal).</p>
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 560, width: 1420, fontSize: 20 }} {...fade(0, 0.9)}>
        <b>Window 5 and image 5 are unrelated moments.</b> Any moment-by-moment link between them must score zero, which makes PsiConnect the check that the timing method does not invent a link. Pairing the rows would only show that it can.
      </motion.p>
      <Cites keys={["novelli2026"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 12. literature */
const AGREE = [
  ["Agreed", "Alpha power goes with lower BOLD over occipital and parietal cortex and the whole brain, peaking several seconds later.", ["goldman2002", "laufs2003a", "moosmann2003", "demunck2007", "feige2005"]],
  ["Agreed", "In the default mode network the sign can flip: alpha and beta go with more activity.", ["laufs2003b", "mantini2007"]],
  ["Agreed", "BOLD follows the shape of the spectrum (relative high versus low frequencies), not one band alone.", ["kilner2005", "rosa2010", "sclocco2014"]],
  ["Agreed", "Much of the resting link is arousal: vigilance drifts, global signal swings, sympathetic vasoconstriction.", ["wong2013", "olbrich2009", "tagliazucchi2014", "liu2018", "ozbay2019"]],
  ["Contested", "Which network gets which band; source-space EEG patterns match BOLD maps only weakly and not the classic networks.", ["bridwell2013", "labounek2019", "jiricek2025"]],
];

export function Literature() {
  return (
    <>
      <Head eyebrow={["Part 5", "the body of literature"]} title="What is agreed, and what is not" size={60} />
      <div className="abs" style={{ left: 90, top: 240, width: 1420 }}>
        {AGREE.map(([tag, text, keys], i) => (
          <motion.div key={i} style={{ display: "grid", gridTemplateColumns: "140px 1fr 470px", gap: 18, padding: "12px 0", borderBottom: "1px solid var(--line)" }} {...fade(i, 0.5, 0.1)}>
            <span className="eyebrow" style={{ color: tag === "Agreed" ? "var(--cool-3)" : "var(--hot-3)", paddingTop: 4 }}>{tag}</span>
            <span className="p" style={{ fontSize: 19 }}>{text}</span>
            <span className="mono" style={{ fontSize: 12.5, color: "var(--grey-2)", paddingTop: 4, lineHeight: 1.5 }}>{keys.map(cite).join(" / ")}</span>
          </motion.div>
        ))}
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 720, width: 1420, fontSize: 18 }} {...fade(0, 1.2)}>
        <b>Where this work sits:</b> the brain-wide alpha and beta dip at 8 to 10 s and the DMN alpha and beta rise near 5 to 8 s reproduce the agreed findings on NeuroBOLT; the DMN part did not carry over to a second dataset.
      </motion.p>
    </>
  );
}

/* ------------------------------------------------------------------ 13. artefacts */
const ARTS = [
  ["Gradient", "Switching magnetic gradients induce volts, far larger than the EEG, at every slice.", "Average artefact subtraction locked to the scanner markers; small residuals remain.", ["allen2000"]],
  ["Heartbeat (BCG)", "Pulsing blood and small head movement in the field add a beat-locked wave to every channel and distort power in every band.", "Template subtraction, optimal basis sets, ICA; all leave residuals and change band power.", ["allen1998", "niazy2005", "gallego2022"]],
  ["Head motion", "Moves the electrodes through the field; EEG artefacts from motion can by themselves predict plausible BOLD maps.", "Motion regressors, censoring, reference sensors.", ["jansen2012"]],
  ["Effect on MRI", "Electrodes and leads distort the image locally and reduce signal near them.", "MR-safe caps and lead routing; checking image quality with and without the cap.", ["gallego2023"]],
  ["Drowsiness", "Eyes-closed rest drifts toward sleep within minutes, changing both the EEG spectrum and the global BOLD signal.", "Vigilance scoring; analysing by state.", ["tagliazucchi2014", "olbrich2009"]],
];

export function Artefacts() {
  return (
    <>
      <Head eyebrow={["Part 5", "recording both at once"]} title="What gets in the way" size={60} />
      <motion.table className="tbl tight abs" style={{ left: 90, top: 236, width: 1420 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
        <thead><tr><th>Source</th><th>What it does</th><th>How it is handled</th><th>Sources</th></tr></thead>
        <tbody>
          {ARTS.map(([a, b, c, k], i) => (
            <motion.tr key={a} {...fade(i, 0.6)}><td>{a}</td><td>{b}</td><td>{c}</td><td className="mono" style={{ fontSize: 12.5, color: "var(--grey-2)", width: 250, fontWeight: 400 }}>{k.map((x) => <div key={x}>{cite(x)}</div>)}</td></motion.tr>
          ))}
        </tbody>
      </motion.table>
      <motion.p className="p abs" style={{ left: 90, top: 742, width: 1420, fontSize: 17.5 }} {...fade(0, 1.2)}>
        <b>For this work:</b> NeuroBOLT arrives cleaned by its authors; Gallego-Rudolf was cleaned here with template subtraction only; PsiConnect is shown uncleaned. The early 1 to 5 Hz rise is the kind of effect motion and heartbeat residuals produce.
      </motion.p>
    </>
  );
}

/* ------------------------------------------------------------------ 14. eyes */
export function Eyes() {
  return (
    <>
      <Head eyebrow={["Part 5", "eye movements"]} title="The eyes: artefact and information" size={60} />
      <div className="panel hotedge" style={{ left: 90, top: 250, width: 680, height: 420 }}>
        <span className="tag">As an artefact</span>
        <h3>Blinks and eye movements</h3>
        <p>The eye is an electrical dipole. Blinks and eye movements put large, slow voltages on the scalp, strongest at the front and below about 4 Hz, the same range as delta and theta. ICA is the usual way to separate them from brain activity, alongside the heartbeat residuals.</p>
        <p style={{ marginTop: 12 }}>Pz, at the back, picks them up less than frontal electrodes, but not zero. No eye channel was regressed out in this work.</p>
      </div>
      <div className="panel cooledge" style={{ left: 830, top: 250, width: 680, height: 420 }}>
        <span className="tag">As information</span>
        <h3>A window on arousal</h3>
        <p>Closing the eyes is the classic switch that turns alpha on, known since the first EEG recordings. Slow rolling eye movements and long blinks mark drowsiness, and drowsiness moves the global BOLD signal.</p>
        <p style={{ marginTop: 12 }}>Recorded eye signals (an eye channel or an eye tracker) would let the early slow-wave rise be tested as eye-driven, and let analysis be split by alert versus drowsy stretches. That test is planned, not done.</p>
      </div>
      <Cites keys={["berger1929", "adrian1934", "mantini2007b", "olbrich2009", "tagliazucchi2014", "wong2013"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 15. limitations */
export function Limits() {
  return (
    <>
      <Head eyebrow={["Part 5", "limitations of this work"]} title="What this does not show" size={60} />
      <Rows left={90} top={250} width={1420} labelW={260} size={19} rows={[
        ["One electrode", "Pz only. Scalp EEG mixes many sources, so a band at Pz is not a measure of any one region."],
        ["Correlation", "Each band is tested alone, and the bands move together; the curves show co-movement, not which band causes the response."],
        ["Small effects", "r of 0.1 to 0.2 at the group level; single scans are noisy (about plus or minus 0.1)."],
        ["Timing", "Gallego-Rudolf image times were recovered from the artefact, not recorded; an error of a second would blur, not create, the curves."],
        ["Cleaning", "Heartbeat removal here was template subtraction; eye and motion signals were not regressed out."],
        ["Condition", "Eyes-closed rest drifts into drowsiness; results may not hold for alert or eyes-open rest."],
        ["One dataset fits", "All settings were fixed on NeuroBOLT; only one untouched dataset (14 people) tested them."],
      ]} />
      <Cites keys={["jansen2012", "gallego2022", "tagliazucchi2014"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 16. conclusion */
export function Conclusion() {
  return (
    <>
      <Head eyebrow={["Conclusion", "which hertz the haemodynamic response goes with"]} title="Alpha and beta, about 5 to 10 seconds later" size={60} />
      <div className="abs" style={{ left: 90, top: 260, width: 1420, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
        {[
          ["cool", "8 to 22 Hz, brain-wide", "When alpha and beta rise, the whole-brain BOLD signal falls, lowest 8 to 10 s later, in nearly every scan. Consistent with the alpha literature and with arousal."],
          ["hot", "8 to 22 Hz, default mode", "With the brain-wide part removed, the DMN rises with alpha and beta, peaking near 5 to 8 s: the textbook delay. Clear on NeuroBOLT; not reproduced on Gallego-Rudolf."],
          ["", "1 to 5 Hz, 0 to 4 s", "Slow waves move with the BOLD signal almost at once: too early for blood flow, most likely movement, eyes or breathing. Needs the planned motion and eye test."],
        ].map(([c, h, p], i) => (
          <motion.div key={h} className={`panel ${c === "hot" ? "hotedge" : c === "cool" ? "cooledge" : ""}`} style={{ position: "relative", minHeight: 300 }} {...fade(i, 0.5, 0.15)}>
            <h3 style={{ fontSize: 30 }}>{h}</h3><p style={{ fontSize: 18.5 }}>{p}</p>
          </motion.div>
        ))}
      </div>
      <motion.p className="p abs" style={{ left: 90, top: 640, width: 1420, fontSize: 20 }} {...fade(0, 1.2)}>
        <b>Prediction:</b> about 2 to 4% of the fMRI variance in people a model has never seen. The link is real and haemodynamic in shape, but small; most of what transfers is brain-wide and arousal-like, which agrees with the literature.
      </motion.p>
      <Cites keys={["goldman2002", "laufs2003b", "mantini2007", "wong2013", "ozbay2019"]} />
    </>
  );
}

/* ------------------------------------------------------------------ end */
export function End() {
  return (
    <>
      <div className="abs" style={{ right: 70, top: 120, opacity: 0.9 }}><GlassBrain view="sagittal" width={640} delay={0.3} label={false} /></div>
      <div className="abs" style={{ inset: 0, background: "var(--fade)", pointerEvents: "none" }} />
      <div className="abs" style={{ left: 90, top: 290, width: 900 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>EEG and fMRI / timing and bands</motion.div>
        <motion.h1 style={{ margin: "16px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 140, lineHeight: 0.92 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 1, delay: 0.6, ease: [0.3, 0, 0.2, 1] }}>
          Thank you.<br /><span style={{ background: "var(--both)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Questions?</span>
        </motion.h1>
      </div>
    </>
  );
}
