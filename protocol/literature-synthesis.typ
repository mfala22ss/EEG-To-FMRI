// Synthesis of the simultaneous EEG-fMRI literature (review database, 12,025 records) for the EEG-to-fMRI thesis.
// Build: typst compile literature-synthesis.typ "../Literature synthesis - EEG to fMRI.pdf"

#let ink = rgb("#1c2430")
#let accent = rgb("#9a3412")
#let cool = rgb("#0f5e73")
#let rule = rgb("#c9c3b6")
#let paper = rgb("#fbfaf6")

#set document(title: "What the EEG-fMRI literature tells this project", author: "Master thesis")
#set page(paper: "a4", margin: (x: 2.2cm, top: 2.4cm, bottom: 2.3cm), fill: paper,
  header: context { if counter(page).get().first() > 1 [
    #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #grid(columns: (1fr, 1fr), [Literature synthesis: EEG to fMRI], align(right)[Version 1, 4 October 2026])
    #v(-4pt) #line(length: 100%, stroke: 0.4pt + rule) ] },
  footer: context [ #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #align(center)[Page #counter(page).display() of #counter(page).final().first()] ])
#set text(font: "Charter", size: 10.2pt, fill: ink, lang: "en", region: "gb")
#set par(justify: true, leading: 0.6em, spacing: 0.9em)
#set heading(numbering: "1.1")
#show heading.where(level: 1): it => { v(6pt); set text(font: "Helvetica Neue", size: 14pt, weight: "bold", fill: ink)
  block(below: 9pt)[#text(fill: accent)[#counter(heading).display()] #h(6pt) #it.body] }
#show heading.where(level: 2): it => { set text(font: "Helvetica Neue", size: 10.8pt, weight: "bold", fill: ink)
  block(above: 13pt, below: 6pt)[#text(fill: accent)[#counter(heading).display()] #h(4pt) #it.body] }
#set table(stroke: (x, y) => if y == 0 { (bottom: 0.8pt + ink) } else { (bottom: 0.3pt + rule) }, inset: (x: 4.5pt, y: 4.2pt))
#show table.cell.where(y: 0): set text(font: "Helvetica Neue", size: 8.1pt, weight: "bold")
#show table: set text(size: 8.5pt)
#show table: set par(justify: false)
#let note(label, colour, body) = block(width: 100%, inset: (left: 10pt, y: 6pt, right: 6pt), stroke: (left: 2.2pt + colour), fill: colour.lighten(90%))[#text(font: "Helvetica Neue", size: 8.1pt, weight: "bold", fill: colour)[#label] #h(4pt) #body]
#let ours(b) = note("OUR DATA", cool, b)
#let fix(b) = note("CORRECTION TO OUR OWN CLAIMS", accent, b)
#let act(b) = note("ACTION", rgb("#3f6212"), b)

// ---------------------------------------------------------------- title
#v(1.5cm)
#text(font: "Helvetica Neue", size: 9pt, fill: accent, weight: "bold", tracking: 0.12em)[LITERATURE SYNTHESIS]
#v(6pt)
#text(font: "Helvetica Neue", size: 24pt, weight: "bold")[What the EEG-fMRI literature tells this project]
#v(3pt)
#text(size: 12.5pt)[Artefacts, prediction methods, frequency bands and blood responses, arousal, and biophysical models: read against every result we have]
#v(0.8cm)
#grid(columns: (auto, 1fr), column-gutter: 14pt, row-gutter: 6pt,
  text(fill: luma(110))[Source base], [the systematic-review search database (`simultaneous-eeg-fmri-history-confounds/refs.csv`): 12,025 records, 10,558 with abstracts; 3,447 tagged to 11 method themes; plus the earlier verified batch (Mantini 2007, Bandyopadhyay 2026, the three research reports of 3 October)],
  text(fill: luma(110))[How read], [five reading packs, one per theme group, every abstract in packs A to C read, every title in packs D and E scanned and about 290 of their abstracts read; 16 open full texts; SPM25 source on disk],
  text(fill: luma(110))[Checked], [the 14 references the conclusions rest on most were resolved on Crossref on 4 October 2026; other references are as given in the review database],
  text(fill: luma(110))[Limits], [the database was never screened; most papers were read by abstract; equations from full texts had their symbols stripped by the archive and were rebuilt from the papers' prose (marked)],
)
#v(0.7cm)
#block(width: 100%, inset: 12pt, stroke: 0.5pt + rule)[
  #text(font: "Helvetica Neue", weight: "bold", size: 9.5pt)[Seven conclusions] #v(3pt)
  + *Our results sit inside the literature, and our testing is stricter than most of it.* Almost no paper tests on held-out people or after removing body signals; we do both.
  + *The late whole-brain dip is mostly an arousal and blood-vessel response,* not an ordinary blood response: the same 7 to 10 s negative wave appears in Gu 2022 and Özbay 2019, where finger pulse amplitude (vessel narrowing) explains it best.
  + *The DMN-up, attention-down pattern with alpha and beta is replicated* across studies (Laufs 2003, Mantini 2007, Xavier 2025, three datasets), but whether it appears depends on removing the whole-brain signal; this must be stated as a condition.
  + *Our early 1 to 5 Hz and 29 to 45 Hz "rise" at 4 s is probably artefact:* head motion, eye movement, scanner sound and the helium pump all have documented effects in exactly those bands.
  + *The feature that most often beats plain band power is the spectral shift* (Kilner's root-mean-square frequency on a normalised spectrum), and a separable kernel (one blood curve per region times band weights) generalises better than free weights.
  + *Gallego-Rudolf's own authors found EEG-informed fMRI null with all 20 people,* and no heartbeat-cleaning method restored the outside-scanner spectrum; only alpha extracted through ICA kept alpha's behaviour. Our confirmation test must be read in that light.
  + *Within SPM, the late wave can be modelled* by passing the EEG drive through a slow two-stage integrator before the standard balloon model; this is a testable model, not a fudge.
]
#pagebreak()

// ---------------------------------------------------------------- map
= What was read
Structure (our grouping): five theme groups plus the earlier batch.

#table(columns: (1.4fr, 0.6fr, 0.8fr, 2.6fr),
  [Group], [Records], [Read in full], [Its job for this project],
  [A Artefacts (gradient, heartbeat)], [323], [all abstracts, 3 full texts], [how to clean scanner EEG and how cleaning distorts the spectrum],
  [B EEG predicts BOLD, joint analysis], [570], [all abstracts, 6 full texts], [which features and models work, which equations to adopt],
  [C Bands, blood response, microstates], [544], [all abstracts, 1 full text], [signs, timing and shape of EEG-to-BOLD responses],
  [D Arousal and networks], [1,705], [all titles, about 171 abstracts, 3 full texts], [what the whole-brain signal is; DMN and attention networks],
  [E Biophysical models, cross-modal connectivity], [925], [all titles, 122 abstracts, 4 full texts, SPM source], [how to build a haemodynamic model from EEG],
  [Earlier batch], [about 60], [verified 3 October], [benchmarks, DMN bands, SPM route],
)
About 40% to 75% of each group was on topic; the rest were clinical, task or off-topic records. The database also contains non-credible records (numerology-style preprints, a "holographic multiverse" paper) and one retracted paper (Chen 2021, 10.1155/2021/8478868); none is used here.

// ---------------------------------------------------------------- A
= Cleaning the EEG: artefacts
== Method families
#table(columns: (1.1fr, 1.5fr, 2.2fr, 1.6fr),
  [Family], [Key paper], [How it works], [Reported performance],
  [Average subtraction (AAS)], [Allen 1998 (heartbeat), Allen 2000 (gradient)], [subtract the average of neighbouring artefact epochs, time-locked to the scanner or the ECG], [gradient: spectra within 10 to 18% of artefact-free EEG],
  [Optimal basis set (OBS)], [Niazy 2005; adaptive OBS Marino 2018 (EGI saline net, 3 T)], [PCA over artefact epochs; fit the first components to each epoch and subtract], [residual heartbeat: adaptive OBS 5.5%, OBS 9.2%, AAS 12.5%, ICA 20.6%],
  [ICA], [Srivastava 2005; Mantini 2007; Debener 2006], [remove heartbeat-related independent components], [mixed: better than AAS in some studies, poorer for ERPs in others],
  [Overlap modelling], [de Munck 2012; Vincent 2007], [fit overlapping beats jointly by least squares], [better than AAS when heart rate varies; beats overlap in 22% (1.5 T) to 30% (3 T) of cases],
  [Harmonic regression], [Krishnaswamy 2016], [model the artefact as a sum of heart-rate harmonics plus slow drift, the EEG as an autoregressive process], [residual 3.6% vs OBS 13.5% vs AAS 18.6% (simulated)],
  [Reference sensors], [carbon-wire loops, reference layer, motion sensors], [record the artefact directly and regress it out], [best results, but hardware needed at recording time],
)
Equation of the optimal basis set (rebuilt from Marino 2018's prose): for epoch $e_k$ and the matrix $B$ of the first principal components, $hat(w)_k = arg min_w norm(e_k - B w)^2$ and the cleaned epoch is $e_k - B hat(w)_k$. The number of components is not settled (3 to 4 is common; Marino found 1 to 8 per channel).

== How artefacts distort the spectrum
- The closest evidence is Gallego-Rudolf 2022 (10.3389/fnins.2022.951321), the *same 20 people* as our Gallego-Rudolf dataset. Uncorrected heartbeat raised power in every band, most in theta and slow beta (13 to 17 Hz). None of seven cleaning methods restored outside-scanner absolute power in any band. Only alpha extracted through ICA kept the eyes-closed versus eyes-open alpha difference. Their EEG-informed fMRI analysis was null with all 20 people and was reported after dropping 5.
- Heartbeat artefact (150 to 200 µV) sits mainly below 20 Hz; its harmonics reach 10 Hz and above. Delta is driven mainly by baseline drift; beta and gamma by residual gradient artefact (Politte 2010, phantom).
- The helium pump was on in Gallego-Rudolf; it adds broadband and gamma artefact.

#ours[NeuroBOLT's slow share inside the scanner is 40% against 19% outside (PsiConnect); NatView's rises 35 to 44% in the same people. Gallego-Rudolf at Pz is 76% delta with a clear alpha peak in 2 of 15 people.]
#act[(1) Replace our average subtraction in Gallego-Rudolf with the optimal basis set (or its adaptive version), then ICA, before its fMRI is analysed. (2) Our window (#sym.minus 0.2 to +0.8 s) is longer than one beat above 60 per minute, so neighbouring beats leak into the template: shorten it to the beat interval. (3) Validate against the dataset's own outside-scanner and scanner-off recordings, as its authors did.]

// ---------------------------------------------------------------- B
= Predicting BOLD from EEG: features and models
== What has been tried
#table(columns: (1.2fr, 1.6fr, 1.6fr, 1.7fr),
  [Family], [Key papers], [Held-out test?], [Result],
  [Band power times a fixed blood curve], [Goldman 2002; Laufs 2003; many], [no], [maps; our version r 0.16],
  [Spectral shift (Kilner heuristic)], [Kilner 2005; Rosa 2010; Leite 2013; Sclocco 2014], [no, in-sample tests, 1 to 11 people], [beat total power and band models in Rosa; per-band version beat raw bands in Sclocco],
  [Data-driven kernel], [de Munck 2007; Prokopiou 2020; Wu 2010], [Prokopiou: within-scan cross-validation], [region-specific, often negative kernels],
  [EEG fingerprint], [Meir-Hasson 2014; Singer 2023], [Singer: external group of 14], [beats theta/alpha ratio],
  [Synchrony, complexity, microstates], [Abreu 2018, 2020; Babu Henry Samuel 2018], [partly], [microstates predicted dynamic connectivity states at 90%, not BOLD amplitude],
  [Multiway and joint decomposition], [Martínez-Montes 2004; Deligianni 2014], [Deligianni: prediction framework], [only the alpha component tracked fMRI],
  [Deep learning], [NeuroBOLT 2024; MEL 2026; Semenkov 2024], [yes (NeuroBOLT split 3:1:1; MEL leave one out)], [NeuroBOLT mean 0.473 over 7 regions (global 0.564, precuneus 0.496); MEL 0.439; plain lagged ridge 0.377],
)

== Equations worth adopting (sources marked)
+ *Total power* (Rosa 2010, full text): $"TP"(t) = sum_(f=1)^(40) P(t, f)$, with $P$ from a Morlet wavelet (factor 7).
+ *Root-mean-square frequency, the spectral shift* (Rosa 2010, Leite 2013, full text; formula rebuilt from prose): $"RMSF"(t) = sqrt(sum_f f^2 tilde(p)(t, f))$ with the normalised spectrum $tilde(p)(t, f) = P(t, f) \/ sum_f P(t, f)$. Rosa's ablations: normalising the spectrum is what matters; the square root is not.
+ *Per-band version* (Sclocco 2014, full text; rebuilt): $R_b(t) = sum_(f in b) f^2 tilde(p)(t, f)$, one input per band; using all five bands helped.
+ *Separable kernel* (Prokopiou 2020, full text): $y(n) = sum_m h(m) sum_(i=1)^Q a_i u_i(n - m)$ with $h(m) = sum_j b_j B_j(m)$ on a Laguerre basis: one blood curve per region times band weights. It beat nonlinear variants on cross-validated error.
+ *Relative BOLD* (Semenkov 2024): target = region minus the mean of all regions, to strip common cardiac and motion signal (the same idea as our "DMN minus whole brain").

#fix[NeuroBOLT's 0.473 is a mean over 7 regions including the global signal (0.564), from a single 3:1:1 split, with targets low-passed at 0.15 Hz. Our like-for-like numbers are whole brain 0.46 against their 0.564 and DMN 0.40 against their precuneus 0.496, on unfiltered fMRI and leave-one-person-out. We trail on the global signal; we cannot claim parity until their split and filtering are reproduced.]
#act[Add normalised-spectrum features (RMSF and the per-band version, about 11 inputs); try a separable kernel instead of 2,860 free weights; then reproduce NeuroBOLT's exact split and filtering for a fair benchmark.]

// ---------------------------------------------------------------- C
= Frequency bands and the blood response
== Signs and timing
#table(columns: (1.4fr, 0.9fr, 0.9fr, 2.4fr),
  [Paper], [State], [Band], [Finding],
  [Goldman 2002; Laufs 2003; Gonçalves 2006], [rest, eyes closed], [alpha], [cortex lower, thalamus and insula higher; one of 7 people only positive (Gonçalves)],
  [de Munck 2007], [rest, eyes closed, 16], [alpha], [shape-free response: thalamus positive and a few seconds earlier than cortex; immediate positive correlation at the eyeball],
  [Feige 2005], [eyes open/closed], [alpha], [cortex fits a canonical curve (about 6 s); thalamus about 2.5 s],
  [Moosmann 2003], [rest], [alpha], [cross-correlation peak at about 8 s],
  [Feige 2016], [rest], [all], [BOLD rises often *precede* EEG power by seconds],
  [Xavier 2025 (full text, 42 people, 3 datasets)], [rest], [all], [alpha-DMN positive at 4 to 8 s; alpha-visual and alpha-attention negative; beta-attention negative at 4 to 6 s; delta-DMN negative],
  [Jacob 2025], [rest], [alpha], [posterior DMN, thalamus, brainstem at 0 to 2 s; anterior DMN at 4 to 6 s],
  [Mo 2012], [eyes open vs closed], [alpha], [alpha-DMN positive with eyes open only, none with eyes closed (with global signal removed)],
)
#ours[Supported: 8 to 22 Hz lower whole-brain fMRI (Goldman, Laufs, Tagliazucchi); DMN up and attention down after removing the whole-brain signal (Xavier, Mantini, Laufs); DMN part near a normal curve (Xavier, Jacob). Contradicted in part: Mo 2012 found no eyes-closed alpha-DMN link. New: the direct test that person-level timing is not predictable from EEG summaries.]

== The early 1 to 5 Hz and 29 to 45 Hz "rise"
Physiological precedent exists (delta with visual networks at 2 to 8 s, Xavier), but so does strong artefact precedent: EEG below 20 Hz tracks head motion below 0.2 mm and theta-BOLD correlations "reflect motion" (Fellner 2016); motion spikes predict BOLD once convolved (Jansen 2011); an eye-movement component correlates with the DMN (Prestel 2018); scanner sound and the helium pump add gamma.
#act[Re-test the early rise with head-motion, eye (Fp1/Fp2) and heartbeat regressors; drop it from the model if it disappears.]

// ---------------------------------------------------------------- D
= The whole-brain signal: arousal and blood vessels
== The late negative wave has a name
#table(columns: (1.5fr, 1.4fr, 2.2fr, 0.8fr),
  [Paper], [Arousal measure], [What BOLD does], [Lag],
  [Gu 2022 (full text, 27)], [EEG alpha, heart rate, breathing, finger pulse], [alpha: dorsal cingulate (0 s), thalamus (2.1 s) positive, then a widespread negative fall strongest in sensory and motor cortex; mostly with eyes closed], [about 7 s],
  [Özbay 2019 (full text, 11)], [K-complexes, finger pulse amplitude], [grey-matter fMRI falls after pulse amplitude falls (r 0.62)], [about 10 s],
  [Falahpour 2018 (full text)], [alpha/(delta+theta)], [vigilance correlates negatively with the global signal; stronger with eyes closed], [convolved],
  [Liu 2018], [macaque field potentials; HCP], [global transients = arousal drops, with opposite changes in basal forebrain and thalamus], [],
  [Wen 2016], [broadband EEG power], [global fMRI follows broadband power], [about 5 s],
  [Yuan 2013], [respiration], [alpha power covaries with breathing, especially eyes closed; removing it weakens alpha-BOLD], [],
)
Gu 2022 concludes that "sympathetic vasoconstriction may be the main contributor to the late, widespread signal reductions". Bolt 2025 shows the global pattern survives clamping of breathing CO#sub[2], so breathing alone is not the cause; Wen 2016 and Liu 2018 point to a neural trigger.
#ours[Our dip (negative, 8 to 11 s, whole brain, eyes closed only) matches Gu 2022 point for point. Removing heart and fluid signals cut prediction from 0.40 to 0.31 (variance 0.16 to 0.10). Finger pulse amplitude, the best single predictor in Özbay 2019, is not in our cleaning set.]

== Handling the whole-brain signal
Evidence cuts both ways: removing it keeps alpha and beta network structure while stripping heart and breathing effects (Xifra-Porxas 2024), but the global signal also carries real vigilance information (Wong 2013), and without removal Falahpour found DMN-vigilance correlations *negative*. Our recommendation (analysis): model the arousal wave explicitly with its own free kernel (driven by EEG plus heart rate, breathing and pulse amplitude), fit networks on what is left, and report every network result both with and without removal.
#fix[Our "DMN up with alpha and beta" holds *after* removing the whole-brain signal; without it the DMN goes down (#sym.minus 0.049). The thesis must state the result as conditional on that step.]
#act[Check which datasets recorded finger pulse (PPG) and respiration; add pulse amplitude and respiratory volume with their response functions as competing predictors of the late wave. Eyes-open failure is probably low arousal variation plus the wrong marker (Falahpour 2018; Gu 2022), not absent coupling.]

// ---------------------------------------------------------------- E
= A haemodynamic model from EEG inside SPM
== Model families
#table(columns: (1.3fr, 2fr, 1.4fr, 1.2fr),
  [Family], [What it does], [Validation], [In SPM25?],
  [Balloon model (spm_fx_fmri)], [activity to flow, volume, deoxyhaemoglobin, BOLD; only decay, transit and epsilon free; autoregulation fixed at 0.32], [standard], [yes],
  [Neurovascular DCM (Jafarian 2020)], [EEG/MEG DCM drives, weighted, into the balloon model], [one person, auditory], [toolbox/NVC; evoked data only],
  [EEG-informed priors (Wei 2020)], [EEG DCM posteriors as fMRI DCM priors], [synthetic only], [yes (DCM)],
  [Connectome models (Schirner 2018)], [EEG source activity injected into a whole-brain model], [15 people, beat noise-driven controls], [no (TVB)],
  [Separable data-driven kernel (Prokopiou 2020)], [region HRF times band weights], [within-scan], [buildable],
)
SPM's balloon model (equations read in spm_fx_fmri.m, SPM25): $dot(s) = x - kappa s - gamma (f - 1)$, $dot(f) = s$, $tau dot(v) = f - v^(1\/alpha)$, $tau dot(q) = f E(f)\/E_0 - v^(1\/alpha) q \/ v$ with $E(f) = 1 - (1 - E_0)^(1\/f)$; $kappa = 0.64$, $gamma = 0.32$, $tau = 2$ s, $alpha = 0.32$, $E_0 = 0.4$ (SPM works on log flow, volume and deoxyhaemoglobin; written here in plain form).

== What a negative, late wave could be inside this model
Simulated with SPM's own equations: the default balloon peaks at 4.5 s with an undershoot trough near 12.8 s; even an extreme transit time only moves the peak to about 10 s with an implausible shape. A sign-inverted EEG drive passed through a *two-stage leaky integrator* (time constant about 4 s) before the default balloon reproduces a trough at about 11 s with no positive lobe. The late wave is therefore consistent with a slow intermediate state (arousal or neuromodulation) upstream of normal blood flow, without abnormal vessels.
#fix[Our balloon fit of the DMN-specific curve (transit 3 s, decay 0.5) was an *unconstrained* grid search; under SPM's priors (variance 1/256 on log transit) transit 3 s lies about 6.5 prior standard deviations from the mean. It must be reported as unconstrained, not as "near SPM defaults". Also, the 11 s trough falls where the balloon's own undershoot sits: check it is not the undershoot of an unmodelled positive response.]

== Recommended route (MATLAB and SPM only)
+ Confounds first: vigilance score, respiration, heart rate, pulse amplitude, fourth-ventricle signal.
+ Drives: normalised-spectrum features (RMSF, per-band) per region or electrode.
+ Generative model: SPM's balloon equations with two inputs: a local drive (weighted band features) and a slow arousal pathway (two-stage integrator with a free time constant, entering with a free sign); invert with spm_nlsi_GN and shrinkage priors.
+ Compare by free energy: no slow pathway; slow pathway; freed autoregulation; pure delay.
+ Group level with PEB; validate by predicting held-out people against a canonical-curve and a free-delay baseline.
+ Cross-modal check (secondary): EEG and fMRI connectomes agree at about r 0.3, strongest in beta (Wirsich 2021, 72 people, 1.5 to 7 T).

// ---------------------------------------------------------------- actions
= What to do next, ranked
#table(columns: (0.25fr, 2.6fr, 1.4fr, 0.9fr),
  [], [Action], [Why], [Cost],
  [1], [Gallego-Rudolf: switch heartbeat cleaning to the optimal basis set plus ICA, shorten the beat window, validate on its outside and scanner-off recordings; decide before its fMRI exists], [its own authors' null; our drift-heavy spectra], [hours],
  [2], [Add pulse amplitude, respiration and heart-rate response functions as competitors for the late wave], [Gu 2022, Özbay 2019], [hours, if recorded],
  [3], [Re-test the early 1 to 5 Hz rise against motion and eye regressors], [Fellner 2016, Prestel 2018], [hour],
  [4], [Add normalised-spectrum features and a separable kernel; re-run leave one person out], [Rosa 2010, Sclocco 2014, Prokopiou 2020], [hours],
  [5], [Reproduce NeuroBOLT's split and 0.15 Hz filtering for a fair benchmark], [like-for-like comparison], [hours],
  [6], [Report every network result with and without whole-brain removal], [Mo 2012, Falahpour 2018], [minutes],
  [7], [SPM balloon model with a slow arousal pathway, compared by free energy, group by PEB], [Section 6], [days],
)

// ---------------------------------------------------------------- refs
= Key references
#set text(size: 8.2pt)
#set par(justify: false, spacing: 0.45em)
Checked on Crossref on 4 October 2026: Gu 2022, NeuroImage, 10.1016/j.neuroimage.2022.119720; Özbay 2019, Commun Biol, 10.1038/s42003-019-0659-0; Xavier 2025, Imaging Neurosci, 10.1162/imag.a.37; Gallego-Rudolf 2022, Front Neurosci, 10.3389/fnins.2022.951321; Prokopiou 2020, bioRxiv, 10.1101/2020.06.29.178483; Sclocco 2014, Front Hum Neurosci, 10.3389/fnhum.2014.00186; Semenkov 2024, bioRxiv, 10.1101/2024.11.20.624528; Marino 2018, Sci Rep, 10.1038/s41598-018-27187-6; Yuan 2013, NeuroImage, 10.1016/j.neuroimage.2013.04.068; Krishnaswamy 2016, NeuroImage, 10.1016/j.neuroimage.2015.06.088; Wirsich 2021, NeuroImage, 10.1016/j.neuroimage.2021.117864; Mullinger 2014, NeuroImage, 10.1016/j.neuroimage.2014.02.029; Wen 2016, J Neurosci, 10.1523/jneurosci.0187-16.2016; Jafarian 2020, NeuroImage, 10.1016/j.neuroimage.2020.116734.

Verified on 3 October 2026 (earlier batch): Goldman 2002, 10.1097/00001756-200212200-00022; Laufs 2003, 10.1073/pnas.1831638100 and 10.1016/s1053-8119(03)00286-6; Mantini 2007, 10.1073/pnas.0700668104; Jann 2010, 10.1371/journal.pone.0012945; de Munck 2007, 10.1016/j.neuroimage.2007.01.022; Kilner 2005, 10.1016/j.neuroimage.2005.06.008; Rosa 2010, 10.1016/j.neuroimage.2009.09.011; Niazy 2005, 10.1016/j.neuroimage.2005.06.067; Allen 1998, 10.1006/nimg.1998.0361; Liu 2018, 10.1038/s41467-017-02815-3; Wong 2013, 10.1016/j.neuroimage.2013.07.057; Falahpour 2018, 10.1016/j.neuroimage.2018.03.012; Mo 2013, 10.1016/j.neuroimage.2012.11.058; Li 2024 NeuroBOLT, arXiv 2410.05341; Liu 2026 MEL, arXiv 2608.29304; Stephan 2007, 10.1016/j.neuroimage.2007.07.040; Bandyopadhyay 2026, 10.1093/cercor/bhag002.

As recorded in the review database (DOI not separately resolved): Fellner 2016, 10.1016/j.neuroimage.2016.03.031; Prestel 2018, 10.3389/fnhum.2018.00478; Jansen 2011, 10.1016/j.neuroimage.2011.06.094; Feige 2005, 10.1152/jn.00721.2004; Feige 2016, 10.1016/j.neuroimage.2016.09.027; Moosmann 2003, 10.1016/s1053-8119(03)00344-6; Jacob 2025, 10.1016/j.bpsc.2025.11.002; Bolt 2025, 10.1038/s41593-025-01945-y; Xifra-Porxas 2024, 10.1101/2024.04.18.590163; Schirner 2018, 10.7554/eLife.28927; Wei 2020, 10.1016/j.neuroimage.2020.116595; de Munck 2012, 10.1016/j.neuroimage.2012.09.022.

= Words used
#set text(size: 8.8pt)
#table(columns: (1fr, 3.4fr),
  [Word], [Meaning],
  [Optimal basis set (OBS)], [heartbeat-artefact removal that fits the main artefact shapes (from PCA) to each beat],
  [ICA], [independent component analysis: splits signals into independent sources],
  [Spectral shift / RMSF], [how far power has moved toward faster rhythms; root-mean-square frequency of the normalised spectrum],
  [Separable kernel], [one blood curve per region multiplied by band weights, instead of a free weight for every band at every delay],
  [Global signal], [average fMRI over the whole brain; tied to arousal and body signals],
  [Vasoconstriction], [narrowing of blood vessels, driven by the sympathetic nervous system],
  [PPG / pulse amplitude], [finger pulse size; falls when vessels narrow],
  [Leaky integrator], [a slow accumulator that smooths and delays its input; two in a row give a slow, delayed wave],
  [Balloon model], [SPM's equations turning activity into blood flow and the fMRI signal],
  [Prior standard deviation], [how far SPM expects a parameter to move from its default before penalising it],
  [Free energy], [SPM's score for comparing models; higher is better],
  [PEB], [parametric empirical Bayes, SPM's group model over people],
)
