// The whole EEG-to-fMRI experiment so far, stage by stage, in plain words.
// Build: typst compile experiment-simple.typ "../The experiment so far - a simple guide.pdf"

#let ink = rgb("#1c2430")
#let accent = rgb("#9a3412")
#let cool = rgb("#0f5e73")
#let rule = rgb("#c9c3b6")
#let paper = rgb("#fbfaf6")

#set document(title: "The experiment so far: a simple guide", author: "Meshaal Alenezi")
#set page(paper: "a4", margin: (x: 2.3cm, top: 2.4cm, bottom: 2.3cm), fill: paper,
  header: context { if counter(page).get().first() > 1 [
    #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #grid(columns: (1fr, 1fr), [From EEG to fMRI: the experiment so far], align(right)[Version 1, 4 October 2026])
    #v(-4pt) #line(length: 100%, stroke: 0.4pt + rule) ] },
  footer: context [ #set text(size: 8pt, fill: luma(110), font: "Helvetica Neue")
    #align(center)[Page #counter(page).display() of #counter(page).final().first()] ])
#set text(font: "Charter", size: 10.6pt, fill: ink, lang: "en", region: "gb")
#set par(justify: true, leading: 0.64em, spacing: 0.95em)
#set heading(numbering: "1")
#show heading.where(level: 1): it => { v(6pt); set text(font: "Helvetica Neue", size: 14pt, weight: "bold", fill: ink)
  block(below: 9pt)[#text(fill: accent)[Stage #counter(heading).display()] #h(6pt) #it.body] }
#set table(stroke: (x, y) => if y == 0 { (bottom: 0.8pt + ink) } else { (bottom: 0.3pt + rule) }, inset: (x: 5pt, y: 4.5pt))
#show table.cell.where(y: 0): set text(font: "Helvetica Neue", size: 8.4pt, weight: "bold")
#show table: set text(size: 9pt)
#show table: set par(justify: false)

#let box4(q, did, found, means) = grid(columns: (auto, 1fr), column-gutter: 10pt, row-gutter: 7pt,
  text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: cool)[QUESTION], q,
  text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: cool)[WHAT WE DID], did,
  text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: cool)[WHAT WE FOUND], found,
  text(font: "Helvetica Neue", size: 8.4pt, weight: "bold", fill: accent)[WHAT IT MEANS], means)

// ---------------------------------------------------------------- title
#v(1.8cm)
#text(font: "Helvetica Neue", size: 9pt, fill: accent, weight: "bold", tracking: 0.12em)[PLAIN-LANGUAGE GUIDE]
#v(6pt)
#text(font: "Helvetica Neue", size: 25pt, weight: "bold")[From EEG to fMRI: the experiment so far]
#v(4pt)
#text(size: 13pt)[Every test run up to 4 October 2026, one stage at a time: the question, what we did, what we found, and what it means]
#v(1cm)
#block(width: 100%, inset: 13pt, stroke: 0.5pt + rule)[
  #text(font: "Helvetica Neue", weight: "bold", size: 9.5pt)[The whole story in six sentences] #v(3pt)
  + EEG (electrical rhythms, milliseconds) and fMRI (blood oxygen, one picture every 2 seconds) were recorded at the same time while people rested with their eyes closed.
  + Turning EEG into a predicted fMRI signal works, but only partly: on people the model never saw, the best match is r = 0.40 for the default mode network (DMN), 0.31 once heartbeat and fluid signals are removed.
  + Most of what EEG predicts is a whole-brain signal tied to how awake a person is: more alpha and beta (alert) means a lower whole-brain fMRI signal about 8 to 11 seconds later.
  + Underneath that, the DMN goes *up* with alpha and beta and the attention network goes *down*, exactly as a 2007 study reported; this part follows a normal 5-second blood response.
  + The DMN is not "delta": it is a very slow fluctuation (slower than 0.1 Hz) that follows the rise and fall of alpha and beta power.
  + The final check, on a dataset never used for any decision (Gallego-Rudolf), is prepared and waits only for SPM preprocessing.
]
#v(1fr)
#text(size: 8.6pt, fill: luma(100))[Numbers come from the result files in `EFP-Confounds/results/` and `EFP-NeuroBOLT/`, produced 2 to 4 October 2026. *r* is a correlation: 0 means no match, 1 a perfect match. "Held-out person" means someone the model was never trained on.]
#pagebreak()

// ---------------------------------------------------------------- 0
= The goal and the two signals
#box4(
  [Can we work out what a person's fMRI would show from their EEG alone, and can we find the "blood response" that links the two?],
  [Defined the two signals and how they differ.],
  [#table(columns: (1fr, 1.6fr, 1.6fr),
    [], [EEG], [fMRI],
    [Measures], [electrical activity of the cortex, through the scalp], [blood oxygen (BOLD), which follows activity],
    [Speed], [250 to 1,000 readings per second], [one 3-D picture every 2.0 to 2.1 s],
    [Rest looks like], [rhythms of 1 to 45 Hz; with eyes closed, a strong 10 Hz alpha rhythm at the back of the head], [very slow waves (slower than 0.1 Hz) organised into networks such as the DMN],
    [Sees], [the surface of the brain, mostly], [the whole brain, including deep parts],
  )],
  [The two signals run at speeds 100 to 1,000 times apart. The bridge is the *blood response*: brain activity now changes blood oxygen over the next 4 to 20 seconds. Predicting fMRI from EEG means modelling that bridge.])

= The data
#box4(
  [Which recordings let us test this?],
  [Searched for open datasets with EEG and fMRI recorded together at eyes-closed rest; read each paper to check the eyes.],
  [#table(columns: (1.3fr, 0.6fr, 2.3fr),
    [Dataset], [People], [Role],
    [NeuroBOLT], [22], [eyes closed, 26 to 30 electrodes; the main training set],
    [gradCPT (ds006040)], [28], [eyes closed and eyes open, one electrode (Pz) used; second lab],
    [NatView], [22], [turned out to be *eyes open* (fixation); used to measure what the scanner does to EEG],
    [PsiConnect], [62], [EEG recorded *outside* the scanner, apart from the fMRI; a control],
    [Gallego-Rudolf], [20], [eyes closed, 32-electrode net; kept untouched for the final check],
    [ds003768], [33], [rejected: people could open or close their eyes "at will" (about 75% closed)],
  )],
  [Only two eyes-closed simultaneous datasets were fully usable at first. A third, untouched one is needed to show the model works on new people and a new scanner.])

= Turning EEG into numbers
#box4(
  [How do we make EEG comparable to a picture taken every 2 seconds?],
  [Cut the EEG into 1-second pieces every half second, measured how strong each frequency from 1 to 45 Hz was in each piece (its *power*), grouped frequencies into bands, took the logarithm and put every band on the same scale.],
  [One 2-second fMRI picture holds 500 EEG readings at 250 Hz, about 20 alpha cycles. Band strength swings a lot from one picture to the next: in one person alpha went 15%, 40%, 17%, 36%, 12%, 4% over six pictures.],
  [The fMRI does not see individual EEG wiggles. It sees how band *strength* rises and falls over many pictures, delayed by the blood response. So every model must look back over the last 10 to 20 seconds of EEG.])

= Is there any link at all?
#box4(
  [Does an EEG summary at one electrode (Pz), passed through a standard blood curve, track the fMRI?],
  [Built an EEG index from the bands, smeared it with the textbook blood curve (peak at 5 s), correlated it with fMRI. Checked against chance by shifting the fMRI in time. Then removed head motion, white matter, fluid and heartbeat signals from both sides.],
  [Whole brain, eyes closed: NeuroBOLT r 0.36, gradCPT 0.22. After cleaning: 0.33 and 0.13. Eyes open: 0.07, falling to 0.00. Posterior cingulate (a DMN hub) in gradCPT: 0.09, falling to about 0.],
  [A real link exists with eyes closed and survives cleaning, but it is mostly whole-brain, weak, and close to nothing with eyes open.])

= When does the fMRI follow the EEG?
#box4(
  [How many seconds after an EEG change does the fMRI respond?],
  [Let the data choose the response at every delay from 0 to 30 s (no assumed shape).],
  [Eyes closed, both datasets: the response starts about 3 s after the EEG change, peaks at *8 s*, falls back by about 15 s, then dips below zero by about half its height. The textbook curve peaks at 5 s. Eyes open: no clear response.],
  [The link is slower than the standard blood curve. Whether that is truly the blood or something else was tested later (Stages 9 and 11).])

= What the scanner does to EEG
#box4(
  [Is EEG recorded inside the scanner the same as outside?],
  [Compared everyone's EEG at Pz on one footing: PsiConnect (outside) against NeuroBOLT (inside). Then NatView, which recorded the *same people* outside, inside with the scanner off, and inside with it on.],
  [Outside vs inside: slow-band (1 to 5 Hz) share 19% vs 40%, alpha 57% vs 31%. Same people in NatView: slow share 35% outside, 36% inside (off), 44% inside (on); alpha peak 10.0 falls to 9.2 Hz.],
  [The scanner itself adds slow power and blurs alpha. Models trained on scanner EEG do not transfer to clean EEG recorded elsewhere.])

= Can EEG predict each person's own timing?
#box4(
  [From a PsiConnect person's EEG alone (outside the scanner), can we predict when *their* fMRI response peaks?],
  [Learned the link between five EEG features and each person's timing on 50 simultaneous people, then predicted 56 PsiConnect people and compared with timing from their own fMRI (spectral DCM).],
  [No. Even inside the training data the features did not predict timing (rho #sym.minus 0.07). PsiConnect: rho #sym.minus 0.19. Predicted peaks 6 to 17 s against measured 4 to 6 s.],
  [Person-level timing is not readable from simple EEG summaries, especially from EEG recorded apart from the fMRI. This is a clean null result.])

= What the field already knows
#box4(
  [Has anyone solved this, and what does resting EEG mean for the DMN?],
  [Three research agents read the literature; every reference was checked on Crossref, arXiv or PubMed.],
  [Best published results on people a model never saw: about 0.44 to 0.47, on few test people and with only head motion removed; strict tests give about 0.2. Nobody has shown accuracy surviving heartbeat and fluid removal. Eyes closed, the DMN goes with *more* alpha and beta (Laufs 2003, Mantini 2007, Jann 2010); delta and theta go the other way.],
  [Our numbers sit in the published range. The DMN is not delta. The main limits are arousal, body signals, scanner artefact, the blood response varying between people, and EEG not seeing deep brain.])

= The DMN test
#box4(
  [If we remove the whole-brain part, does EEG alpha and beta go with *higher* DMN activity, as the papers say?],
  [For 22 NeuroBOLT people: DMN signal (11 regions) with the whole-brain signal subtracted, against 8 to 22 Hz power at Pz. Then a control: are DMN regions special compared with the other 53 regions treated the same way?],
  [Whole brain: down (2 of 22 people positive). DMN as recorded: down. DMN with the whole brain removed: *up* in 20 of 22 people (p 0.0001), also after heartbeat and fluid removal. Both alpha and beta carry it; slow, theta and fast bands do not. DMN regions beat random sets of regions (p 0.005), though thalamus, cingulate and cerebellum also rise.],
  [Two signals sit on top of each other: a large whole-brain dip with alertness, and a smaller DMN rise. The second one is what the literature describes.])

= Is the 8-second delay real?
#box4(
  [The EEG index changes slowly; could that alone stretch the response?],
  [Removed the index's own slowness (prewhitening) and measured the delay again.],
  [Whole brain: the dip moved from 10.5 s to 8.4 s but stayed clear. The DMN part peaks at 6.3 s either way.],
  [The whole-brain response really is late. The DMN part is close to a normal blood response.])

= Building the prediction model
#box4(
  [What is the best way to turn EEG into predicted fMRI, tested honestly?],
  [Five models from simple to rich, each person predicted by a model trained on everyone else. Bar for "accurate", set before running: r #sym.gt.eq 0.50 on the DMN.],
  [#table(columns: (2.2fr, 0.7fr, 0.8fr, 1fr),
    [Model], [DMN], [Whole brain], [DMN minus whole],
    [Pz, textbook blood curve], [0.16], [0.23], [0.13],
    [Pz, delays learned], [0.33], [0.41], [0.16],
    [*26 electrodes, delays learned*], [*0.40*], [*0.46*], [*0.20*],
    [26 electrodes, one learned blood curve], [0.27], [0.34], [0.19],
    [best model, heartbeat and fluid removed], [0.31], [0.38], [0.19],
  )
  Trained on NeuroBOLT and used unchanged on gradCPT (another lab, one electrode): whole brain 0.25, posterior cingulate 0.12. Extra tuning afterwards added at most 0.01.],
  [The best model matches the best published results but misses the 0.50 bar. It has plateaued: more tuning does not help.])

= The blood response learned from EEG
#box4(
  [What blood response did the model learn, and does SPM's blood-flow (balloon) model agree?],
  [Let the model choose a blood curve per target, then fitted SPM's balloon equations to it.],
  [DMN minus whole brain: a normal curve peaking at 5 s with an undershoot, chosen in 21 of 22 training rounds; balloon fit transit 3.0 s, decay 0.5 per second, close to SPM's defaults. Whole brain: an upside-down curve peaking at 11 s that the balloon model cannot reproduce at all.],
  [EEG gives a normal haemodynamic model for the DMN-specific part. The big whole-brain part is probably arousal or vessel tone, not ordinary neural blood flow.])

= Repeating Mantini 2007
#box4(
  [Do the network patterns from the classic 2007 study appear in our data?],
  [Five predictions written down before running, using the atlas's own network labels (Yeo), whole-brain signal removed.],
  [All five confirmed: DMN up with alpha (p 0.025) and beta (p 0.003); dorsal attention network *down* with alpha and beta (21 and 20 of 22 people, p #sym.lt 0.0001); anterior cingulate up with gamma (p 0.023, weakest, partly muscle). Four of the 11 "DMN" regions in your list are not DMN by these labels (two precuneus regions are attention network).],
  [The DMN result is real, not an artefact of removing the whole-brain signal, because the attention network goes the opposite way under the same treatment.])

= The untouched final check: Gallego-Rudolf
#box4(
  [Does the frozen model work on new people, a new cap and a different scanner?],
  [Downloaded only the eyes-closed simultaneous part (2.7 GB plus raw EEG). Found when the scanner started from the raw EEG (no markers existed): image 1 sits 4 s before a 596-second corrected block, the same in all 15 people with raw files. Removed heartbeat artefact (and fixed a bug that had added slow power), matched 25 electrodes by position (Pz = electrode 19), dropped 5 people without raw EEG. Wrote the SPM preprocessing and the test, and fixed the test plan in advance.],
  [EEG ready for 15 people (14 with fMRI). Their EEG is dominated by slow drift: alpha clear in 2 of 15, against 9 of 18 in NeuroBOLT. SPM preprocessing failed once (a file-list format bug), was fixed, and is being rerun.],
  [Once SPM finishes, one command gives the verdict. The drift is a risk and will be reported next to the result.])

// ---------------------------------------------------------------- end
#pagebreak()
#heading(numbering: none)[What is left]
#table(columns: (0.25fr, 2fr, 1fr),
  [], [Task], [Who],
  [1], [SPM preprocessing of Gallego-Rudolf fMRI (`gallego_spm_preprocess.m`)], [you, MATLAB],
  [2], [Extract its brain regions (`gallego_fmri.py`) and run the frozen test (`gallego_test.py`)], [me],
  [3], [Fit SPM's balloon model per person with the EEG drive as input, and compare with spectral DCM (`eeg_driven_hdm.m`, not yet written)], [me to write, you to run],
  [4], [Decide whether "DMN minus attention network" becomes a second target before the final check], [you],
  [5], [Fold these results into the decks and the research brief], [me],
)

#heading(numbering: none)[Words used]
#set text(size: 9.2pt)
#table(columns: (1fr, 3.2fr),
  [Word], [Meaning],
  [EEG], [electrical activity recorded from the scalp],
  [fMRI / BOLD], [blood-oxygen pictures of the brain, one every 2 seconds],
  [DMN], [default mode network: regions most active at rest (posterior cingulate, angular gyrus, medial prefrontal)],
  [Dorsal attention network], [regions used for focused attention; usually moves opposite to the DMN],
  [Band / power], [a frequency range (alpha 8 to 13 Hz, beta 13 to 30 Hz and so on) and how strong it is],
  [Blood response (haemodynamic response)], [how blood oxygen changes over the seconds after brain activity],
  [Balloon model], [SPM's equations turning activity into blood flow and the fMRI signal],
  [Whole-brain signal], [the average fMRI over the whole brain; strongly tied to alertness and body signals],
  [r], [correlation from #sym.minus 1 to 1; 0 = no match],
  [p], [chance of a result this strong if there were no real effect; small is convincing],
  [Held-out person], [someone the model was never trained on],
  [Prewhitening], [removing a signal's own slowness so it does not stretch a delay curve],
  [Drift], [very slow voltage change from electrodes or sweat, not brain rhythm],
)
