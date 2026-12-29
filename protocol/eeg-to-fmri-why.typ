// Why fMRI cannot yet be read off EEG, what rest and the DMN look like in each, and the route to an
// EEG-driven haemodynamic model in MATLAB and SPM.
// Build: typst compile eeg-to-fmri-why.typ "../EEG to fMRI - why not yet and how.pdf"

#let ink = rgb("#1c2430")
#let accent = rgb("#9a3412")
#let cool = rgb("#0f5e73")
#let rule = rgb("#c9c3b6")
#let paper = rgb("#fbfaf6")

#set document(title: "Getting fMRI from EEG: why it is not done yet and how to do it", author: "Meshaal Alenezi")
#set page(
  paper: "a4",
  margin: (x: 2.2cm, top: 2.4cm, bottom: 2.3cm),
  fill: paper,
  header: context {
    if counter(page).get().first() > 1 [
      #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
      #grid(columns: (1fr, 1fr), [Getting fMRI from EEG], align(right)[Version 1, 3 October 2026])
      #v(-4pt)
      #line(length: 100%, stroke: 0.4pt + rule)
    ]
  },
  footer: context [
    #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #align(center)[Page #counter(page).display() of #counter(page).final().first()]
  ],
)
#set text(font: "Charter", size: 10.2pt, fill: ink, lang: "en", region: "gb")
#set par(justify: true, leading: 0.6em, spacing: 0.9em)
#show raw: set text(font: "Menlo", size: 8.4pt)
#show raw.where(block: true): it => block(fill: rgb("#f0ede4"), inset: (x: 9pt, y: 7pt), radius: 2pt, width: 100%, it)
#set heading(numbering: "1.1")
#show heading.where(level: 1): it => {
  v(8pt)
  set text(font: "Helvetica Neue", size: 14.5pt, weight: "bold", fill: ink)
  block(below: 10pt)[#text(fill: accent)[#counter(heading).display()] #h(6pt) #it.body]
}
#show heading.where(level: 2): it => {
  set text(font: "Helvetica Neue", size: 11pt, weight: "bold", fill: ink)
  block(above: 14pt, below: 7pt)[#text(fill: accent)[#counter(heading).display()] #h(4pt) #it.body]
}
#set table(stroke: (x, y) => if y == 0 { (bottom: 0.8pt + ink) } else { (bottom: 0.3pt + rule) }, inset: (x: 4.5pt, y: 4.5pt))
#show table.cell.where(y: 0): set text(font: "Helvetica Neue", size: 8.2pt, weight: "bold")
#show table: set text(size: 8.6pt)
#show table: set par(justify: false)

#let note(label, colour, body) = block(width: 100%, inset: (left: 10pt, y: 6pt, right: 6pt), stroke: (left: 2.2pt + colour), fill: colour.lighten(90%))[#text(font: "Helvetica Neue", size: 8.2pt, weight: "bold", fill: colour)[#label] #h(4pt) #body]
#let ours(body) = note("OUR DATA", cool, body)
#let analysis(body) = note("ANALYSIS", accent, body)

// ---------------------------------------------------------------- title
#v(1.6cm)
#text(font: "Helvetica Neue", size: 9pt, fill: accent, weight: "bold", tracking: 0.12em)[RESEARCH BRIEF]
#v(6pt)
#text(font: "Helvetica Neue", size: 24pt, weight: "bold", fill: ink)[Getting fMRI from EEG]
#v(3pt)
#text(size: 12.5pt)[Why it has not been done convincingly, which EEG bands go with the default mode network, what rest looks like in each method, and a route to an EEG-driven haemodynamic model in MATLAB and SPM]
#v(0.9cm)
#grid(columns: (auto, 1fr), column-gutter: 14pt, row-gutter: 6pt,
  text(fill: luma(110))[Sources], [Papers checked on Crossref, arXiv, PubMed or Europe PMC on 3 October 2026; SPM25 source read on disk the same day; our own results files],
  text(fill: luma(110))[Status words], [*Verified* (read and checked this day), *ANALYSIS* (our own reasoning), *UNVERIFIED* (not checked)],
)
#v(0.8cm)
#block(width: 100%, inset: 12pt, stroke: 0.5pt + rule)[
  #text(font: "Helvetica Neue", weight: "bold", size: 9.5pt)[The answer in five lines]
  #v(3pt)
  + It has been tried many times. Moment-to-moment BOLD at rest is predicted from EEG at about r = 0.2 under strict testing, and up to about 0.4 to 0.5 in the best held-out-person results, which rest on few test people and remove only head motion.
  + No published model has shown that its accuracy on new people survives removing heartbeat and fluid signals. Ours did not: the trained model fell from 0.23 to 0.15.
  + The default mode network (DMN) is a slow fluctuation below 0.1 Hz. Its EEG signature in eyes-closed studies is *more* alpha and beta power, not delta.
  + Full fMRI cannot be read off EEG alone: EEG does not see deep or silent activity. What can be obtained is an EEG-driven haemodynamic model: per person and region, the response that turns an EEG index into BOLD.
  + Route: EEG index #sym.arrow FIR response function #sym.arrow balloon model fitted in SPM with the EEG index as its input #sym.arrow check against spectral DCM and held-out people (Section 6).
]
#v(1fr)

#pagebreak()

// ---------------------------------------------------------------- 1
= What has been tried, and how well it works

Structure of the field (our grouping): four families, which differ in what they predict and how honestly they are tested.

#table(columns: (1.55fr, 0.9fr, 1.1fr, 1.25fr, 1.6fr),
  [Study], [Data], [Target], [Test], [Best number],
  [Goldman 2002; Laufs 2003; de Munck 2007 (band power in a GLM)], [11 to 16, eyes closed], [voxel maps], [maps, no prediction], [Alpha goes with lower BOLD in occipital, temporal, frontal and cingulate cortex and higher in thalamus and insula (Goldman)],
  [Gonçalves 2006], [7, eyes closed], [alpha GLM], [per person], [Only 3 of 7 showed the usual negative pattern; one showed only positive],
  [Meir-Hasson 2014; Keynan 2016, 2019; Singer 2023 (EEG fingerprint, one electrode)], [neurofeedback groups], [amygdala, striatum], [within person; Singer adds 14 external people], [Beats a theta/alpha ratio; correlation sizes not in the abstracts (UNVERIFIED)],
  [Kovalev 2022; Li 2023], [8 people, 5 min], [basal ganglia], [last minute of the same run], [up to 0.70; 0.47. Same-run testing inflates this],
  [NeuroBOLT, Li 2024], [22 people, eyes closed], [7 DiFuMo regions incl. global], [one split, 6 test scans], [0.473 mean; global 0.564; only motion removed],
  [MEL, Liu 2026 (preprint)], [NeuroBOLT data], [same 7 regions], [leave one person out, 22 people], [0.439; plain lagged band power with ridge 0.377; one fixed HRF 0.219],
  [Mehta 2025 (preprint)], [15 people, 2 sessions], [somatomotor network], [across sessions, surrogate nulls], [rest about 0.2, significant in 7 of 15 people],
  [Donoso 2025], [9 people], [BOLD regression], [across sessions], [0.175; deep learning no better],
  [Herzog 2026], [19, task], [ventral striatum], [leave one person out], [0.323 vs 0.213 linear; "modest"],
  [Calhas 2020; Lanzino 2024; Roos 2025], [2 to 4 test people], [whole volumes], [image metrics], [RMSE and SSIM only; not comparable to r],
)

#ours[Pz band power through a canonical blood curve: NeuroBOLT 0.15 to 0.22, gradCPT eyes closed 0.16 to 0.17. The 240-weight lagged model: 0.36 (NeuroBOLT, person left out), 0.23 (gradCPT). After motion, white matter, fluid and heartbeat removal: gradCPT whole-brain 0.22 to 0.13. Eyes open: about 0. These sit inside the published range; the single-HRF numbers match MEL's 0.219 for the same kind of model.]

#analysis[What helps on new people is many electrodes, many lags and learned weights, not deep networks as such: MEL's plain lagged ridge reaches 0.377, and Donoso found deep models no better than an SVM. The highest numbers come from testing on the same run, a single small split, or the global signal.]

// ---------------------------------------------------------------- 2
= Why it is not solved: the limits

Ranked by how much each one caps the result (our ranking).

#table(columns: (1.3fr, 2.4fr, 2fr),
  [Limit], [What it means], [Evidence],
  [1. Arousal is the shared driver], [Much of what EEG "predicts" in whole-brain BOLD is vigilance: drowsiness raises the global signal and lowers alpha. That is real, but it is not region-specific brain activity.], [Global-signal amplitude falls with EEG vigilance, eyes closed (Wong 2013). NeuroBOLT's best region is the global signal (0.564). Ours: not DMN-specific; PCC fell to about 0 after cleaning.],
  [2. Physiology in both signals], [Heartbeat, breathing and fluid pulsation enter fMRI directly and EEG through ballistocardiogram residue, so they can fake a link.], [Ours: the trained model's advantage vanished after cleaning (0.23 to 0.15). No published held-out result reports the same test.],
  [3. The blood response differs], [The delay and shape of the response vary by region, person and state; one fixed curve loses accuracy.], [Thalamus peaks a few seconds earlier than cortex, one person inverted (de Munck 2007); fixed HRF 0.219 vs learned lags 0.377 (MEL). Ours: peak 8 s, not 5 s.],
  [4. EEG cannot see everything], [EEG sums synchronous activity of superficial, suitably oriented cortex; BOLD follows synaptic and metabolic work everywhere, including deep and asynchronous activity.], [Li 2023; Mehta 2025 ("minimal if any sensitivity" for amygdala and insula); Logothetis 2008; Mukamel 2005 (DOIs checked, content not re-read).],
  [5. Scanner artefact], [Gradient and heartbeat artefacts must be removed from EEG recorded inside the scanner; the removal alters the spectrum.], [Ours, NatView: inside the scanner slow 1-5 Hz share rises 35 to 44%, beta falls 21 to 15%. Gallego-Rudolf: the slice rate (17.5 Hz) lies inside the 15-18 Hz band.],
  [6. Small data, weak testing], [Most studies have 8 to 22 people, test within a run, and use no null model; correlations between slow, smooth signals look large by chance.], [Mehta 2025: within-session testing "yielded significantly higher test correlations"; most work uses no surrogate nulls.],
  [7. Rest has no external clock], [In a task, stimulus timing drives both signals; at rest only spontaneous activity links them, so the shared signal is smaller.], [Mehta 2025: significant in over 70% of task cases, about 50% of spontaneous ones.],
)

#analysis[Limits 1 and 2 explain most of our pattern: a link that is real but whole-brain, weak with eyes open, and partly physiological. Limit 4 is a ceiling no model removes: EEG constrains BOLD, it does not determine it.]

// ---------------------------------------------------------------- 3
= Which EEG bands go with the DMN

#table(columns: (1.5fr, 1.1fr, 0.9fr, 0.5fr, 2fr),
  [Study], [Method, eyes], [Band], [Sign], [Where],
  [Laufs 2003, PNAS], [EEG-fMRI, closed, 10], [beta 17-23 Hz], [+], [retrosplenial, temporo-parietal, dorsomedial prefrontal (DMN-like)],
  [Laufs 2003, PNAS], [same], [alpha 8-12 Hz], [#sym.minus], [lateral frontal and parietal (attention network); theta no link],
  [Mantini 2007, PNAS], [EEG-fMRI ICA, closed, 15], [alpha and beta], [+], [DMN component],
  [Jann 2010, PLoS One], [EEG-fMRI, closed, 20], [alpha, beta1], [+], [DMN; delta and theta decrease],
  [Scheeringa 2008], [EEG-fMRI, *open*], [frontal theta], [#sym.minus], [DMN],
  [Hlinka 2010], [across people, 20], [delta / beta], [#sym.minus / +], [DMN connectivity (r = #sym.minus 0.73 / 0.53)],
  [Mo 2013], [closed vs open], [alpha], [+ open only], [DMN],
  [Bowman 2017], [ICA, closed, 20], [alpha], [both], [parts of mPFC and PCC disagree],
  [de Pasquale 2010; Brookes 2011; Hipp 2012], [MEG power envelopes], [theta, alpha, beta (8-32 Hz strongest)], [+], [DMN recovered from band-power correlations],
)

*Is the DMN delta?* No, not on this evidence. The DMN is a fluctuation slower than 0.1 Hz (Biswal 1995); delta (1 to 4 Hz) is 10 to 400 times faster. What connects them is the slow rise and fall of a fast band's *power*, which is exactly what all these studies correlate with BOLD. Eyes closed, that power is mainly alpha and beta, with a positive sign for the DMN in three of the four direct studies. Delta and frontal theta go with *lower* DMN activity or connectivity, and more delta marks drowsiness and sleep, when the DMN loosens (Horovitz 2009). The grain of truth: full-band EEG recorded down to 0.01 Hz does track resting networks, including the DMN (Hiltunen 2014), but that is infraslow activity below 0.1 Hz, not delta.

#ours[Eyes closed, 8-22 Hz power at Pz goes with *lower* whole-brain BOLD 8 to 12 s later. That is the arousal and global-signal relation (alpha and beta high = alert = lower global signal), not a DMN test. The literature predicts the opposite sign for the DMN itself once the global part is removed. The new DMN-only NeuroBOLT set makes this testable (Section 6, step 1).]

The 2026 modelling paper (Bandyopadhyay et al., Cerebral Cortex) agrees on the range: beta-band connectivity looked most like fMRI connectivity in 9 people. It is a fitted model without held-out testing, so it supports the 8 to 30 Hz range rather than proving beta over alpha.

// ---------------------------------------------------------------- 4
= What rest looks like in each method

#table(columns: (0.9fr, 2fr, 2fr),
  [], [EEG], [fMRI],
  [Time scale], [milliseconds; rhythms 1 to 45 Hz], [one image every 2 s; fluctuations 0.01 to 0.1 Hz (Biswal 1995)],
  [Eyes closed], [strong posterior alpha (8 to 12 Hz); power falls in all bands when the eyes open (Barry 2007)], [visual cortex quieter; vigilance drifts more; DMN and thalamus relations to vigilance stronger (Falahpour 2018)],
  [Organisation], [microstates: four scalp maps lasting about 100 ms; one study found no DMN microstate (Britz 2010), another did (Musso 2010)], [resting-state networks; the DMN (PCC and precuneus, medial prefrontal, angular gyrus, lateral temporal, hippocampal formation) deactivates in tasks (Raichle 2001) and runs opposite to attention networks (Fox 2005)],
  [Drift], [alpha drops out, then theta, then sleep spindles], [global signal grows with drowsiness (Wong 2013); DMN decouples in sleep (Horovitz 2009)],
  [Where they meet], [slow power envelopes of alpha and beta], [the same slow fluctuations, delayed by the blood response],
)

// ---------------------------------------------------------------- 5
= What "getting fMRI from EEG" can realistically mean

#table(columns: (1.4fr, 1.6fr, 1.2fr),
  [Aim], [What it gives], [Feasible?],
  [Full fMRI from EEG alone, new person, no scanner], [a BOLD time course for every region], [No: limit 4; best held-out r about 0.4 on a few regions, unproven after cleaning],
  [Prediction of a few regions, trained on simultaneous data], [a predicted time course, r about 0.2 to 0.4], [Yes, done properly (Section 6, track A)],
  [The haemodynamic model from EEG], [per person and region: the response linking an EEG index to BOLD, as balloon-model parameters (transit, decay, epsilon) and a kernel], [Yes, with simultaneous data and SPM (track B)],
)

// ---------------------------------------------------------------- 6
= The route

== Track A: prediction, tested honestly
+ Features: lagged band power from several electrodes (not Pz alone), 0 to 20 s of lags.
+ Model: ridge regression, weights learned on other people (leave one person out), never on the same run.
+ Targets: DMN regions *after* removing the global signal, and the global signal separately, so arousal is not mistaken for DMN.
+ Cleaning: motion, white matter, fluid and heartbeat removed from both sides before fitting.
+ Null: compare with surrogate data that keep each signal's spectrum (IAAFT) and with time-shifted fMRI.
+ Replication: train on NeuroBOLT, test unchanged on gradCPT and Gallego-Rudolf (after its timing is recovered).

== Track B: the EEG-driven haemodynamic model in SPM
SPM25 functions read on disk 3 October 2026: `spm_fx_fmri` (balloon model; its input is neuronal activity), `spm_gx_fmri` (BOLD signal equation, Stephan 2007), `spm_dcm_fmri_priors` (transit, decay and epsilon each have prior variance 1/256), `spm_get_bf` (FIR basis), `spm_dcm_estimate`, `spm_kernels`, and `toolbox/NVC` (`spm_dcm_nvc`, built for evoked M/EEG plus fMRI, not rest).

#table(columns: (0.25fr, 1.6fr, 1.8fr, 1.7fr),
  [], [Step], [Output], [Risk],
  [1], [Build an EEG input: per person, a slow index such as alpha-plus-beta power, or the high-to-low power ratio of Kilner 2005 and Rosa 2010.], [one input series per person, on a 0.5 s grid], [scanner residue; the sign is a modelling choice],
  [2], [Fit an FIR response in an SPM GLM: the EEG input at lags 0 to 24 s, with motion, fluid and heartbeat as confounds; per DMN region.], [an empirical response function per region and person], [the input is smooth, so the FIR mixes its own autocorrelation into the curve: whiten the input first],
  [3], [Fit the balloon model with the EEG input as `DCM.U.u` (one region, deterministic DCM), with `spm_dcm_estimate`.], [posterior transit, decay, epsilon and kernel per person and region], [with default priors (SD 0.0625 on log scale, about #sym.plus.minus 13% at 2 SD) the peak cannot move far from about 5 s; relaxing priors must be reported and compared by free energy],
  [4], [Compare with each person's spectral DCM haemodynamics (PsiConnect, ds000030) and across people with PEB (`spm_dcm_peb`).], [does the EEG-driven response agree with the fMRI-only one?], [decay is one value per model; 20 to 28 people per dataset],
  [5], [Cross-check with blind deconvolution of BOLD alone (rsHRF toolbox, Wu 2021).], [an EEG-free estimate of each region's response], [different model class],
  [6], [Use it: predict held-out people's DMN BOLD from their EEG through their fitted or group model; score as in track A.], [the answer to "can EEG give us fMRI here?"], [all of track A's tests apply],
)

#analysis[The decisive check is step 2. If the curve still peaks near 8 s after the EEG input is whitened, and relaxed priors win clearly on free energy in step 3, the late peak is haemodynamic. If not, the 8 s reflects how slowly the EEG index itself changes (and vigilance drift), not the blood response.]

// ---------------------------------------------------------------- refs
= References
#set text(size: 8.4pt)
#set par(justify: false, spacing: 0.5em)
All checked on 3 October 2026 (Crossref, arXiv, PubMed or Europe PMC); those marked (abstract) were checked against the abstract only.

Barry RJ et al. 2007. Clin Neurophysiol. 10.1016/j.clinph.2007.07.028 (abstract) \
Bandyopadhyay A et al. 2026. Cereb Cortex 36:bhag002. 10.1093/cercor/bhag002 (full text) \
Biswal B et al. 1995. Magn Reson Med. 10.1002/mrm.1910340409 \
Bowman AD et al. 2017. J Clin Neurophysiol. 10.1097/WNP.0000000000000411 (abstract) \
Britz J et al. 2010. NeuroImage. 10.1016/j.neuroimage.2010.02.052 (abstract) \
Brookes MJ et al. 2011. PNAS. 10.1073/pnas.1112685108 \
de Munck JC et al. 2007. NeuroImage. 10.1016/j.neuroimage.2007.01.022 (abstract) \
de Pasquale F et al. 2010. PNAS. 10.1073/pnas.0913863107 \
Donoso et al. 2025. Front Syst Biol. 10.3389/fsysb.2025.1715692 \
Falahpour M et al. 2018. NeuroImage. 10.1016/j.neuroimage.2018.03.012 (abstract) \
Fox MD et al. 2005. PNAS. 10.1073/pnas.0504136102 \
Friston KJ et al. 2000. NeuroImage. 10.1006/nimg.2000.0630 \
Goldman RI et al. 2002. NeuroReport. 10.1097/00001756-200212200-00022 \
Gonçalves SI et al. 2006. NeuroImage. 10.1016/j.neuroimage.2005.09.062 (abstract) \
Herzog et al. 2026. Imaging Neurosci. 10.1162/IMAG.a.1160 \
Hiltunen T et al. 2014. J Neurosci. 10.1523/JNEUROSCI.0276-13.2014 \
Hipp JF et al. 2012. Nat Neurosci. 10.1038/nn.3101 (abstract) \
Hlinka J et al. 2010. NeuroImage. 10.1016/j.neuroimage.2010.06.002 (abstract) \
Horovitz SG et al. 2009. PNAS. 10.1073/pnas.0901435106 \
Jann K et al. 2010. PLoS One. 10.1371/journal.pone.0012945 \
Kilner JM et al. 2005. NeuroImage. 10.1016/j.neuroimage.2005.06.008 (abstract) \
Laufs H et al. 2003. PNAS. 10.1073/pnas.1831638100 \
Laufs H et al. 2003. NeuroImage. 10.1016/s1053-8119(03)00286-6 \
Li Y et al. 2024. NeuroBOLT. arXiv 2410.05341 \
Liu X et al. 2026. MEL (preprint). arXiv 2608.29304 \
Mantini D et al. 2007. PNAS. 10.1073/pnas.0700668104 \
Mehta N et al. 2025. Preprint. arXiv 2504.10752 \
Meir-Hasson Y et al. 2014. NeuroImage. 10.1016/j.neuroimage.2013.11.004 (abstract) \
Mo J et al. 2013. NeuroImage. 10.1016/j.neuroimage.2012.11.058 (abstract) \
Musso F et al. 2010. NeuroImage. 10.1016/j.neuroimage.2010.01.093 (abstract) \
Raichle ME et al. 2001. PNAS. 10.1073/pnas.98.2.676 \
Rosa MJ et al. 2010. NeuroImage. 10.1016/j.neuroimage.2009.09.011 (abstract) \
Scheeringa R et al. 2008. Int J Psychophysiol. 10.1016/j.ijpsycho.2007.05.017 (abstract) \
Stephan KE et al. 2007. NeuroImage. 10.1016/j.neuroimage.2007.07.040 \
Wong CW et al. 2013. NeuroImage. 10.1016/j.neuroimage.2013.07.057 (abstract) \
Wu GR et al. 2021. NeuroImage. 10.1016/j.neuroimage.2021.118591 \
Our results: `EFP-Confounds/results/` (REPORT.txt, BRIDGE.txt, TIMING_TABLE.txt, NATVIEW_INSIDE_OUTSIDE.txt), 2 to 3 October 2026.

= Glossary
#set text(size: 8.6pt)
#table(columns: (1fr, 3.4fr),
  [Term], [Meaning],
  [BOLD], [blood-oxygen-level-dependent fMRI signal],
  [DMN], [default mode network: PCC and precuneus, medial prefrontal, angular gyrus, lateral temporal, hippocampal formation],
  [HRF / blood curve], [the BOLD response to a brief burst of activity; SPM's canonical one peaks near 5 s],
  [Balloon model], [the equations in SPM that turn neuronal activity into blood flow, volume, deoxyhaemoglobin and BOLD; parameters transit, decay, epsilon],
  [FIR], [finite impulse response: one free value per delay, so the response shape is not assumed],
  [Power envelope], [how the strength of one EEG band rises and falls over seconds],
  [Infraslow], [below 0.1 Hz],
  [Global signal], [the average BOLD over the whole brain; strongly tied to arousal and physiology],
  [Ridge regression], [linear regression with a penalty that keeps weights small],
  [Leave one person out], [train on everyone else, test on the person left out],
  [IAAFT surrogate], [shuffled signal that keeps the original spectrum; a null model],
  [r], [Pearson correlation, #sym.minus 1 to 1, no unit],
  [Free energy], [SPM's score for comparing models; higher is better],
  [PEB], [parametric empirical Bayes: SPM's group model over people's DCM parameters],
)
