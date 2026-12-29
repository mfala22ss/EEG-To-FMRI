# EEG and fMRI at rest: can the electrical signal predict the blood signal?

**The question.** When EEG and fMRI are recorded from the same resting brain at the same
moment, how do the two signals differ, how many seconds lie between them, and can the fMRI
signal be predicted from the EEG?

**The short answer so far.** At rest with eyes closed, a brain-wide part of the fMRI signal
follows the EEG at one electrode (Pz) by about 8 seconds. The link is weak (whole-brain
r = 0.13 after cleaning in a dataset the model never saw, about 2% of the variance), it is not
specific to one region, it is absent with eyes open, and it is zero when EEG and fMRI were
recorded on separate occasions.

## Slides

Click a picture to open that presentation in your browser. Right arrow moves forward, left
moves back, **N** opens the speaker notes, **F** goes full screen.

| | |
|---|---|
| [![1 Thesis introduction](slides-preview/1.png)](https://mfala22ss.github.io/eeg-to-fmri-thesis/1%20Thesis%20introduction.html)<br>[1 Thesis introduction](https://mfala22ss.github.io/eeg-to-fmri-thesis/1%20Thesis%20introduction.html), 28 slides | [![2 Methods and results](slides-preview/2.png)](https://mfala22ss.github.io/eeg-to-fmri-thesis/2%20Methods%20and%20results.html)<br>[2 Methods and results](https://mfala22ss.github.io/eeg-to-fmri-thesis/2%20Methods%20and%20results.html), 31 slides |
| [![3 From EEG to band power](slides-preview/3.png)](https://mfala22ss.github.io/eeg-to-fmri-thesis/3%20From%20EEG%20to%20band%20power.html)<br>[3 From EEG to band power](https://mfala22ss.github.io/eeg-to-fmri-thesis/3%20From%20EEG%20to%20band%20power.html), 18 slides | [![4 Timing and bands](slides-preview/4.png)](https://mfala22ss.github.io/eeg-to-fmri-thesis/4%20Timing%20and%20bands.html)<br>[4 Timing and bands](https://mfala22ss.github.io/eeg-to-fmri-thesis/4%20Timing%20and%20bands.html), 33 slides |

## What is in this repository

| Path | What it is |
|---|---|
| `1 Thesis introduction.html` | Presentation 1 (28 slides): history of EEG and fMRI, how each is recorded, the research question, the studies behind it, how earlier studies compared the timing of the two signals, the data and the planned method. Open in a browser. |
| `2 Methods and results.html` | Presentation 2 (31 slides): every dataset and analysis that was run, with result tables, our timing beside published lags, and references. |
| `3 From EEG to band power.html` | Presentation 3 (18 slides): the method slowly, on real data. How the EEG file arrives, the 1 s pieces, the Fourier transform, the ten bands, lining the EEG up with each fMRI image, and the five things learned from NeuroBOLT (band edges, target recipe, 240-weight fingerprint, ten timing weights, first evidence). |
| `4 Timing and bands.html` | Presentation 4 (33 slides, 4 October 2026): NeuroBOLT step by step (recording, the authors' cleaning, the files, finding Pz, the raw values, every transformation with the code that ran, how to run it), then the arithmetic of matching EEG windows to fMRI images (with formulas and worked counts), which bands the haemodynamic response follows and how many seconds later (band by delay correlations over 29 NeuroBOLT scans), the frozen-model test on Gallego-Rudolf (corrected run), PsiConnect as the no-shared-clock control, what the literature agrees on, recording artefacts, eye movements, limitations and conclusion. Speaker script: `4 Timing and bands - speaker script.pdf`. Run guide: `NeuroBOLT timing - how to run.pdf` and `analysis/neurobolt_timing/` (one script, reproduces the timing table exactly). |
| `Timing protocol - step by step.pdf` | 14-page replication protocol for the timing analysis, with the mathematics and the reason for every step. |
| `EEG to fMRI - why not yet and how.pdf` | Why fMRI is not yet obtained from EEG, and how it could be. |
| `Full review synthesis - simultaneous EEG-fMRI.pdf`, `Literature synthesis - EEG to fMRI.pdf` | What the literature says. |
| `The experiment so far - a simple guide.pdf` | The experiment in plain words. |
| `protocol/` | Sources of the PDF documents. |
| `Other designs/Chart recorder/`, `Other designs/Anatomy plate/` | The same four presentations in two other designs. Content is identical; only the look and the slide transition differ. |
| `1 ... speaker script.pdf`, `2 ...`, `3 ...` | Printed speaker scripts: what is on screen at each click, what to say, and a glossary per slide. |
| `deck/` | Source of the presentations (React, Vite, Motion, react-spring). |
| `analysis/EFP-NeuroBOLT/` | Stage 1: fit the model on NeuroBOLT. |
| `analysis/EFP-gradCPT/` | Stage 2: test the frozen model on gradCPT; together against apart. |
| `analysis/EFP-Confounds/` | Stage 3: cleaning, simpler models, timing, NatView. |
| `analysis/*/results/` | The plain-words reports (`.txt`) and tables (`.csv`) each run wrote. |
| `analysis/model/common_fingerprint.npz` | The frozen model: 240 weights for each of 4 targets, the 10 bands, 24 delays of 0.5 s. |

The datasets themselves are not here. They are open and are downloaded by the scripts below.

## Presenting

Use the links above, or download a file and double-click it. Right arrow or space moves forward, left moves back, **N**
opens the speaker notes, **F** goes full screen. Add `?all` to the address to show every step
of a slide at once.

## Data

| Dataset | Source | People | One recording | Role |
|---|---|---|---|---|
| NeuroBOLT | Hugging Face `NeurdyLab/NeuroBOLT` | 22 (29 scans) | 1,207.5 s, image every 2.1 s, eyes closed | fit the model |
| gradCPT | OpenNeuro `ds006040` | 28 | 380 s per run, image every 2.0 s; eyes closed, eyes open, checkerboard | test the frozen model |
| NatView | `s3://fcp-indi/data/Projects/NATVIEW_EEGFMRI/preproc_data` | 22 (40 rest recordings) | 604.8 s, image every 2.1 s | timing; second test |
| PsiConnect | OpenNeuro `ds006110` | 62 published | EEG and fMRI on separate occasions | the control that should score zero |

Disk space needed: NeuroBOLT 1.6 GB, gradCPT 46 GB, NatView (rest and checkerboard only)
28 GB, PsiConnect 94 GB.

## Requirements

- Python 3.13 with `numpy`, `scipy`, `pandas`, `matplotlib`, `nilearn`, `nibabel`, `h5py`
  (versions used: 2.5.1, 1.18.0, 3.0.3, 3.11.0, 0.14.0, 5.4.2, 3.16.0)
- AWS command line (downloads; no account needed for the open buckets)
- MATLAB R2026a with SPM 25.01.02, only for `hrf_from_dcm.m` and for preparing PsiConnect
- Node.js 25 and Google Chrome, only to rebuild the presentations
- pandoc and XeLaTeX, only to rebuild the printed speaker scripts

**Paths.** The scripts were written for one machine. Each has its data folder as a constant
near the top (for example `/path/to/datasets/gradcpt`). Change those constants before
running anywhere else. The commands below assume `python` is an interpreter with the packages
above.

## How it was run, in order

Every script prints a plain-words summary and writes a report, a table and usually a figure to
its `results/` folder.

### Stage 1: fit the model (NeuroBOLT)

```bash
cd analysis/EFP-NeuroBOLT
bash download.sh                 # 29 scan pairs, about 1.4 GB, resumable
python efp_prepare.py            # per scan: band power per channel, region signals, image times
python efp_model.py              # fingerprint within each scan, baselines, time-shift chance check
python efp_transfer.py           # one shared model, each person left out; saves the frozen model
python efp_function.py           # prints the frozen weights as a function of frequency and delay
```

### Stage 2: test the frozen model (gradCPT, PsiConnect)

```bash
cd analysis/EFP-gradCPT
bash gradcpt_download.sh         # eyes-closed run, about 15.5 GB
python gradcpt_prepare.py        # band power at Pz and region signals per person
python gradcpt_test.py           # frozen model, unchanged, on 28 new people
python psiconnect_prepare.py     # the recorded-apart control
python together_vs_apart.py      # recorded together against recorded apart
```

### Stage 3: cleaning, simpler models, timing (gradCPT, NeuroBOLT, NatView)

```bash
cd analysis/EFP-Confounds
bash get_data.sh sizes           # print download sizes first
bash get_data.sh gradcpt         # eyes-open and checkerboard runs
bash get_data.sh natview         # NatView rest and checkerboard
python prepare_runs.py           # gradCPT eyes-open and checkerboard, same form as eyes closed
python build_nuisance.py         # head motion, white matter and fluid, heartbeat, per recording
python track.py EC EO CB         # scores at each cleaning step, with the chance check
python converter_test.py         # hand-set 5-band model with a textbook blood curve
python bridge_test.py            # fitted band weights with a textbook blood curve
python hrf_by_person.py          # best-fitting blood-curve peak per person
python checker_timing.py         # block timing during the checkerboard
python natview_prepare.py        # rebuild the NatView clock; band power and regions
python all_datasets_timing.py    # delay-by-delay response in every dataset
```

In MATLAB, from `analysis/EFP-Confounds`, with SPM on the path:

```matlab
hrf_from_dcm                     % blood response stored in every fitted spectral DCM
```

The scripts were started from MATLAB on the original machine, in this form:

```matlab
system('unset DYLD_LIBRARY_PATH; ../.venv/bin/python -u track.py', '-echo')
```

## Code base reference

### `analysis/EFP-NeuroBOLT`

| File | Job | Status |
|---|---|---|
| `download.sh` | Fetch the NeuroBOLT scan pairs | run |
| `efp_prepare.py` | Band power over time per channel (1 s Hann windows every 0.5 s, 1 to 45 Hz), region signals, image times from the scanner triggers | run |
| `efp_model.py` | Ridge model within each scan, two baselines, control regions, time-shift chance check | run |
| `efp_transfer.py` | Shared model with each person left out; writes the frozen model | run |
| `efp_function.py` | The frozen model as a function; band and time profiles | used by later scripts |
| `efp_apply_psiconnect.py` | Frozen model applied to PsiConnect | run |
| `efp_printout.py` | Per-scan printouts | run |
| `EfpKernel.lean`, `LeanWebDownload.lean` | The estimator stated in Lean 4 with Mathlib: additivity, scaling, time shift, separability | see note below |

### `analysis/EFP-gradCPT`

| File | Job | Status |
|---|---|---|
| `gradcpt_download.sh` | Fetch the eyes-closed run | run |
| `gradcpt_inspect.py` | Print what the files contain | run |
| `gradcpt_prepare.py` | Band power at Pz and region signals | run |
| `gradcpt_test.py` | Frozen model on gradCPT; authors' exclusions; refit ceiling | run |
| `psiconnect_prepare.py` | Prepare the recorded-apart control | run |
| `together_vs_apart.py` | Together against apart; next person's fMRI as a control | run |

### `analysis/EFP-Confounds`

| File | Job | Status |
|---|---|---|
| `get_data.sh` | `sizes`, `gradcpt`, `natview [subject]`, `sleep` | run (`sizes`, `gradcpt`, `natview`) |
| `prepare_runs.py` | gradCPT eyes-open and checkerboard runs | run |
| `build_nuisance.py` | Motion (6 + 6), white matter and fluid, heartbeat (4 cycle values, heart rate at 0, 4, 8, 12 s) | run |
| `track.py` | Score at each cleaning step; 1,000 time shifts of at least 60 s | run |
| `wording.py` | Plain-words report, table, figure | run |
| `converter_test.py` | Hand-set 5-band weights and a textbook blood curve, on every dataset | run |
| `bridge_test.py` | Band weights fitted by least squares, blood curve fixed | run |
| `hrf_by_person.py` | Best peak (2 to 12 s) per person, and the delay-by-delay curve | run |
| `checker_timing.py` | Rise and fall around the 35 s checkerboard blocks | run |
| `natview_prepare.py` | Rebuilds the NatView clock from two marker trains (2.1 s and 1.0 s) | run |
| `all_datasets_timing.py` | Rise, half, peak, half-fall, zero and dip per dataset | run |
| `hrf_from_dcm.m` | Reads `DCM.H1` and the haemodynamic parameters from fitted DCMs | run |
| `natview_test.py` | Frozen model and cleaning steps on NatView | **written, not run** |
| `export_person.py`, `score_prediction.py`, `tool_chunks.py` | One person's EEG and fMRI side by side; score a pasted prediction | run |
| `build_trained_converter.py`, `trained_converter_template.html`, `converter_trained_check.py` | A web page that carries the frozen model, and a check that it matches the pipeline | run |

### Method in one paragraph

EEG at Pz is turned into power in ten bands (1 to 2, 3 to 5, 6 to 7, 8 to 9, 10 to 12, 13 to 14,
15 to 18, 19 to 22, 23 to 28, 29 to 45 Hz) in 1 s windows every 0.5 s, logged, clipped and
standardised. Each fMRI image is predicted from the 12 s before it (24 delays by 10 bands, 240
weights) by ridge regression. Targets: whole-brain signal (primary), posterior cingulate,
calcarine, Heschl's gyrus, each detrended and low-passed at 0.15 Hz. Body signals are filtered
the same way and fitted out of both the estimate and the fMRI. Chance is measured by sliding
the fMRI by at least 60 s, 1,000 times. Every design was fixed before its result was seen.

### Note on the Lean files

The two `.lean` files in this repository are the first version: 7 declarations, with a header
saying it had not been compiled. Presentation 2 reports "21 of 21 declarations proved", which
comes from a later, revised file as recorded in the project's proof report of 2 October 2026.
That revised file was not in the project folder when this repository was assembled. Add it
here before citing the 21 proofs.

## Main results

Mean correlation across people. "Cleaned" means head motion, white matter, fluid and heartbeat
were fitted out of both sides.

| Dataset | Target | As recorded | Cleaned | p after cleaning |
|---|---|---|---|---|
| NeuroBOLT, eyes closed (22) | whole brain | 0.36 | 0.33 | 0.001 |
| gradCPT, eyes closed (23) | whole brain | 0.22 | 0.13 | 0.001 |
| gradCPT, eyes closed (23) | posterior cingulate | 0.09 | -0.01 | 0.67 |
| gradCPT, eyes open (24) | whole brain | 0.07 | 0.00 | 0.61 |
| gradCPT, checkerboard (25) | whole brain | 0.14 | 0.05 | 0.009 |
| PsiConnect, recorded apart (28) | whole brain | 0.01 | not applicable | 0.41 |

Timing of the fMRI response after an EEG change, with no shape assumed:

| Dataset | Starts | Half way up | Peak | Half way down | Back to zero | Dip |
|---|---|---|---|---|---|---|
| Textbook curve (SPM) | | about 3 s | 5 s | about 8 s | about 12 s | small |
| NeuroBOLT, eyes closed | 2.8 s | 4.2 s | 8.0 s | 10.9 s | 14.7 s | 49% of the rise |
| gradCPT, eyes closed | 3.5 s | 5.1 s | 8.0 s | 11.5 s | 14.5 s | 45% |
| gradCPT, eyes open | no clear response | | | | | |
| NatView, rest | 6.0 s | 7.3 s | 10.0 s | 14.1 s | 15.7 s | 43% (tracking r = 0.03: weak) |

Full reports: `analysis/EFP-Confounds/results/REPORT.txt`, `BRIDGE.txt`, `CONVERTER.txt`,
`HRF_BY_PERSON.txt`, `ALL_DATASETS_TIMING.txt`, `TIMING.txt`, `HRF_FROM_DCM.txt`.

## Rebuilding the presentations

```bash
cd deck
npm install               # exact versions are pinned in package.json and package-lock.json
npm run data              # copy measured numbers from analysis/ into src/shared/data.json and pipeline.json
npm run refs              # rebuild the citation list from scripts/crossref.json
npm run build             # checks, then writes both presentations in all three designs
npm run script            # also recaptures slide pictures and rebuilds the speaker script PDFs
npm run dev:intro         # live preview of presentation 1 while editing
npm run dev:results       # live preview of presentation 2
```

| File | Controls |
|---|---|
| `deck/src/intro/*.jsx`, `deck/src/results/*.jsx` | What the audience sees; slide order is the `SLIDES` list in `slides.jsx` |
| `deck/src/*/notes.json` | The speaker script and term tables (the N-key drawer and the PDF both read it) |
| `deck/src/shared/` | Shared layout, charts, signals, styles, citations, data |
| `deck/scripts/check.mjs` | The pre-build gate |

The build stops if a slide cites a source that is not in the verified list, if the notes and
the slides are out of step, or if the text contains an em dash, an en dash or a middle dot.
All 64 references were checked against Crossref by DOI on 2 October 2026; the NeuroBOLT
preprint was checked against arXiv (2410.05341). The 1875 date for Caton rests on Haas (2003),
whose full text could not be opened: check it before quoting it.

## Limits

- One electrode and one index. A late peak can be a slow change of state, not slow blood flow.
- One fMRI image every 2.0 or 2.1 s: no time here is good to better than about a second.
- The eyes-open drop is confounded: the model was fitted on eyes-closed EEG.
- Per-person peaks are picked from each person's own data. They describe; they do not test.
- `natview_test.py` (frozen model, cleaned and chance-checked, on NatView) has not been run.

## Designs

| Design | Look | Transition between slides |
|---|---|---|
| Scanner console (top folder) | Dark MR viewer: real SPM template slices, glass brains, hot and cool colour maps; Barlow and Azeret Mono | paging through axial brain slices |
| Chart recorder | Ruled chart paper, blue ink for EEG and recorder red for fMRI; Big Shoulders Display, Archivo, Martian Mono | a new sheet of paper feeds up while the pen writes an EEG trace |
| Anatomy plate | Warm textbook page in an engraved double frame, teal and vermilion inks; Cormorant, Crimson Pro, Courier Prime | the page turns to a blank plate with an engraved brain |

Build one design only with `THEME=recorder DECK=intro npx vite build` (or `atlas`, `console`). Typefaces are Fontsource 5.3.0 files under the SIL Open Font Licence, stored in `deck/src/shared/fonts/`.

## Software used for the presentations

React 19.3.0, Vite 8.3.1 with vite-plugin-singlefile 2.3.3, Motion 13.4.4, react-spring
10.1.2, three.js 0.186.1 with React Three Fiber 9.8.1 and drei 10.7.9; typefaces Barlow,
Barlow Semi Condensed and Azeret Mono; brain outlines drawn from the template images that
ship with SPM 25.

## Licence

**Free to use, but credit Meshaal Alenezi.**

- **Code: [MIT](LICENSE).** Every copy or substantial part must keep the copyright notice with my name.
- **Slides, documents and figures: [CC BY 4.0](LICENSE-CC-BY-4.0.txt).** You must credit me, link to the licence and say what you changed.
- **In a paper, thesis, talk or product, please cite it as:** Meshaal Alenezi (2026). https://github.com/mfala22ss/eeg-to-fmri-thesis. GitHub's "Cite this repository" button gives other formats, from [CITATION.cff](CITATION.cff).

Brain images, typefaces, bundled packages and data-derived tables keep their
own terms, see `THIRD-PARTY.md`.
