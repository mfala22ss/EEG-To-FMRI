# Retest: does an EEG-to-fMRI model work on new people?

> This study is a branch of [EEG-To-FMRI](https://github.com/mfala22ss/EEG-To-FMRI), the main project. Section 6 shows how to download only this study.

A model that predicts fMRI from EEG was trained on one dataset and frozen. Here it meets people, a scanner and a laboratory it has never seen.

**[Open the live presentations](https://mfala22ss.github.io/EEG-To-FMRI/)** that explain this work slide by slide, in the browser.

> **Please cite this work.** If you use the code, figures, results or text, or if an idea here inspired your own work, cite:
>
> Alenezi, M. (2026). *Retest: does an EEG-to-fMRI model work on new people?* GitHub. https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest
>
> Forms for LaTeX (BibTeX, biblatex), APA, MLA, Chicago, Harvard, IEEE, Vancouver and RIS are ready to copy at the end of [LICENSE](LICENSE). What the licences require is set out under [Licence](#8-licence).

**Contents:** [1. Introduction](#1-introduction) | [2. Hypothesis](#2-hypothesis) | [3. Results in brief](#3-results-in-brief) | [4. The study in full](#4-the-study-in-full) | [5. Every file, explained](#5-every-file-explained) | [6. Replicate it](#6-replicate-it) | [7. Related repositories](#7-related-repositories) | [8. Licence](#8-licence) | [9. References](#9-references)

# 1. Introduction

**EEG** records the brain's electrical activity through electrodes on the scalp. It is fast, but it cannot say exactly where a signal comes from. **fMRI** records blood oxygen across the whole brain. It shows where, but slowly: one image about every two seconds.

The [replication study](https://github.com/mfala22ss/eeg-fmri-replication) trained one model on NeuroBOLT. This study changes nothing in it and applies it to two other datasets: gradCPT, where both signals were recorded together, and PsiConnect, where they were recorded on separate occasions.

## Why this question

A model can score well at home by learning the habits of one scanner, one cap or one cleaning method. A new laboratory removes that help. And a model can score well for the wrong reason, for example because every recording drifts the same way. Recordings made at different times share no brain activity, so a real link **must fail** there. A test that can fail is what makes the first result worth something.

# 2. Hypothesis

> The frozen model predicts the whole-brain fMRI signal in new people when EEG and fMRI were recorded together, and does not when they were recorded apart.

Fixed before any result was seen: the whole-brain signal is the main test, everyone is included, and chance is the measured signal shifted by at least 60 seconds, 1,000 times.

# 3. Results in brief

**It transfers, weakly, and it fails where it should.** On 28 new people the frozen model scored r = 0.223 for the whole brain (p = 0.001). On 28 people recorded apart it scored 0.006.

| Target | Frozen model on new people | p | Recorded together | Recorded apart |
|---|---:|---:|---:|---:|
| Whole brain (main test) | 0.223 | 0.001 | 0.218 | 0.006 |
| Posterior cingulate | 0.073 | 0.002 | 0.073 | 0.007 |
| Visual cortex | 0.196 | | 0.167 | 0.020 |
| Auditory cortex | 0.276 | | 0.295 | 0.011 |

Scores are mean correlations with measured fMRI. The last two columns use the same 12 to 300 second stretch in both datasets, so they differ slightly from the first. Refitting the model on gradCPT itself gave 0.233 for the whole brain, about the same as the frozen model.

# 4. The study in full

## 4.1 Data

| Dataset | People | EEG and fMRI | Role |
|---|---:|---|---|
| NeuroBOLT | 22 | together | trained the model, not used again here |
| gradCPT (OpenNeuro `ds006040`), eyes closed | 28 | together | the test |
| PsiConnect, baseline | 28 | separate occasions | the control that should fail |

## 4.2 Method

1. Put each dataset in the same form as the training data: band power at Pz, the time of every image, and four fMRI signals.
2. Apply the 240 frozen weights. Nothing is fitted.
3. Correlate prediction and measurement, person by person.
4. Compare with chance, and with a model refitted on gradCPT itself, which shows the best that could be expected.
5. Repeat over the same 12 to 300 second stretch in people recorded together and apart.

## 4.3 Together against apart

![Recorded together against recorded apart](figures/together_vs_apart.png)

Left, red: EEG and fMRI recorded together. Right, blue: recorded apart. The top rows show three people each. The bottom row shows the average over time and one dot per person: the link is there only when both signals come from the same moments.

## 4.4 Limits

- The scores are small: about 5% of the whole-brain variance.
- These scores are before head motion and heartbeat are removed. [The cleaning study](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing) shows the whole-brain score drops to 0.13 and the posterior cingulate score to zero.
- The authors of gradCPT left seven people out for quality. Leaving them out here gives 0.237.

# 5. Every file, explained

| File | What it does and how |
|---|---|
| `gradcpt_download.sh` | Fetches the eyes-closed recordings of OpenNeuro `ds006040`, for everyone or one person |
| `gradcpt_inspect.py` | Opens one recording and prints its channels, sampling rate, markers and image timing |
| `gradcpt_prepare.py` | Puts gradCPT in the same form as NeuroBOLT: band power at Pz, image times, four fMRI signals |
| `gradcpt_test.py` | Applies the frozen model unchanged and scores it. Also refits on gradCPT to show the best that could be expected |
| `psiconnect_prepare.py` | Prepares 28 people whose EEG and fMRI were recorded apart |
| `together_vs_apart.py` | Lays prediction over measurement in both groups, scores them, and draws the comparison |

<details>
<summary><b>Result tables</b></summary>

| File in `results/` | One row is |
|---|---|
| `subjects.csv`, `psiconnect_subjects.csv` | one person: recording lengths, image counts and mean head movement |
| `gradcpt_scores.csv` | one person: score for each target |
| `gradcpt_results.csv` | one test: people, mean r, p and how many are positive |
| `together_vs_apart_scores.csv` | one person: score, recorded together or apart |
| `together_vs_apart_summary.csv` | one signal: both group means, and the difference with its p |
| `together_vs_apart_over_time.csv` | one time window: mean r and its error in both groups |
| `layered_series.csv` | one time point of one person: predicted and measured signals |

</details>

**Top level**

| File | What it is |
|---|---|
| `figures/together_vs_apart.png` | The picture in section 4.3 |
| `LICENSE`, `LICENSE-CC-BY-4.0.txt`, `CITATION.cff` | MIT licence for code, CC BY 4.0 for documents and figures, and the citation GitHub reads |

Some script headers still say UNTESTED. That line was written before the script was run; `results/` holds what came out.

# 6. Replicate it

Python 3.13 with numpy, scipy, pandas, matplotlib, nilearn, nibabel and h5py. Replace `/path/to/datasets` near the top of each script with your own data folder.

The scripts import each other by folder name, so clone them side by side:

```bash
git clone https://github.com/mfala22ss/eeg-fmri-replication.git EFP-NeuroBOLT
git clone -b eeg-fmri-retest --single-branch https://github.com/mfala22ss/EEG-To-FMRI.git EFP-gradCPT
```

```bash
cd EFP-gradCPT
bash gradcpt_download.sh       # about 15.5 GB
python gradcpt_prepare.py
python gradcpt_test.py         # the frozen model on new people
python psiconnect_prepare.py
python together_vs_apart.py    # the control
```

Compare your `results/gradcpt_results.csv` and `results/together_vs_apart_summary.csv` with the table in section 3.

# 7. Related repositories

- [eeg-fmri-replication](https://github.com/mfala22ss/eeg-fmri-replication): fit the model on NeuroBOLT.
- [eeg-fmri-retest](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest): test the frozen model on new people.
- [eeg-fmri-cleaning-and-timing](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing): what survives cleaning, and when the fMRI follows.
- [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing): the timing result in one script.
- [eeg-to-fmri](https://github.com/mfala22ss/EEG-To-FMRI): the whole project as one paper, with 110 slides explained. [Open the presentations](https://mfala22ss.github.io/EEG-To-FMRI/).

# 8. Licence

**What you must do.** The MIT licence for the code requires you to keep the copyright notice, "Copyright (c) 2026 Meshaal Alenezi", in every copy or substantial part. CC BY 4.0 for the documents, figures and slides requires you to credit Meshaal Alenezi, link to the licence and say what you changed.

**What you are asked to do.** Cite this repository in any paper, thesis, talk, post or software that uses it or builds on its ideas, methods or findings. Copyright does not cover ideas, so this part is a request based on normal academic practice, not a condition of the licence.


Free to use with credit to Meshaal Alenezi. Code is [MIT](LICENSE); documents and figures are [CC BY 4.0](LICENSE-CC-BY-4.0.txt). To cite: Meshaal Alenezi (2026). https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest. The datasets keep their own terms and are not included.

# 9. References

1. Cha et al. (2026). gradCPT, OpenNeuro `ds006040`. Scientific Data. https://doi.org/10.1038/s41597-026-06616-6
2. Li, Y., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. https://arxiv.org/abs/2410.05341
3. Novelli et al. (2026). PsiConnect, OpenNeuro `ds006110`. Scientific Data. https://doi.org/10.1038/s41597-026-07312-1
4. Stoliker et al. (2026). Psychedelics align brain activity with context. Nature 656, 936-947. https://doi.org/10.1038/s41586-026-10910-z
5. Meir-Hasson, Y., et al. (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. https://doi.org/10.1016/j.neuroimage.2013.11.004
