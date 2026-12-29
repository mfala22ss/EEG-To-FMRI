// Full synthesis of the simultaneous EEG-fMRI review database: every one of the 12,025 records.
// Build: typst compile full-review-synthesis.typ "../Full review synthesis - simultaneous EEG-fMRI.pdf"

#let ink = rgb("#1c2430")
#let accent = rgb("#9a3412")
#let cool = rgb("#0f5e73")
#let rule = rgb("#c9c3b6")
#let paper = rgb("#fbfaf6")

#set document(title: "Simultaneous EEG-fMRI: the whole review database, synthesised", author: "Master thesis")
#set page(paper: "a4", margin: (x: 2.1cm, top: 2.3cm, bottom: 2.2cm), fill: paper,
  header: context { if counter(page).get().first() > 1 [
    #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #grid(columns: (1fr, 1fr), [Full review synthesis: simultaneous EEG-fMRI], align(right)[Version 1, 4 October 2026])
    #v(-4pt) #line(length: 100%, stroke: 0.4pt + rule) ] },
  footer: context [ #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #align(center)[Page #counter(page).display() of #counter(page).final().first()] ])
#set text(font: "Charter", size: 10pt, fill: ink, lang: "en", region: "gb")
#set par(justify: true, leading: 0.58em, spacing: 0.85em)
#set heading(numbering: "1.1")
#show heading.where(level: 1): it => { v(4pt); set text(font: "Helvetica Neue", size: 13.5pt, weight: "bold", fill: ink)
  block(below: 8pt)[#text(fill: accent)[#counter(heading).display()] #h(6pt) #it.body] }
#show heading.where(level: 2): it => { set text(font: "Helvetica Neue", size: 10.6pt, weight: "bold", fill: ink)
  block(above: 12pt, below: 6pt)[#text(fill: accent)[#counter(heading).display()] #h(4pt) #it.body] }
#set table(stroke: (x, y) => if y == 0 { (bottom: 0.8pt + ink) } else { (bottom: 0.3pt + rule) }, inset: (x: 4pt, y: 3.8pt))
#show table.cell.where(y: 0): set text(font: "Helvetica Neue", size: 7.9pt, weight: "bold")
#show table: set text(size: 8.3pt)
#show table: set par(justify: false)
#let note(label, colour, body) = block(width: 100%, inset: (left: 9pt, y: 5pt, right: 6pt), stroke: (left: 2.2pt + colour), fill: colour.lighten(90%))[#text(font: "Helvetica Neue", size: 7.9pt, weight: "bold", fill: colour)[#label] #h(4pt) #body]
#let ours(b) = note("FOR THIS THESIS", cool, b)
#let caveat(b) = note("CAVEAT", accent, b)

// ---------------------------------------------------------------- title
#v(1.3cm)
#text(font: "Helvetica Neue", size: 9pt, fill: accent, weight: "bold", tracking: 0.12em)[FULL REVIEW SYNTHESIS]
#v(5pt)
#text(font: "Helvetica Neue", size: 23pt, weight: "bold")[Simultaneous EEG-fMRI: the whole review database, synthesised]
#v(3pt)
#text(size: 12pt)[Every one of the 12,025 records in `search-report.html`, read and classified, then synthesised by the review's own questions and by method theme, with what it means for predicting resting fMRI from EEG]
#v(0.7cm)
#grid(columns: (auto, 1fr), column-gutter: 13pt, row-gutter: 5.5pt,
  text(fill: luma(110))[Source], [`output/simultaneous-eeg-fmri-history-confounds/search-report.html` (generated 3 October 2026): the protocol, search strings, PRISMA flow, screening and methodology audit sections, and its embedded record set],
  text(fill: luma(110))[Coverage], [all 12,025 records: 7,208 with abstracts read in full by 12 reading agents (about 620 each); 4,817 without usable abstracts judged from the title by one agent; one annotation line per record, checked against the record list (0 missing, 0 duplicated)],
  text(fill: luma(110))[Plus], [the earlier verified batch (three research reports, five theme reports, Mantini 2007, Bandyopadhyay 2026) and full texts read on 3 and 4 October],
  text(fill: luma(110))[Files], [complete catalogue `EFP-Confounds/results/literature_full_catalogue.csv` (12,025 rows: decision, our classification, design, finding, method); appendix table of the 619 high-relevance records at the end of this document],
  text(fill: luma(110))[Limits], [findings are as stated in abstracts, not checked against full texts except where marked; classification is one reader's judgement per record; references not re-resolved here unless listed in Section 11 as checked],
)
#v(0.6cm)
#block(width: 100%, inset: 11pt, stroke: 0.5pt + rule)[
  #text(font: "Helvetica Neue", weight: "bold", size: 9.3pt)[What the whole database says, in eight points] #v(2pt)
  + *About 3,270 of the 12,025 records are genuinely simultaneous EEG-fMRI work*, 1,950 are useful context, 6,800 are off-topic. The automated screening mixed these: of its 6,585 "unsure" records, 1,423 are core and 3,580 off-topic; of its 3,350 exclusions, 12 are core (mostly sleep studies that never name the EEG).
  + *Output grew from single papers per year in the 1990s to 120 to 200 per year since 2007*; the first in-scanner EEG report is Ives 1993; epilepsy (about 700 core records), task/ERP studies (about 370) and artefact methods (about 300) dominate.
  + *Resting EEG and fMRI agree on direction, weakly:* eyes-closed alpha goes with lower BOLD in visual and attention cortex and higher in thalamus; alpha and beta go with higher DMN BOLD relative to the rest; delta with lower DMN. Effects are small, vary between and within people, and depend on eyes state and vigilance.
  + *Arousal and body signals are the largest shared driver:* half of eyes-closed participants leave wakefulness within 5 minutes; widespread late BOLD dips follow arousal changes and vessel narrowing.
  + *The blood response is not fixed:* it varies by region, person, state and band; posterior DMN and thalamus respond in 0 to 2 s, anterior DMN in 4 to 6 s; data-driven and region-specific kernels repeatedly beat the canonical curve.
  + *Prediction of fMRI from EEG has a realistic ceiling near r 0.2 to 0.5,* depending on target and test; across people it falls (Feo 2025: 0.43 within, 0.24 across); connectome-level agreement is about r 0.3.
  + *Biophysical routes exist and some run in SPM* (multimodal and neurovascular DCM, neural mass plus balloon models), but almost all are validated on tasks, simulations or a handful of people.
  + *There are now at least ten open simultaneous datasets* with rest, several with eyes-closed rest and physiological recordings, enough for a held-out test this thesis does not yet have.
]
#pagebreak()

// ---------------------------------------------------------------- 1
= The HTML report and its five questions
The report is the output of a scoping review with a bibliometric arm (protocol, 2 October 2026). Its key questions: *KQ1* who first recorded EEG during MRI and how it spread; *KQ2* why record simultaneously and why not; *KQ3* what the confounds are and how they are mitigated; *KQ4* publications per year; *KQ5* what is known. Framing: PCC; reporting PRISMA-ScR with BIBLIO.

#table(columns: (1.3fr, 3fr),
  [Report section], [What it contains],
  [Search strings], [three concept blocks (EEG, MR, simultaneity) plus artefact (S2) and pre-2000 (S3) supplements; PubMed pilot: 3,462 core records, seed recall 21 of 21 once proximity terms were added (the first draft missed Ives 1993)],
  [Databases], [24,174 records from PubMed, Web of Science, Scopus, Europe PMC, OpenAlex, arXiv and two connectors; Embase, CORE and Semantic Scholar failed; IEEE Xplore and 1990s ISMRM proceedings not searched (manual)],
  [Deduplication], [12,149 duplicates removed (DOI 11,449; fuzzy 367); 12,025 records; 1,434 without abstract; 7 retracted DOIs; 199 with corrections],
  [Screening], [one automated, rule-based pass labelled "single-reviewer, rule-based, provisional": include 2,090, exclude 3,350, unsure 6,585; no human second screen, no error rate],
  [Seed recall], [21 of 22; Huang-Hellinger 1995 (Hum Brain Mapp 3:13-23) is in no database],
  [Methodology audit], [10 of 15 canonical review steps covered, 4 partial, 2 missing (data cleaning, updating)],
)
#caveat[Because the screening was rule-based and provisional, this synthesis did its own record-by-record reading. The counts below replace the report's include/unsure/exclude split for content purposes; they are still a single reader's judgement per record, not a dual-screened review.]

// ---------------------------------------------------------------- 2
= What the 12,025 records actually are
#table(columns: (1.2fr, 0.8fr, 0.8fr, 0.8fr, 0.8fr),
  [Report's screening], [Core (simultaneous)], [Related], [Off-topic], [Unclear],
  [include (2,090)], [1,839], [222], [29], [0],
  [unsure (6,585)], [1,423], [1,575], [3,580], [7],
  [exclude (3,350)], [12], [155], [3,165], [18],
  [*all (12,025)*], [*3,274*], [*1,952*], [*6,774*], [*25*],
)
Of the 3,274 core records, 2,496 were judged from abstracts and 778 from titles alone (mostly conference abstracts). Core records by theme: epilepsy 702; task and ERP studies 369; gradient and heartbeat artefact 301; sleep 259; fusion and joint methods 197; hardware and safety 149; other clinical 118; blood response and biophysical models 116; DMN and resting networks 116; cross-modal connectivity 102; resting EEG-informed fMRI 102; reviews 101; vigilance and arousal 96; neurofeedback 91; animal 73; prediction of fMRI from EEG 72; physiological confounds 34; history 28; MR image quality with EEG 27.

*Quality problems found while reading:* duplicate clusters (one eLife paper appears up to 15 times as versions, reviews and assessments), preprint plus journal pairs, about 30 peer-review documents and contents pages, records whose title and abstract belong to different papers (at least 12), garbled abstracts, and a tail of non-credible items (numerology-style "laws", pseudo-equations, a claim of "concurrent EEG" across 14,376 UK Biobank, HCP and ADNI subjects, accuracies of 99 to 100% on unrelated datasets). One abstract contained instruction-like text; it was treated as data and not acted on. Retracted: Chen 2021 and Wei 2020 (both in Complexity). All flags are in the catalogue.

// ---------------------------------------------------------------- 3
= KQ1 and KQ4: history and growth
*First reports.* The earliest record of MRI and EEG "displayed simultaneously" (Torello 1987) is co-display, not concurrent recording. The first EEG recorded during echo-planar MRI is Ives 1993 ("as far as we are aware, has not been previously accomplished"), followed by Hill 1995 (EEG during gradient-echo EPI is feasible; movement and pulse artefacts can mimic epileptic activity), Huang-Hellinger 1995 (absent from every database), Warach 1996 (EEG-triggered fMRI in epilepsy), Lemieux 1997 (patient safety), Allen 1998 and 2000 (pulse and gradient artefact subtraction), Bonmassar 1999 (first simultaneous evoked potentials with 64 channels at 3 T) and Lemieux 2001 (continuous event-related EEG-fMRI). The 1990s are almost entirely epilepsy and feasibility; resting rhythms enter with Goldman 2002 and Laufs 2003.

*Growth (core records with abstracts, by decade):* 1990s 23; 2000s 460; 2010s 1,150; 2020s to date 860. Per year (all core): single figures to 1998, 25 in 1999, 66 in 2004, about 120 to 180 per year from 2007, and a rise to about 200 in 2025 driven by datasets, preprints and machine learning.
#caveat[These counts include duplicates and title-only judgements; they are an approximation for KQ4, not the protocol's fixed bibliometric series.]

// ---------------------------------------------------------------- 4
= KQ2: why record together, and why not
*For:* the same brain state in both measurements (spontaneous rhythms, vigilance, sleep, epileptic discharges cannot be reproduced across sessions); single-trial coupling of EEG and BOLD; source localisation constrained by fMRI. *Against:* artefacts in both modalities; set-up time; reduced EEG quality inside the scanner (supine posture and scanner noise lower EEG power in all bands, Grieder 2022; inside-MR EEG changes power and connectivity, van de Velden 2023; the static field raises theta, Toyomaki 2007); reduced fMRI temporal SNR from the cap (6 to 11% at 7 T, Martinez 2024); heating risk with high-SAR sequences. Many "fusion" papers in the database used separate sessions; several show that the two modalities can reach different conclusions about the same question (Lygo 2020; Itthipuripat 2019; Hallett 2005, where BOLD missed inhibition that EEG showed).
#ours[For spontaneous resting coupling, simultaneity is unavoidable: our PsiConnect result (EEG recorded apart, no prediction) is the clean negative control the literature implies.]

// ---------------------------------------------------------------- 5
= KQ3: confounds and their mitigation
== EEG side
#table(columns: (1.1fr, 2.6fr, 1.6fr),
  [Problem], [What the records show], [Best mitigation reported],
  [Gradient artefact], [average subtraction (Allen 2000) works when the clock is synchronised (Mandelkow 2006); templates can absorb pulse-artefact residue (Steyrl 2018); about 15% of recent studies do not describe their method (Bullock 2021)], [synchronised clocks, average subtraction, adaptive filtering],
  [Heartbeat (pulse) artefact], [150 to 200 µV, mainly below 20 Hz; grows with field strength and head rotation (restraint cut it 61%); residuals remain after every method and distort all bands (Gallego-Rudolf 2022, our dataset's own authors)], [optimal basis set (adaptive version best, residual 5.5% vs 12.5% for averaging, Marino 2018), plus ICA; harmonic regression; carbon-wire loops or reference layers when available],
  [Motion], [head motion below 0.2 mm creates spurious low-frequency EEG-BOLD correlations (Fellner 2016)], [motion regressors, reference sensors],
  [Helium pump, scanner sound], [broadband and gamma contamination], [pump off; avoid gamma claims],
)
== fMRI side and physiology
EEG equipment costs some image quality (tSNR loss; region-specific, Schrooten 2018). Physiology enters BOLD directly: heart rate correlates with fMRI outside the DMN with non-canonical responses (de Munck 2008); a finger-pulse-height regressor removed 30% of false alpha activations (van Houdt 2010); cardiac effects touch about 25% of grey matter (Liston 2006); systemic physiology explains far more global-signal variance than EEG (Xifra-Porxas 2024, 2025); and ECG-derived respiration can stand in for a missing breathing belt (Esteves 2025). But EEG is itself coupled to breathing (Shams 2020, 2021; Yuan 2013), so removing respiration can remove neural signal too.
== Interpretive confounds
Vigilance (Section 7), blood-response variability (Section 8), band collinearity (alpha and beta maps look alike because the bands move together, de Munck 2009), and non-stationarity (alpha-BOLD coupling present in only about 10% of 16 s windows, Mayhew 2017; RSN-EEG patterns drift within a 34 min scan, Meyer 2012).

// ---------------------------------------------------------------- 6
= KQ5: resting state, the DMN and frequency bands
- *Alpha at rest, eyes closed:* lower BOLD in occipital, parietal and frontal cortex, higher in thalamus and insula (Goldman 2002; Laufs 2003; Ritter 2004, 2010; Feige 2005; Vaudano 2017, n = 60; Hampejs 2026). Thalamus splits by nucleus: pulvinar negative, anterior and mediodorsal positive (Liu 2012). Alpha frequency can matter more than alpha power (Babu Henry Samuel 2018, n = 59).
- *DMN:* alpha and beta positive (Laufs 2003 PNAS, beta 17 to 23 Hz; Mantini 2007; Jann 2010; Xavier 2025 across 42 people and three field strengths; Rusiniak 2018 with PCC alpha bursts); delta negative (Xavier 2025; Hlinka 2010, where band power explained 70% of DMN connectivity across people); frontal theta negative with eyes open (Scheeringa 2007). Disagreements: no eyes-closed alpha-DMN link (Mo 2012), opposite signs within DMN subcomponents (Bowman 2015, 2017), no DMN microstate (Britz 2010) against yes (Musso 2010; Yuan 2012), and intracranial evidence both against (Duncan 2013) and for (Fahoum 2013; Foster 2015; Das 2022, intra-DMN coupling below 4 Hz).
- *Infraslow and aperiodic activity:* full-band EEG below 0.1 Hz tracks resting networks (Hiltunen 2014; Grooms 2015; Keinänen 2018); aperiodic power links to salience and cerebellar networks, minimally to the DMN (Jacob 2021).
- *Gamma:* positive with BOLD in intracranial work (Conner 2011; Scheeringa 2011) and with the global signal at the scalp (Huang 2018, 30 to 45 Hz), but scalp gamma inside a scanner is unreliable.
#ours[Our results (whole-brain dip with alpha and beta; DMN relatively up and dorsal attention down after removing the whole-brain signal; Mantini's five predictions confirmed) match the majority view. The Mo 2012 disagreement and the Bowman sub-component signs are the ones to address in the thesis.]

// ---------------------------------------------------------------- 7
= Vigilance, sleep and the whole-brain signal
- *Drift into sleep:* about half of 55 eyes-closed participants left wakefulness within 5 minutes (Laufs 2012); sleep stages are decodable from thalamocortical connectivity at over 0.8 accuracy (Tagliazucchi 2012); vigilance classification from fMRI matches the global signal alone (Chand 2018).
- *Global signal and arousal:* global-signal amplitude falls with EEG vigilance (Wong 2013); widespread transients mark arousal drops with opposite basal-forebrain changes (Liu 2018; Chang 2016); an orderly cascade of salience/DMN, autonomic and global changes with a negative sensory-weighted fall at about 7 s (Gu 2022); grey-matter BOLD follows finger-pulse drops (vessel narrowing) at about 10 s (Özbay 2018, 2019); the global pattern survives CO#sub[2] clamping (Bolt 2025); fourth-ventricle inflow explains half of the global-signal rise in drowsiness (González-Castillo 2021, 2022); arousal affects global connectivity as an inverted U driven by the locus coeruleus (Tong 2025).
- *Sleep:* slow waves drive blood volume and fluid oscillations (Fultz 2019); DMN connectivity persists in light sleep and loosens in deep sleep (Horovitz 2008; Sämann 2011; Larson-Prior 2009); delta power tracks the breakdown of inter-module connectivity (Tagliazucchi 2013).
#ours[This is the mechanism behind our late, negative whole-brain kernel (11 s, not fittable by the balloon model): an arousal and sympathetic vascular response. The datasets that recorded finger pulse (Section 10) let it be tested directly.]

// ---------------------------------------------------------------- 8
= The blood response and biophysical models
- *Variability:* across regions, people, states and bands (Handwerker; de Munck 2007; Proulx 2014; Beers 2015; Cai 2025 epilepsy HRF library with four shape groups); lags of 0 to 2 s in posterior DMN and thalamus versus 4 to 6 s in anterior DMN (Jacob 2025, 103 people); positive EEG-BOLD at 6 to 8 s and negative at 20 to 26 s (Elshahabi 2022); BOLD often precedes EEG power (Feige 2016); resting HRF shape changes between eyes open and closed (Wu 2015); later-peaking curves fit negative BOLD better (Bagshaw 2004).
- *Data-driven kernels:* EEG-to-BOLD transfer functions without a fixed HRF (Sato 2010); region-specific kernels from tensor decomposition (Mann-Krzisnik 2022); separable band-times-HRF models where linear is enough at rest (Prokopiou 2020, 2022); convolutional sparse coding events with consistent HRFs (Prokopiou 2020b).
- *Feature choice:* the balance of high versus low frequencies, not total power (Kilner 2005; Rosa 2010; Leite 2013; Sclocco 2014); relative band power beats absolute (Labounek 2015); decomposed spatio-spectral patterns beat standard bands (Mareček 2016, 2017; Lamoš 2018).
- *Biophysical models:* neural mass plus metabolic-haemodynamic models (Sotero 2007; Riera 2005 to 2007; Babajani-Feremi 2010; Voges 2010); neural field theory where alpha and BOLD share a cause rather than cause each other (Pang 2018); multimodal and neurovascular DCM in SPM (Friston 2017; Jafarian 2020; Wei 2020); EEG source power linear in the balloon model's neuronal input (Wan 2006); nonlinear EEG-source to neuronal-efficacy mapping (Duru 2011); connectome models driven by EEG sources predicting individual resting fMRI over 20 minutes (Schirner 2017, 2018).
#caveat[Almost all biophysical validations use tasks, simulations or fewer than 20 people; none in the database fits a resting, eyes-closed, held-out test.]

// ---------------------------------------------------------------- 9
= Predicting fMRI from EEG
#table(columns: (1.5fr, 1.6fr, 1.3fr, 1.6fr),
  [Study], [Target, data], [Test], [Result],
  [Meir-Hasson 2013; Keynan 2016; Singer 2023], [amygdala, striatum fingerprints], [within; one external group], [beats theta/alpha ratio],
  [Sato 2010], [occipital BOLD, rest], [within], [transfer function predicts without a fixed HRF],
  [Simões 2020], [facial-expression network], [within], [random forest raised r from 0.20 to 0.56],
  [Kovalev 2022; Li 2023, 2024], [basal ganglia, 8 people], [last minute of the run], [up to 0.70; 0.47],
  [NeuroBOLT, Li 2024], [7 regions incl. global, rest], [one held-out split], [0.47 mean, global 0.56],
  [MEL, Liu 2026 (preprint)], [same data], [leave one out], [0.44],
  [Feo 2025], [clusters], [within vs across people], [0.43 vs 0.24],
  [Herzog 2026], [ventral striatum, task], [leave one out], [0.32 vs 0.21 linear],
  [Semenkov 2024], [7 subcortical, relative BOLD], [held out], [above chance; thalamus shortest delay],
  [Krylova 2018], [RSNs, eyes closed, 39], [two sessions], [microstate trajectories predict RSNs; better with a delay],
  [Zhang 2026], [ROIs], [unclear], [r 0.82 claimed; protocol not described],
  [Diffusion and transformer volume synthesis (Lanzino 2024; Ma 2026; Sun 2025; He 2025)], [whole volumes], [image metrics], [SSIM 0.69 to 0.81; not comparable to r],
)
The reverse direction is easier and informative: alpha and delta power are predictable from fast fMRI in held-out people (Jacob 2025, PLoS Comput Biol). Connectome-level agreement is about r 0.3 across 72 people and 1.5 to 7 T (Wirsich 2021); EEG and fMRI connectome states agree in space but not in time (Mostame 2025); whole-brain models fit cross-modal FC to at most r 0.4 (Castaldo 2023).
#caveat[High numbers come from within-run testing, a single small split, the global signal, or undisclosed protocols; across-person tests sit near 0.2 to 0.45. Our best held-out DMN r of 0.40 (0.31 after physiological cleaning) sits at the strong end.]

// ---------------------------------------------------------------- 10
= Open simultaneous EEG-fMRI datasets found in the database
#table(columns: (1.7fr, 0.5fr, 2.1fr, 1.5fr),
  [Dataset], [People], [Content], [Use here],
  [NeuroBOLT (Li 2024)], [22], [eyes-closed rest, 26 to 30 electrodes, TR 2.1 s], [training (in use)],
  [gradCPT ds006040 (Cha 2026)], [28], [rest eyes open and closed, gradCPT, checkerboard, 64 channels], [second dataset (in use)],
  [NatView (Telesford 2023)], [22], [rest (eyes open), naturalistic, physiology, eye tracking], [scanner-effect test (in use)],
  [Gallego-Rudolf 2023], [20], [eyes-closed rest during fMRI, outside and scanner-off EEG, EGI net], [untouched test (prepared)],
  [Gu ds003768], [33], [rest (eyes at will) and sleep, staging], [sleep and vigilance],
  [Meier 2024], [50], [rest, DWI, ages 18 to 80, Virtual Brain models], [candidate test set],
  [Kucyi ds007216 (2026)], [24], [rest and gradCPT on two days, carbon-wire loops, ECG], [test-retest],
  [Tsutsumi 2026], [39], [rest inside and outside, oddball, N-back, two scanners, carbon-wire loops], [scanner comparison],
  [Shareef-Trudeau 2026], [n.s.], [two sessions rest plus gradCPT with experience sampling], [reliability],
  [Stadler 2026 MULTI-CLARID], [n.s.], [rest with ECG, EOG, respiration and finger pulse], [arousal-vascular test],
  [Sadaghiani 2026], [26], [rest; source EEG envelopes and BOLD on 68 regions, MATLAB], [ready-made test],
  [van der Meer 2016], [n.s.], [eyes open and closed with carbon-wire loops, pump on/off], [artefact methods],
  [Wirsich 2020], [72], [connectome data, 1.5 to 7 T], [connectome benchmark],
  [Piccinini (figshare)], [73], [sleep EEG-fMRI, TR 2.08 s], [sleep],
)
"n.s." = not stated in the abstract. Eyes state at rest must be checked in each before use as an eyes-closed test.

// ---------------------------------------------------------------- 11
= What this means for the thesis
+ *Frame the main result as two components:* an arousal and sympathetic-vascular whole-brain wave (late, negative, not a neural blood response) and a small DMN-specific neural component with a normal response. The database supports both (Sections 6 to 8).
+ *State the conditions:* eyes closed only; after whole-brain removal; group-level; vigilance not controlled. Cite Mo 2012, Bowman 2017, Laufs 2012 and Meyer 2012 as the limits.
+ *Strengthen the test:* confirm on Gallego-Rudolf (prepared), then on a second untouched dataset with physiology (Stadler 2026 or Kucyi ds007216) and the ready-made Sadaghiani 2026 set.
+ *Model improvements with support:* normalised-spectrum features; decomposed spatio-spectral EEG patterns; region-specific or separable kernels; an explicit arousal pathway; finger-pulse and respiration as competing predictors.
+ *Clean Gallego-Rudolf heartbeat artefact by optimal basis set plus ICA*, as its own authors found best for alpha.
+ *Report honestly against the field:* across-person r near 0.2 to 0.45 is the realistic range; our 0.40 (0.31 cleaned) is competitive, not a solution.

Key references checked on Crossref on 3 to 4 October 2026: Ives 1993, 10.1016/0013-4694(93)90156-p; Allen 1998, 10.1006/nimg.1998.0361; Niazy 2005, 10.1016/j.neuroimage.2005.06.067; Goldman 2002, 10.1097/00001756-200212200-00022; Laufs 2003, 10.1073/pnas.1831638100; Mantini 2007, 10.1073/pnas.0700668104; Jann 2010, 10.1371/journal.pone.0012945; Kilner 2005, 10.1016/j.neuroimage.2005.06.008; Rosa 2010, 10.1016/j.neuroimage.2009.09.011; de Munck 2007, 10.1016/j.neuroimage.2007.01.022; Wong 2013, 10.1016/j.neuroimage.2013.07.057; Liu 2018, 10.1038/s41467-017-02815-3; Gu 2022, 10.1016/j.neuroimage.2022.119720; Özbay 2019, 10.1038/s42003-019-0659-0; Xavier 2025, 10.1162/imag.a.37; Gallego-Rudolf 2022, 10.3389/fnins.2022.951321; Marino 2018, 10.1038/s41598-018-27187-6; Wirsich 2021, 10.1016/j.neuroimage.2021.117864; Jafarian 2020, 10.1016/j.neuroimage.2020.116734; NeuroBOLT arXiv 2410.05341; MEL arXiv 2608.29304. Every other reference is as recorded in the review database; DOIs are in the appendix and the catalogue.

#pagebreak()
// ---------------------------------------------------------------- appendix
#heading(numbering: none)[Appendix: the 619 records judged highly relevant]
#set text(size: 7.2pt)
#set par(justify: false)
Sorted by theme, then year. Finding as stated in the abstract (shortened). Core = simultaneous recording; related = useful context.
#let rows = csv("appendix_high.csv")
#table(columns: (1.05fr, 1fr, 0.45fr, 3.6fr, 1.45fr), inset: (x: 3pt, y: 2.4pt),
  [Theme], [Study], [Type], [Finding], [DOI],
  ..rows.flatten())

#heading(numbering: none)[Words used]
#set text(size: 8.2pt)
#table(columns: (1fr, 3.4fr),
  [Word], [Meaning],
  [Core / related / off], [our reading of each record: simultaneous EEG-fMRI work / useful context / unrelated],
  [Scoping review], [a review that maps a literature rather than pooling effects],
  [PRISMA-ScR, BIBLIO], [reporting standards for scoping reviews and bibliometric studies],
  [Optimal basis set], [heartbeat-artefact removal fitting the main artefact shapes to each beat],
  [Carbon-wire loops], [extra sensors on the cap that record the artefact directly],
  [Vigilance], [how awake a person is; drifts down during eyes-closed rest],
  [Global signal], [average fMRI over the whole brain],
  [HRF], [haemodynamic response function: the blood response to a burst of activity],
  [DCM], [dynamic causal modelling, SPM's generative network models],
  [SSIM], [structural similarity, an image metric (0 to 1)],
)
