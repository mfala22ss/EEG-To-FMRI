---
title: "NeuroBOLT timing: how to run it from nothing"
subtitle: "Which EEG bands go with the fMRI signal, and how many seconds later"
date: "4 October 2026"
---

# What this does

This folder reproduces, from the public data, the timing result in presentation 4 (`4 Timing and bands.html`). In the NeuroBOLT recordings, the script compares the strength of ten EEG frequency bands at one electrode (Pz) with the fMRI signal 0 to 21 seconds later.

It needs no other file from this project. One script, `neurobolt_timing.py`, does every step. The steps below follow the script's own order.

The run takes about 5 seconds once the data are on disk. It was checked on 4 October 2026: its output `results/lag_response.csv` matches the project's original analysis (`EFP-Confounds/results/lag_response.csv`) exactly, all 330 values and all sign counts.

# What you need

| Item | Version used | Notes |
|---|---|---|
| Python | 3.13 | 3.11 or newer should work |
| numpy, scipy, pandas | 2.5.1, 1.18.0, 3.0.3 | `pip install numpy scipy pandas` |
| Disk | 1.6 GB | for the NeuroBOLT files |
| Internet | once | to download the data |

Keep Python packages in their own environment, so the system Python is left alone:

```bash
python3 -m venv ~/venvs/neurobolt
source ~/venvs/neurobolt/bin/activate
pip install numpy scipy pandas
```

# Step 0: download the data

NeuroBOLT is published on Hugging Face as `NeurdyLab/NeuroBOLT` (licence Apache-2.0), with the paper Li et al. (2024), arXiv 2410.05341. Each of the 29 scans has three files:

| File | What it is |
|---|---|
| `EEG_set/<scan>_eeg.set` | EEGLAB header: channel names, sampling rate, scanner markers |
| `EEG_set/<scan>_eeg.fdt` | the EEG samples, 32-bit floats, in microvolts |
| `fMRI_difumo64/<scan>_difumo64_roi.pkl` | fMRI as a table: 575 images by 66 columns (64 DiFuMo regions plus two whole-brain signals) |

The project's download script fetches all 87 files and can resume an interrupted download:

```bash
# edit DEST at the top of download.sh first
bash ../EFP-NeuroBOLT/download.sh
```

The scan names are listed inside `download.sh`. Seven people have two scans, so the 29 scans come from 22 people.

# Step 1: run

```bash
# the folder that holds EEG_set/ and fMRI_difumo64/
python neurobolt_timing.py /path/to/neurobolt
```

It writes three files to `results/`:

| File | Contents |
|---|---|
| `band_edges.json` | the ten band edges in Hz |
| `lag_response.csv` | r for each target, band and delay, with how many of the 29 scans are positive |
| `pz_example.csv` | the first 10 raw Pz values at 100 s in sub01-scan01, as a check |

It also prints the three tables (DMN, whole brain, DMN minus whole brain).

**Expected first lines:**

```
sub01-scan01: 32 channels, Pz is row 20, 250 samples/s,
  301,875 samples, 575 images, 2414 windows
band edges (Hz): 1-2, 3-5, 6-7, 8-9, 10-12, 13-14, 15-18, 19-22, 23-28, 29-45
```

**Expected key numbers (whole brain):**

- **10-12 Hz:** −0.198 at 8.4 s and −0.211 at 10.5 s.
- **19-22 Hz:** −0.225 at 8.4 s.

If yours differ, the data files differ.

# What each step does, and why

## 1. Read the files

**The EEG header.** The `.set` file is a MATLAB file. Its header gives, for sub01-scan01:

- 32 channels;
- 250 samples per second;
- 301,875 samples per channel (1207.5 s);
- one `R149` marker per fMRI image: 575 markers, 525 samples (2.1 s) apart, the first at sample 0.

**Why the markers matter.** They are the only link between the two clocks. Image j starts at the time of marker j.

**The EEG samples.** The `.fdt` file holds the samples as 32-bit floats, in time order. They are read as a channels × samples array, in microvolts.

**The fMRI table.** The fMRI arrives as a pandas table saved with pickle. A pickle file can run code when it is opened, so the script uses a loader that refuses anything other than the pandas and numpy pieces a table needs.

**What the dataset's authors had already done** (Li et al. 2024, appendix D):

- **EEG recording:** 32-channel MR-compatible caps (BrainAmp MR, Brain Products) placed by the 10-20 system, reference FCz, recorded at 5,000 samples per second and synchronised to the scanner's 10 MHz clock.
- **Gradient artefact:** removed by average artefact subtraction locked to the volume triggers (Allen et al. 2000).
- **Heartbeat (ballistocardiogram) artefact:** reduced in BrainVision Analyzer 2, following Moehlman et al. (2019) and Goodale et al. (2021).
- **Downsampling:** the EEG was reduced to 250 samples per second after cleaning.
- **fMRI recording:** 3 T Philips, multi-echo EPI, TR 2.1 s.
- **fMRI preprocessing:** slice timing, motion correction, multi-echo ICA (tedana), MNI152 template, removal of trends up to 4th order, 3 mm smoothing; then averaged into the 64 DiFuMo regions (Dadi et al. 2020).

**What this script adds:** no further cleaning. It uses the files exactly as published.

## 2. Find Pz

**Where Pz is on the head.** In the international 10-20 system, P means parietal and z the midline (Oostenveld & Praamstra 2001 give the extended layout). Pz is at the back of the top of the head.

**How to find it in the file.** The channel names are stored in the header (`chanlocs.labels`). The script looks up the label "Pz", so it never relies on a row number. In NeuroBOLT, Pz is row 20 of 32.

**Why one electrode, and why Pz.**

- **One electrode:** this follows the EEG Finger-Print approach of Meir-Hasson et al. (2014, 2016). Those papers predicted fMRI activity in one region (the amygdala) from a time-frequency representation of a *single* electrode, with several delays and ridge regression. The 2016 common model used **Pz**, **ten bands** splitting the session-averaged log spectrum into equal areas, and **12 s** of history (full text, PMC4862623). In that paper P3 did slightly better and the other posterior electrodes about as well.
- **Pz here:** adopted from that model. For the default mode network it also fits, because Pz lies over the parietal part of the network (precuneus, posterior cingulate) and the eyes-closed alpha rhythm is strongest over the back of the head.

## 3. From raw voltage to 45 numbers

The first 10 Pz values at 100 s in sub01-scan01 are −28.38, −31.19, −33.96, −30.72, −31.00, −33.63, −34.23, −29.45, −28.94, −31.51 µV. Over the whole scan, Pz has a standard deviation of 19.8 µV.

Raw voltage swings many times a second, so averaged over a 2.1 s fMRI image it is near zero. What changes slowly, on the same scale as blood flow, is how strong each rhythm is. The script therefore measures rhythm strength:

```python
signal.spectrogram(voltage, fs=250, window="hann", nperseg=250, noverlap=125,
                   detrend="constant", scaling="density")
```

| Argument | Meaning | Why |
|---|---|---|
| `nperseg=250` | windows of 250 samples = 1 s | resolves 1 Hz steps and holds about 10 cycles of alpha |
| `noverlap=125` | a new window every 125 samples = 0.5 s | 4 or 5 windows per 2.1 s image |
| `detrend="constant"` | removes each window's mean | an offset is not a rhythm |
| `window="hann"` | fades each window at both ends | a hard cut would create false frequencies |
| `scaling="density"` | power per hertz | comparable between frequencies |

Keeping 1 to 45 Hz leaves **45 numbers per window**.

- **Below 1 Hz:** mostly drift and sweat.
- **Above 45 Hz inside a scanner:** mostly muscle and leftover scanner noise.
- **Window count:** floor((1207.5 − 1)/0.5) + 1 = 2414 windows in sub01-scan01.

## 4. Choose ten band edges once

**How the edges were chosen.** The script averages the log spectrum at Pz over all 29 scans and cuts 1 to 45 Hz where the area under that curve reaches 10%, 20%, … 90%. The edges were fixed this way once, before any other dataset was used. They are not the textbook rhythm names.

**Why this way.** The EEG spectrum is steep: most power sits below 15 Hz. Equal-area bands are narrow where the spectrum carries most of its power (alpha splits into 8-9 and 10-12 Hz) and wide where little happens (29-45 Hz).

**Result:** 1-2, 3-5, 6-7, 8-9, 10-12, 13-14, 15-18, 19-22, 23-28, 29-45 Hz.

**Why ten.** The number is taken from the EEG Finger-Print common model (Meir-Hasson et al. 2016), which does not say why ten. A check run afterwards (`band_count_check.py`, post hoc) predicted each person's fMRI from the bands at 0 to 21 s, with ridge regression and each of the 22 people left out in turn:

| Bands | Weights | Whole brain r | DMN minus whole r |
|---|---|---|---|
| 3 | 33 | 0.388 | 0.142 |
| 5 | 55 | 0.400 | 0.162 |
| 10 (used) | 110 | 0.404 | 0.163 |
| 15 | 165 | 0.398 | 0.153 |
| 20 | 220 | 0.398 | 0.145 |
| 45 (every hertz) | 495 | 0.382 | 0.126 |

Five to ten bands do best and are nearly equal. Fewer bands merge rhythms that behave differently (with 3, alpha is split across 1-8 and 9-16 Hz). More bands add weights faster than they add information: neighbouring frequencies carry nearly the same signal, so the extra weights mostly fit noise.

## 5. Ten band powers per window

For each band:

1. Add the power at its frequencies.
2. Take the logarithm.
3. Standardise over the scan (subtract the scan's mean, divide by its standard deviation).

**Why the log:** power is very skewed, and the log makes a doubling one fixed step.

**Why standardise:** cap fit, skull and skin change every person's overall level, so after standardising, 0 means "this person's usual level".

## 6. Put the EEG on the fMRI clock

Image j covers the 2.1 s from its marker. The script averages the band powers of the windows whose centre falls inside that span. The result is one value per band per fMRI image (575 per scan).

## 7. The fMRI targets

The script builds three targets:

- **DMN:** the 11 default-mode columns are each standardised, then averaged.
- **Whole brain:** the column `global signal clean`.
- **DMN minus whole:** the DMN with the part that follows the whole brain regressed out. This asks what is specific to the DMN.

**A caveat on the DMN list.** Four of the 11 regions (superior temporal sulcus with angular gyrus, superior rostral gyrus, superior fornix and isthmus, middle temporal gyrus) are not labelled default mode in the Yeo 7-network labels that ship with DiFuMo.

## 8. The timing: shift and correlate

For each band and each delay d = 0 to 10 images (0 to 21 s), the script correlates the band at image j with the fMRI at image j + d. It does this for every scan, averages over the 29 scans, and counts how many scans share the sign of the average.

The blood response follows neural activity by several seconds, so the delay at which r is largest, or most negative, says when the fMRI follows that band.

**Result:**

- **Whole brain:** lowest 8 to 10 s after alpha and beta power rise (−0.21 to −0.23; 26 or 27 of 29 scans).
- **DMN minus whole:** highest 4 to 8 s after alpha and beta rise (+0.07 to +0.08; 24 or 25 of 29 scans).
- **1-5 Hz:** positive at 0 to 4 s. That is too early for blood flow and probably reflects movement or the eyes.

# Verification of the brain-wide finding (4 October 2026)

**The claim checked:** alpha/beta power at Pz up means whole-brain BOLD is lower about 8 to 10 s later.

**How it was checked.** `verify_brainwide_dip.py` tests the claim with nine checks whose pass rules were written into the script before it was run.
- **Measure:** the mean of the 10-12, 15-18 and 19-22 Hz bands, correlated with whole-brain BOLD at 8.4 and 10.5 s later.
- **Unit:** one value per person (scans averaged), 22 people.
- **Report:** `results/VERIFY_BRAINWIDE_DIP.txt`, which also records the time of the run, the package versions and md5 fingerprints of the data files.

| Check | Result |
|---|---|
| 1. Reproduces the original table | PASS, difference 0.0000 |
| 2. Across people | PASS, mean r −0.264; 21 of 22 people negative; sign test p 5.5e-06; t(21) = −7.80 |
| 3. Chance: EEG timing scrambled (1000 phase-randomised surrogates) | PASS, surrogates average +0.000 (1st percentile −0.029); p < 0.001 |
| 4. Chance: EEG paired with other people's fMRI (798 pairs) | PASS, pairs average +0.003; p < 0.001 |
| 5. First 20 s removed | PASS, −0.266; 21 of 22 people negative |
| 6. Slow drift removed (high-pass 0.01 Hz) | PASS, −0.273; 20 of 22 people negative |
| 7. People split in two halves | PASS, −0.216 and −0.312 |
| 8. Neighbouring electrodes P3, P4, POz | PASS, −0.261, −0.259, −0.259 |
| 9. Trough position | PASS, 10.5 s (−0.272) |

**Confirmation on an untouched dataset.** The alpha/beta bands were chosen after exploring NeuroBOLT, so checks 1 to 9 test robustness, not independent confirmation. `confirm_dip_gallego.py` therefore applies the identical measure, unchanged, to Gallego-Rudolf: 14 people, a different scanner, cap and site.

**Result: PASS.**
- **Size and consistency:** mean r −0.113; 13 of 14 people negative; sign test p 0.00092; t(13) = −3.79.
- **Timing:** trough at 10 s.
- **Strength:** about half as strong as in NeuroBOLT. The timing is the same.

**Negative control on PsiConnect** (`control_dip_psiconnect.py`). PsiConnect's EEG and fMRI were recorded on separate occasions, so with no shared clock any link should be zero.

- **The pre-set version failed narrowly.** Mean r was +0.035 across 62 people (p 0.048), against a rule of p > 0.05 and |mean| < 0.05.
- **Cause: the starts line up.** Both recordings begin with a start effect, even though they were made at different times:
  - the fMRI's first volumes are high while the scanner settles (z +3.5);
  - the EEG's first seconds are low while alpha builds after the eyes close (z −1.3).
- **Diagnosis:** see `results/CONTROL_DIP_PSICONNECT_DIAGNOSIS.txt`.
- **With strict cleaning the control is zero.** Dropping the first 30 s, then removing trends slower than 0.01 Hz, gives PsiConnect −0.001 (p 0.89).

**The real result is unchanged under the same strict cleaning:**

| Data | Mean r | People negative | p |
|---|---|---|---|
| NeuroBOLT | −0.274 | 21 of 22 | 3e-07 |
| Gallego-Rudolf | −0.126 | 11 of 14 | 0.0024 |
| NeuroBOLT EEG paired with other people's fMRI (798 pairs) | +0.002 | | |

**Lesson for future runs:** drop the first 30 s and high-pass by default. This was found after the fact, so it is reported as a correction, not as a pre-set check.

**What this does and does not establish.**
- **Established:** the link is reliable, tied to timing, not an artefact of scan start or slow drift, not specific to one electrode, and present in a second dataset.
- **Not established:** it is a correlation. Arousal changes (norepinephrine, sympathetic vessel tone) are the leading explanation in the literature, but nothing here tests the cause.

# Files in the wider project

| File | Role |
|---|---|
| `../EFP-NeuroBOLT/download.sh` | downloads NeuroBOLT |
| `../EFP-NeuroBOLT/efp_prepare.py` | the original preparation step; same reading, spectrum and band-edge code |
| `../EFP-Confounds/lag_response.py` | the original timing analysis; this script reproduces it |
| `../EFP-Confounds/neurobolt_scan_grid.m`, `export_neurobolt_scan_mat.py` | a MATLAB printout of one scan (untested in MATLAB) |

# References

- Allen, Josephs, Turner (2000). A method for removing imaging artifact from continuous EEG recorded during functional MRI. NeuroImage 12, 230-239. doi:10.1006/nimg.2000.0599
- Dadi et al. (2020). Fine-grain atlases of functional modes for fMRI analysis. NeuroImage 221, 117126. doi:10.1016/j.neuroimage.2020.117126
- Goodale et al. (2021). fMRI-based detection of alertness predicts behavioral response variability. eLife 10, e62376. doi:10.7554/eLife.62376
- Li et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. arXiv 2410.05341.
- Meir-Hasson et al. (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. doi:10.1016/j.neuroimage.2013.11.004
- Meir-Hasson et al. (2016). One-class fMRI-inspired EEG model for self-regulation training. PLoS ONE 11, e0154968. doi:10.1371/journal.pone.0154968
- Moehlman et al. (2019). All-night functional magnetic resonance imaging sleep studies. Journal of Neuroscience Methods 316, 83-98. doi:10.1016/j.jneumeth.2018.09.019
- Oostenveld, Praamstra (2001). The five percent electrode system for high-resolution EEG and ERP measurements. Clinical Neurophysiology 112, 713-719. doi:10.1016/S1388-2457(00)00527-7
