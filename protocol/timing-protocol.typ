// Replication protocol for the EEG-to-fMRI timing analysis.
// Build: typst compile timing-protocol.typ "../Timing protocol - step by step.pdf"

#let ink = rgb("#1c2430")
#let accent = rgb("#9a3412")
#let cool = rgb("#0f5e73")
#let rule = rgb("#c9c3b6")
#let paper = rgb("#fbfaf6")

#set document(title: "Timing the blood signal after an EEG change: a replication protocol", author: "Master thesis")
#set page(
  paper: "a4",
  margin: (x: 2.3cm, top: 2.5cm, bottom: 2.4cm),
  fill: paper,
  header: context {
    if counter(page).get().first() > 1 [
      #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
      #grid(columns: (1fr, 1fr), [EEG to fMRI timing: replication protocol], align(right)[Version 1, 3 October 2026])
      #v(-4pt)
      #line(length: 100%, stroke: 0.4pt + rule)
    ]
  },
  footer: context [
    #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #align(center)[Page #counter(page).display() of #counter(page).final().first()]
  ],
)
#set text(font: "Charter", size: 10.4pt, fill: ink, lang: "en", region: "gb")
#set par(justify: true, leading: 0.62em, spacing: 0.95em)
#show math.equation: set text(size: 10.4pt)
#show raw: set text(font: "Menlo", size: 8.6pt)
#show raw.where(block: true): it => block(fill: rgb("#f0ede4"), inset: (x: 9pt, y: 7pt), radius: 2pt, width: 100%, it)
#set heading(numbering: "1.1")
#show heading.where(level: 1): it => {
  v(10pt)
  set text(font: "Helvetica Neue", size: 15pt, weight: "bold", fill: ink)
  block(below: 12pt)[#text(fill: accent)[#counter(heading).display()] #h(6pt) #it.body]
}
#show heading.where(level: 2): it => {
  set text(font: "Helvetica Neue", size: 11.2pt, weight: "bold", fill: ink)
  block(above: 16pt, below: 8pt)[#text(fill: accent)[#counter(heading).display()] #h(4pt) #it.body]
}
#set table(stroke: (x, y) => if y == 0 { (bottom: 0.8pt + ink) } else { (bottom: 0.3pt + rule) }, inset: (x: 5pt, y: 5pt))
#show table.cell.where(y: 0): set text(font: "Helvetica Neue", size: 8.6pt, weight: "bold")
#show table: set text(size: 9pt)
#show table: set par(justify: false)

#let why(body) = block(width: 100%, inset: (left: 10pt, y: 6pt, right: 6pt), stroke: (left: 2.2pt + cool), fill: rgb("#eef4f4"))[#text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: cool)[WHY] #h(4pt) #body]
#let check(body) = block(width: 100%, inset: (left: 10pt, y: 6pt, right: 6pt), stroke: (left: 2.2pt + accent), fill: rgb("#f7efe9"))[#text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: accent)[CHECK] #h(4pt) #body]
#let code(file) = text(font: "Menlo", size: 8.4pt, fill: cool)[#file]

// ---------------------------------------------------------------- title page
#v(2.2cm)
#text(font: "Helvetica Neue", size: 9pt, fill: accent, weight: "bold", tracking: 0.12em)[REPLICATION PROTOCOL]
#v(6pt)
#text(font: "Helvetica Neue", size: 25pt, weight: "bold", fill: ink)[Timing the blood signal after an EEG change]
#v(4pt)
#text(size: 13pt)[How the per-dataset rise, peak and fall times were computed from simultaneous EEG and fMRI at rest, step by step, with the mathematics and the reason for each step]
#v(1.1cm)
#grid(columns: (auto, 1fr), column-gutter: 14pt, row-gutter: 7pt,
  text(fill: luma(110))[Reproduces], [`results/ALL_DATASETS_TIMING.txt` and `results/all_datasets_timing.csv`],
  text(fill: luma(110))[Script], [`EFP-Confounds/all_datasets_timing.py` and the scripts it calls],
  text(fill: luma(110))[Datasets], [NeuroBOLT, gradCPT (OpenNeuro ds006040), NatView],
  text(fill: luma(110))[Written], [3 October 2026, from the code as it stands that day],
)
#v(1.1cm)
#block(width: 100%, inset: 12pt, stroke: 0.5pt + rule)[
  #text(font: "Helvetica Neue", weight: "bold", size: 9pt)[The result being reproduced] #v(4pt)
  #table(columns: (2.2fr, 0.8fr, 0.8fr, 0.8fr, 0.8fr, 0.8fr, 0.8fr, 1fr),
    align: (left, right, right, right, right, right, right, right),
    [Dataset], [People], [Rise starts], [Half up], [Peak], [Half down], [Zero], [Dip],
    [Textbook curve (SPM)], [], [], [2.8 s], [5.0 s], [8.1 s], [12.1 s], [9%],
    [NeuroBOLT, eyes closed], [22], [2.8 s], [4.2 s], [8.0 s], [10.9 s], [14.7 s], [49%],
    [gradCPT, eyes closed], [28], [3.5 s], [5.1 s], [8.0 s], [11.5 s], [14.5 s], [45%],
    [gradCPT, eyes open], [28], table.cell(colspan: 6)[no clear response],
    [NatView, rest], [18], [6.0 s], [7.3 s], [10.0 s], [14.1 s], [15.7 s], [43%],
  )
  #text(size: 8.4pt, fill: luma(90))[Seconds after a change in the EEG index. Textbook row computed in this document (Section 13.4); other rows from the report file dated 2 October 2026, 16:44. Mean tracking r: NeuroBOLT +0.22, gradCPT eyes closed +0.17, eyes open -0.01, NatView +0.03.]
]
#v(1fr)
#text(size: 8.6pt, fill: luma(100))[Every number in this protocol that describes the code was read from the code on 3 October 2026. Line references are to the files in `analysis/` of the thesis repository, which are copies of the working folders `EFP-NeuroBOLT`, `EFP-gradCPT` and `EFP-Confounds`.]

// ---------------------------------------------------------------- 1
= Overview

The analysis asks one question per dataset: after the EEG at one electrode changes, how many seconds pass before the whole-brain fMRI signal follows, and what shape does that response take? The structure below is taken from the code; each row is one section of this document.

#table(columns: (0.5fr, 1.5fr, 3fr),
  [Section], [Step], [What it does],
  [3], [1. Get the data], [Download three open datasets in the form their authors shipped.],
  [4], [2. Pick the electrode], [Take the voltage series of electrode Pz out of the 60 to 64 channels.],
  [5], [3. One clock], [Find the second, on the EEG clock, at which every fMRI image was taken. NatView also needs its EEG clock rebuilt.],
  [6], [4. Band power], [Turn voltage into the strength of each frequency, every half second.],
  [7], [5. Ten bands], [Sum power into ten fixed bands; take the log; clip outliers; standardise.],
  [8], [6. fMRI target], [Make one whole-brain signal per image, with head motion removed, low-passed and standardised.],
  [9], [7. Usable images], [Keep only images with a complete stretch of EEG behind them.],
  [10], [8. Band weights], [Learn ten weights on NeuroBOLT that turn the ten bands into one EEG index.],
  [11], [9. EEG index], [Add the ten bands up with those weights.],
  [12], [10. Delay by delay], [Per person, regress the fMRI on the EEG index at delays of 0 to 30 s.],
  [13], [11. Group times], [Average the people, test that a response exists, read off rise, peak and fall, bootstrap the ranges.],
  [14], [12. Tracking score], [Correlate each person's EEG estimate with their fMRI.],
  [15], [Run it], [Commands in order, and what each should print.],
)

#why[Three datasets recorded in three laboratories are put through one identical chain after step 4. Any timing that appears in more than one of them cannot be an accident of one laboratory's equipment or cleaning.]

== Notation used throughout

#table(columns: (0.9fr, 3fr),
  [Symbol], [Meaning],
  [$f_s$], [EEG sampling rate in samples per second (250 or 5,000).],
  [$x[n]$], [Voltage at electrode Pz at sample $n$.],
  [$t_m$], [Centre time of EEG window $m$, in seconds; windows are 0.5 s apart.],
  [$P(f, t_m)$], [Power at frequency $f$ in window $m$.],
  [$z_b (t_m)$], [Standardised log power of band $b = 1, dots, 10$ at time $t_m$.],
  [$T$], [Repetition time: seconds between fMRI images (2.0 or 2.1).],
  [$tau_i$], [Time of fMRI image $i$ on the EEG clock (its middle).],
  [$y_i$], [Standardised whole-brain fMRI value of image $i$.],
  [$hat(w)_b$], [Weight of band $b$ in the EEG index.],
  [$u(t_m)$], [The EEG index: $sum_b hat(w)_b z_b (t_m)$.],
  [$ell_j$], [Delay $j$: $ell_j = 2j$ seconds, $j = 0, dots, 15$.],
  [$hat(beta)_j$], [Fitted weight of the EEG index at delay $ell_j$: one point of the response curve.],
  [$n$, $P$], [Number of usable images in a recording; number of people in a dataset.],
)

// ---------------------------------------------------------------- 2
= What you need

== Disk, software and code

#table(columns: (1.2fr, 3fr),
  [Item], [Detail],
  [Disk], [About 1.6 GB for NeuroBOLT, 16 GB for the gradCPT eyes-closed and eyes-open runs, 28 GB for NatView rest and checkerboard.],
  [Python 3.13.5], [numpy 2.5.1, scipy 1.18.0, pandas 3.0.3, nilearn 0.14.0, nibabel 5.4.2, matplotlib 3.11.0, h5py 3.16.0. Other versions will probably work; these are the ones that produced the reference numbers.],
  [AWS command line], [Version 2.35.20 was used. No account is needed: the buckets are public (`--no-sign-request`).],
  [MATLAB R2026a], [Optional. The scripts were started from MATLAB with `system(...)`; they run equally from a terminal.],
  [The code], [`analysis/EFP-NeuroBOLT`, `analysis/EFP-gradCPT`, `analysis/EFP-Confounds` in the thesis repository. The scripts import each other by relative path, so keep the three folders side by side.],
)

== Paths to change

The scripts were written for one machine. Change these constants before running anywhere else.

#table(columns: (2fr, 2.6fr),
  [File and constant], [Original value],
  [`efp_prepare.py`: `DATA_DIR`], [`/path/to/datasets/neurobolt`],
  [`gradcpt_prepare.py`: `DATA`, `OUT_DIR`], [`/path/to/datasets/gradcpt/ds006040/derivatives`, `.../gradcpt/derived`],
  [`natview_prepare.py`: `ROOT`, `OUT`], [`/path/to/datasets/natview/preproc_data`, `.../natview/derived`],
  [`natview_test.py`: `DATA`], [`/path/to/datasets/natview/derived`],
  [`track.py`: `NEUROBOLT`, `GRADCPT`, `MODEL`], [the `derived` folders above, and `common_fingerprint.npz` in the NeuroBOLT `derived` folder],
  [download scripts: `DEST`], [the same data folders],
)

// ---------------------------------------------------------------- 3
= Step 1: get the data

== Commands

```bash
# NeuroBOLT: 29 scans from Hugging Face (EEG .set/.fdt and a table of fMRI region signals)
bash analysis/EFP-NeuroBOLT/download.sh

# gradCPT (OpenNeuro ds006040): cleaned EEG and preprocessed fMRI, eyes-closed run
bash analysis/EFP-gradCPT/gradcpt_download.sh
# gradCPT eyes-open and checkerboard runs; NatView rest and checkerboard
cd analysis/EFP-Confounds
bash get_data.sh sizes          # prints download sizes only
bash get_data.sh gradcpt
bash get_data.sh natview
```

Sources: `https://huggingface.co/datasets/NeurdyLab/NeuroBOLT`, `s3://openneuro.org/ds006040/derivatives`, `s3://fcp-indi/data/Projects/NATVIEW_EEGFMRI/preproc_data`.

== What arrives

#table(columns: (1fr, 1.6fr, 1.6fr, 1.6fr),
  [], [NeuroBOLT], [gradCPT], [NatView],
  [EEG file], [EEGLAB `.set` header and `.fdt` samples], [EEGLAB `.set` and `.fdt`; `..._task-ECON_run-1_desc-anc0qrsrm_eeg`], [EEGLAB `.set`, samples inside],
  [Channels, rate], [scalp plus EOG, EMG, ECG; 250 Hz (525 samples per 2.1 s image)], [64 (63 scalp plus ECG) at 5,000 Hz, reference FCz], [about 60 at 250 Hz, average reference],
  [Cleaning by the authors], [scanner and heartbeat artefacts removed], [scanner and heartbeat artefacts removed (`anc0qrsrm`)], [artefacts removed; bad stretches cut out of the file],
  [Marker per image], [`R149`], [`TR`, 190 per run, 2.000 s apart], [`R128`, 2.1 s apart; also `S  5` every second, `S  1` at the start, `S 99` at the end],
  [fMRI], [a table: 64 DiFuMo region signals and a whole-brain column `global signal clean`], [preprocessed images in MNI space, brain mask, confounds table with 198 columns], [preprocessed images with motion, white matter and fluid removed; raw whole-brain series `global.1D`; motion `mc_1-6.txt`],
  [Images], [575 at 2.1 s], [190 at 2.0 s], [288 at 2.1 s],
)

The gradCPT file names and confounds table follow the conventions of fMRIPrep; the downloaded files do not name the software that produced them, so check the dataset's own description before stating it.

#why[Each dataset is used in the cleaned form its authors published. Re-cleaning raw data would add a fourth set of choices that a replicator would also have to copy; using the published form means anyone can start from the same files.]

// ---------------------------------------------------------------- 4
= Step 2: take electrode Pz out of the EEG file

== Where Pz is

#grid(columns: (1fr, 1.25fr), column-gutter: 18pt,
  {
    let s = 5.2cm
    let r = 2.15cm
    let pos = (("Fp1", -0.25, -0.77), ("Fp2", 0.25, -0.77), ("F7", -0.65, -0.47), ("F3", -0.32, -0.4), ("Fz", 0, -0.4), ("F4", 0.32, -0.4), ("F8", 0.65, -0.47), ("T7", -0.8, 0), ("C3", -0.4, 0), ("Cz", 0, 0), ("C4", 0.4, 0), ("T8", 0.8, 0), ("P7", -0.65, 0.47), ("P3", -0.32, 0.4), ("Pz", 0, 0.4), ("P4", 0.32, 0.4), ("P8", 0.65, 0.47), ("O1", -0.25, 0.77), ("O2", 0.25, 0.77))
    box(width: s, height: s + 0.5cm, {
      place(dx: s / 2 - r, dy: 0.5cm + s / 2 - r, circle(radius: r, stroke: 0.8pt + ink))
      place(dx: s / 2 - 0.25cm, dy: 0.5cm + s / 2 - r - 0.35cm, polygon(stroke: 0.8pt + ink, (0cm, 0.38cm), (0.25cm, 0cm), (0.5cm, 0.38cm)))
      place(dx: s / 2 - 0.4cm, dy: 0cm, text(size: 6.5pt, fill: luma(110))[NOSE])
      for (name, ex, ey) in pos {
        let hot = name == "Pz"
        let d = if hot { 0.2cm } else { 0.11cm }
        place(dx: s / 2 + ex * r - d / 2, dy: 0.5cm + s / 2 + ey * r - d / 2, circle(radius: d / 2, fill: if hot { accent } else { luma(150) }))
        place(dx: s / 2 + ex * r - 0.3cm, dy: 0.5cm + s / 2 + ey * r - 0.36cm, box(width: 0.6cm, align(center, text(size: if hot { 7.5pt } else { 5.5pt }, fill: if hot { accent } else { luma(110) }, weight: if hot { "bold" } else { "regular" })[#name])))
      }
    })
  },
  [
    Pz is one position of the international 10-20 layout. *P* stands for parietal; *z* ("zero") for the midline. It sits on top of the head toward the back, about 70% of the way from the nose bridge to the back of the skull along the midline (Fpz 10%, Fz 30%, Cz 50%, Pz 70%, Oz 90%).

    #v(4pt)
    The figure is a schematic of that layout seen from above, not measured positions.
  ]
)

== Where Pz is in the file

An EEGLAB file holds a matrix with one row per channel and one column per sample, plus a header. The header's `chanlocs` list gives each row's label. The code reads the header with `scipy.io.loadmat`, finds the index of the label `Pz`, and takes that row:

$ x[n] = X_("Pz", n), quad n = 0, 1, dots, N_"samples" - 1 $

For gradCPT this is $391.9 times 5000 approx 1.96$ million values (`gradcpt_prepare.py`, lines 47 to 57). In NeuroBOLT, band power is computed for every scalp channel first and the Pz row is selected later (`efp_prepare.py`, line 100; `bridge_test.py`, line 61).

*If Pz is missing.* In NatView the authors removed some bad channels. If Pz is absent, the code averages the neighbours P1, P2, POz and CPz that remain, and requires at least two (`natview_prepare.py`, lines 68 to 82):

$ x[n] = 1 / K sum_(k=1)^K X_(c_k, n), quad K >= 2 $

#why[(1) The method this work extends, the EEG fingerprint of Meir-Hasson and colleagues, models one electrode. (2) The project's first fMRI target was the posterior cingulate, and Pz is the midline site toward the back of the head; scalp EEG is spatially blurred, so this is an approximate correspondence, not a measurement of the tissue underneath. (3) Pz is present in all three datasets. (4) One channel keeps the model small: 10 band weights instead of about 600 for 60 channels.]

// ---------------------------------------------------------------- 5
= Step 3: put EEG and fMRI on one clock

== Image times from the scanner markers

Every time the scanner takes an image it writes a marker into the EEG file. Each marker's position is stored as a 1-based sample number $s_i$. The time of image $i$ on the EEG clock, stamped at the middle of the image, is

$ tau_i = (s_i - 1) / f_s + T / 2 $

(`efp_prepare.py`, line 79; `gradcpt_prepare.py`, line 56; the $T\/2$ is added in `converter_test.py`, lines 76 to 86).

*Alignment test.* A recording is used only if the number of markers equals the number of fMRI images and their typical spacing equals the repetition time:

$ N_"markers" = N_"images" quad "and" quad abs("median"_i (tau_(i+1) - tau_i) - T) < 0.01 "s" $

#check[gradCPT: 28 of 28 recordings pass, 190 markers each, spacing 2.000 s. NeuroBOLT: every scan used has one `R149` marker per row of the fMRI table.]

#why[The whole question is about seconds of delay, so the two recordings must share one clock to a fraction of a second. The scanner's own markers are the only record of when each image was taken that lives inside the EEG file.]

== NatView: rebuilding a clock with gaps in it

The NatView authors cut bad stretches out of the cleaned EEG and left a `boundary` marker at each cut, with the cut's length written on it. Measured on the files, those written lengths are wrong by up to about 1.7 s in places, so adding them up misplaces the fMRI by seconds. The code instead finds, for each piece $k$ of EEG between two cuts, the single offset $delta_k$ that converts file time to real time:

$ t^"real" = t^"file" + delta_k $

The offset must put the piece's `R128` markers on the 2.1 s image grid *and* its `S  5` markers on the 1.0 s grid. With the distance from a grid of period $Q$ defined as

$ d(t, Q) = abs(((t + Q/2) mod Q) - Q/2), $

and $r_k$, $s_k$ the first `R128` and `S  5` marker in piece $k$, $phi_R$, $phi_S$ their phases in the first trusted piece, the misfit of a candidate offset is

$ m(delta) = max(d(r_k + delta - phi_R, 2.1), d(s_k + delta - phi_S, 1.0)). $

The code tries every $delta$ in steps of 0.002 s within 5 s either side of the written cut lengths, keeps those with $m(delta) < 0.03$ s, and takes the one closest to the written value (`natview_prepare.py`, lines 90 to 122).

#why[The two grids line up only once every $"lcm"(2.1, 1.0) = 21$ s. Solutions that fit both grids are therefore 21 s apart, and a search window 10 s wide can contain at most one of them: the answer is unique. If five cuts in a row cannot be checked, errors of up to 1.7 s each could add up to 8.5 s, still under half of 21 s; beyond five the clock is no longer trusted and the rest of the recording is left empty.]

*Image 1.* The first image is the `R128` marker within 0.3 s before the run's start marker `S  1`. If the start was cut, it is the end marker `S 99` minus the start-to-end time measured on recordings that have both (600.07 s), snapped to the marker grid if within 0.1 s. With neither marker, the recording is left out.

*Band power on the rebuilt clock.* Windows within 0.5 s of a cut are discarded; the rest are moved to real time and placed on a regular 0.5 s grid by nearest neighbour (lines 148 to 165). Grid points with no window are left empty.

#check[32 of 40 NatView rest recordings were placed on the fMRI clock. Largest marker error after the fix: 0.030 s; median 0.020 s.]

// ---------------------------------------------------------------- 6
= Step 4: from voltage to band power

== The computation

The Pz series is cut into windows of $N = f_s$ samples (1 s), each starting $H = f_s \/ 2$ samples (0.5 s) after the last. Each window has its mean removed, is multiplied by a periodic Hann taper, and is Fourier transformed. With

$ w[n] = 1/2 - 1/2 cos((2 pi n) / N), quad n = 0, dots, N - 1, $

the power at frequency $f_k = k f_s \/ N = k$ Hz in window $m$ is the one-sided power spectral density

$ P(f_k, t_m) = c_k / (f_s sum_n w[n]^2) abs(sum_(n=0)^(N-1) w[n] (x[m H + n] - macron(x)_m) e^(-i 2 pi k n \/ N))^2 $

with $c_k = 2$ except at 0 Hz and the Nyquist frequency, and window centre $t_m = (m H + N\/2) \/ f_s$. Frequencies from 1 to 45 Hz are kept. This is `scipy.signal.spectrogram` with `window="hann"`, `nperseg` $= N$, `noverlap` $= N - H$, `detrend="constant"`, `scaling="density"` (`efp_prepare.py`, lines 85 to 92). The same function is reused for gradCPT and NatView.

#why[A 1 s window gives 1 Hz resolution, enough to separate the bands below, and is short enough to follow changes in rhythm. A 0.5 s step gives four to five EEG values per fMRI image. The Hann taper reduces leakage of power between neighbouring frequencies; removing each window's mean stops slow drift from appearing as low-frequency power. Below 1 Hz scalp EEG is dominated by drift and sweat; above 45 Hz by muscle and mains interference.]

// ---------------------------------------------------------------- 7
= Step 5: ten bands, log, clip, standardise

== Where the ten band edges come from

The edges were set once, on NeuroBOLT, and are stored with the model. For every scan $s$ the mean log spectrum at Pz is taken, and these are averaged over the $S = 29$ scans:

$ macron(S)(f) = 1/S sum_s 1/M_s sum_m ln P_s (f, t_m). $

The spectrum above its minimum, $a(f) = macron(S)(f) - min_f macron(S)(f)$, is accumulated,

$ C(f_j) = (sum_(i <= j) a(f_i)) / (sum_i a(f_i)), $

and a band edge is placed where $C$ first reaches $0.1, 0.2, dots, 0.9$ (`efp_prepare.py`, lines 121 to 128). The result, in Hz: 1 to 2, 3 to 5, 6 to 7, 8 to 9, 10 to 12, 13 to 14, 15 to 18, 19 to 22, 23 to 28, 29 to 45.

#why[Each band then carries an equal share of the spectrum's log-power above its floor. Bands are narrow where the spectrum is rich and wide where it is flat, so no band is empty and none dominates. They are not the textbook delta, theta, alpha, beta and gamma, which differ between laboratories anyway.]

== Band series

For each band $b$ with frequency set $cal(F)_b$ (`efp_model.py`, lines 44 to 51):

$ B_b (t_m) = sum_(f in cal(F)_b) P(f, t_m), quad L_b (t_m) = ln B_b (t_m). $

*Clip* at 4 robust standard deviations, with the median $mu_b$ and the median absolute deviation scaled to match a normal distribution:

$ sigma_b = 1.4826 thin "median"_m abs(L_b (t_m) - mu_b), quad tilde(L)_b = min(max(L_b, mu_b - 4 sigma_b), mu_b + 4 sigma_b). $

*Standardise* over the rows that have data (population standard deviation; `track.py`, line 63):

$ z_b (t_m) = (tilde(L)_b (t_m) - "mean"(tilde(L)_b)) / "sd"(tilde(L)_b). $

Rows without data (gaps or cuts) are set to $z = 0$, the mean.

#why[Power varies over orders of magnitude; the logarithm makes a doubling count the same at any level and makes the values closer to normally distributed. Clipping stops one leftover artefact burst from dominating a whole recording, and the median-based spread is not itself inflated by that burst ($1.4826 = 1 \/ Phi^(-1)(0.75)$ makes it equal the standard deviation for normal data). Standardising within each recording removes differences in absolute voltage between people, caps and amplifiers; only the ups and downs within a recording are compared.]

// ---------------------------------------------------------------- 8
= Step 6: the fMRI target

== The whole-brain signal, per dataset

#table(columns: (0.9fr, 3fr),
  [Dataset], [How the whole-brain series $s_i$ was made],
  [NeuroBOLT], [The dataset's column `global signal clean`, used as shipped. According to the dataset's own extraction script: mean signal inside a brain mask with the head-motion parameters regressed out. The dataset page states a low-pass below 0.15 Hz.],
  [gradCPT], [Mean over all voxels in the authors' brain mask (`NiftiLabelsMasker`), with the six motion parameters (`trans_x, trans_y, trans_z, rot_x, rot_y, rot_z`) as confounds, low-pass below 0.15 Hz, standardised (`gradcpt_prepare.py`, lines 71 to 82).],
  [NatView], [`global.1D` with the six motion parameters from `mc_1-6.txt` as confounds, linear trend removed, low-pass below 0.15 Hz, standardised (`natview_prepare.py`, lines 168 to 174).],
)

Regressing out the motion parameters $M$ (one column per parameter) leaves the residual

$ r = s - M (M^top M)^(-1) M^top s, $

which is then filtered and standardised by nilearn (`signal.clean` and the maskers, version 0.14.0). The low-pass keeps changes slower than one cycle per $1 \/ 0.15 approx 6.7$ s.

Finally, over the usable images of the recording (Step 7),

$ y_i = (r_i - macron(r)) / "sd"(r). $

#why[The whole-brain signal is the primary target because it is where the EEG link was strongest and survived cleaning in earlier tests. Removing motion first stops head movement, which disturbs both EEG and fMRI, from posing as a link. The 0.15 Hz low-pass matches the NeuroBOLT setting so that the three datasets are filtered alike. Standardising makes the fitted weights comparable across people.]

#check[This analysis removes head motion only. White matter, cerebrospinal fluid and heartbeat signals are *not* fitted out here (NatView's region images have them removed by its authors, but the whole-brain series used is the raw `global.1D` plus motion removal). See Section 16.]

// ---------------------------------------------------------------- 9
= Step 7: which images are used

An image $i$ is usable only if it has a complete stretch of EEG behind it (`converter_test.py`, lines 64 to 71):

$ tau_i >= 32 "s", quad tau_i <= t_"last EEG", quad "and no missing EEG row in" (tau_i - 32, tau_i]. $

For NatView the rule is (`natview_test.py`, `usable`): the 32 s window lies inside the EEG, and no more than 25% of it falls in cut stretches. A NatView recording needs at least 120 usable images; recordings below that are skipped.

#why[Step 8 smears each band through a blood curve 32 s long, and Step 10 looks up to 30 s back. An image without a full 32 s of EEG behind it would be compared with an incomplete history and bias the fit toward zero.]

#check[NatView: 25 recordings from 18 people meet the rules. gradCPT: 28 people. NeuroBOLT: 22 people, 29 scans.]

// ---------------------------------------------------------------- 10
= Step 8: ten band weights, learned on NeuroBOLT

== The textbook blood curve

The canonical response in SPM (`spm_hrf.m`, parameters 6, 16, 1, 1, 6, 0, 32) is a gamma density with shape 6 minus one sixth of a gamma density with shape 16, both with rate 1 per second:

$ g(tau) = (tau^5 e^(-tau)) / Gamma(6) - 1/6 (tau^15 e^(-tau)) / Gamma(16), quad tau >= 0. $

In the code (`converter_test.py`, lines 49 to 55) it is sampled every $Delta = 0.5$ s for 32 s ($tau_k = k Delta$, $k = 0, dots, 63$), with $g(0) = 0$, and multiplied by $Delta$.

== Smearing each band through the curve

$ x_b (t_m) = Delta sum_(k=0)^(63) g(k Delta) z_b (t_(m-k)), quad X_(i b) = x_b (tau_i) $

where $x_b (tau_i)$ is read off by linear interpolation at the image times (`bridge_test.py`, lines 70 to 74).

== The weights

With $X_p$ the $n_p times 10$ matrix and $bold(y)_p$ the target of person $p$, all NeuroBOLT recordings are stacked and solved by ordinary least squares (`bridge_test.py`, lines 79 to 82):

$ hat(bold(w)) = op("argmin")_(bold(w)) sum_p norm(bold(y)_p - X_p bold(w))^2 = (sum_p X_p^top X_p)^(-1) sum_p X_p^top bold(y)_p. $

No intercept is needed: every column and every target has mean zero within a recording. For a NeuroBOLT person the sum leaves that person out; gradCPT and NatView use the weights from all 22 NeuroBOLT people, unchanged (`all_datasets_timing.py`, lines 97 to 105).

#table(columns: (1.4fr, ..range(10).map(_ => 1fr)),
  align: (left, ..range(10).map(_ => right)),
  [Band (Hz)], [1-2], [3-5], [6-7], [8-9], [10-12], [13-14], [15-18], [19-22], [23-28], [29-45],
  [$hat(w)_b$, all 22 people], [+0.13], [+0.36], [+0.02], [-0.07], [-0.06], [-0.07], [-0.15], [-0.25], [-0.01], [+0.19],
)

#why[Ten bands would give ten noisy timing curves; one weighted sum gives one. The weights are learned on a different dataset from the ones they are used on (or, inside NeuroBOLT, without the person being described), so no dataset is timed with weights fitted to itself. Least squares without a penalty is safe here: ten unknowns against about 15,000 images. The smearing through the blood curve is needed only to *learn* the weights, because the fMRI is a delayed, smoothed copy of whatever drives it (the linear model of Boynton and colleagues, 1996).]

#check[The curve used to learn the weights peaks at 5 s. If that biases the timing at all, it pulls it toward 5 s. The 8 s result in Section 13 appears despite this.]

// ---------------------------------------------------------------- 11
= Step 9: the EEG index

$ u(t_m) = sum_(b=1)^(10) hat(w)_b z_b (t_m). $

One number every 0.5 s. Note that $u$ is *not* smeared through the blood curve: the curve was used only to choose the weights. The timing in the next step is measured from $u$ itself, so no response shape is built in.

// ---------------------------------------------------------------- 12
= Step 10: the response, delay by delay

== The design matrix

For each usable image $i$ and each delay $ell_j = 2j$ s ($j = 0, dots, 15$, so 0 to 30 s), the code averages the EEG index over a window one image wide, centred $ell_j$ seconds before the image:

$ D_(i j) = 1 / abs(cal(M)_(i j)) sum_(m in cal(M)_(i j)) u(t_m), quad cal(M)_(i j) = {m : tau_i - ell_j - h <= t_m < tau_i - ell_j + h}, quad h = T \/ 2 $

(`hrf_by_person.py`, lines 69 to 83; `natview_test.py`, `delay_curve`).

#table(columns: (1fr, 1.4fr), align: (left, left),
  [Worked example: NeuroBOLT, image at $tau_i = 100.0$ s, $T = 2.1$ s], [EEG index averaged over],
  [delay 0 s], [98.95 to 101.05 s],
  [delay 8 s], [90.95 to 93.05 s],
  [delay 30 s], [68.95 to 71.05 s],
)

== The fit

Each column is standardised to give $tilde(D)$, and the person's target is regressed on all 16 columns at once with a ridge penalty:

$ hat(bold(beta)) = (tilde(D)^top tilde(D) + lambda I)^(-1) tilde(D)^top bold(y), quad lambda = 0.1 n. $

This is a finite impulse response model,

$ y_i approx sum_(j=0)^(15) beta_j u(tau_i - ell_j), $

and $hat(beta)_0, dots, hat(beta)_15$ are the person's response curve: $hat(beta)_j$ large means the fMRI now moves with what the EEG did $ell_j$ seconds ago. People with several scans (NeuroBOLT) are averaged into one curve.

A useful way to read the penalty: because the columns are standardised, $tilde(D)^top tilde(D) = n R$ with $R$ their correlation matrix, and $tilde(D)^top bold(y) = n bold(c)$ with $bold(c)$ the correlations of $bold(y)$ with each column. So

$ hat(bold(beta)) = (R + 0.1 I)^(-1) bold(c). $

#why[*All delays together:* the EEG index is slow, so neighbouring delays are highly correlated. Correlating each delay separately would smear every response across all of them; solving jointly (through $R^(-1)$) lets each delay keep only its own share. *Ridge:* that same correlation makes the plain solution unstable; adding 0.1 to the diagonal of $R$ is a fixed, mild regularisation, the same in every recording because it is scaled by $n$ (Hoerl and Kennard, 1970). *No shape:* 16 free weights, no gamma function, no peak placed anywhere (deconvolution in the sense of Glover, 1999). *2 s steps and 30 s:* about one image per step, and long enough to cover the rise, the fall and the undershoot of the textbook response, which is back near baseline by about 25 s.]

// ---------------------------------------------------------------- 13
= Step 11: from people to the reported seconds

== Group curve and the test for a response

$ macron(beta)_j = 1/P sum_(p=1)^P hat(beta)_(p j), quad "SE"_j = s_j / sqrt(P), $

with $s_j$ the sample standard deviation across people. All people are included. A dataset has a clear response only if, at the delay $j^*$ of its maximum,

$ macron(beta)_(j^*) > 3 thin "SE"_(j^*) $

(`all_datasets_timing.py`, line 191). gradCPT eyes open fails this, so no times are reported for it.

== Reading off the times

The 16 points are linearly interpolated onto a 0.1 s grid to give $F(t)$, $0 <= t <= 30$. With $t^* = op("argmax")_t F(t)$ and $F^* = F(t^*)$ (lines 154 to 170):

#table(columns: (1fr, 2.6fr),
  [Time], [Definition],
  [Starts rising], [$max{t <= t^* : F(t) <= 0.1 F^*}$],
  [Half way up], [$max{t <= t^* : F(t) <= 0.5 F^*}$],
  [Highest], [$t^*$],
  [Fallen to half], [$min{t >= t^* : F(t) <= 0.5 F^*}$],
  [Back to zero], [$min{t >= t^* : F(t) <= 0}$],
  [Lowest point], [$op("argmin")_(t >= t^*) F(t)$],
  [Dip], [$max(-min_(t >= t^*) F(t), 0) \/ F^*$, the depth below zero as a share of the peak],
)

== Ranges by bootstrap

$B = 1000$ times: draw $P$ people with replacement, average their curves, and recompute every time above. The range printed as "likely" is the 5th to 95th percentile of the 1,000 values (lines 196 to 200). The random generator is `numpy.random.default_rng(20261002)`, shared by all datasets in the order NeuroBOLT, gradCPT eyes closed, gradCPT eyes open, NatView; keep that order to reproduce the ranges exactly.

#why[Averaging every person, with nobody selected, avoids picking good responders and inflating the curve. Three standard errors is a deliberately strict test that the peak is not noise. The bootstrap treats people as the unit of replication, which is what a reader who wants to generalise to new people needs.]

== The textbook times, for comparison

Evaluating $g(tau)$ from Section 10.1 on a 0.01 s grid gives: 10% of peak at 1.6 s, half way up at 2.8 s, peak at 5.0 s, fallen to half at 8.1 s, back to zero at 12.1 s, lowest at 15.8 s with a dip of 8.9% of the peak. These match the sentence at the top of the report file.

// ---------------------------------------------------------------- 14
= Step 12: the tracking score

For each person, the EEG estimate is the smeared band matrix times the weights, and the score is its Pearson correlation with the target (`efp_model.py`, `column_correlation`):

$ r_p = (sum_i (a_i - macron(a))(y_i - macron(y))) / sqrt(sum_i (a_i - macron(a))^2 sum_i (y_i - macron(y))^2), quad bold(a) = X_p hat(bold(w)). $

Scans of one person are averaged; the report gives the mean of $r_p$ over people and how many are positive.

#why[The timing curve says *when*; this says *how strongly*. A dataset where $r$ is near zero (NatView, +0.03) has a timing curve built on very little signal, and its times should be read as weak evidence.]

// ---------------------------------------------------------------- 15
= Running it

Run from each folder, in this order. Every script prints a plain-language summary.

```bash
cd analysis/EFP-NeuroBOLT
python efp_prepare.py          # 29 scans; writes derived/*.npz and bands.json
python efp_model.py            # optional for timing: within-scan model
python efp_transfer.py         # writes derived/common_fingerprint.npz (band edges are read from it)

cd ../EFP-gradCPT
python gradcpt_prepare.py      # eyes-closed run: Pz band power, image times, targets

cd ../EFP-Confounds
python prepare_runs.py         # gradCPT eyes-open and checkerboard runs
python natview_prepare.py      # rebuilds the NatView clock; band power and targets
python all_datasets_timing.py  # this protocol's result
```

From MATLAB, each line becomes, for example:

```matlab
system('unset DYLD_LIBRARY_PATH; ../.venv/bin/python -u all_datasets_timing.py', '-echo')
```

== What to compare

#table(columns: (2fr, 3fr),
  [Output], [Expected],
  [`efp_prepare.py`], [29 scans, every one with triggers matching the fMRI rows; bands as in Section 7.],
  [`gradcpt_prepare.py`], [28 people, 28 aligned, 190 triggers at 2.000 s.],
  [`natview_prepare.py`], [32 of 40 rest recordings aligned; worst marker error 0.030 s.],
  [`all_datasets_timing.py`], [People 22, 28, 28, 18; peaks 8.0, 8.0, none, 10.0 s; the table on page 1.],
  [`results/all_datasets_timing.png`], [Four curves of weight against delay, with one standard error shaded.],
)

// ---------------------------------------------------------------- 16
= Known limits, and what a replicator should check

#table(columns: (1.2fr, 3fr),
  [Limit], [What it means],
  [2 s resolution of the peak], [Delays are sampled every 2 s, so a peak of "8.0 s" means the 8 s point beat 6 s and 10 s. The interpolated times look finer than the data allows; every time is good to about a second at best.],
  [Motion only], [White matter, fluid and heartbeat are not fitted out in this analysis. Breathing and heart-rate effects on the whole-brain signal also arrive seconds late. A cleaned rerun, with the signals from `build_nuisance.py` removed from both sides, is the next check.],
  [Weights learned with a 5 s curve], [Biases toward 5 s, not toward 8 s.],
  [Ridge shrinkage], [Shrinks the height of the curve. Times are read relative to the peak and are less affected; the dip percentage carries some shrinkage.],
  [One electrode, one index], [A late peak can be a slow change of state, such as alertness, that the EEG index registers before the whole-brain signal, and not slow blood flow.],
  [Provenance of the reference run], [The script's header still reads "UNTESTED"; the report file is dated 2 October 2026, 16:44, and no log records who ran it. Reproducing the table on page 1 is the test.],
)

// ---------------------------------------------------------------- 17
= References

#set par(justify: false, hanging-indent: 1.2em)
#set text(size: 9pt)

Abraham, A., Pedregosa, F., Eickenberg, M., et al. (2014). Machine learning for neuroimaging with scikit-learn. _Frontiers in Neuroinformatics_ 8. doi:10.3389/fninf.2014.00014

Boynton, G. M., Engel, S. A., Glover, G. H., Heeger, D. J. (1996). Linear systems analysis of functional magnetic resonance imaging in human V1. _The Journal of Neuroscience_ 16, 4207-4221. doi:10.1523/JNEUROSCI.16-13-04207.1996

Cha, Y., Lee, Y., Ji, E., et al. (2026). Sustained Attention Task (gradCPT) dataset using simultaneous EEG-fMRI and DTI. _Scientific Data_ 13. doi:10.1038/s41597-026-06616-6

Dadi, K., Varoquaux, G., Machlouzarides-Shalit, A., Gorgolewski, K. J., et al. (2020). Fine-grain atlases of functional modes for fMRI analysis. _NeuroImage_ 221, 117126. doi:10.1016/j.neuroimage.2020.117126

Delorme, A., Makeig, S. (2004). EEGLAB: an open source toolbox for analysis of single-trial EEG dynamics including independent component analysis. _Journal of Neuroscience Methods_ 134, 9-21. doi:10.1016/j.jneumeth.2003.10.009

Esteban, O., Markiewicz, C. J., Blair, R. W., Moodie, C. A., et al. (2019). fMRIPrep: a robust preprocessing pipeline for functional MRI. _Nature Methods_ 16, 111-116. doi:10.1038/s41592-018-0235-4

Glover, G. H. (1999). Deconvolution of impulse response in event-related BOLD fMRI. _NeuroImage_ 9, 416-429. doi:10.1006/nimg.1998.0419

Harris, C. R., Millman, K. J., van der Walt, S. J., et al. (2020). Array programming with NumPy. _Nature_ 585, 357-362. doi:10.1038/s41586-020-2649-2

Hoerl, A. E., Kennard, R. W. (1970). Ridge regression: biased estimation for nonorthogonal problems. _Technometrics_ 12, 55-67. doi:10.1080/00401706.1970.10488634

Li, Y., Lou, A., Xu, Z., Zhang, S., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. arXiv:2410.05341

Meir-Hasson, Y., Kinreich, S., Podlipsky, I., Hendler, T., Intrator, N. (2014). An EEG finger-print of fMRI deep regional activation. _NeuroImage_ 102, 128-141. doi:10.1016/j.neuroimage.2013.11.004

Oostenveld, R., Praamstra, P. (2001). The five percent electrode system for high-resolution EEG and ERP measurements. _Clinical Neurophysiology_ 112, 713-719. doi:10.1016/S1388-2457(00)00527-7

Telesford, Q. K., Gonzalez-Moreira, E., Xu, T., et al. (2023). An open-access dataset of naturalistic viewing using simultaneous EEG-fMRI. _Scientific Data_ 10. doi:10.1038/s41597-023-02458-8

Tierney, T. M., Alexander, N. A., Ashburner, J., et al. (2025). SPM 25: open source neuroimaging analysis software. _Journal of Open Source Software_ 10, 8103. doi:10.21105/joss.08103

Virtanen, P., Gommers, R., Oliphant, T. E., et al. (2020). SciPy 1.0: fundamental algorithms for scientific computing in Python. _Nature Methods_ 17, 261-272. doi:10.1038/s41592-019-0686-2

#v(6pt)
#text(size: 8pt, fill: luma(110))[All DOIs checked against Crossref on 2 and 3 October 2026; the NeuroBOLT preprint against arXiv.]
