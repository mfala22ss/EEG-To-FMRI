import { motion } from "motion/react";
import T from "../shared/timing.json";
import { Cites, Head, stagger } from "../shared/primitives.jsx";
import { Head1020 } from "../shared/charts.jsx";
import { EEG_COLOR } from "../shared/signals.jsx";

/* NeuroBOLT, step by step: the recording, the authors' cleaning, the files, Pz, the raw values, every
   transformation with the exact code that ran, and how to run the whole thing. Code shown is copied from
   analysis/neurobolt_timing/neurobolt_timing.py, which reproduces the timing table exactly. */

const NB = T.neurobolt;
const fade = (i, base = 0.5, gap = 0.08) => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: stagger(i, base, gap) });

function Code({ left, top, width, children, size = 15, i = 0 }) {
  return (
    <motion.pre className="abs mono" {...fade(i, 0.6)}
      style={{ left, top, width, margin: 0, padding: "16px 20px", background: "var(--panel)", border: "1px solid var(--line)", borderLeft: "3px solid var(--cool-3)",
        fontSize: size, lineHeight: 1.5, color: "var(--fg)", whiteSpace: "pre-wrap" }}>
      {children}
    </motion.pre>
  );
}

function Rows({ rows, left, top, width, labelW = 200, size = 19, base = 0.5 }) {
  return (
    <div className="abs" style={{ left, top, width }}>
      {rows.map(([head, text], i) => (
        <motion.div key={head} style={{ display: "grid", gridTemplateColumns: `${labelW}px 1fr`, padding: "10px 0", borderBottom: "1px solid var(--line)" }} {...fade(i, base)}>
          <span className="eyebrow" style={{ color: "var(--cool-3)", paddingTop: 5 }}>{head}</span>
          <span className="p" style={{ fontSize: size }}>{text}</span>
        </motion.div>
      ))}
    </div>
  );
}

const Why = ({ left, top, width, children, i = 0 }) => (
  <motion.p className="p abs" style={{ left, top, width, fontSize: 18.5 }} {...fade(i, 1.0)}>{children}</motion.p>
);

/* ------------------------------------------------------------------ recorded */
export function Recorded() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 0", "how the data were recorded"]} title="One resting brain, two machines, one clock" size={58} />
      <Rows left={90} top={240} width={1420} labelW={220} rows={[
        ["People", "24 healthy volunteers, two 20 minute sessions each; scans with large artefacts dropped by the authors: 29 scans from 22 people (7 with two scans)."],
        ["Task", "Rest with the eyes closed, keeping the head still."],
        ["fMRI", "3 T Philips scanner, multi-echo gradient-echo EPI, one image every 2.1 s (TR 2100 ms), 3 mm voxels, 30 slices: 575 images in 1207.5 s."],
        ["EEG", "32-channel MR-compatible cap (BrainAmp MR, Brain Products), electrodes placed by the 10-20 system, reference FCz, 5,000 samples per second."],
        ["One clock", "The EEG amplifier was synchronised to the scanner's 10 MHz clock, and the scanner wrote a marker into the EEG at every image. That marker is what later lines each image up with the EEG."],
        ["Extra channels", "Two eye (EOG), three muscle (EMG) and one heart (ECG) channel: 26 scalp channels remain."],
      ]} />
      <Cites keys={["li2024", "oostenveld2001"]} />
    </>
  );
}

/* ------------------------------------------------------------------ cleaned */
export function Cleaned() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 0", "what the dataset's authors had already done"]} title="Cleaned before it was published" size={58} />
      <div className="panel cooledge" style={{ left: 90, top: 245, width: 680, height: 440 }}>
        <span className="tag">EEG</span>
        <h3>Scanner artefacts removed</h3>
        <p><b>Gradient artefact</b> (the scanner's switching magnets put volts into every channel at every slice): average artefact subtraction, locked to the image markers.</p>
        <p style={{ marginTop: 10 }}><b>Heartbeat artefact</b> (pulsing blood moves the head in the field): reduced in BrainVision Analyzer 2, following the procedures of the authors' sleep and alertness studies.</p>
        <p style={{ marginTop: 10 }}><b>Downsampled</b> from 5,000 to 250 samples per second after cleaning.</p>
      </div>
      <div className="panel hotedge" style={{ left: 830, top: 245, width: 680, height: 440 }}>
        <span className="tag">fMRI</span>
        <h3>Preprocessed, then summarised</h3>
        <p>Slice-timing and motion correction; multi-echo ICA denoising; alignment to the MNI152 template; removal of slow trends (up to 4th-order polynomials); 3 mm smoothing.</p>
        <p style={{ marginTop: 10 }}>Then each image reduced to <b>64 DiFuMo brain regions</b> plus two whole-brain signals: a table of 575 rows by 66 columns per scan.</p>
        <p style={{ marginTop: 10 }}>This work adds <b>no further cleaning</b> to either signal: it uses the files exactly as published.</p>
      </div>
      <Cites keys={["li2024", "allen2000", "moehlman2019", "goodale2021", "dadi2020"]} />
    </>
  );
}

/* ------------------------------------------------------------------ files */
export function Files() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 1", "what arrives, and how it is read"]} title="Three files per scan" size={58} />
      <Rows left={90} top={240} width={700} labelW={250} size={17.5} rows={[
        ["<scan>_eeg.set", `Header (a MATLAB file): ${NB.channels} channel names, 250 samples per second, ${NB.samples.toLocaleString("en-GB")} samples, and the markers.`],
        ["<scan>_eeg.fdt", "The samples: 32-bit numbers in microvolts, one row per moment."],
        ["<scan>_difumo64_roi.pkl", "The fMRI table: 575 images by 66 columns, saved with pandas."],
        ["Markers", "575 markers named R149, 525 samples (2.1 s) apart, the first at sample 0: the EEG file starts at image 1."],
      ]} />
      <Code left={830} top={240} width={680} size={14}>{`header = loadmat("sub01-scan01_eeg.set")
n_ch, n_s = header["nbchan"], header["pnts"]    # 32, 301875
eeg = np.memmap(header["datfile"], dtype="<f4")
         .reshape(n_s, n_ch).T                 # channels x samples
labels = [c.labels for c in header["chanlocs"]]
rate = header["srate"]                         # 250
image_starts = [e.latency - 1 for e in header["event"]
                if e.type == "R149"] / rate     # seconds`}</Code>
      <Why left={830} top={560} width={680}><b>Why the markers matter:</b> they are the only link between the two clocks; image j begins at marker j. <b>Why a careful loader for the .pkl:</b> a pickle file can run code when opened, so only the pieces a data table needs are accepted.</Why>
      <Cites keys={["li2024", "delorme2004"]} />
    </>
  );
}

/* ------------------------------------------------------------------ Pz */
export function FindPz() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 2", "the electrode"]} title="What Pz is, and how it is found" size={58} />
      <div className="abs" style={{ left: 70, top: 235 }}><Head1020 size={360} /></div>
      <Rows left={480} top={240} width={1030} labelW={180} size={18.5} rows={[
        ["Where", "10-20 system: P for parietal, z for the midline. On top of the head, toward the back, between Cz and POz."],
        ["In the file", `Found by its name, never by position: labels.index("Pz"). In NeuroBOLT it is row ${NB.pz_row} of ${NB.channels}; looking it up by name keeps the code right if a cap orders channels differently.`],
        ["Taken from", "The EEG Finger-Print: fMRI in one region (the amygdala) predicted from the time and frequency content of a single electrode, with delays and ridge regression. Its common model (2016) used Pz, ten equal-area bands and 12 s of history, the settings adopted here."],
        ["Why Pz", "In that paper P3 did slightly better and the other posterior electrodes about as well; Pz was their common choice. For the default mode network it also fits: Pz lies over the parietal default mode regions, and eyes-closed alpha is strongest at the back of the head."],
      ]} />
      <Code left={480} top={640} width={1030} size={15}>{`pz = labels.index("Pz")        # 19 counting from 0, row 20 counting from 1
voltage = eeg[pz]              # 301,875 numbers in microvolts`}</Code>
      <Cites keys={["oostenveld2001", "meirhasson2014", "meirhasson2016", "berger1929"]} />
    </>
  );
}

/* ------------------------------------------------------------------ raw */
export function Raw() {
  const tr = NB.pz_trace;
  const W = 1420, H = 230;
  const peak = Math.max(...tr.map(Math.abs));
  const d = tr.map((v, i) => `${i ? "L" : "M"}${((i / (tr.length - 1)) * W).toFixed(1)} ${(H / 2 - (v / peak) * (H / 2 - 6)).toFixed(1)}`).join("");
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 3", "the raw values"]} title="Three seconds of Pz, as recorded" size={58} />
      <motion.svg className="abs" style={{ left: 90, top: 240 }} width={W} height={H}>
        <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--grey-3)" strokeDasharray="2 5" />
        <motion.path d={d} fill="none" stroke={EEG_COLOR} strokeWidth="1.3" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.2, delay: 0.4 }} />
      </motion.svg>
      <div className="plot-note" style={{ left: 90, top: 480 }}>sub01-scan01, Pz, 100 to 103 s, 750 samples; the dashed line is 0 microvolts</div>
      <Code left={90} top={520} width={800} size={14.5}>{`first 10 values at 100.000 s, one every 0.004 s (microvolts):
${tr.slice(0, 10).map((v) => v.toFixed(2)).join("  ")}
spread over the whole scan: standard deviation ${NB.pz_sd} microvolts`}</Code>
      <Why left={930} top={520} width={580}><b>Why these numbers cannot go straight to the fMRI:</b> the voltage swings up and down about ten times a second (the alpha rhythm visible in the trace). Averaged over a 2.1 s image it is close to zero every time. What changes slowly, at the pace of blood flow, is how strong each rhythm is. The next steps measure that.</Why>
      <Cites keys={["li2024", "buzsaki2012"]} />
    </>
  );
}

/* ------------------------------------------------------------------ spectrum code */
export function SpectrumCode() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 4", "voltage to the 45 numbers"]} title="One call, and why each setting" size={58} />
      <Code left={90} top={240} width={1420} size={16}>{`freqs, centres, power = signal.spectrogram(voltage, fs=250, window="hann", nperseg=250,
                                          noverlap=125, detrend="constant", scaling="density")
keep = (freqs >= 1) & (freqs <= 45)          # 45 frequencies: 1, 2, ..., 45 Hz
power = power[keep].T                        # windows x 45`}</Code>
      <motion.table className="tbl tight abs" style={{ left: 90, top: 410, width: 1420 }} {...fade(0, 0.8)}>
        <thead><tr><th>Choice</th><th>Meaning</th><th>Why</th></tr></thead>
        <tbody>
          <tr><td>nperseg = 250</td><td>windows of 250 samples, 1 s</td><td>1 s resolves whole hertz (1/1 s = 1 Hz) and holds about ten alpha cycles: enough to measure a rhythm</td></tr>
          <tr><td>noverlap = 125</td><td>a new window every 125 samples, 0.5 s</td><td>4 or 5 windows per 2.1 s image; floor((1207.5 - 1)/0.5) + 1 = {NB.windows} windows in this scan</td></tr>
          <tr><td>detrend = "constant"</td><td>each window's mean removed</td><td>an offset is not a rhythm and would leak into the lowest frequencies</td></tr>
          <tr><td>window = "hann"</td><td>each window faded at both ends</td><td>a hard cut at the edges would create frequencies that are not there</td></tr>
          <tr><td>scaling = "density"</td><td>power per hertz</td><td>values are comparable between frequencies and recordings</td></tr>
          <tr><td>keep 1 to 45 Hz</td><td>45 numbers per window</td><td>below 1 Hz is mostly drift and sweat; above 45 Hz in a scanner is mostly muscle and leftover scanner noise</td></tr>
        </tbody>
      </motion.table>
      <Cites keys={["cooley1965", "harris1978", "virtanen2020"]} />
    </>
  );
}

/* ------------------------------------------------------------------ band edges */
export function Edges() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 5", "where to cut 1 to 45 Hz"]} title="Ten bands of equal area" size={58} />
      <Code left={90} top={240} width={760} size={13.5}>{`# mean log spectrum at Pz over all 29 scans
mean_log = mean([log(power).mean(0) for each scan])
area = mean_log - mean_log.min()
cumulative = cumsum(area) / area.sum()
# cut where the area reaches 10%, 20%, ..., 90%
cuts = searchsorted(cumulative, [0.1, 0.2, ..., 0.9])`}</Code>
      <Rows left={900} top={240} width={610} labelW={150} size={18} rows={[
        ["Result", T.band_labels.join(", ") + " Hz"],
        ["Why", "The spectrum is steep: most power lies below 15 Hz. Equal-area bands are narrow where it carries most of its power (alpha splits into 8-9 and 10-12) and wide where little happens (29-45)."],
        ["When", "Fixed once on NeuroBOLT, before any other dataset was looked at."],
        ["Not", "Not the textbook band names: the edges come from the data, and the names are only labels for reading."],
        ["Why ten", "Taken from the EEG Finger-Print common model, which gives no reason for ten. Checked afterwards (below): 5 to 10 bands predict best; fewer lose detail, more add weights faster than information."],
      ]} />
      <motion.table className="tbl tight abs" style={{ left: 90, top: 470, width: 760 }} {...fade(0, 1.2)}>
        <thead><tr><th>Bands</th><th className="num">Weights</th><th className="num">Whole brain r</th><th className="num">DMN minus whole r</th></tr></thead>
        <tbody>
          {[[3, 33, 0.388, 0.142], [5, 55, 0.400, 0.162], [10, 110, 0.404, 0.163], [15, 165, 0.398, 0.153], [20, 220, 0.398, 0.145], [45, 495, 0.382, 0.126]].map(([n, w, a, b]) => (
            <tr key={n}><td>{n}{n === 10 ? " (used)" : n === 45 ? " (every hertz)" : ""}</td><td className="num">{w}</td><td className={`num ${n === 10 ? "hotc" : ""}`}>{a.toFixed(3)}</td><td className={`num ${n === 10 ? "hotc" : ""}`}>{b.toFixed(3)}</td></tr>
          ))}
        </tbody>
      </motion.table>
      <div className="plot-note" style={{ left: 90, top: 760, width: 760 }}>post hoc check: each band at 0 to 21 s, ridge, each of 22 people left out in turn; mean r with their measured fMRI</div>
      <Cites keys={["meirhasson2016", "li2024", "hoerl1970"]} />
    </>
  );
}

/* ------------------------------------------------------------------ bands and clock */
export function BandsClock() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, steps 6 and 7", "ten bands, then the fMRI clock"]} title="From 45 numbers to one row per image" size={58} />
      <Code left={90} top={240} width={720} size={14.5}>{`# step 6: ten band powers per window
for each band (lo, hi):
    v = log(power[:, lo <= f <= hi].sum(1))
    band = (v - v.mean()) / v.std()`}</Code>
      <Code left={850} top={240} width={660} size={14.5} i={1}>{`# step 7: windows inside image j, averaged
for j, start in enumerate(image_starts):
    inside = (centres >= start) &
             (centres <  start + 2.1)
    per_image[j] = bands[inside].mean(0)`}</Code>
      <Rows left={90} top={440} width={1420} labelW={210} size={18} base={0.9} rows={[
        ["Sum", "Neighbouring frequencies of one rhythm rise and fall together; ten bands are also far fewer weights to fit than 45."],
        ["Log", "Power is very skewed; on a log scale a doubling is one fixed step, which suits a straight-line model."],
        ["Standardise", "Cap fit, skull and skin change each person's overall level; after this, 0 means this person's usual level and +1 one standard deviation above it."],
        ["Average per image", "A window belongs to the image its centre falls in: 4 windows per image, 5 in about one image in five. Result: 575 rows of ten numbers, on the same clock as the 575 fMRI images."],
      ]} />
      <Cites keys={["meirhasson2014", "allen2000"]} />
    </>
  );
}

/* ------------------------------------------------------------------ targets */
export function Targets() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 8", "what the EEG is compared with"]} title="Three fMRI targets" size={58} />
      <Code left={90} top={240} width={760} size={14.5}>{`dmn   = z( z(bold[11 DMN columns]).mean(1) )
whole = z( bold["global signal clean"] )
# DMN with the whole-brain part regressed out
X = [1, whole]
dmn_minus_whole = z( dmn - X @ lstsq(X, dmn) )`}</Code>
      <Rows left={900} top={240} width={610} labelW={150} size={17.5} rows={[
        ["DMN", "Mean of 11 regions: posterior cingulate, two precuneus, two angular gyrus, STS with angular gyrus, medial superior frontal, dorsomedial prefrontal, superior rostral, superior fornix and isthmus, middle temporal."],
        ["Caveat", "Four of the 11 are not labelled default mode in the Yeo 7-network labels that come with DiFuMo."],
        ["Whole brain", "The whole-brain signal supplied with the dataset."],
        ["DMN minus whole", "Asks what is specific to the DMN once the brain-wide swing (largely arousal) is taken out."],
      ]} />
      <Cites keys={["dadi2020", "li2024", "wong2013"]} />
    </>
  );
}

/* ------------------------------------------------------------------ lags */
export function LagCode() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, step 9", "the timing"]} title="Shift, correlate, average, count" size={58} />
      <Code left={90} top={240} width={1420} size={15.5}>{`for each scan, target, band:
    for d in 0, 1, ..., 10:                       # images later = 0, 2.1, ..., 21 s
        a = per_image[0 : 575 - d, band]          # EEG at image j
        f = target[d : 575]                       # fMRI at image j + d
        r[scan, band, d] = corrcoef(a, f)
mean over the 29 scans;  count how many scans share the sign of the mean`}</Code>
      <Rows left={90} top={470} width={1420} labelW={220} size={18.5} base={0.9} rows={[
        ["Why shift", "Blood flow follows neural activity by several seconds, so the EEG is compared with the fMRI d images later, for every d up to 21 s."],
        ["Why correlate", "r says whether, when a band is stronger than usual, the fMRI tends to be higher (r > 0) or lower (r < 0) d seconds later."],
        ["Why count scans", "An average can be carried by a few scans; the count shows whether the pattern holds person by person."],
      ]} />
      <Cites keys={["goldman2002", "friston1998"]} />
    </>
  );
}

/* ------------------------------------------------------------------ run */
export function RunIt() {
  return (
    <>
      <Head eyebrow={["NeuroBOLT, how to run it", "for someone new to the project"]} title="Four commands, five seconds" size={58} />
      <Code left={90} top={240} width={860} size={14.5}>{`# 1. an environment of its own
python3 -m venv ~/venvs/neurobolt
source ~/venvs/neurobolt/bin/activate
pip install numpy scipy pandas

# 2. the data, 87 files, 1.6 GB (set DEST at the top first)
bash analysis/EFP-NeuroBOLT/download.sh

# 3. every step of this section, in one file
python analysis/neurobolt_timing/neurobolt_timing.py /path/to/neurobolt`}</Code>
      <Rows left={990} top={240} width={520} labelW={130} size={16.5} rows={[
        ["Prints", "Pz is row 20, 2414 windows, the ten band edges, then the three tables."],
        ["Writes", "results/band_edges.json, lag_response.csv, pz_example.csv"],
        ["Check", "whole brain, 10-12 Hz: -0.198 at 8.4 s, -0.211 at 10.5 s"],
        ["Verified", "4 October 2026: all 330 values and sign counts equal the original analysis."],
        ["Guide", "Every step and reason, printed: NeuroBOLT timing - how to run.pdf"],
      ]} />
      <Cites keys={["li2024", "harris2020", "virtanen2020", "mckinney2010"]} />
    </>
  );
}
