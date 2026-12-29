# EEG and fMRI at rest: can the electrical signal predict the blood signal?

**[Open the live website](https://mfala22ss.github.io/EEG-To-FMRI/)**, or click a picture to open that presentation in your browser. Nothing to download.

| | |
|---|---|
| [![Presentation 1: Introduction](slides/1-introduction/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html) | [![Presentation 2: Methods and results](slides/2-methods-and-results/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html) |
| **1. [Introduction](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html)**, 28 slides | **2. [Methods and results](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html)**, 31 slides |
| [![Presentation 3: From EEG to band power](slides/3-eeg-to-band-power/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html) | [![Presentation 4: Timing and bands](slides/4-timing-and-bands/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html) |
| **3. [From EEG to band power](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html)**, 18 slides | **4. [Timing and bands](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html)**, 33 slides |

Right arrow or click: next. Left arrow: back. **N**: speaker notes and glossary. **F**: full screen.

> **Please cite this work.** If you use the code, figures, results or text, or if an idea here inspired your own work, cite:
>
> Alenezi, M. (2026). *EEG and fMRI at rest: can the electrical signal predict the blood signal?* GitHub. https://github.com/mfala22ss/EEG-To-FMRI
>
> Forms for LaTeX (BibTeX, biblatex), APA, MLA, Chicago, Harvard, IEEE, Vancouver and RIS are ready to copy at the end of [LICENSE](LICENSE). What the licences require is set out under [Licence](#8-licence-and-citation).

## Contents

1. [Introduction](#1-introduction)
2. [Hypothesis](#2-hypothesis)
3. [Results in brief](#3-results-in-brief)
4. [The study in full](#4-the-study-in-full): [background](#41-background), [data](#42-data), [methods](#43-methods), [results](#44-results), [discussion](#45-discussion), [limits](#46-limits)
5. [The slides, explained](#5-the-slides-explained)
6. [Every file, explained](#6-every-file-explained)
7. [Replicate it](#7-replicate-it)
8. [Licence and citation](#8-licence-and-citation)
9. [References](#9-references)

---

# 1. Introduction

The brain can be recorded in two very different ways at the same moment.

- **EEG** (electroencephalography) measures the brain's electrical activity through electrodes on the scalp. It is fast, thousandths of a second, but blurred: it cannot say exactly where the activity came from.
- **fMRI** (functional magnetic resonance imaging) measures oxygen in the blood. It sees the whole brain at millimetre scale, deep structures included, but it is slow: one image about every two seconds, and a response that takes ten seconds or more.

## Why this question

**Each method has what the other lacks.** EEG is portable and common. fMRI is costly and needs a person lying still inside a magnet. If the slow blood signal could be read from the fast electrical one, part of what fMRI shows could be reached with a cap of electrodes. That gap between the two is the interest behind this project.

**The gap is also a question about the brain itself.** The electrical signal comes from the neurons. The blood signal is one step removed. Knowing how one turns into the other, and how many seconds it takes, matters for anyone who reads fMRI as brain activity.

**And there is a serious case against it.** Heartbeat, breathing and head movement reach both recordings. A model could look successful by following the body and not the brain. So the aim is not to show that prediction works. It is to find out whether anything is left when those shortcuts are removed.

# 2. Hypothesis

> The fMRI signal follows the EEG signal with a delay of several seconds, and with a different response: slower, wider, dipping below its start afterwards, and not the same in every person or region.

This gives two questions:

1. When both are recorded from the same resting brain at the same moment, **how do the two signals differ, and how many seconds lie between them?**
2. **Can the fMRI signal be predicted from the EEG**, in people and datasets the model has never seen?

What would count as support was written down before the results were seen:

| Claim | Supported if | Not supported if |
|---|---|---|
| A delay | the response peaks seconds after the EEG change in two or more datasets | the peak sits at zero, or moves around between datasets |
| A different response | it is wider than the EEG change, dips below the start, and its peak varies between people | it is a delayed copy of the EEG |
| Prediction | frozen weights beat chance in a new dataset after body signals are removed | the score vanishes after cleaning, or recordings made apart score as high |

# 3. Results in brief

**Background.** EEG and fMRI record the same brain at different speeds. Whether one can be predicted from the other at rest is unsettled. **Methods.** A model with 240 weights was fitted on simultaneous EEG and fMRI from 22 resting people, frozen, and tested unchanged on 28 new people, 23 of whom had every signal needed for cleaning. Head movement, fluid and heartbeat were removed from both signals, and chance was measured 1,000 times by sliding the recordings apart. People whose EEG and fMRI were recorded on separate occasions served as the control. **Results.** With eyes closed, the whole-brain fMRI signal peaked **8 seconds** after an EEG change in both datasets, against 5 seconds in the textbook response. The frozen model beat chance on new people after cleaning, but weakly: **r = 0.13** (p = 0.001), about 2% of the variance. The link was gone with eyes open and about zero for recordings made apart. **Conclusion.** The delay is supported. Prediction is above chance but small, spread over the whole brain, and not a general EEG to fMRI converter.

| Question | Answer | Key number |
|---|---|---|
| Is there a delay? | **Yes** | 8.0 s in both eyes-closed datasets |
| Is the response different? | **Yes, as a description** | back to zero at about 14.5 s, then a dip of nearly half the rise |
| Can fMRI be predicted from EEG? | **Weakly, eyes closed only** | r = 0.13 on new people after cleaning |
| Is it specific to one region? | **No** | posterior cingulate falls to r = -0.01 |
| Which rhythms carry it? | **Alpha and beta, 8 to 22 Hz** | fMRI lowest 8 to 10.5 s after they rise |
| Does the control stay at zero? | **Yes for the model; see [4.4](#44-results) for one control that first failed** | r = 0.01, recorded apart |

# 4. The study in full

## 4.1 Background

**EEG.** The scalp voltage comes from current across the membranes of very many neurons acting together ([Buzsáki et al., 2012](https://doi.org/10.1038/nrn3241)). The best known rhythm, alpha (8 to 12 cycles per second), was described by Berger ([Berger, 1929](https://doi.org/10.1007/BF01797193)) and confirmed by Adrian and Matthews ([Adrian & Matthews, 1934](https://doi.org/10.1093/brain/57.4.355)). It appears when a person is awake with eyes closed.

**fMRI.** The signal depends on blood oxygen, a contrast named BOLD by Ogawa and colleagues ([Ogawa et al., 1990](https://doi.org/10.1073/pnas.87.24.9868)). The first human study measured a rise-time constant of 4.4 seconds ([Kwong et al., 1992](https://doi.org/10.1073/pnas.89.12.5675)). Recordings made inside the cortex and in the scanner at once found that the blood signal follows local field potentials more closely than spiking ([Logothetis et al., 2001](https://doi.org/10.1038/35084005)).

**Both at once.** The scanner's switching fields and each heartbeat put artefacts on the EEG that must be removed first ([Allen et al., 1998](https://doi.org/10.1006/nimg.1998.0361)) ([Allen et al., 2000](https://doi.org/10.1006/nimg.2000.0599)). After that, fMRI was mapped against the alpha rhythm ([Goldman et al., 2002](https://doi.org/10.1097/01.wnr.0000047685.08940.d0)). The sign and size of the link turned out to depend on the rhythm, the region and the person ([Laufs et al., 2003](https://doi.org/10.1016/S1053-8119%2803%2900286-6)) ([Mantini et al., 2007](https://doi.org/10.1073/pnas.0700668104)) ([Gonçalves et al., 2006](https://doi.org/10.1016/j.neuroimage.2005.09.062)).

**The delay.** Published values differ. In resting monkeys the blood signal follows gamma activity by 6 to 8 seconds ([Schölvinck et al., 2010](https://doi.org/10.1073/pnas.0913110107)). In resting people, alpha and deoxygenated haemoglobin line up best at about 8 seconds ([Moosmann et al., 2003](https://doi.org/10.1016/S1053-8119%2803%2900344-6)). The response also varies more between people than within one person ([Aguirre et al., 1998](https://doi.org/10.1006/nimg.1998.0369)).

**Prediction.** Meir-Hasson and colleagues predicted activity in a deep region from a single electrode, the "EEG fingerprint" ([Meir-Hasson et al., 2014](https://doi.org/10.1016/j.neuroimage.2013.11.004)). That is the method used here. NeuroBOLT later used a deep network for the same task ([Li et al., 2024](https://arxiv.org/abs/2410.05341)). This study adds a small model whose every weight can be read, tested on people it has never seen, with a control that should fail.

[![Studies that point to a delay](slides/1-introduction/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/14/0)

*Figure 1. Why a delay is expected. Click any figure to open it live.*

## 4.2 Data

All data are open. Nothing was recorded for this study.

| Dataset | People | One recording | Recorded | Used for |
|---|---|---|---|---|
| **NeuroBOLT** ([Li et al., 2024](https://arxiv.org/abs/2410.05341)) | 22 (29 scans) | 1,207.5 s, image every 2.1 s, eyes closed | together | fitting the model |
| **gradCPT** ([Cha et al., 2026](https://doi.org/10.1038/s41597-026-06616-6)) | 28 | 380 s, image every 2.0 s; eyes closed, eyes open, checkerboard | together | testing the frozen model |
| **NatView** ([Telesford et al., 2023](https://doi.org/10.1038/s41597-023-02458-8)) | 22 (40 rest recordings) | 604.8 s, image every 2.1 s, eyes open | together | timing |
| **Gallego-Rudolf** ([Gallego-Rudolf et al., 2022](https://doi.org/10.3389/fnins.2022.951321)) | 14 used | 10 min, image every 2.0 s, eyes closed | together | a second test |
| **PsiConnect** ([Novelli et al., 2026](https://doi.org/10.1038/s41597-026-07312-1)) | 28 and 62 used | EEG 300 s | **on separate occasions** | the control that should score zero |

## 4.3 Methods

**Step 1. EEG to band power.** EEG at one electrode, Pz (back of the top of the head), is cut into 1 second windows every half second. The power in ten bands from 1 to 45 Hz is measured, logged, clipped and standardised within the recording.

**Step 2. fMRI to four signals.** Whole-brain signal (the main test), posterior cingulate, visual cortex (calcarine) and auditory cortex (Heschl's gyrus). Each is detrended and low-passed at 0.15 Hz.

**Step 3. The model.** Each fMRI image is predicted from the 12 seconds of EEG before it:

$$\hat{y}(t) = \sum_{b=1}^{10} \sum_{k=0}^{23} w_{b,k} x_b(t - 0.5k)$$

Here $\hat{y}(t)$ is the predicted fMRI at time $t$ in seconds, $x_b$ is the standardised power in band $b$, $k$ counts half-second delays, and $w_{b,k}$ is one weight. That is 10 bands times 24 delays, 240 weights, fitted by ridge regression ([Hoerl & Kennard, 1970](https://doi.org/10.1080/00401706.1970.10488634)) on NeuroBOLT and then frozen.

[![Five steps, 240 weights](slides/1-introduction/21.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/20/0)

*Figure 2. The method. In the live slide, a 12 second window moves along the EEG and writes one predicted value per image.*

**Step 4. Cleaning.** Head movement (6 values and their rates of change), white matter and fluid signals, and heartbeat are fitted out of **both** the prediction and the fMRI.

**Step 5. Chance.** The fMRI is slid against the EEG by at least 60 seconds, 1,000 times, and scored again. A score counts only if it beats those.

**Step 6. The control.** The same model is run on people whose EEG and fMRI were recorded apart. No moment-to-moment link can exist there.

**Step 7. Timing, two ways.** The first keeps the textbook curve and moves only its peak, from 2 to 12 seconds, for each person. The second assumes no shape: the fMRI is regressed on the EEG at every delay from 0 to 30 seconds.

## 4.4 Results

Scores are the mean correlation, r, across people.

**The model works on people it has never seen.**

| Target | NeuroBOLT, person left out | gradCPT, frozen model | Recorded together | Recorded apart |
|---|---:|---:|---:|---:|
| Whole brain | 0.359 | 0.223 | 0.218 | 0.006 |
| Posterior cingulate | 0.218 | 0.073 | 0.073 | 0.007 |
| Visual cortex | 0.340 | 0.196 | 0.167 | 0.020 |
| Auditory cortex | 0.382 | 0.276 | 0.295 | 0.011 |

The last two columns use the same 12 to 300 second stretch in gradCPT and PsiConnect, so they differ slightly from the second.

[![Recorded together it tracks, recorded apart it does not](slides/2-methods-and-results/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/14/0)

*Figure 3. The link exists only when both signals come from the same moments.*

**Part of it is the body, not the brain.**

| Dataset | Target | As recorded | Cleaned | p after cleaning |
|---|---|---:|---:|---:|
| NeuroBOLT, eyes closed (22) | whole brain | 0.36 | **0.33** | 0.001 |
| gradCPT, eyes closed (23) | whole brain | 0.22 | **0.13** | 0.001 |
| gradCPT, eyes closed (23) | posterior cingulate | 0.09 | -0.01 | 0.67 |
| gradCPT, eyes open (24) | whole brain | 0.07 | 0.00 | 0.61 |
| gradCPT, checkerboard (25) | whole brain | 0.14 | 0.05 | 0.009 |

[![What survives cleaning](slides/2-methods-and-results/16.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/15/0)

*Figure 4. The whole-brain link survives cleaning with eyes closed. The posterior cingulate does not.*

**The fMRI peaks 8 seconds later.**

| Dataset | Starts | Half way up | Peak | Half way down | Back to zero | Dip |
|---|---:|---:|---:|---:|---:|---:|
| Textbook curve (SPM) | | about 3 s | 5 s | about 8 s | about 12 s | small |
| NeuroBOLT, eyes closed | 2.8 s | 4.2 s | **8.0 s** | 10.9 s | 14.7 s | 49% of the rise |
| gradCPT, eyes closed | 3.5 s | 5.1 s | **8.0 s** | 11.5 s | 14.5 s | 45% |
| gradCPT, eyes open | no clear response | | | | | |
| NatView, eyes open | 6.0 s | 7.3 s | 10.0 s | 14.1 s | 15.7 s | 43% (r = 0.03: weak) |

[![The response with no shape assumed](slides/2-methods-and-results/21.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/20/0)

*Figure 5. Rise, peak and fall after an EEG change, with no shape assumed.*

**Alpha and beta carry the timing.** When power from 8 to 22 Hz rises, the whole-brain fMRI signal falls, most strongly 8.4 to 10.5 seconds later. The mean correlation is -0.264, negative in 21 of 22 people. A second dataset, Gallego-Rudolf, gives -0.113, negative in 13 of 14.

[![Band by delay map](slides/4-timing-and-bands/22.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/21/0)

*Figure 6. Each square is one rhythm at one delay, averaged over 29 scans.*

**Tests that failed or needed care.**

- **Default mode network.** A larger model trained on NeuroBOLT was applied unchanged to Gallego-Rudolf. It reached r = 0.151. The pass mark set in advance was 0.50, so **this test failed**.
- **The timing control failed at first.** For the alpha and beta measure, people recorded apart should give zero. By the rule set in advance they did not: r = +0.035, p = 0.048. The cause was traced to effects at the start of every recording. After dropping the first 30 seconds and filtering slow drift, the control gives -0.001 (p = 0.89) and NeuroBOLT keeps -0.274. That repair was chosen after seeing the failure, so it needs a fresh test.
- **One planned test was never run:** the frozen model, cleaned and chance-checked, on NatView.

## 4.5 Discussion

**Against the criteria set in advance:** the delay is supported, the different response is supported as a description, and prediction is supported only weakly and only with eyes closed.

**Eight seconds fits other work at rest.** It sits with the studies that measured spontaneous rhythms ([Moosmann et al., 2003](https://doi.org/10.1016/S1053-8119%2803%2900344-6)) ([Schölvinck et al., 2010](https://doi.org/10.1073/pnas.0913110107)), and not with the 5 second textbook peak. Those studies measured different quantities, so this is agreement in range and not proof of a shared cause.

**The extra delay may not be slow blood.** During the checkerboard, visual cortex is half way up 5.5 seconds after the start, against 5.3 for the textbook curve, though it falls later, 7.1 against 5.1 seconds after the stop. So the blood response rises at an ordinary speed there. One reading is that the EEG registers a slow change of state first, such as drifting alertness. That is an interpretation. It was not tested.

**A small model is enough.** Ten band weights passed through a textbook blood curve score 0.22 on cleaned gradCPT, against 0.13 for the 240-weight model. As recorded, the order is reversed (0.17 against 0.22), and none of the differences was reliable across people, so the fair statement is that the simple model does as well.

**What this means for the original question.** With one electrode at rest, EEG says something real about fMRI, but far too little to replace it.

## 4.6 Limits

- One electrode mixes many brain sources.
- One fMRI image every 2 seconds: no time here is good to better than about a second.
- The eyes-open drop is confounded, because the model was fitted on eyes-closed EEG.
- Peaks picked from each person's own data describe people. They do not test anything.
- Eyes-closed rest drifts toward sleep, and alertness was not measured.
- The timing of the first Gallego-Rudolf image is an assumption, explained in `GALLEGO_PREPARE.txt`.

### Where each study is

Two studies are branches of this repository; two have their own.

| Study | What it covers |
|---|---|
| [eeg-fmri-replication](https://github.com/mfala22ss/eeg-fmri-replication) | the fingerprint method repeated on NeuroBOLT |
| [eeg-fmri-retest](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-retest) (branch) | the frozen model on new people, and the recorded-apart control |
| [eeg-fmri-cleaning-and-timing](https://github.com/mfala22ss/EEG-To-FMRI/tree/eeg-fmri-cleaning-and-timing) (branch) | what survives cleaning, and how late the fMRI follows |
| [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing) | the alpha and beta timing result in one script |

# 5. The slides, explained

Every slide, with its explanation underneath. **Click a slide to open the live presentation at that point.** Open a list below to read it here.

<details>
<summary><b>Presentation 1: Introduction</b>, 28 slides: where EEG and fMRI come from, why a delay is expected, and the planned method</summary>

[Open it live](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html)


#### 1. Can EEG predict fMRI?

[![Slide 1: Can EEG predict fMRI?](slides/1-introduction/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/0/0)

This presentation introduces the research question. The brain can be recorded in two very different ways at the same time: EEG, which measures its electrical activity, and fMRI, which measures changes in blood oxygen. The aim is to find out how those two signals differ, how many seconds lie between them, and whether the slow one can be predicted from the fast one. It covers six things: where each method came from, how each is recorded, how both are recorded at once, the research question, the studies that point to a delay and a different response, and the data and method. The two traces on the left are a drawing to show fast against slow. They are not data.

#### 2. What the abbreviations mean

[![Slide 2: What the abbreviations mean](slides/1-introduction/02.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/1/0)

Before the history, the words. EEG is electroencephalography: electrical, brain, writing. MRI is magnetic resonance imaging, and fMRI is the functional version, a series of images over time. BOLD stands for blood oxygenation level dependent, the contrast that fMRI measures. HRF is the haemodynamic response function, the curve the blood signal follows after a burst of activity. TR is the repetition time, the gap between one image and the next, which is about two seconds in these data. Hertz means cycles per second. Pz is the name of one electrode: P for parietal, z for the midline. An ROI is a region of interest, a part of the brain averaged into one time course.

#### 3. Part 1: EEG

[![Slide 3: Part 1: EEG](slides/1-introduction/03.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/2/0)

Part one is EEG, the older of the two methods.

#### 4. EEG: a century and a half of brain electricity

[![Slide 4: EEG: a century and a half of brain electricity](slides/1-introduction/04.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/3/0)

In 1875 Richard Caton reported electrical currents from the brains of animals. In 1929 Hans Berger published the first paper on the human electroencephalogram. In 1934 Adrian and Matthews reported the same rhythm from the occipital lobes, at the back of the head, and called it the Berger rhythm. That rhythm, at 8 to 12 cycles per second and present when a person is awake with eyes closed, is what we now call alpha. The rest of the line is about making the method standard and shared: agreed electrode positions that extend the 10-20 layout to dense caps in 2001, open software such as EEGLAB in 2004, and by 2012 a settled account of where scalp fields come from. One caution for questions: The 1875 date comes from a short historical note by Haas whose full text could not be opened, so check it before quoting it.

#### 5. Voltage at the scalp, read as rhythms

[![Slide 5: Voltage at the scalp, read as rhythms](slides/1-introduction/05.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/4/0)

EEG measures voltage between electrodes on the scalp. The voltages are tiny, millionths of a volt, and they are sampled hundreds to thousands of times every second. The head on the left is a schematic of the standard layout seen from above. The trace is a drawing, not a recording. What produces that voltage is current flowing across the membranes of very many neurons that are active together. The largest share comes from synapses, the inputs to neurons, with smaller contributions from other membrane currents. So EEG is a direct electrical measure, but of a large population at once. EEG is usually read as rhythms: how strong each frequency band is from second to second. From slow to fast the bands are called delta, theta, alpha, beta and gamma. The limits shown are a common convention and differ between laboratories; this analysis uses ten narrower bands from 1 to 45 hertz. The analysis reads one electrode, Pz, the one that is pulsing.

#### 6. Part 2: fMRI

[![Slide 6: Part 2: fMRI](slides/1-introduction/06.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/5/0)

Part two is fMRI, which measures blood, not electricity.

#### 7. fMRI: groundwork, then ten years that made it

[![Slide 7: fMRI: groundwork, then ten years that made it](slides/1-introduction/07.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/6/0)

fMRI rests on a hundred years of groundwork. In 1890 Roy and Sherrington argued that the brain regulates its own blood supply. In 1936 Pauling and Coryell showed that the magnetic properties of haemoglobin depend on whether it carries oxygen. In 1973 Lauterbur made the first images from magnetic resonance, and in 1977 Mansfield described a way to form images fast. In 1982 Thulborn and colleagues showed that the oxygenation of blood changes its magnetic resonance signal. Every piece of fMRI was now on the table. Then it happened quickly. In 1990 Ogawa showed in rodents that image contrast follows blood oxygen, and named it BOLD. In 1991 Belliveau mapped human visual cortex with MRI. In 1992 three groups published BOLD signals in humans within months of each other. In 1995 Biswal found that the resting brain fluctuates in step across related regions. In 1996 Boynton showed the response can be treated as a linear system, which is the assumption this method leans on. In 1998 Buxton's balloon model explained the dip after the response. And in 2001 Logothetis recorded inside the cortex and in the scanner at once, and found the blood signal follows local field potentials more closely than spiking.

#### 8. Oxygen in the blood, one image at a time

[![Slide 8: Oxygen in the blood, one image at a time](slides/1-introduction/08.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/7/0)

fMRI takes one image of the whole brain every repetition time, about every two seconds, using a strong magnet and radio pulses. The open circles on the right mark where images land in time when one is taken every 2.1 seconds. That is all the scanner sees of whatever curve is underneath. The signal comes from oxygen. Blood that has given up its oxygen is magnetic and dims the signal around it. When a region becomes active it receives more oxygenated blood than it uses, so the signal rises. The change is small: about 2 percent in visual cortex in the first human study, and 5 to 20 percent at the higher field of 4 tesla. And it is slow. This is the textbook response to a brief burst of activity, the one built into the SPM software. It peaks at 5 seconds and then dips below where it started before returning. Notice how few circles sit on the rise. Timing read from fMRI is good to about a second at best.

#### 9. Fast and blurred, slow and sharp

[![Slide 9: Fast and blurred, slow and sharp](slides/1-introduction/09.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/8/0)

Side by side. EEG measures voltage from currents in many neurons; fMRI measures the oxygen level of nearby blood. EEG works in thousandths of a second; fMRI gives an image every two seconds and its response takes ten seconds or more. EEG sees the scalp and is ambiguous about where the sources are; fMRI sees the whole brain, deep structures included, at millimetre scale. EEG is the neurons' own activity; fMRI is one step removed, through blood flow. And EEG is portable and common, where fMRI is costly and needs a person lying still in a magnet. Each has what the other lacks. That is why they are recorded together, and why it is worth asking how one maps onto the other.

#### 10. Part 3: both at once

[![Slide 10: Part 3: both at once](slides/1-introduction/10.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/9/0)

Part three: recording both at the same time.

#### 11. From a cap in the scanner to prediction

[![Slide 11: From a cap in the scanner to prediction](slides/1-introduction/11.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/10/0)

In 1993 Ives and colleagues recorded an EEG while the patient was being scanned, which as far as they knew had not been done before. The recording was badly contaminated. Allen and colleagues solved the two main problems: in 1998 the artefact from the heartbeat, and in 2000 the much larger artefact from the imaging itself, which allowed continuous recording. Then came the science. In 2002 Goldman mapped where the fMRI signal changes with the alpha rhythm. In 2003 Laufs and Moosmann related rhythms to resting networks and to blood oxygenation. In 2007 de Munck measured the timing of the response to alpha with no shape assumed, and Mantini showed each resting network has its own mix of rhythms. In 2010 Schölvinck showed, in monkeys, that the whole-brain fMRI signal at rest is tied to neural activity, with the blood signal lagging by 6 to 8 seconds. In 2014 Meir-Hasson turned the direction around: predict the fMRI signal of a deep region from one EEG electrode. That is the method this analysis builds on. The last three points are open datasets that make this analysis possible without new recordings: NatView in 2023, NeuroBOLT in 2024, and gradCPT and PsiConnect in 2026.

#### 12. Recording electricity inside a magnet

[![Slide 12: Recording electricity inside a magnet](slides/1-introduction/12.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/11/0)

The difficulty is that the scanner works by switching magnetic fields, and switching fields induce voltages in the EEG leads that are far larger than the EEG itself. On top of that, every heartbeat adds its own pulse artefact, linked to the pulsing of blood while the person lies in the magnetic field. The top trace is a drawing of what that looks like. The fix relies on one fact: both artefacts repeat. The imaging artefact is the same for every image, and the pulse artefact is similar for every beat. So an average of the artefact is built and subtracted, image by image and beat by beat. What is left is the EEG. And the scanner writes a marker into the EEG file each time it takes an image. Those markers put the two recordings on one clock, which matters for the question: A delay of seconds can only be measured if it is known to a fraction of a second which EEG moment belongs to which image.

#### 13. Part 4: the question

[![Slide 13: Part 4: the question](slides/1-introduction/13.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/12/0)

Part four: the question, and what is expected.

#### 14. A delay, and a different response

[![Slide 14: A delay, and a different response](slides/1-introduction/14.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/13/0)

There are two questions. First: how does the fMRI signal differ from the EEG signal when both are recorded from the same resting brain at the same moment? Second: can the fMRI signal be predicted from the EEG signal? The picture shows the idea. A burst of rhythm in the EEG at time zero, and the blood signal that follows it. The hypothesis is that the fMRI signal follows the EEG signal with a delay of several seconds. How many seconds is the first thing to measure in the data. And that the response is different in kind, not a slower copy: slower, wider, dipping below the start afterwards, and not the same in every person. If that is right, any attempt to predict fMRI from EEG has to carry that delay and that shape inside it.

#### 15. Blood answers seconds later

[![Slide 15: Blood answers seconds later](slides/1-introduction/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/14/0)

Why expect a delay? Because every study that has timed the blood signal found one. In the first human BOLD paper, Kwong measured a rise-time constant of 4.4 seconds, give or take 2.2. The textbook curve used in SPM peaks at 5 seconds. In resting monkeys, Schölvinck found the blood signal 6 to 8 seconds behind gamma-band activity. And Moosmann, in humans at rest, found the alpha rhythm and deoxygenated haemoglobin best aligned at a shift of about 8 seconds. Note that the two resting-state values sit later than the textbook 5. Two further points. Aguirre described the response as delayed and dispersed, and found its shape varied between people more than within one person. And de Munck, assuming no shape at all, found the response to alpha peaked a few seconds earlier in the thalamus than in the cortex. So the delay is unlikely to be a single number. It can differ by person and by region.

#### 16. Measuring the gap between the two signals

[![Slide 16: Measuring the gap between the two signals](slides/1-introduction/16.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/15/0)

How have others compared the timing of the two signals? The commonest approach passes EEG power through the textbook blood curve. That finds where the link is, but it assumes the timing instead of measuring it; Feige and colleagues, for example, assumed a curve peaking at about 6 seconds. The second slides one signal past the other and reads off the best lag: Moosmann found about 8 seconds for alpha against deoxygenated haemoglobin, Shmuel and Leopold a peak near 6 seconds in monkeys, and Schölvinck 6 to 8 seconds for gamma but close to zero for slower rhythms. The third lets the data draw the whole response with no shape assumed, as de Munck did, finding the thalamus a few seconds ahead of the cortex. Three more. Several curves, or a window of time around each event: Feige found thalamic correlations at about 2.5 seconds, and Lee and colleagues, looking from 9 seconds before to 9 seconds after epileptic spikes, found some responses even before the spike. Trial by trial, when there are events with a clear onset: Mullinger showed that alpha power after a stimulus goes with the size of the undershoot. And person by person: Gonçalves found that in seven people the sign of the link differed between people and even between states in one person. This analysis uses the textbook curve with a movable peak, the response drawn with no shape assumed, and a comparison person by person.

#### 17. Not a slower copy of the EEG

[![Slide 17: Not a slower copy of the EEG](slides/1-introduction/17.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/16/0)

Why expect a different response and not just a late one? Goldman found that more alpha power went with lower signal in occipital, temporal, frontal and cingulate cortex, but higher signal in thalamus and insula. So the sign depends on the region. Laufs found alpha tied to lower signal in frontal and parietal cortex, while beta power at 17 to 23 hertz went with higher signal in a different set of regions. And Mantini found six resting networks, each with its own combination of the five rhythms. Scheeringa found opposite signs at once: during a task the signal rose with gamma power and fell with alpha and beta power, independently. Handwerker found that the shape of the response varied more between people than between regions. And Logothetis showed that the blood signal follows local field potentials better than spiking, with a response that differed by animal and by site. Together: the mapping depends on rhythm, region and person. That is why one rhythm and one fixed curve are not expected to be enough.

#### 18. Two attempts, and the case against

[![Slide 18: Two attempts, and the case against](slides/1-introduction/18.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/17/0)

Has prediction been tried? Yes. Meir-Hasson and colleagues built what they called an EEG fingerprint: a ridge regression on the time and frequency content of a single electrode that predicted activity in the amygdala better than the usual theta to alpha ratio. More recently NeuroBOLT trained a deep network to produce resting fMRI signals from EEG. Its authors name the obstacles themselves: the path from neural activity to blood flow is complex, and scalp EEG is ambiguous about where its sources are. There is a serious case against all of this, and it should be stated at full strength. The fMRI signal is not only neural. Heartbeat, breathing and head movement move it too, and heartbeat and movement also leave traces in the EEG. A predictor could score well by riding on those shared body signals, with no brain activity involved at all. So every test here removes those signals from both sides first, and includes a control that should score zero. What this work adds is a small model whose every weight can be read, tested on people and on datasets it has never seen.

#### 19. Part 5: data and method

[![Slide 19: Part 5: data and method](slides/1-introduction/19.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/18/0)

Part five: the data in hand and the method that will be used.

#### 20. Three recorded together, one recorded apart

[![Slide 20: Three recorded together, one recorded apart](slides/1-introduction/20.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/19/0)

Four open datasets are used. NeuroBOLT: 22 people, 29 scans, eyes closed, recorded together. The model is fitted there. gradCPT: 28 people, with eyes-closed rest, eyes-open rest and a flickering checkerboard, recorded together. The frozen model is tested there. NatView: 22 people and 40 rest recordings, a second test and a second source of timing. And PsiConnect: 62 people in the published description, whose EEG and fMRI were recorded on separate occasions. No true moment-to-moment link can exist there, so it is the control: the model should score zero. This is how long one recording runs in each dataset, drawn to one scale. NeuroBOLT: 575 images at 2.1 seconds, which is 1,207.5 seconds, just over 20 minutes. NatView: 288 images, 604.8 seconds. gradCPT: 190 images at 2.0 seconds, 380 seconds. The upper band is the EEG, which is continuous. The lower ticks are the fMRI images. Laying those two over each other, second by second, is the whole analysis.

#### 21. Five steps, 240 weights

[![Slide 21: Five steps, 240 weights](slides/1-introduction/21.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/20/0)

The method has five steps. One: take the EEG at a single electrode, Pz, after each dataset's own artefact removal. Two: measure the power in ten frequency bands from 1 to 45 hertz, in one-second windows moved every half second, take the logarithm, and standardise within the recording. Three: for each fMRI image, collect the band power over the 12 seconds before it. That is 24 half-second steps of 10 bands, 240 numbers. Four: a ridge regression gives each of those numbers one weight. The prediction is simply the weighted sum, as in the line below. The weights are fitted on one dataset and then frozen. Five: compare the prediction with the measured fMRI signal. The whole-brain signal is the primary target, followed by posterior cingulate, visual and auditory cortex. The animation shows the idea: a 12-second window slides along the EEG band power and writes one predicted value at its right edge for every image. It is a drawing of the method, not data.

#### 22. Four guards against a false positive

[![Slide 22: Four guards against a false positive](slides/1-introduction/22.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/21/0)

A correlation between two slow signals is easy to get by accident, so the method has four guards. One: the model is always tested on people it did not learn from. Weights fitted on NeuroBOLT are applied unchanged to gradCPT and NatView, and inside NeuroBOLT each person is predicted by a model fitted on everyone else. Two: head movement, white matter and cerebrospinal fluid signals, and heartbeat are fitted out of both the prediction and the fMRI before scoring. Three: chance is measured, not assumed. The fMRI is slid against the EEG by at least 60 seconds, a thousand times, and a score only counts if it beats those shifted scores. Four: a control that should fail, the same model on EEG and fMRI recorded on separate occasions. If it scores there too, the method is fooling itself. And one rule over all four: each analysis is written down before its result is seen and is not adjusted afterwards.

#### 23. Two ways to time the blood signal

[![Slide 23: Two ways to time the blood signal](slides/1-introduction/23.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/22/0)

The delay itself is measured with two approaches. The first assumes the shape of the textbook curve and moves only its peak, from 2 to 12 seconds, asking for each person which peak lines their EEG up best with their own fMRI. The second assumes no shape. The fMRI signal is regressed on the EEG index at every delay from 0 to 30 seconds, and the weights themselves trace the response: when it starts to rise, when it peaks, when it has fallen to half, when it returns to zero, and how far it dips. The stems on the right are empty on purpose. Those are the numbers to be measured.

#### 24. Decided in advance

[![Slide 24: Decided in advance](slides/1-introduction/24.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/23/0)

Finally, what would count. A delay is supported if the measured response peaks seconds after the EEG change in two or more datasets, and not if the peak sits at zero or moves around between datasets. A different response is supported if it is wider than the EEG change, dips below the start, and its best peak varies between people. Prediction is supported if frozen weights beat chance in a dataset they have never seen, after the body signals are removed, and not if the score vanishes after cleaning or the recorded-apart control scores as high. A weak link is still a finding, and so is none. The second presentation reports what was run and what it showed.

#### 25. Glossary

[![Slide 25: Glossary](slides/1-introduction/25.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/24/0)

This slide is for reference during questions.

#### 26. References, page 1

[![Slide 26: References, page 1](slides/1-introduction/26.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/25/0)

Every source on these two slides was checked against its DOI on Crossref on 2 October 2026. The NeuroBOLT preprint was checked against arXiv.

#### 27. References, page 2

[![Slide 27: References, page 2](slides/1-introduction/27.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/26/0)

The second half of the list.

#### 28. Thank you

[![Slide 28: Thank you](slides/1-introduction/28.webp)](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html#/27/0)

Thank you. The next presentation covers the methods in full and the results so far.

</details>

<details>
<summary><b>Presentation 2: Methods and results</b>, 31 slides: every dataset and test, with the numbers</summary>

[Open it live](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html)


#### 1. EEG to fMRI: what was run, and what it showed

[![Slide 1: EEG to fMRI: what was run, and what it showed](slides/2-methods-and-results/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/0/0)

This is the second presentation. The first introduced the question; this one reports everything that has been run so far and what each analysis produced, as the work stood on 2 October 2026. This presentation goes through the data and programs, the method step by step, the results on whether EEG tracks fMRI, the results on the delay in seconds, what holds against the criteria set in advance, and the references.

#### 2. The question and the rules

[![Slide 2: The question and the rules](slides/2-methods-and-results/02.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/1/0)

The question again: does the fMRI signal follow the EEG signal with a delay of several seconds and a different response, and can it be predicted from the EEG in people and datasets the model has never seen? Four rules governed every test. One primary test: the whole-brain signal after all cleaning, in each dataset. Designs were fixed before results were seen. Chance was measured by sliding the data apart in time. And no single-person score, and no best-of-several-shifts score, is reported as evidence.

#### 3. Part 1: data and programs

[![Slide 3: Part 1: data and programs](slides/2-methods-and-results/03.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/2/0)

Part one: where the data came from, and what the analysis ran on.

#### 4. Four open databases

[![Slide 4: Four open databases](slides/2-methods-and-results/04.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/3/0)

Four open databases. NeuroBOLT, from Hugging Face: 22 people and 29 scans of 1,207.5 seconds with eyes closed. Its fMRI arrives with head motion already removed, and it provides no motion values and no white matter signal, which limits how far it can be cleaned. gradCPT, from OpenNeuro: 28 people with three runs of 380 seconds each, eyes closed, eyes open and a flickering checkerboard. Here the motion, white matter, fluid and heartbeat signals were built from the raw files. NatView: 22 people and 40 rest recordings of 604.8 seconds; its regions arrive already cleaned and its EEG has stretches cut out, which matters later. PsiConnect: EEG and fMRI on separate occasions, so it serves as the control that should score zero. Three more datasets recorded together at rest are open but not yet used. The largest, with 33 people at rest and asleep, is raw only and 312.9 gigabytes, which did not fit on the available disk.

#### 5. MATLAB and SPM

[![Slide 5: MATLAB and SPM](slides/2-methods-and-results/05.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/4/0)

The slide names MATLAB, release R2026a, and SPM, version 25. SPM prepared the fMRI where needed, supplies the textbook blood response curve, and fitted the spectral DCMs. **The slide's wording is too broad:** the published scripts that fit, test and time the EEG models are written in Python. MATLAB is needed only for the `.m` files.

#### 6. What was run, in order

[![Slide 6: What was run, in order](slides/2-methods-and-results/06.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/5/0)

The code has seven stages, each a small script. Download the data. Prepare each recording into band power at Pz and region signals on one clock. Build the body signals. Fit the model and freeze it. Test it: apply the frozen model, clean, and run the chance check. Time the response. And report. Every run writes a report in plain words beside its table of numbers and one figure, so each result can be read without the code.

#### 7. Part 2: the method

[![Slide 7: Part 2: the method](slides/2-methods-and-results/07.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/6/0)

Part two: the method, step by step.

#### 8. Band power at one electrode

[![Slide 8: Band power at one electrode](slides/2-methods-and-results/08.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/7/0)

Step one turns the EEG into ten numbers every half second. One electrode, Pz. Windows one second long with a Hann taper, moved every half second. Power averaged in ten bands from 1 to 45 hertz; the bands are the ones on screen. Then the logarithm, clipping of extreme values, and standardising within each recording. This follows the EEG fingerprint method of Meir-Hasson and colleagues.

#### 9. 240 weights per target

[![Slide 9: 240 weights per target](slides/2-methods-and-results/09.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/8/0)

Step two is the model. The estimate at each fMRI image is a weighted sum of band power over the preceding 12 seconds: 24 half-second delays times 10 bands, 240 weights. The weights are fitted by ridge regression on NeuroBOLT, with the penalty strength chosen inside the training data only. There are four targets: the whole-brain signal, which is primary, and posterior cingulate, calcarine and Heschl's gyrus. Each fMRI target is detrended and low-passed at 0.15 hertz. The fitted weights are saved once and never refitted on test data. These are the fitted weights for the whole-brain signal, measured, not a drawing. Each column is a delay before the image, each row a band. Warm colours mean more power goes with a higher signal, cool colours with a lower one. This is a weighting pattern, not a blood curve: its sign and scale are not individually meaningful.

#### 10. Body signals removed from both sides

[![Slide 10: Body signals removed from both sides](slides/2-methods-and-results/10.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/9/0)

Step three is cleaning. Three groups of body signals. Head motion: six movement values and their rates of change. White matter and cerebrospinal fluid: their mean signals, which carry no neural activity of interest. And heartbeat: position in the cardiac cycle and heart rate at four delays. Each body signal is filtered exactly like the fMRI targets, and then fitted out of both the EEG estimate and the measured fMRI. That makes the score a partial correlation: what the two share once the body signals are gone. Heartbeat is used only when the beat detection is plausible; people without every step are left out and named in the report.

#### 11. Slide the fMRI away and score again

[![Slide 11: Slide the fMRI away and score again](slides/2-methods-and-results/11.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/10/0)

Step four is the chance check. Two slow signals correlate by accident, so a raw correlation means little. The measured fMRI is slid round against the estimate by at least 60 seconds and scored again, a thousand times. On screen is the real series from one gradCPT person: the estimate stays still, the measured signal slides, and each shift drops a dot. The orange line is the unshifted score. This shows the procedure only. One person is never evidence; the test is on the group mean.

#### 12. NatView: rebuilding the clock

[![Slide 12: NatView: rebuilding the clock](slides/2-methods-and-results/12.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/11/0)

Step five applies to NatView only, and it took the most work. The authors cut bad stretches out of the cleaned EEG. The lengths recorded for those cuts are wrong by up to 1.7 seconds, so adding them up puts the fMRI in the wrong place. For a study of delays, that is fatal. The fix uses two trains of markers that run through every file: one every 2.1 seconds and one every 1.0 second. They coincide once every 21 seconds, like a vernier scale. A piece of EEG is trusted only if it fits both trains within 0.03 seconds. That places 32 of 40 recordings on the fMRI clock, with a marker error of 0.020 seconds at the median and 0.030 at worst. Twenty-five recordings from 18 people have at least 120 usable images. The chart shows each recording: the thick bar is the fMRI run, the thin line is the EEG that could be placed.

#### 13. Part 3: does EEG track fMRI?

[![Slide 13: Part 3: does EEG track fMRI?](slides/2-methods-and-results/13.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/12/0)

Part three: the results on tracking.

#### 14. Seven first experiments

[![Slide 14: Seven first experiments](slides/2-methods-and-results/14.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/13/0)

The first seven experiments, in the order they were run. The first, a comparison of connectivity models, was left unfinished. The next two used PsiConnect, where EEG and fMRI were recorded apart, and found nothing. That is what pushed the work to simultaneous data. On NeuroBOLT the fingerprint tracked the fMRI within each scan, and for posterior cingulate it beat two simpler baselines. One shared model then carried over to people left out, and the frozen model carried over to a second dataset, gradCPT, at about 0.22 for the whole-brain signal. Finally the same model scored 0.22 on recordings made together and 0.01 on recordings made apart. All seven were scored as recorded, before cleaning.

#### 15. Together it tracks. Apart it does not.

[![Slide 15: Together it tracks. Apart it does not.](slides/2-methods-and-results/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/14/0)

The same frozen model and the same scoring, on 28 people recorded together. Whole-brain 0.22, auditory cortex 0.30, visual cortex 0.17, posterior cingulate 0.07. And on 28 people whose EEG and fMRI were recorded on separate occasions: all close to zero. If the score came from slow signals merely resembling each other, it would show up here too. It does not. The one exception is posterior cingulate, where the difference between together and apart is not reliable.

#### 16. What survives cleaning

[![Slide 16: What survives cleaning](slides/2-methods-and-results/16.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/15/0)

Now the body signals are removed from both sides. Eyes closed, NeuroBOLT: the whole-brain score moves from 0.36 to 0.33. gradCPT: from 0.22 to 0.13, still clearly above chance. So the primary test passes in both. But in gradCPT, posterior cingulate falls to zero. The link is brain-wide, not a signature of the default mode network. With eyes open the whole-brain link is gone after cleaning. That needs caution: the model was fitted on eyes-closed EEG, so the drop may reflect a change of input and not a loss of coupling. During the checkerboard the visual score holds at 0.15, but that is a shared cause: the flicker drives both the EEG band and the visual cortex.

#### 17. How much model does it take?

[![Slide 17: How much model does it take?](slides/2-methods-and-results/17.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/16/0)

How much model is needed? Five models, from hand-set weights on five bands with a textbook blood curve, up to the trained model with 240 free weights. As recorded, the large model leads: 0.225 on gradCPT against 0.16 to 0.18. After cleaning the order changes. Ten fitted band weights passed through a textbook curve score 0.22, while the 240-weight model falls to 0.13 on all 28, or from 0.23 to 0.15 on the 23 people with every cleaning step. The differences between models are not reliable, so the fair statement is that the simple model does as well. The fitted weights say: more slow and very fast power goes with a higher whole-brain signal, more alpha and beta with a lower one.

#### 18. One recording, second by second

[![Slide 18: One recording, second by second](slides/2-methods-and-results/18.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/17/0)

This is what it looks like for one person: the measured whole-brain signal in orange and the estimate from the EEG in cyan. This is an above-average person, chosen so the result is visible. The group mean is 0.22 and people range from slightly negative to 0.54. It is shown with a warning. During this work one prediction scored up to 0.30 against other people's fMRI, and 0.46 when the best of 31 shifts was picked. A single trace settles nothing.

#### 19. Part 4: the delay, in seconds

[![Slide 19: Part 4: the delay, in seconds](slides/2-methods-and-results/19.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/18/0)

Part four: timing.

#### 20. Most people peak later than 5 seconds

[![Slide 20: Most people peak later than 5 seconds](slides/2-methods-and-results/20.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/19/0)

The first way to time the response: keep the textbook curve but move its peak, and ask which peak fits each person best. Each dot is one person with a clear response. In gradCPT the typical best peak is 8.0 seconds; in NeuroBOLT 7.2. Almost everyone sits to the right of the textbook 5 seconds. Read with care: each peak is picked from that person's own data, so this describes people; it does not test anything. Only 11 of 28 and 14 of 22 people show a clear response at all, and with eyes open only 3 of 28.

#### 21. Rise and fall after an EEG change

[![Slide 21: Rise and fall after an EEG change](slides/2-methods-and-results/21.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/20/0)

The second way assumes no shape. One weight is fitted for each delay from 0 to 30 seconds. The top row is the textbook curve for comparison. NeuroBOLT: the rise starts at 2.8 seconds, peaks at 8.0, has fallen to half by 10.9, is back to zero at 14.7, and then dips to 49 percent of the rise. gradCPT eyes closed: starts at 3.5, peaks at 8.0, half by 11.5, zero at 14.5, dip 45 percent. Eyes open: no clear response, so no times. Two independent eyes-closed datasets agree on a peak at 8 seconds, three seconds later than the textbook, followed by a dip almost half the size of the rise. NatView peaks at 10 seconds, but EEG and fMRI barely track there, r of 0.03, so that row counts as weak.

#### 22. The 8 seconds among published lags

[![Slide 22: The 8 seconds among published lags](slides/2-methods-and-results/22.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/21/0)

How does this delay compare with what others found? On one axis: thalamic correlations at about 2.5 seconds in Feige's study, the 4.4-second rise-time constant of the first human BOLD signals, the textbook peak at 5 seconds, a peak near 6 seconds in monkey visual cortex, 6 to 8 seconds for gamma activity against the whole-brain signal in resting monkeys, and about 8 seconds for alpha against deoxygenated haemoglobin in resting humans. The values measured here are 8 seconds in NeuroBOLT and in gradCPT, and 10 seconds in NatView, shown faded because the tracking there is near zero. The 8 seconds found here sits with the studies that measured spontaneous rhythms at rest, not with the 5-second textbook peak. That is one reading, and a limited one: the quantities are different, so this is agreement in range, not proof of a shared mechanism.

#### 23. Two checks that do not use the EEG

[![Slide 23: Two checks that do not use the EEG](slides/2-methods-and-results/23.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/22/0)

Is the extra delay in the blood vessels? Two checks without the EEG. On the left, the blood response stored in fitted resting-state models, fMRI alone: the typical peak is 4.5 to 5.4 seconds in every group. On the right, the checkerboard: visual cortex is half way up 5.5 seconds after the start, against 5.3 for the textbook curve, and half way down 7.1 seconds after the stop, against 5.1. One reading, and it is an interpretation: the blood response itself looks ordinary. So the 8-second delay after an EEG change may not be slow blood flow. It may be a slow change of state, such as drifting alertness, which the EEG index registers first. One caution on the left panel: those models start from a textbook-like curve and are allowed to move only a little, so their agreement with 5 seconds is partly built in.

#### 24. Part 5: what holds

[![Slide 24: Part 5: what holds](slides/2-methods-and-results/24.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/23/0)

Part five: what holds, and how firmly.

#### 25. What the estimator is, proved

[![Slide 25: What the estimator is, proved](slides/2-methods-and-results/25.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/24/0)

One separate check concerns the algebra, not the brain. The estimator was written as a mathematical object and its properties were proved by a machine-checked proof: inputs add, inputs scale, a delay in means the same delay out, only the last 12 seconds matter, the future never matters, and if the weights factor into a band profile and a time curve, the estimate is exactly one EEG index passed through one curve. The proof report records 21 of 21 declarations proved. What this settles is that the method is what it is said to be. What it cannot settle is whether any set of weights predicts any brain.

#### 26. What holds, and how firmly

[![Slide 26: What holds, and how firmly](slides/2-methods-and-results/26.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/25/0)

Against the criteria set in advance. A delay: supported. The response peaks 8 seconds after the EEG change in both eyes-closed datasets. A different response: supported as a description. It is wider than the textbook curve, returns to zero only at about 14.5 seconds, dips by nearly half the rise, and its best peak varies from 4.5 to 11 seconds between people. Prediction: weak and narrow. Frozen weights do beat chance on a dataset they never saw after cleaning, but at an r of 0.13, about 2 percent of the variance; it is not specific to a region, it is gone with eyes open, and it is near zero on NatView. The control passed: recorded apart, everything scores about zero. In one sentence: at rest with eyes closed, a brain-wide part of the fMRI signal follows the EEG at Pz by about 8 seconds; the link is real, small, and not a general EEG to fMRI converter.

#### 27. What this does not show

[![Slide 27: What this does not show](slides/2-methods-and-results/27.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/26/0)

The limits. One electrode and one index: a late peak can be a slow change of state and not slow blood flow. One image every two seconds: nothing here is timed to better than about a second. The eyes-open drop is confounded. Per-person peaks describe; they do not test. And the people differ between runs, so run-to-run differences are not paired. Still open. The strongest next test is the one that could fail: the frozen model, cleaned and chance-checked, on NatView. That script is written and has not been run. Beyond that: the sleep dataset, other electrodes, and a design with short spaced events, which these data do not contain.

#### 28. References: methods and literature

[![Slide 28: References: methods and literature](slides/2-methods-and-results/28.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/27/0)

Every source was checked against its DOI on Crossref on 2 October 2026.

#### 29. Data and software

[![Slide 29: Data and software](slides/2-methods-and-results/29.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/28/0)

The datasets, each with its published description, and the software: SPM 25 and MATLAB.

#### 30. Glossary

[![Slide 30: Glossary](slides/2-methods-and-results/30.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/29/0)

This slide is for reference during questions.

#### 31. Thank you

[![Slide 31: Thank you](slides/2-methods-and-results/31.webp)](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html#/30/0)

Thank you.

</details>

<details>
<summary><b>Presentation 3: From EEG to band power</b>, 18 slides: the method slowly, on one real recording</summary>

[Open it live](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html)


#### 1. From EEG voltage to the fMRI clock

[![Slide 1: From EEG voltage to the fMRI clock](slides/3-eeg-to-band-power/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/0/0)

This presentation slows the method right down. It follows one recording from the file as it arrives to the point where it can be compared with the fMRI, in five steps, and then lists exactly what was learned from the NeuroBOLT dataset and how. The trace on the left is real: three seconds of voltage at electrode Pz from one gradCPT participant, eyes closed.

#### 2. A table of voltages

[![Slide 2: A table of voltages](slides/3-eeg-to-band-power/02.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/1/0)

The EEG file is a big table. Each row is one electrode and each column is one moment in time. In this recording there are 64 rows, 63 scalp electrodes and one heart channel, and the amplifier stored 5,000 voltages per second for 395.6 seconds: almost two million numbers per row. The voltages are in microvolts, millionths of a volt. Only one row is kept: the one labelled Pz, which here is row 19 of 64. The file also contains markers. Every time the scanner started an fMRI image it wrote 'TR' into the EEG file: 190 times, exactly 2 seconds apart, the first at 13.2 seconds. Those markers are what later put the EEG and the fMRI on one clock.

#### 3. 1-second pieces, every half second

[![Slide 3: 1-second pieces, every half second](slides/3-eeg-to-band-power/03.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/2/0)

The long line of voltages is cut into pieces one second long. A new piece starts every half second, so the pieces overlap by half and every moment sits in two pieces. Each piece holds 5,000 voltages. Over 395.6 seconds that gives about 790 pieces. One second is long enough to tell rhythms one cycle per second apart, and short enough to follow changes. A piece every half second gives four EEG values for every two-second fMRI image.

#### 4. Split each second into its rhythms

[![Slide 4: Split each second into its rhythms](slides/3-eeg-to-band-power/04.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/3/0)

A one-second piece of EEG is a mix of rhythms, the way a chord is a mix of notes. The Fourier transform splits the chord into its notes. For every rate from 1 to 45 cycles per second it says how much of that rhythm the piece contains. On the right is what it gives for this real piece: 45 bars. The alpha range, 8 to 12 hertz, is highlighted. Before the transform, each piece is faded smoothly to zero at its edges with a Hann taper, and its average is removed. Without the taper, the sharp cut at the ends of the piece would smear power into neighbouring rhythms. In one line: the strength at each rhythm is the squared size of the sum, over the piece, of taper times voltage times a wave at that rhythm. Each piece of 5,000 voltages becomes 45 numbers. This is the only place in the whole method where the Fourier transform is used; the fast algorithm that computes it is due to Cooley and Tukey.

#### 5. Neighbouring rhythms added into ten bands

[![Slide 5: Neighbouring rhythms added into ten bands](slides/3-eeg-to-band-power/05.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/4/0)

Forty-five numbers per half second is more detail than the slow fMRI can use, so neighbouring rhythms are added together into ten bands. The edges, from 1 to 2 hertz up to 29 to 45 hertz, are the same for every person and every dataset. Where they come from is explained on slide 11. Then three tidying steps. The logarithm, because rhythm strength spans a thousandfold and a doubling should count the same at any level. A cap at four robust standard deviations, so one leftover artefact cannot dominate. And rescaling within the recording to an average of zero and a spread of one, so different people, caps and amplifiers can be compared.

#### 6. Rows of ten numbers

[![Slide 6: Rows of ten numbers](slides/3-eeg-to-band-power/06.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/5/0)

This is the result of steps two to four for this person: one column every half second, ten rows for the ten bands. Warm means that band is stronger than usual for this person at that moment, cool means weaker. About two million voltages have become about eight thousand numbers, and every later step works with this table.

#### 7. Fast rows, slow images, one clock

[![Slide 7: Fast rows, slow images, one clock](slides/3-eeg-to-band-power/07.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/6/0)

Now the two recordings meet. Above, an EEG row every half second. Below, an fMRI image every two seconds. The images are placed using this person's real TR markers, so both sit on the EEG's own clock. Each image is stamped at its middle: the marker plus one second. The four EEG rows inside that image's two seconds are the EEG at the same moment. The box shows the EEG eight seconds earlier: the average of the rows inside a window one image long. For every image, the EEG index is read 0, 2, 4 and so on up to 30 seconds earlier: sixteen numbers per image. Across the whole recording, the fMRI is regressed on those sixteen at once. The look-back that matches best is the delay.

#### 8. The best look-back is the delay

[![Slide 8: The best look-back is the delay](slides/3-eeg-to-band-power/08.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/7/0)

This is what comes out after averaging everyone in each dataset. Each row reads left to right: when the whole-brain fMRI starts to rise after an EEG change, when it is half way up, its peak, when it has fallen to half, when it is back to zero, and how far it dips afterwards. Both eyes-closed datasets peak at 8 seconds, three seconds after the textbook curve. Eyes open shows no clear response, and NatView's row rests on very weak tracking.

#### 9. Learned from NeuroBOLT

[![Slide 9: Learned from NeuroBOLT](slides/3-eeg-to-band-power/09.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/8/0)

Part two: what was learned from NeuroBOLT, and how.

#### 10. One dataset to learn from, others to test on

[![Slide 10: One dataset to learn from, others to test on](slides/3-eeg-to-band-power/10.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/9/0)

NeuroBOLT is 22 people and 29 scans of eyes-closed rest with EEG and fMRI recorded together, each scan 1,207.5 seconds long. It was published with a deep-network study that synthesises fMRI from EEG. Here it is used to fix every setting once, before any other dataset is looked at. Five things were learned from it: where to cut the bands, the recipe for the fMRI targets, the 240-weight fingerprint, the ten weights used for timing, and the first evidence. Learning on one dataset and testing on others matters because a number fitted and tested on the same data flatters itself.

#### 11. Ten bands of equal area

[![Slide 11: Ten bands of equal area](slides/3-eeg-to-band-power/11.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/10/0)

First, the band edges. For each scan the log power at Pz is averaged over time, and the 29 scans are averaged. The area between this curve and its lowest point is cut into ten equal slices; each slice is one band. That gives 1 to 2, 3 to 5, 6 to 7, 8 to 9, 10 to 12, 13 to 14, 15 to 18, 19 to 22, 23 to 28 and 29 to 45 hertz. Bands come out narrow where the spectrum is rich and wide where it is flat. This equal-area rule is the one used in the EEG fingerprint method of Meir-Hasson and colleagues.

#### 12. The fMRI target recipe

[![Slide 12: The fMRI target recipe](slides/3-eeg-to-band-power/12.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/11/0)

Second, the targets. NeuroBOLT's region signals were cut with the DiFuMo atlas: 64 soft, overlapping regions learned from a large collection of fMRI data. Four targets are used: the whole-brain signal, which is primary, then posterior cingulate, visual cortex and auditory cortex. NeuroBOLT's whole-brain signal is the average of every voxel inside a brain mask with the six head-motion values regressed out. gradCPT and NatView are extracted the same way, with the same atlas, motion regressed out and a low-pass below 0.15 hertz. If the targets were made differently in each dataset, a difference in results could be a difference in recipe rather than in brains.

#### 13. The 240-weight fingerprint

[![Slide 13: The 240-weight fingerprint](slides/3-eeg-to-band-power/13.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/12/0)

Third, the full fingerprint: one weight for each of 10 bands at each of 24 half-second steps, the 12 seconds before an image, 240 weights in all. It was fitted by ridge regression, with the penalty chosen inside the training data only, then frozen. Within a scan it predicts held-out time at 0.44 for the whole brain. On people it has not seen, 0.36. Frozen and moved to gradCPT, 0.22. It is not used to measure the delay. With 240 free weights it can bend itself to fit any delay, so the timing uses the simpler index on the next slide.

#### 14. Ten weights make one EEG index

[![Slide 14: Ten weights make one EEG index](slides/3-eeg-to-band-power/14.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/13/0)

Fourth, the ten weights used for timing. Each band's series is passed through the textbook blood curve, which peaks at 5 seconds. Least squares then finds the ten weights that best turn those smeared bands into the whole-brain fMRI, over all 22 people. A NeuroBOLT person is always timed with weights fitted without them, and the other datasets use the weights from all 22 unchanged. The index is then the plain weighted sum of the bands every half second, with no smearing, and the delay is measured from it. More power at 3 to 5 hertz and at 29 to 45 hertz goes with a higher whole-brain signal later; more at 15 to 22 hertz with a lower one. Because the curve used to fit them peaks at 5 seconds, if anything it pulls the measured delay toward 5 seconds, not toward 8.

#### 15. What NeuroBOLT showed on its own

[![Slide 15: What NeuroBOLT showed on its own](slides/3-eeg-to-band-power/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/14/0)

Fifth, the first evidence. In NeuroBOLT the whole-brain fMRI starts to rise 2.8 seconds after an EEG change, is half way up at 4.2, peaks at 8.0, is half way down at 10.9 and back to zero at 14.7. The simple index tracks the fMRI at 0.22 on average, positive in 19 of 22 people. Per person, the best peak is typically 7.2 seconds. What NeuroBOLT could not give: it ships no head-motion values and no white matter signal, so cleaning inside it is partial. And it is one laboratory with eyes closed only, which is why every setting learned here is tested unchanged elsewhere.

#### 16. Voltage in, delay out

[![Slide 16: Voltage in, delay out](slides/3-eeg-to-band-power/16.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/15/0)

The whole path in one line. Voltages at Pz, cut into one-second pieces, each split by the Fourier transform into rhythm strengths, added into ten bands, weighted into one index with NeuroBOLT's ten weights, and read back from each fMRI image at delays of 0 to 30 seconds. Averaged over people, the weights rise to a peak eight seconds after the EEG changes.

#### 17. Sources

[![Slide 17: Sources](slides/3-eeg-to-band-power/17.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/16/0)

Every source here was checked against its DOI on Crossref; the NeuroBOLT preprint against arXiv.

#### 18. Thank you

[![Slide 18: Thank you](slides/3-eeg-to-band-power/18.webp)](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html#/17/0)

Thank you.

</details>

<details>
<summary><b>Presentation 4: Timing and bands</b>, 33 slides: which rhythms, how many seconds later, and does it hold in a second dataset</summary>

[Open it live](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html)


#### 1. Which EEG rhythms go with the blood signal, and when

[![Slide 1: Which EEG rhythms go with the blood signal, and when](slides/4-timing-and-bands/01.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/0/0)

This presentation answers one question in detail: when the EEG and the fMRI are recorded from a resting brain at the same time, which EEG rhythms go with the blood signal, in which direction, and how many seconds later. It works through the data, the arithmetic of matching the two clocks, the timing result, a test on a second dataset, and what the literature agrees on and what gets in the way.

#### 2. Three resting datasets

[![Slide 2: Three resting datasets](slides/4-timing-and-bands/02.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/1/0)

Three datasets are used. NeuroBOLT, 22 people and 29 scans with eyes closed, is where every setting was learned and where the timing is measured. Gallego-Rudolf, recorded the same way on a different scanner and cap, is the untouched test: 14 of its people had usable timing and fMRI. PsiConnect recorded EEG and fMRI on separate occasions, so it serves as the control with no shared clock. The fMRI is reduced to 64 brain regions per image, and the targets are the default mode network, the whole brain, and the default mode network with the brain-wide part removed. The EEG is one electrode, Pz.

#### 3. NeuroBOLT, step by step

[![Slide 3: NeuroBOLT, step by step](slides/4-timing-and-bands/03.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/2/0)

Before the arithmetic, one dataset from beginning to end: how NeuroBOLT was recorded and cleaned, what its files hold, how the electrode Pz is found, what the raw numbers look like, every transformation with the code that ran it, and how anyone can run it again.

#### 4. One resting brain, two machines, one clock

[![Slide 4: One resting brain, two machines, one clock](slides/4-timing-and-bands/04.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/3/0)

NeuroBOLT recorded 24 healthy volunteers resting with their eyes closed; after the authors dropped scans with large artefacts, 29 scans from 22 people remain. The fMRI is a 3 tesla scanner taking one image every 2.1 seconds, 575 images in 20 minutes. The EEG is a 32-channel cap made for the scanner, placed by the 10-20 system, referenced to FCz, sampled 5,000 times a second. Crucially, the EEG amplifier ran on the scanner's clock, and the scanner wrote a marker into the EEG at every image: that marker is how the two signals are lined up later. Six channels record the eyes, muscles and heart, leaving 26 on the scalp.

#### 5. Cleaned before it was published

[![Slide 5: Cleaned before it was published](slides/4-timing-and-bands/05.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/4/0)

The files arrive already cleaned. For the EEG, the scanner's switching magnets induce large voltages at every slice; these were removed by average artefact subtraction locked to the image markers. The heartbeat moves the head slightly in the field and adds a pulse-locked wave; that was reduced in the BrainVision Analyzer software, following the authors' earlier sleep and alertness studies. The EEG was then reduced to 250 samples per second. The fMRI was corrected for slice timing and motion, denoised with multi-echo ICA, aligned to the MNI template, detrended and smoothed, and summarised as 64 DiFuMo regions plus two whole-brain signals. This work adds no further cleaning.

#### 6. Three files per scan

[![Slide 6: Three files per scan](slides/4-timing-and-bands/06.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/5/0)

Each scan comes as three files. The .set file is a header: channel names, the sampling rate of 250 per second, the number of samples, 301,875, and the markers. The .fdt file holds the samples themselves, in microvolts. The .pkl file holds the fMRI as a table of 575 images by 66 columns. The 575 markers named R149 are 525 samples, exactly 2.1 seconds, apart, and the first is at sample zero, so the EEG file starts at image 1. The code reads the header, maps the samples into an array of channels by time, takes the labels and converts each marker to seconds.

#### 7. What Pz is, and how it is found

[![Slide 7: What Pz is, and how it is found](slides/4-timing-and-bands/07.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/6/0)

Pz is named by the 10-20 system: P for parietal, z for the midline, on top of the head toward the back. In the file it is found by its name, not by its position: in NeuroBOLT it happens to be row 20 of 32. The approach comes from the EEG Finger-Print papers, which predicted amygdala activity from the time and frequency content of a single electrode, with delays and ridge regression. Their common model in 2016 used Pz, ten equal-area bands and 12 seconds of history, and those are the settings adopted here. In that paper P3 did slightly better and the other posterior electrodes about as well. For the default mode network Pz also fits: it sits over the parietal default mode regions, and eyes-closed alpha is strongest at the back of the head.

#### 8. Three seconds of Pz, as recorded

[![Slide 8: Three seconds of Pz, as recorded](slides/4-timing-and-bands/08.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/7/0)

These are the real values: three seconds of Pz from 100 seconds into the first scan. The first values are around minus 28 to minus 34 microvolts, one every 4 milliseconds; over the whole scan the spread is about 20 microvolts. The trace swings up and down about ten times a second, which is the alpha rhythm. Averaged over a 2.1 second fMRI image, those swings cancel to almost nothing, so the voltage itself cannot be compared with the blood signal. What changes slowly, at the speed of blood flow, is how strong each rhythm is, and that is what the next steps measure.

#### 9. One call, and why each setting

[![Slide 9: One call, and why each setting](slides/4-timing-and-bands/09.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/8/0)

One function call turns the voltage into the 45 numbers per window. Each choice has a reason. Windows of one second resolve whole hertz and hold about ten alpha cycles. A new window every half second gives four or five per fMRI image, 2,414 in this scan. The mean of each window is removed, because an offset is not a rhythm. Each window is faded at both ends, because a hard cut creates frequencies that are not there. Power is expressed per hertz. Only 1 to 45 hertz are kept: below is drift and sweat, above is mostly muscle and leftover scanner noise.

#### 10. Ten bands of equal area

[![Slide 10: Ten bands of equal area](slides/4-timing-and-bands/10.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/9/0)

The ten band edges are not the textbook names. They were derived from the data once: the log spectrum at Pz was averaged over all 29 scans, and 1 to 45 hertz was cut where the area under that curve reaches 10, 20, up to 90 percent. Because the spectrum is steep, this gives narrow bands where it carries most of its power, so alpha splits into 8 to 9 and 10 to 12 hertz, and one wide band from 29 to 45. The edges were fixed before any other dataset was used. Why ten: the number comes from the EEG Finger-Print common model, which gives no reason for it. So it was checked afterwards: predicting each left-out person's fMRI with 3, 5, 10, 15, 20 and 45 bands, five to ten do best and are nearly equal. Fewer bands merge rhythms that behave differently; more bands add weights faster than information, because neighbouring frequencies carry nearly the same signal.

#### 11. From 45 numbers to one row per image

[![Slide 11: From 45 numbers to one row per image](slides/4-timing-and-bands/11.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/10/0)

Two short steps finish the transformation. For each band, the power at its frequencies is added, logged and standardised over the scan: summed because neighbouring frequencies move together, logged because power is skewed, standardised so that zero means this person's usual level. Then each fMRI image collects the windows whose centre falls inside it and averages them. The result is 575 rows of ten numbers, on the same clock as the 575 fMRI images.

#### 12. Three fMRI targets

[![Slide 12: Three fMRI targets](slides/4-timing-and-bands/12.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/11/0)

Three fMRI signals are predicted. The default mode network is the mean of 11 regions, each standardised first. The whole brain is the whole-brain signal supplied with the dataset. And the default mode network with the whole-brain part regressed out asks what is specific to it, once the brain-wide swing, largely arousal, is taken away. One caveat: four of the eleven regions are not labelled default mode in the network labels that come with the atlas.

#### 13. Shift, correlate, average, count

[![Slide 13: Shift, correlate, average, count](slides/4-timing-and-bands/13.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/12/0)

Finally the timing. For each scan, target and band, the EEG at image j is correlated with the fMRI at image j plus d, for d from 0 to 10 images, that is up to 21 seconds. Shifting is needed because blood flow lags the neurons by seconds. The correlation says whether a stronger band goes with higher or lower fMRI that many seconds later. The 29 scans are averaged, and the number of scans sharing the sign of the average is counted, so a pattern carried by a few scans cannot pass for a rule.

#### 14. Four commands, five seconds

[![Slide 14: Four commands, five seconds](slides/4-timing-and-bands/14.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/13/0)

Anyone can repeat this. Make an environment of its own and install three packages, run the download script, which fetches 87 files, and run one script that does every step in this section. It prints that Pz is row 20, the 2,414 windows and the ten band edges, then the three tables, and writes them to a results folder. As a check, the whole brain at 10 to 12 hertz should read minus 0.198 at 8.4 seconds and minus 0.211 at 10.5. On 4 October 2026 it reproduced all 330 values of the original analysis exactly. Every step and reason is also printed in the guide NeuroBOLT timing, how to run.

#### 15. The arithmetic

[![Slide 15: The arithmetic](slides/4-timing-and-bands/15.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/14/0)

Part two is arithmetic: how a stream of voltages becomes numbers that can be lined up with fMRI images, with a formula for each step.

#### 16. How many windows, and where they sit

[![Slide 16: How many windows, and where they sit](slides/4-timing-and-bands/16.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/15/0)

The voltage is cut into windows one second long, and a new window starts every half second, so neighbours share half their data. The number of windows is the recording length minus one window, divided by the step, rounded down, plus one. Each window is labelled by its centre. For the NeuroBOLT scan of 1207.5 seconds this gives 2414 windows. The first 500 fMRI images cover 1050 seconds and contain 2099 window centres. The PsiConnect recording of almost 300 seconds gives 598. The plus one is the fence-post rule: the first window exists before any step is taken.

#### 17. 45 frequencies, then 10 bands

[![Slide 17: 45 frequencies, then 10 bands](slides/4-timing-and-bands/17.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/16/0)

Each window has its mean removed, is tapered with a Hann window, and is Fourier transformed. Squaring gives the power at each frequency. A one-second window resolves one hertz, so keeping 1 to 45 hertz gives 45 numbers. Neighbouring frequencies are summed into ten bands, logged and standardised over the recording. For reading tables, each band can also be expressed as its percentage share of all the power in that window. The ten band edges were fixed on NeuroBOLT before any test.

#### 18. Matching windows to images

[![Slide 18: Matching windows to images](slides/4-timing-and-bands/18.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/17/0)

The scanner writes a marker into the EEG at every image, which fixes the time of each image on the EEG clock. A window belongs to the image its centre falls in. On average an image holds TR over the hop windows: 4.2 in NeuroBOLT, so four, and five in 114 of 575 images. There are three delays. Two are timing noise: a window blurs half a second either side, and an image is collected slice by slice over its two seconds. The third is biology: blood flow follows neural activity by about five seconds, with an undershoot later. So an EEG value and the fMRI value in the same row are simultaneous. The blood response to that EEG appears two to three images further down.

#### 19. One fMRI image, five EEG windows

[![Slide 19: One fMRI image, five EEG windows](slides/4-timing-and-bands/19.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/18/0)

Here is real data. Image 11 of the NeuroBOLT person covers 21.0 to 23.1 seconds and holds five windows. In every window alpha, 8 to 12 hertz, takes most of the power. Over the whole recording, alpha takes about two thirds of the power for this NeuroBOLT person and about half for the PsiConnect person, whose alpha sits lower, at 8 to 9 hertz, and whose EEG is shown uncleaned.

#### 20. The timing

[![Slide 20: The timing](slides/4-timing-and-bands/20.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/19/0)

Part three asks the main question: which band goes with the fMRI, in which direction, and how many seconds later.

#### 21. Shift the fMRI, correlate, repeat

[![Slide 21: Shift the fMRI, correlate, repeat](slides/4-timing-and-bands/21.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/20/0)

For each band and each scan, band power in image j is correlated with the fMRI in image j plus d, for d from 0 to 10 images, that is 0 to 21 seconds. Averaged over the 29 scans, the correlation against the delay is that band's response curve. The canonical response used by SPM, shown on the right, peaks near five seconds and undershoots. The prediction models do not assume that shape: they learn one weight per band and delay, by ridge regression, and are always tested on people left out.

#### 22. When the fMRI follows each band

[![Slide 22: When the fMRI follows each band](slides/4-timing-and-bands/22.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/21/0)

Each square is one band at one delay, averaged over 29 scans. For the whole brain, alpha and beta squares turn blue from about 6 seconds and are deepest at 8 to 10 seconds: after these bands rise, the brain-wide signal falls. The slow bands are warm at 0 to 4 seconds. The raw default mode network looks like the whole brain, because it shares the brain-wide signal. Once that part is removed, alpha and beta turn warm, with a peak near 5 to 8 seconds: the default mode network rises with them, at the textbook delay. Outlined squares are those where at least 24 of the 29 scans agree in sign.

#### 23. Which hertz, which way, how late

[![Slide 23: Which hertz, which way, how late](slides/4-timing-and-bands/23.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/22/0)

In words: alpha and beta are the bands with a haemodynamic-shaped link. Brain-wide, the signal is lowest 8 to 10 seconds after they rise, in 26 or 27 of the 29 scans. In the default mode network with the brain-wide part removed, it is highest near 5 to 8 seconds, in 24 or 25 of 29. Delta and theta move with the fMRI within 0 to 4 seconds, which is too early for blood flow and more likely head movement, the eyes or breathing reaching both signals at once.

#### 24. Gallego-Rudolf: weak, and not DMN-specific

[![Slide 24: Gallego-Rudolf: weak, and not DMN-specific](slides/4-timing-and-bands/24.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/23/0)

The models trained only on NeuroBOLT were applied unchanged to Gallego-Rudolf. The main score, the default mode network, reached r 0.15 against a bar of 0.50 set in advance: about 2 percent of the variance, above chance in 11 of 14 people, but far short. The brain-wide link transfers weakly. The default-mode-specific link does not: it was plus 0.20 on NeuroBOLT and is about zero or slightly negative here. The image timing in this dataset had to be recovered from the artefact, the cap, reference and scanner differ, and the heartbeat removal used here is the template method that this dataset's own authors found to distort all bands. The first run also read fMRI images stored as whole numbers, which truncated them; that was found and the numbers shown are the corrected run.

#### 25. PsiConnect: same people, no shared clock

[![Slide 25: PsiConnect: same people, no shared clock](slides/4-timing-and-bands/25.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/24/0)

PsiConnect recorded the same people's EEG and fMRI on different occasions. The EEG for this person is 300 seconds at 500 samples per second, 598 windows; the fMRI is 504 images 0.91 seconds apart. Window five and image five are unrelated moments, so any moment-by-moment link must score zero there. That makes it the check that the method does not invent a link.

#### 26. What is agreed, and what is not

[![Slide 26: What is agreed, and what is not](slides/4-timing-and-bands/26.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/25/0)

The literature agrees on four things. Alpha power goes with lower BOLD over the back of the brain and the whole brain, several seconds later. In the default mode network the sign can flip. BOLD follows the shape of the spectrum, the balance of high to low frequencies, more than any one band. And much of the resting link is arousal: vigilance drifts, global signal swings and sympathetic vasoconstriction. What is contested is which network goes with which band; source-space EEG patterns match BOLD maps only weakly. The NeuroBOLT result reproduces the agreed findings; the default mode part did not carry over.

#### 27. What gets in the way

[![Slide 27: What gets in the way](slides/4-timing-and-bands/27.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/26/0)

Recording both at once brings problems. The gradients induce voltages far larger than the EEG, removed by averaging locked to the scanner markers. The heartbeat adds a beat-locked wave to every channel and distorts power in every band; all removal methods leave residuals. Head motion moves the electrodes through the field, and motion artefacts alone can predict plausible-looking BOLD maps. The electrodes also degrade the images near them. And eyes-closed rest drifts toward sleep within minutes. In this work NeuroBOLT arrives cleaned, Gallego-Rudolf was cleaned with template subtraction only, and PsiConnect is shown uncleaned.

#### 28. The eyes: artefact and information

[![Slide 28: The eyes: artefact and information](slides/4-timing-and-bands/28.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/27/0)

The eyes matter twice. As an artefact, the eye is an electrical dipole: blinks and movements put large slow voltages on the scalp, strongest at the front and in the same range as delta and theta. ICA is the usual way to separate them. As information, closing the eyes is the classic switch for alpha, and slow eye movements and long blinks mark drowsiness, which moves the global BOLD signal. Recording the eyes would let the early slow-wave link be tested as eye-driven and let the analysis be split into alert and drowsy stretches. That is planned, not done.

#### 29. What this does not show

[![Slide 29: What this does not show](slides/4-timing-and-bands/29.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/28/0)

The limits: one electrode, which mixes many sources; correlations band by band, while the bands move together; small effects, r of 0.1 to 0.2 at group level and noisy in single scans; recovered timing in Gallego-Rudolf; simple heartbeat cleaning and no eye or motion regression; eyes-closed rest that drifts toward drowsiness; and settings fitted on one dataset and tested on one more of 14 people.

#### 30. Alpha and beta, about 5 to 10 seconds later

[![Slide 30: Alpha and beta, about 5 to 10 seconds later](slides/4-timing-and-bands/30.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/29/0)

In conclusion: the haemodynamic response goes with alpha and beta, 8 to 22 hertz. Brain-wide, the BOLD signal falls 8 to 10 seconds after they rise, in nearly every scan, consistent with the alpha literature and with arousal. In the default mode network, with the brain-wide part removed, it rises with them near 5 to 8 seconds, the textbook delay, clear on NeuroBOLT but not reproduced on Gallego-Rudolf. The slow bands move with BOLD almost at once, too early to be blood flow. As prediction, this explains about 2 to 4 percent of the fMRI in people the model has never seen: real, haemodynamic in shape, but small, and mostly brain-wide.

#### 31. Sources, 1 of 2

[![Slide 31: Sources, 1 of 2](slides/4-timing-and-bands/31.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/30/0)

The sources, each checked by its DOI.

#### 32. Sources, 2 of 2

[![Slide 32: Sources, 2 of 2](slides/4-timing-and-bands/32.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/31/0)

The remaining sources.

#### 33. Thank you

[![Slide 33: Thank you](slides/4-timing-and-bands/33.webp)](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html#/32/0)

Thank you.

</details>

# 6. Every file, explained

Folder first, then each file: what is in it and how it works.

| Folder | What it holds |
|---|---|
| top folder | the website front page, the four presentations, their scripts and the written documents |
| [`Other designs/`](Other%20designs) | the same four presentations in two other looks |
| [`slides/`](slides) | a picture of every slide |
| [`analysis/`](analysis) | all the code and result tables, one folder per stage |
| [`deck/`](deck) | the source of the presentations and the website |
| [`protocol/`](protocol) | the source of the PDF documents |

## 6.1 Top folder

| File | What is in it |
|---|---|
| [`1 Introduction.html`](https://mfala22ss.github.io/EEG-To-FMRI/1%20Introduction.html) | Presentation 1: the history of both methods, the question, the studies behind it, the planned method |
| [`2 Methods and results.html`](https://mfala22ss.github.io/EEG-To-FMRI/2%20Methods%20and%20results.html) | Presentation 2: every dataset and test, with the numbers |
| [`3 From EEG to band power.html`](https://mfala22ss.github.io/EEG-To-FMRI/3%20From%20EEG%20to%20band%20power.html) | Presentation 3: the method slowly, on one real recording |
| [`4 Timing and bands.html`](https://mfala22ss.github.io/EEG-To-FMRI/4%20Timing%20and%20bands.html) | Presentation 4: which rhythms, how many seconds, and the second dataset |
| `1`, `2`, `3`, `4 ... - speaker script.pdf` | What is on screen at each click, what to say, and a glossary per slide |
| [`The experiment so far - a simple guide.pdf`](The%20experiment%20so%20far%20-%20a%20simple%20guide.pdf) | Every test in plain words. **Start here if you are new to this** |
| [`Timing protocol - step by step.pdf`](Timing%20protocol%20-%20step%20by%20step.pdf) | How to repeat the timing analysis, with the mathematics and the reason for each step |
| [`NeuroBOLT timing - how to run.pdf`](NeuroBOLT%20timing%20-%20how%20to%20run.pdf) | How to run the alpha and beta timing result from nothing |
| [`EEG to fMRI - why not yet and how.pdf`](EEG%20to%20fMRI%20-%20why%20not%20yet%20and%20how.pdf) | Why fMRI is not yet obtained from EEG, and a route to it |
| [`Literature synthesis - EEG to fMRI.pdf`](Literature%20synthesis%20-%20EEG%20to%20fMRI.pdf) | What the literature says, read against these results |
| [`Full review synthesis - simultaneous EEG-fMRI.pdf`](Full%20review%20synthesis%20-%20simultaneous%20EEG-fMRI.pdf) | 12,025 records, classified and summarised by theme |
| `index.html`, `index_files/`, `.nojekyll` | The website front page; its styles, fonts, motion library and small slide pictures; a marker that tells GitHub to serve the files as they are |
| `LICENSE`, `LICENSE-CC-BY-4.0.txt`, `THIRD-PARTY.md`, `CITATION.cff` | Licence for code, licence for documents, terms of material by others, and how to cite |

Each presentation is one self-contained HTML file. It also works with no internet: download it and double-click. Add `#/14/0` to the address to open slide 15, or `?all` to show every step of a slide at once.

## 6.2 `analysis/EFP-NeuroBOLT`: stage 1, fit the model

| File | What it does and how |
|---|---|
| `download.sh` | Fetches the 29 NeuroBOLT scans from Hugging Face. Skips finished files, so it can be restarted |
| `efp_prepare.py` | Reads each EEG file, measures band power over time per channel, reads the fMRI regions, and works out when each image was taken from the scanner markers. Writes one `.npz` per scan |
| `efp_model.py` | Fits one ridge model per scan and scores it on held-out time, beside two simpler models, control regions and time-shifted data |
| `efp_transfer.py` | Fits one shared model with each person left out in turn, then on everyone, and **saves the frozen model** |
| `efp_function.py` | Turns the frozen weights into a function of frequency and delay. Used by later scripts |
| `efp_printout.py` | For one scan, prints every fMRI image beside the EEG that goes with it |
| `efp_apply_psiconnect.py` | Runs the frozen model on one PsiConnect recording, to look at, not to score |
| `export_psiconnect_one_mat.py` | Saves one PsiConnect person as a MATLAB file |
| `EfpKernel.lean`, `LeanWebDownload.lean` | The model written as mathematics in Lean 4. **First version, not compiled**: see the note in [section 7](#7-replicate-it) |

<details>
<summary><b>Result tables from stage 1</b></summary>

| File in `results/` | One row is |
|---|---|
| `scans.csv` | one scan: sampling rate, length, scanner markers, and whether EEG and fMRI line up |
| `efp_scans.csv` | one scan: its own model's score for each target, beside its chance level |
| `efp_results.csv` | one test: mean r and p for the per-scan models |
| `efp_fingerprint.csv` | one band: average weight at each of 24 delays |
| `transfer_scans.csv` | one scan: score from the model that never saw that person |
| `transfer_results.csv` | one target: mean r and p for left-out people |

</details>

## 6.3 `analysis/EFP-gradCPT`: stage 2, test it on new people

| File | What it does and how |
|---|---|
| `gradcpt_download.sh` | Fetches the eyes-closed recordings of OpenNeuro `ds006040`, for everyone or one person |
| `gradcpt_inspect.py` | Opens one recording and prints its channels, sampling rate, markers and image timing |
| `gradcpt_prepare.py` | Puts gradCPT in the same form as NeuroBOLT: band power at Pz, image times, four fMRI signals |
| `gradcpt_test.py` | Applies the frozen model unchanged and scores it. Also refits on gradCPT to show the best that could be expected |
| `psiconnect_prepare.py` | Prepares 28 people whose EEG and fMRI were recorded apart |
| `together_vs_apart.py` | Lays prediction over measurement in both groups, scores them, and draws the comparison |

<details>
<summary><b>Result tables from stage 2</b></summary>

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

## 6.4 `analysis/EFP-Confounds`: stage 3, clean and time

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
<summary><b>Reports and result tables from stage 3</b></summary>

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

## 6.5 `analysis/neurobolt_timing`: the alpha and beta result in one place

| File | What it does and how |
|---|---|
| `neurobolt_timing.py` | Every step in one file, from raw EEG to the band by delay table. About 5 seconds once the data are on disk |
| `README.md` | What each step does and why, with the numbers to expect |
| `test_pipeline.py` | Eight tests with known answers, such as a pure 10 Hz wave and a planted 8.4 second delay |
| `verify_brainwide_dip.py` | Nine checks fixed in advance: chance by timing, chance by person, split halves, other electrodes |
| `confirm_dip_gallego.py` | The same measure, unchanged, on Gallego-Rudolf |
| `control_dip_psiconnect.py` | The same measure on people recorded apart |
| `band_count_check.py` | Whether 3, 5, 10, 15, 20 or 45 bands change the result. Done afterwards |
| `fourier_one_second.py` | Draws what the Fourier transform does to one second of real EEG |

<details>
<summary><b>Result files</b></summary>

| File in `results/` | What is in it |
|---|---|
| `TEST_PIPELINE.txt` | 8 of 8 tests passed |
| `VERIFY_BRAINWIDE_DIP.txt`, `verify_brainwide_dip.csv`, `.png`, `verify_brainwide_dip_per_person.csv` | 9 of 9 checks passed: the report, the curve, the figure and one value per person |
| `CONFIRM_DIP_GALLEGO.txt` | The second dataset |
| `CONTROL_DIP_PSICONNECT.txt` | The control that **failed** its rule |
| `CONTROL_DIP_PSICONNECT_HIGHPASS_POSTHOC.txt`, `CONTROL_DIP_PSICONNECT_DIAGNOSIS.txt` | The first repair, which also failed, and the cause that was found |
| `band_edges.json`, `lag_response.csv`, `pz_example.csv` | Band limits, the full table, and ten raw values to compare with yours |
| `fourier_one_second.png` | The Fourier figure |

</details>

## 6.6 `analysis/model`: the frozen model

| File | What is in it |
|---|---|
| `common_fingerprint.npz` | The weights: 4 targets by 240, with band limits, number of delays and step size |
| `bands.json` | The ten bands in Hz |
| `pipeline_cache.json` | The few real values presentation 3 draws, so it can be rebuilt without the datasets |

```python
import numpy as np
m = np.load("analysis/model/common_fingerprint.npz")
weights = m["weights"].reshape(4, 24, 10)   # targets, half-second delays, bands
```

## 6.7 `deck`: source of the presentations and the website

| File | What it does |
|---|---|
| `src/intro/`, `src/results/`, `src/pipeline/`, `src/timing/` | One folder per presentation, in order 1 to 4. `slides.jsx` sets the slide order, `main.jsx` starts it, `notes.json` holds the speaker notes and glossary, and the other `.jsx` files draw the slides |
| `src/shared/App.jsx` | The player: keys, clicks, slide links, notes drawer, transitions |
| `src/shared/brain.jsx`, `charts.jsx`, `signals.jsx`, `primitives.jsx` | Brain pictures, charts, EEG and fMRI traces, and small shared parts |
| `src/shared/brain/` | Brain slices and outlines made from the SPM template |
| `src/shared/data.json`, `pipeline.json`, `timing.json` | The measured numbers the slides draw. Written by the scripts below, not by hand |
| `src/shared/refs.json`, `cites.json` | The reference list and short citation labels |
| `src/shared/styles.css`, `fonts.css`, `fonts/`, `themes/` | Layout, typefaces, and the three designs: `console.css`, `recorder.css`, `atlas.css` |
| `scripts/export_data.py`, `export_pipeline.py`, `export_timing.py` | Copy measured numbers from `analysis/` into the slides |
| `scripts/build_refs.py`, `crossref.json` | Build the reference list from Crossref records |
| `scripts/check.mjs` | Stops the build if a citation is unknown or a banned character appears |
| `scripts/place.mjs` | Copies the built files to the top folder under readable names |
| `scripts/build_site.py` | Builds `index.html` from the slide titles and the measured band map |
| `script/build_script.py`, `header.tex`, `capture_thumbs.mjs`, `capture_steps.mjs`, `sheets.py` | Photograph the slides and build the speaker script PDFs |
| `intro.html`, `results.html`, `pipeline.html`, `timing.html` | Empty shells the build fills |
| `package.json`, `package-lock.json`, `vite.config.js` | Exact package versions and build settings |

| Design | Look | Between slides |
|---|---|---|
| Scanner console (top folder) | dark scanner screen, hot and cool colour maps | pages through real brain slices |
| Chart recorder | ruled chart paper, blue ink for EEG, red for fMRI | a new sheet feeds up while a pen writes |
| Anatomy plate | warm textbook page, teal and vermilion ink | the page turns to an engraved brain |

## 6.8 `protocol` and `slides`

| File | What is in it |
|---|---|
| `protocol/timing-protocol.typ` | Source of `Timing protocol - step by step.pdf` |
| `protocol/experiment-simple.typ` | Source of `The experiment so far - a simple guide.pdf` |
| `protocol/eeg-to-fmri-why.typ` | Source of `EEG to fMRI - why not yet and how.pdf` |
| `protocol/literature-synthesis.typ`, `protocol/full-review-synthesis.typ` | Sources of the two literature documents |
| `protocol/appendix_high.csv` | The most relevant papers by theme, with the finding and DOI |
| `slides/1-introduction/` to `slides/4-timing-and-bands/` | 110 pictures, numbered in slide order |

# 7. Replicate it

**The quickest route.** To repeat one result, start with [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing): 1.6 GB of data, one script, about 5 seconds to run, and the expected numbers are printed in its README.

## 7.1 What you need

| Item | Version used | For |
|---|---|---|
| Python | 3.13 | everything |
| numpy, scipy, pandas, matplotlib | 2.5.1, 1.18.0, 3.0.3, 3.11.0 | everything |
| nilearn, nibabel, h5py | 0.14.0, 5.4.2, 3.16.0 | reading fMRI |
| AWS command line | any | downloads. No account needed |
| MATLAB and SPM | R2026a and 25.01.02 | only the `.m` files, Gallego-Rudolf and preparing PsiConnect |
| Node.js, Google Chrome | 25 | only to rebuild the slides |
| pandoc and XeLaTeX | any | only to rebuild the speaker scripts |

```bash
git clone https://github.com/mfala22ss/EEG-To-FMRI.git
cd eeg-to-fmri
python3 -m venv .venv && source .venv/bin/activate
pip install numpy==2.5.1 scipy==1.18.0 pandas==3.0.3 matplotlib==3.11.0 nilearn==0.14.0 nibabel==5.4.2 h5py==3.16.0
```

**Set your data folder.** Paths are written as `/path/to/datasets`. Change them near the top of each script before running it.

## 7.2 Where the data come from

| Dataset | Source | Disk space |
|---|---|---|
| NeuroBOLT | Hugging Face `NeurdyLab/NeuroBOLT` | 1.6 GB |
| gradCPT | OpenNeuro `ds006040` | 46 GB for the three runs used |
| NatView | `s3://fcp-indi/data/Projects/NATVIEW_EEGFMRI/preproc_data` | 28 GB, rest and checkerboard only |
| PsiConnect | OpenNeuro `ds006110` | 94 GB |

## 7.3 Run the stages in order

Each script prints a summary in plain words and writes a report, a table and usually a figure to its `results/` folder.

**Stage 1. Fit the model.** You should get a whole-brain score of 0.359 for left-out people.

```bash
cd analysis/EFP-NeuroBOLT
bash download.sh                 # 29 scans, about 1.4 GB
python efp_prepare.py            # band power, region signals, image times
python efp_model.py              # one model per scan, with the chance check
python efp_transfer.py           # one shared model, each person left out; saves the frozen model
python efp_function.py           # print the weights by frequency and delay
```

**Stage 2. Test it on new people.** You should get 0.223 for the whole brain, then 0.218 together against 0.006 apart.

```bash
cd ../EFP-gradCPT
bash gradcpt_download.sh         # about 16 GB
python gradcpt_prepare.py
python gradcpt_test.py           # the frozen model, unchanged
python psiconnect_prepare.py
python together_vs_apart.py      # the control
```

**Stage 3. Clean and time.** You should get 0.13 after cleaning with eyes closed, and a peak at 8.0 seconds.

```bash
cd ../EFP-Confounds
bash get_data.sh sizes           # print download sizes first
bash get_data.sh gradcpt         # eyes-open and checkerboard runs
bash get_data.sh natview
python prepare_runs.py
python build_nuisance.py         # head movement, fluid, heartbeat
python track.py EC EO CB         # scores at each cleaning step
python converter_test.py
python bridge_test.py
python hrf_by_person.py
python checker_timing.py
python natview_prepare.py
python all_datasets_timing.py    # the timing table
```

**Stage 4. Alpha and beta timing.** You should get a mean of -0.264, negative in 21 of 22 people.

```bash
cd ../neurobolt_timing
python test_pipeline.py /path/to/neurobolt
python neurobolt_timing.py /path/to/neurobolt
python verify_brainwide_dip.py /path/to/neurobolt
```

## 7.4 Rebuild the slides and the website

```bash
cd deck
npm install               # exact versions are pinned
npm run build             # checks, then all four presentations in all three designs
cd ..
python deck/scripts/build_site.py
```

`npm run dev:intro` and `npm run dev:results` show a live preview while you edit.

## 7.5 Before you rely on it

- **The Lean files here are a first version that was never compiled.** Presentation 2 reports "21 of 21 declarations proved". That refers to a later file that is not in this repository, so it cannot be checked from here.
- **The 1875 date for Caton** rests on Haas (2003), whose full text could not be opened. Check it before quoting it.
- Some script headers still say UNTESTED because they were written before the run. The files in `results/` show which ones ran.

# 8. Licence and citation

**What you must do.** The MIT licence for the code requires you to keep the copyright notice, "Copyright (c) 2026 Meshaal Alenezi", in every copy or substantial part. CC BY 4.0 for the documents, figures and slides requires you to credit Meshaal Alenezi, link to the licence and say what you changed.

**What you are asked to do.** Cite this repository in any paper, thesis, talk, post or software that uses it or builds on its ideas, methods or findings. Copyright does not cover ideas, so this part is a request based on normal academic practice, not a condition of the licence.


**Free to use, but credit Meshaal Alenezi.**

- **Code: [MIT](LICENSE).** Every copy or substantial part must keep the copyright notice with that name.
- **Slides, documents and figures: [CC BY 4.0](LICENSE-CC-BY-4.0.txt).** Credit the author, link to the licence and say what you changed.
- **To cite:** Meshaal Alenezi (2026). EEG and fMRI at rest: can the electrical signal predict the blood signal? https://github.com/mfala22ss/EEG-To-FMRI. The "Cite this repository" button gives other formats, from [CITATION.cff](CITATION.cff).

Brain images, typefaces, bundled packages and tables derived from the datasets keep their own terms: see [THIRD-PARTY.md](THIRD-PARTY.md). Please also cite the original datasets.

# 9. References

Every source cited above and on the slides, in alphabetical order.

1. Abraham, Pedregosa, Eickenberg, Gervais, Mueller, Kossaifi, et al. (2014). Machine learning for neuroimaging with scikit-learn. Frontiers in Neuroinformatics 8. https://doi.org/10.3389/fninf.2014.00014
2. Abreu, Leal, Figueiredo (2018). EEG-Informed fMRI: A Review of Data Analysis Methods. Frontiers in Human Neuroscience 12, 29. https://doi.org/10.3389/fnhum.2018.00029
3. Adrian, Matthews (1934). The Berger rhythm: potential changes from the occipital lobes in man. Brain 57, 355-385. https://doi.org/10.1093/brain/57.4.355
4. Aguirre, Zarahn, D'Esposito (1998). The Variability of Human, BOLD Hemodynamic Responses. NeuroImage 8, 360-369. https://doi.org/10.1006/nimg.1998.0369
5. Allen, Polizzi, Krakow, Fish, Lemieux (1998). Identification of EEG Events in the MR Scanner: The Problem of Pulse Artifact and a Method for Its Subtraction. NeuroImage 8, 229-239. https://doi.org/10.1006/nimg.1998.0361
6. Allen, Josephs, Turner (2000). A Method for Removing Imaging Artifact from Continuous EEG Recorded during Functional MRI. NeuroImage 12, 230-239. https://doi.org/10.1006/nimg.2000.0599
7. Bandettini, Wong, Hinks, Tikofsky, Hyde (1992). Time course EPI of human brain function during task activation. Magnetic Resonance in Medicine 25, 390-397. https://doi.org/10.1002/mrm.1910250220
8. Behzadi, Restom, Liau, Liu (2007). A component based noise correction method (CompCor) for BOLD and perfusion based fMRI. NeuroImage 37, 90-101. https://doi.org/10.1016/j.neuroimage.2007.04.042
9. Belliveau, Kennedy, McKinstry, Buchbinder, Weisskoff, Cohen, et al. (1991). Functional Mapping of the Human Visual Cortex by Magnetic Resonance Imaging. Science 254, 716-719. https://doi.org/10.1126/science.1948051
10. Berger (1929). Über das Elektrenkephalogramm des Menschen. Archiv für Psychiatrie und Nervenkrankheiten 87, 527-570. https://doi.org/10.1007/BF01797193
11. Biswal, Yetkin, Haughton, Hyde (1995). Functional connectivity in the motor cortex of resting human brain using echo-planar mri. Magnetic Resonance in Medicine 34, 537-541. https://doi.org/10.1002/mrm.1910340409
12. Boynton, Engel, Glover, Heeger (1996). Linear Systems Analysis of Functional Magnetic Resonance Imaging in Human V1. The Journal of Neuroscience 16, 4207-4221. https://doi.org/10.1523/JNEUROSCI.16-13-04207.1996
13. Bridwell, Wu, Eichele, Calhoun (2013). The spatiospectral characterization of brain networks: Fusing concurrent EEG spectra and fMRI maps. NeuroImage 69, 101-111. https://doi.org/10.1016/j.neuroimage.2012.12.024
14. Buxton, Wong, Frank (1998). Dynamics of blood flow and oxygenation changes during brain activation: The balloon model. Magnetic Resonance in Medicine 39, 855-864. https://doi.org/10.1002/mrm.1910390602
15. Buzsáki, Anastassiou, Koch (2012). The origin of extracellular fields and currents: EEG, ECoG, LFP and spikes. Nature Reviews Neuroscience 13, 407-420. https://doi.org/10.1038/nrn3241
16. Cha, Lee, Ji, Han, Min, Kim, et al. (2026). Sustained Attention Task (gradCPT) Dataset using simultaneous EEG-fMRI and DTI. Scientific Data 13. https://doi.org/10.1038/s41597-026-06616-6
17. Chang, Cunningham, Glover (2009). Influence of heart rate on the BOLD signal: The cardiac response function. NeuroImage 44, 857-869. https://doi.org/10.1016/j.neuroimage.2008.09.029
18. Cohen (2017). Where Does EEG Come From and What Does It Mean?. Trends in Neurosciences 40, 208-218. https://doi.org/10.1016/j.tins.2017.02.004
19. Cooley, Tukey (1965). An algorithm for the machine calculation of complex Fourier series. Mathematics of Computation 19, 297-301. https://doi.org/10.1090/S0025-5718-1965-0178586-1
20. Dadi, Varoquaux, Machlouzarides-Shalit, Gorgolewski, Wassermann, Thirion, et al. (2020). Fine-grain atlases of functional modes for fMRI analysis. NeuroImage 221, 117126. https://doi.org/10.1016/j.neuroimage.2020.117126
21. de Moura, Ullrich (2021). The Lean 4 Theorem Prover and Programming Language. Lecture Notes in Computer Science, 625-635. https://doi.org/10.1007/978-3-030-79876-5_37
22. de Munck, Gonçalves, Huijboom, Kuijer, Pouwels, Heethaar, et al. (2007). The hemodynamic response of the alpha rhythm: An EEG/fMRI study. NeuroImage 35, 1142-1151. https://doi.org/10.1016/j.neuroimage.2007.01.022
23. Debener, Ullsperger, Siegel, Fiehler, von Cramon, Engel (2005). Trial-by-Trial Coupling of Concurrent Electroencephalogram and Functional Magnetic Resonance Imaging Identifies the Dynamics of Performance Monitoring. The Journal of Neuroscience 25, 11730-11737. https://doi.org/10.1523/JNEUROSCI.3286-05.2005
24. Delorme, Makeig (2004). EEGLAB: an open source toolbox for analysis of single-trial EEG dynamics including independent component analysis. Journal of Neuroscience Methods 134, 9-21. https://doi.org/10.1016/j.jneumeth.2003.10.009
25. Feige, Scheffler, Esposito, Di Salle, Hennig, Seifritz (2005). Cortical and Subcortical Correlates of Electroencephalographic Alpha Rhythm Modulation. Journal of Neurophysiology 93, 2864-2872. https://doi.org/10.1152/jn.00721.2004
26. Friston, Williams, Howard, Frackowiak, Turner (1996). Movement-Related effects in fMRI time-series. Magnetic Resonance in Medicine 35, 346-355. https://doi.org/10.1002/mrm.1910350312
27. Friston, Fletcher, Josephs, Holmes, Rugg, Turner (1998). Event-Related fMRI: Characterizing Differential Responses. NeuroImage 7, 30-40. https://doi.org/10.1006/nimg.1997.0306
28. Friston, Kahan, Biswal, Razi (2014). A DCM for resting state fMRI. NeuroImage 94, 396-407. https://doi.org/10.1016/j.neuroimage.2013.12.009
29. Gallego-Rudolf, Corsi-Cabrera, Concha, Ricardo-Garcell, Pasaye-Alcaraz (2022). Preservation of EEG spectral power features during simultaneous EEG-fMRI. Frontiers in Neuroscience 16, 951321. https://doi.org/10.3389/fnins.2022.951321
30. Gallego-Rudolf, Corsi-Cabrera, Concha, Ricardo-Garcell, Pasaye-Alcaraz (2023). Simultaneous and independent electroencephalography and magnetic resonance imaging: A multimodal neuroimaging dataset. Data in Brief 51, 109661. https://doi.org/10.1016/j.dib.2023.109661
31. Glover, Li, Ress (2000). Image-based method for retrospective correction of physiological motion effects in fMRI: RETROICOR. Magnetic Resonance in Medicine 44, 162-167. https://doi.org/10.1002/1522-2594(200007)44:1%3C162::AID-MRM23%3E3.0.CO;2-E
32. Goldman, Stern, Engel, Cohen (2002). Simultaneous EEG and fMRI of the alpha rhythm. NeuroReport 13, 2487-2492. https://doi.org/10.1097/01.wnr.0000047685.08940.d0
33. Gonçalves, de Munck, Pouwels, Schoonhoven, Kuijer, Maurits, et al. (2006). Correlating the alpha rhythm to BOLD using simultaneous EEG/fMRI: Inter-subject variability. NeuroImage 30, 203-213. https://doi.org/10.1016/j.neuroimage.2005.09.062
34. Goodale, Ahmed, Zhao, de Zwart, Özbay, Picchioni, et al. (2021). fMRI-based detection of alertness predicts behavioral response variability. eLife 10, e62376. https://doi.org/10.7554/eLife.62376
35. Gu, Sainburg, Han, Liu (2023). Simultaneous EEG and functional MRI data during rest and sleep from humans. Data in Brief 48, 109059. https://doi.org/10.1016/j.dib.2023.109059
36. Haas (2003). Hans Berger (1873-1941), Richard Caton (1842-1926), and electroencephalography. Journal of Neurology, Neurosurgery & Psychiatry 74, 9-9. https://doi.org/10.1136/jnnp.74.1.9
37. Handwerker, Ollinger, D'Esposito (2004). Variation of BOLD hemodynamic responses across subjects and brain regions and their effects on statistical analyses. NeuroImage 21, 1639-1651. https://doi.org/10.1016/j.neuroimage.2003.11.029
38. Harris (1978). On the use of windows for harmonic analysis with the discrete Fourier transform. Proceedings of the IEEE 66, 51-83. https://doi.org/10.1109/PROC.1978.10837
39. Harris, Millman, van der Walt, Gommers, Virtanen, Cournapeau, et al. (2020). Array programming with NumPy. Nature 585, 357-362. https://doi.org/10.1038/s41586-020-2649-2
40. Hoerl, Kennard (1970). Ridge Regression: Biased Estimation for Nonorthogonal Problems. Technometrics 12, 55-67. https://doi.org/10.1080/00401706.1970.10488634
41. Hunter (2007). Matplotlib: A 2D Graphics Environment. Computing in Science & Engineering 9, 90-95. https://doi.org/10.1109/MCSE.2007.55
42. Huster, Debener, Eichele, Herrmann (2012). Methods for Simultaneous EEG-fMRI: An Introductory Review. The Journal of Neuroscience 32, 6053-6060. https://doi.org/10.1523/JNEUROSCI.0447-12.2012
43. Ives, Warach, Schmitt, Edelman, Schomer (1993). Monitoring the patient's EEG during echo planar MRI. Electroencephalography and Clinical Neurophysiology 87, 417-420. https://doi.org/10.1016/0013-4694(93)90156-P
44. Jansen, White, Mullinger, Liddle, Gowland, Francis, et al. (2012). Motion-related artefacts in EEG predict neuronally plausible patterns of activation in fMRI data. NeuroImage 59, 261-270. https://doi.org/10.1016/j.neuroimage.2011.06.094
45. Jiricek, Koudelka, Mantini, Marecek, Hlinka (2025). Spatial (mis)match between EEG and fMRI signal patterns revealed by spatio-spectral source-space EEG decomposition. Frontiers in Neuroscience 19, 1549172. https://doi.org/10.3389/fnins.2025.1549172
46. Kilner, Mattout, Henson, Friston (2005). Hemodynamic correlates of EEG: A heuristic. NeuroImage 28, 280-286. https://doi.org/10.1016/j.neuroimage.2005.06.008
47. Kwong, Belliveau, Chesler, Goldberg, Weisskoff, Poncelet, et al. (1992). Dynamic magnetic resonance imaging of human brain activity during primary sensory stimulation. Proceedings of the National Academy of Sciences 89, 5675-5679. https://doi.org/10.1073/pnas.89.12.5675
48. Labounek, Bridwell, Mareček, Lamoš, Mikl, Bednařík, et al. (2019). EEG spatiospectral patterns and their link to fMRI BOLD signal via variable hemodynamic response functions. Journal of Neuroscience Methods 318, 34-46. https://doi.org/10.1016/j.jneumeth.2019.02.012
49. Lancaster, Iatsenko, Pidde, Ticcinelli, Stefanovska (2018). Surrogate data for hypothesis testing of physical systems. Physics Reports 748, 1-60. https://doi.org/10.1016/j.physrep.2018.06.001
50. Laufs, Kleinschmidt, Beyerle, Eger, Salek-Haddadi, Preibisch, et al. (2003). EEG-correlated fMRI of human alpha activity. NeuroImage 19, 1463-1476. https://doi.org/10.1016/S1053-8119(03)00286-6
51. Laufs, Krakow, Sterzer, Eger, Beyerle, Salek-Haddadi, et al. (2003). Electroencephalographic signatures of attentional and cognitive default modes in spontaneous brain activity fluctuations at rest. Proceedings of the National Academy of Sciences 100, 11053-11058. https://doi.org/10.1073/pnas.1831638100
52. Lauterbur (1973). Image Formation by Induced Local Interactions: Examples Employing Nuclear Magnetic Resonance. Nature 242, 190-191. https://doi.org/10.1038/242190a0
53. Lee, Bae, Byun, Kwon, Oh, Kim (2022). Clinical Usefulness of Simultaneous Electroencephalography and Functional Magnetic Resonance Imaging in Children With Focal Epilepsy. Journal of Clinical Neurology 18, 535. https://doi.org/10.3988/jcn.2022.18.5.535
54. Li, Y., Lou, A., Xu, Z., Zhang, S., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. arXiv preprint 2410.05341. https://doi.org/arXiv:2410.05341
55. Liu, de Zwart, Schölvinck, Chang, Ye, Leopold, et al. (2018). Subcortical evidence for a contribution of arousal to fMRI studies of brain activity. Nature Communications 9, 395. https://doi.org/10.1038/s41467-017-02815-3
56. Logothetis, Pauls, Augath, Trinath, Oeltermann (2001). Neurophysiological investigation of the basis of the fMRI signal. Nature 412, 150-157. https://doi.org/10.1038/35084005
57. Mansfield (1977). Multi-planar image formation using NMR spin echoes. Journal of Physics C: Solid State Physics 10, L55-L58. https://doi.org/10.1088/0022-3719/10/3/004
58. Mantini, Perrucci, Del Gratta, Romani, Corbetta (2007). Electrophysiological signatures of resting state networks in the human brain. Proceedings of the National Academy of Sciences 104, 13170-13175. https://doi.org/10.1073/pnas.0700668104
59. Mantini, Perrucci, Cugini, Ferretti, Romani, Del Gratta (2007). Complete artifact removal for EEG recorded during continuous fMRI using independent component analysis. NeuroImage 34, 598-607. https://doi.org/10.1016/j.neuroimage.2006.09.037
60. McKinney (2010). Data Structures for Statistical Computing in Python. Proceedings of the Python in Science Conference, 56-61. https://doi.org/10.25080/Majora-92bf1922-00a
61. Meir-Hasson, Kinreich, Podlipsky, Hendler, Intrator (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. https://doi.org/10.1016/j.neuroimage.2013.11.004
62. Meir-Hasson, Keynan, Kinreich, Jackont, Cohen, Podlipsky-Klovatch, et al. (2016). One-Class FMRI-Inspired EEG Model for Self-Regulation Training. PLOS ONE 11, e0154968. https://doi.org/10.1371/journal.pone.0154968
63. Moehlman, de Zwart, Chappel-Farley, Liu, McClain, Chang, et al. (2019). All-night functional magnetic resonance imaging sleep studies. Journal of Neuroscience Methods 316, 83-98. https://doi.org/10.1016/j.jneumeth.2018.09.019
64. Moosmann, Ritter, Krastel, Brink, Thees, Blankenburg, et al. (2003). Correlates of alpha rhythm in functional magnetic resonance imaging and near infrared spectroscopy. NeuroImage 20, 145-158. https://doi.org/10.1016/S1053-8119(03)00344-6
65. Mullinger, Cherukara, Buxton, Francis, Mayhew (2017). Post-stimulus fMRI and EEG responses: Evidence for a neuronal origin hypothesised to be inhibitory. NeuroImage 157, 388-399. https://doi.org/10.1016/j.neuroimage.2017.06.020
66. Niazy, Beckmann, Iannetti, Brady, Smith (2005). Removal of FMRI environment artifacts from EEG data using optimal basis sets. NeuroImage 28, 720-737. https://doi.org/10.1016/j.neuroimage.2005.06.067
67. Novelli, Stoliker, Barta, Greaves, Chopra, Jackson, et al. (2026). PsiConnect: Multimodal Neuroimaging of Context-Dependent Brain and Behaviour Dynamics under Psilocybin. Scientific Data. https://doi.org/10.1038/s41597-026-07312-1
68. Ogawa, Lee, Kay, Tank (1990). Brain magnetic resonance imaging with contrast dependent on blood oxygenation. Proceedings of the National Academy of Sciences 87, 9868-9872. https://doi.org/10.1073/pnas.87.24.9868
69. Ogawa, Tank, Menon, Ellermann, Kim, Merkle, et al. (1992). Intrinsic signal changes accompanying sensory stimulation: functional brain mapping with magnetic resonance imaging. Proceedings of the National Academy of Sciences 89, 5951-5955. https://doi.org/10.1073/pnas.89.13.5951
70. Olbrich, Mulert, Karch, Trenner, Leicht, Pogarell, et al. (2009). EEG-vigilance and BOLD effect during simultaneous EEG/fMRI measurement. NeuroImage 45, 319-332. https://doi.org/10.1016/j.neuroimage.2008.11.014
71. Oostenveld, Praamstra (2001). The five percent electrode system for high-resolution EEG and ERP measurements. Clinical Neurophysiology 112, 713-719. https://doi.org/10.1016/S1388-2457(00)00527-7
72. Pauling, Coryell (1936). The Magnetic Properties and Structure of Hemoglobin, Oxyhemoglobin and Carbonmonoxyhemoglobin. Proceedings of the National Academy of Sciences 22, 210-216. https://doi.org/10.1073/pnas.22.4.210
73. Poldrack, Congdon, Triplett, Gorgolewski, Karlsgodt, Mumford, et al. (2016). A phenome-wide examination of neural and cognitive function. Scientific Data 3. https://doi.org/10.1038/sdata.2016.110
74. Ritter, Villringer (2006). Simultaneous EEG-fMRI. Neuroscience & Biobehavioral Reviews 30, 823-838. https://doi.org/10.1016/j.neubiorev.2006.06.008
75. Rosa, Kilner, Blankenburg, Josephs, Penny (2010). Estimating the transfer function from neuronal activity to BOLD using simultaneous EEG-fMRI. NeuroImage 49, 1496-1509. https://doi.org/10.1016/j.neuroimage.2009.09.011
76. Roy, Sherrington (1890). On the Regulation of the Blood-supply of the Brain. The Journal of Physiology 11, 85-158. https://doi.org/10.1113/jphysiol.1890.sp000321
77. Scheeringa, Fries, Petersson, Oostenveld, Grothe, Norris, et al. (2011). Neuronal Dynamics Underlying High- and Low-Frequency EEG Oscillations Contribute Independently to the Human BOLD Signal. Neuron 69, 572-583. https://doi.org/10.1016/j.neuron.2010.11.044
78. Schölvinck, Maier, Ye, Duyn, Leopold (2010). Neural basis of global resting-state fMRI activity. Proceedings of the National Academy of Sciences 107, 10238-10243. https://doi.org/10.1073/pnas.0913110107
79. Sclocco, Tana, Visani, Gilioli, Panzica, Franceschetti, et al. (2014). EEG-informed fMRI analysis during a hand grip task: estimating the relationship between EEG rhythms and the BOLD signal. Frontiers in Human Neuroscience 8. https://doi.org/10.3389/fnhum.2014.00186
80. Shmuel, Leopold (2008). Neuronal correlates of spontaneous fluctuations in fMRI signals in monkey visual cortex: Implications for functional connectivity at rest. Human Brain Mapping 29, 751-761. https://doi.org/10.1002/hbm.20580
81. Stephan, Weiskopf, Drysdale, Robinson, Friston (2007). Comparing hemodynamic models with DCM. NeuroImage 38, 387-401. https://doi.org/10.1016/j.neuroimage.2007.07.040
82. Tagliazucchi, Laufs (2014). Decoding Wakefulness Levels from Typical fMRI Resting-State Data Reveals Reliable Drifts between Wakefulness and Sleep. Neuron 82, 695-708. https://doi.org/10.1016/j.neuron.2014.03.020
83. Telesford, Gonzalez-Moreira, Xu, Tian, Colcombe, Cloud, et al. (2023). An open-access dataset of naturalistic viewing using simultaneous EEG-fMRI. Scientific Data 10. https://doi.org/10.1038/s41597-023-02458-8
84. The mathlib Community (2020). The lean mathematical library. Proceedings of the 9th ACM SIGPLAN International Conference on Certified Programs and Proofs, 367-381. https://doi.org/10.1145/3372885.3373824
85. Thulborn, Waterton, Matthews, Radda (1982). Oxygenation dependence of the transverse relaxation time of water protons in whole blood at high field. Biochimica et Biophysica Acta (BBA) - General Subjects 714, 265-270. https://doi.org/10.1016/0304-4165(82)90333-6
86. Tierney, Alexander, Ashburner, Avila, Balbastre, Barnes, et al. (2025). SPM 25: open source neuroimaging analysis software. Journal of Open Source Software 10, 8103. https://doi.org/10.21105/joss.08103
87. van der Meer, Pampel, van Someren, Ramautar, van der Werf, Gomez-Herrero, et al. (2016). “Eyes Open-Eyes Closed” EEG/fMRI data set including dedicated “Carbon Wire Loop” motion detection channels. Data in Brief 7, 990-994. https://doi.org/10.1016/j.dib.2016.03.001
88. Virtanen, Gommers, Oliphant, Haberland, Reddy, Cournapeau, et al. (2020). SciPy 1.0: fundamental algorithms for scientific computing in Python. Nature Methods 17, 261-272. https://doi.org/10.1038/s41592-019-0686-2
89. Wong, Olafsson, Tal, Liu (2013). The amplitude of the resting-state fMRI global signal is related to EEG vigilance measures. NeuroImage 83, 983-990. https://doi.org/10.1016/j.neuroimage.2013.07.057
90. Wu, Eichele, Calhoun (2010). Reactivity of hemodynamic responses and functional connectivity to different states of alpha synchrony: A concurrent EEG-fMRI study. NeuroImage 52, 1252-1260. https://doi.org/10.1016/j.neuroimage.2010.05.053
91. Özbay, Chang, Picchioni, Mandelkow, Chappel-Farley, van Gelderen, et al. (2019). Sympathetic activity contributes to the fMRI signal. Communications Biology 2, 421. https://doi.org/10.1038/s42003-019-0659-0
