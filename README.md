# EEG and fMRI at rest: what survives cleaning, and how late the fMRI follows

> This study is a branch of [EEG-To-FMRI](https://github.com/mfala22ss/EEG-To-FMRI), the main project. Section 6 shows how to download only this study.

If head movement, fluid and heartbeat are removed from both recordings, is there still a link? And how many seconds does the fMRI lag behind the EEG?

**[Open the live presentations](https://mfala22ss.github.io/EEG-To-FMRI/)** that explain this work slide by slide, in the browser.

> **Please cite this work.** If you use the code, figures, results or text, or if an idea here inspired your own work, cite:
>
> Alenezi, M. (2026). *EEG and fMRI at rest: what survives cleaning, and how late the fMRI follows*. GitHub. https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing
>
> Forms for LaTeX (BibTeX, biblatex), APA, MLA, Chicago, Harvard, IEEE, Vancouver and RIS are ready to copy at the end of [LICENSE](LICENSE). What the licences require is set out under [Licence](#8-licence).

**Contents:** [1. Introduction](#1-introduction) | [2. Hypothesis](#2-hypothesis) | [3. Results in brief](#3-results-in-brief) | [4. The study in full](#4-the-study-in-full) | [5. Every file, explained](#5-every-file-explained) | [6. Replicate it](#6-replicate-it) | [7. Related repositories](#7-related-repositories) | [8. Licence](#8-licence) | [9. References](#9-references)

# 1. Introduction

**EEG** records the brain's electrical activity through electrodes on the scalp. It is fast, but it cannot say exactly where a signal comes from. **fMRI** records blood oxygen across the whole brain. It shows where, but slowly: one image about every two seconds.

Earlier studies ([replication](https://github.com/mfala22ss/eeg-fmri-replication), [retest](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest)) found that EEG predicts part of the fMRI signal, also in new people. This study tries to explain that result away, and then measures its timing.

## Why this question

Heartbeat, breathing and movement reach the electrodes **and** change the blood signal. A model could look successful by following the body and not the brain. The timing matters for the same reason: blood takes seconds to respond to neurons, so a real link should arrive late, and a shared artefact would arrive at once.

# 2. Hypothesis

> 1. The EEG still predicts the whole-brain fMRI signal after head movement, fluid and heartbeat are removed from both.
> 2. The fMRI follows the EEG by several seconds, as a blood response should.

Fixed before any result was seen: the main score is the whole-brain signal after all cleaning steps, in each dataset, against 1,000 time shifts of at least 60 seconds. Only people with every cleaning step available are compared.

# 3. Results in brief

**With eyes closed, a weak whole-brain link survives and peaks about 8 seconds later. The link to the posterior cingulate does not survive.**

- **After cleaning:** r = 0.33 in NeuroBOLT and 0.13 in gradCPT, both p = 0.001. Posterior cingulate: -0.01.
- **With eyes open,** the whole-brain link is gone (0.00). Small scores remain in auditory (0.10) and visual cortex (0.04).
- **Timing:** both eyes-closed datasets peak at 8.0 seconds. The textbook blood response peaks at 5.
- **A larger model failed** its preset mark on a further dataset (0.151 against 0.50).

# 4. The study in full

## 4.1 What survives cleaning

| Dataset | Target | As recorded | Cleaned | p after cleaning |
|---|---|---:|---:|---:|
| NeuroBOLT, eyes closed (22) | whole brain | 0.36 | 0.33 | 0.001 |
| gradCPT, eyes closed (23) | whole brain | 0.22 | 0.13 | 0.001 |
| gradCPT, eyes closed (23) | posterior cingulate | 0.09 | -0.01 | 0.67 |
| gradCPT, eyes open (24) | whole brain | 0.07 | 0.00 | 0.61 |
| gradCPT, checkerboard (25) | whole brain | 0.14 | 0.05 | 0.009 |

![Scores at each cleaning step](figures/tracking.png)

Each group of bars is one brain region. Lighter to darker shows the score as recorded, then after removing head motion, white matter and fluid, and heartbeat. The posterior cingulate falls to zero. Auditory cortex loses the least.

## 4.2 How late the fMRI follows

| Dataset | Half way up | Peak | Half way down |
|---|---:|---:|---:|
| Textbook blood response | about 3 s | 5 s | about 8 s |
| NeuroBOLT, eyes closed | 4.2 s | 8.0 s | 10.9 s |
| gradCPT, eyes closed | 5.1 s | 8.0 s | 11.5 s |
| gradCPT, eyes open | no clear response | | |
| NatView, eyes open | 7.3 s | 10.0 s | 14.1 s |

![fMRI response after an EEG change](figures/all_datasets_timing.png)

Zero is the moment of the EEG change. Both eyes-closed datasets peak at 8 seconds. The eyes-open gradCPT curve shows no clear response. NatView tracks very weakly (r = 0.03), so its 10 second peak is uncertain.

![Best-fitting peak per person](figures/hrf_by_person.png)

Left: the peak that fits each person best; the dashed line is the textbook 5 seconds. Middle: how the fit changes as that peak moves. Right: the response with no shape assumed.

## 4.3 Retest on a further dataset

A larger model was trained on NeuroBOLT and applied unchanged to Gallego-Rudolf (14 people). For the default mode network it reached r = 0.151. The pass mark set in advance was 0.50, so **this test failed**. Full table: `results/GALLEGO_TEST.txt`.

## 4.4 Limits

- One fMRI image every 2 seconds: no time here is better than about a second.
- A late peak can be a slow change in alertness, not slow blood flow.
- The timing of the first Gallego-Rudolf image is an assumption, explained in `results/GALLEGO_PREPARE.txt`.

# 5. Every file, explained

**Get and prepare the data**

| File | What it does and how |
|---|---|
| `get_data.sh` | `sizes` prints the download sizes; `gradcpt` and `natview` fetch the extra recordings |
| `prepare_runs.py` | Prepares the gradCPT eyes-open and checkerboard runs like the eyes-closed one |
| `build_nuisance.py` | Builds the signals that are not brain activity: head movement, white matter and fluid, heartbeat |
| `natview_prepare.py` | Rebuilds the NatView clock from two marker trains, because bad stretches were cut from its EEG |
| `gallego_prepare.py` | Puts the Gallego-Rudolf EEG on the fMRI clock, using the scanner artefact, because the files carry no markers |
| `gallego_spm_preprocess.m` | Preprocesses the Gallego-Rudolf fMRI in SPM: realign, coregister, segment, normalise |
| `gallego_fmri.py` | Averages that fMRI into the same 64 regions as NeuroBOLT |

**Test and time**

| File | What it does and how |
|---|---|
| `track.py` | **The main test.** Scores the model as recorded, then after each cleaning step, against 1,000 time shifts |
| `wording.py` | Used by `track.py`: turns the scores into plain sentences, a table and a figure |
| `converter_test.py` | Tests five hand-set band weights with a textbook blood curve on every dataset |
| `bridge_test.py` | Keeps the blood curve fixed and learns only the band weights. Shows a small model does as well |
| `hrf_by_person.py` | Finds the blood-curve peak, 2 to 12 seconds, that fits each person best |
| `all_datasets_timing.py` | Measures start, rise, peak, fall and dip in every dataset, with no shape assumed |
| `lag_response.py` | Correlates each of ten bands with the fMRI at 0 to 21 seconds: the map on the website |
| `checker_timing.py` | Times the rise and fall around the 35 second checkerboard blocks |
| `hrf_from_dcm.m` | Reads the blood response stored in already fitted DCM models. No EEG involved |
| `gallego_test.py` | Applies models trained on NeuroBOLT to Gallego-Rudolf, unchanged |
| `natview_test.py` | The planned NatView test. **Written, never run** |

**Look at one person, and the interactive tools**

| File | What it does and how |
|---|---|
| `one_subject_walkthrough.py`, `.m` | One person, every stage from voltage to fMRI on one clock, in Python and in MATLAB |
| `neurobolt_one_scan_table.py` | One scan as a table: ten bands beside the fMRI, image by image |
| `neurobolt_time_grid.py`, `neurobolt_scan_grid.m` | The same scan as a grid of half-second windows inside each image |
| `psiconnect_one_grid.m` | One PsiConnect person, with EEG and fMRI printed apart because they share no clock |
| `export_neurobolt_scan_mat.py`, `export_one_subject_mat.py` | Save the inputs those MATLAB scripts read |
| `export_person.py`, `tool_chunks.py`, `score_prediction.py` | Export one person's data, feed it in pieces to an outside tool, and score what comes back |
| [`pages/EEG to BOLD Bench.html`](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Bench.html) | **Interactive.** Paint EEG rhythms and see the fMRI signal that would follow. A simulation |
| [`pages/EEG to BOLD Converter.html`](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Converter.html) | **Interactive.** Paste band strengths and pass them through the textbook blood response |
| [`pages/EEG to BOLD Converter (trained model).html`](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Converter%20%28trained%20model%29.html) | **Interactive.** The same with the 240 learned weights |
| `trained_converter_template.html`, `build_trained_converter.py` | The empty page, and the script that puts the frozen weights into it |
| `converter_trained_check.py` | Checks that the page's arithmetic matches the Python model on real recordings |

<details>
<summary><b>Reports and result tables</b></summary>

The `.txt` reports are written in plain words. Read them first.

| File in `results/` | What is in it |
|---|---|
| `REPORT.txt`, `tracking.csv` | Scores at each cleaning step |
| `BRIDGE.txt`, `bridge_scores.csv` | Small models against the 240-weight model |
| `CONVERTER.txt`, `converter_scores.csv` | The hand-set converter on every dataset |
| `ALL_DATASETS_TIMING.txt`, `all_datasets_timing.csv` | Start, rise, peak, fall and dip per dataset |
| `HRF_BY_PERSON.txt`, `hrf_by_person.csv` | Best peak for each person |
| `HRF_FROM_DCM.txt`, `hrf_from_dcm.csv` | Blood responses stored in the fitted DCM models |
| `TIMING.txt`, `timing_curves.csv` | Checkerboard timing, and the average curve per region |
| `GALLEGO_PREPARE.txt` | How that dataset was aligned, and the assumption behind it |
| `GALLEGO_TEST.txt`, `gallego_test.csv` | Every model and target on Gallego-Rudolf |
| `lag_response.csv`, `lag_response.png` | Correlation for each target, band and delay |
| `nuisance_check.csv` | Whether each recording's heartbeat could be measured |
| `prepared_EO.csv`, `prepared_CB.csv`, `prepared_natview.csv` | Recording lengths and alignment checks |
| `neurobolt_sub01-scan01_per_image.csv`, `neurobolt_sub01-scan01_time_grid.csv` | One scan, per image and per half-second window |
| `one_subject_sub-001.png`, `.pdf`, `one_subject_sub-001_per_image.csv` | The one-person walkthrough as a figure and a table |
| `sub-010_eyes_closed_band_values.csv`, `person/sub-013_ten_bands.tsv` | Band values for one person; the second can be pasted into the trained converter |

</details>

The three interactive pages are not stored here. The links open them on the project website.

**Top level**

| File | What it is |
|---|---|
| `figures/` | The three pictures in section 4 |
| `LICENSE`, `LICENSE-CC-BY-4.0.txt`, `CITATION.cff` | MIT licence for code, CC BY 4.0 for documents and figures, and the citation GitHub reads |

Some script headers still say UNTESTED. That line was written before the script was run; `results/` holds what came out. The exception is `natview_test.py`, which was never run.

# 6. Replicate it

Python 3.13 with numpy, scipy, pandas, matplotlib, nilearn, nibabel and h5py. Replace `/path/to/datasets` near the top of each script with your own data folder.

The scripts import each other by folder name, so clone them side by side:

```bash
git clone https://github.com/mfala22ss/eeg-fmri-replication.git EFP-NeuroBOLT
git clone -b eeg-fmri-retest --single-branch https://github.com/mfala22ss/EEG-To-FMRI.git EFP-gradCPT
git clone -b eeg-fmri-cleaning-and-timing --single-branch https://github.com/mfala22ss/EEG-To-FMRI.git EFP-Confounds
```

```bash
cd EFP-Confounds
bash get_data.sh sizes            # print download sizes first
bash get_data.sh gradcpt
bash get_data.sh natview
python prepare_runs.py
python build_nuisance.py          # motion, fluid and heartbeat signals
python track.py EC EO CB          # scores at each cleaning step
python hrf_by_person.py
python natview_prepare.py
python all_datasets_timing.py
```

The `.txt` files in `results/` are reports in plain words. `natview_test.py` was written but not run. The Gallego-Rudolf fMRI step needs MATLAB and SPM 25.

Compare your `results/REPORT.txt` and `results/ALL_DATASETS_TIMING.txt` with the tables in section 4.

The three interactive pages also work with your own numbers: [Bench](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Bench.html), [Converter](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Converter.html), [Converter with the trained model](https://mfala22ss.github.io/EEG-To-FMRI/analysis/EFP-Confounds/pages/EEG%20to%20BOLD%20Converter%20%28trained%20model%29.html).

# 7. Related repositories

- [eeg-fmri-replication](https://github.com/mfala22ss/eeg-fmri-replication): fit the model on NeuroBOLT.
- [eeg-fmri-retest](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest): test the frozen model on new people.
- [eeg-fmri-cleaning-and-timing](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing): what survives cleaning, and when the fMRI follows.
- [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing): the timing result in one script.
- [eeg-to-fmri](https://github.com/mfala22ss/EEG-To-FMRI): the whole project as one paper, with 110 slides explained. [Open the presentations](https://mfala22ss.github.io/EEG-To-FMRI/).

# 8. Licence

**What you must do.** The MIT licence for the code requires you to keep the copyright notice, "Copyright (c) 2026 Meshaal Alenezi", in every copy or substantial part. CC BY 4.0 for the documents, figures and slides requires you to credit Meshaal Alenezi, link to the licence and say what you changed.

**What you are asked to do.** Cite this repository in any paper, thesis, talk, post or software that uses it or builds on its ideas, methods or findings. Copyright does not cover ideas, so this part is a request based on normal academic practice, not a condition of the licence.


Free to use with credit to Meshaal Alenezi. Code is [MIT](LICENSE); documents and figures are [CC BY 4.0](LICENSE-CC-BY-4.0.txt). To cite: Meshaal Alenezi (2026). https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing. The datasets keep their own terms and are not included.

# 9. References

1. Li, Y., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. https://arxiv.org/abs/2410.05341
2. Cha et al. (2026). gradCPT, OpenNeuro `ds006040`. Scientific Data. https://doi.org/10.1038/s41597-026-06616-6
3. Telesford, Q. K., et al. (2023). An open-access dataset of naturalistic viewing using simultaneous EEG-fMRI. Scientific Data 10. https://doi.org/10.1038/s41597-023-02458-8
4. Meir-Hasson, Y., et al. (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. https://doi.org/10.1016/j.neuroimage.2013.11.004
