"""The confirmation: models trained on all of NeuroBOLT, applied UNCHANGED to Gallego-Rudolf eyes-closed rest.

Design, fixed on 2026-10-03 before any Gallego-Rudolf fMRI existed:
  PRIMARY  M2 (free delays 0-20 s, 10 bands) on the 25 electrodes both datasets share (Cz excluded:
           it is Gallego-Rudolf's reference), target = DMN mean of the 11 default mode regions.
           Ridge penalty chosen by leave-people-out on NeuroBOLT only.
  ALSO     same model for whole brain, DMN minus whole brain, posterior cingulate;
           M0 (Pz, canonical kernel) and M1 (Pz, free delays);
           the development round's variant V3 (delays 0-30 s, prediction low-passed at 0.15 Hz),
           labelled post hoc because it was chosen after seeing NeuroBOLT results.
  SCORE    r per person between prediction and measured fMRI; chance = fMRI shifted >= 60 s (200 times);
           Wilcoxon of r minus chance across people. Bar set in advance: DMN mean r >= 0.50.
  CAVEATS  stated in the report: image-1 timing rests on an assumption (gallego_prepare.py); different
           cap, reference (Cz vs FCz), scanner (GE vs Siemens), heartbeat cleaning done here.

Run (after gallego_prepare.py and gallego_fmri.py):  ../.venv/bin/python -u gallego_test.py
      smoke test of the code path with made-up fMRI:   ../.venv/bin/python -u gallego_test.py --smoke
Writes results/GALLEGO_TEST.txt and results/gallego_test.csv.

Status: TESTED 2026-10-04 on real fMRI, 14 people. PRIMARY DMN r 0.143, bar 0.50 NOT met. See results/GALLEGO_TEST.txt.
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from scipy.signal import butter, sosfiltfilt
from scipy.stats import wilcoxon

import converter_test as ct
import eeg_hemo_model as base
import track
from dmn_band_test import DMN, remove

DERIVED = "/path/to/datasets/gallego-rudolf/derived"
TR = 2.0
SMOKE = "--smoke" in sys.argv
SHORT, LONG = np.arange(0.0, 20.1, 2.0), np.arange(0.0, 30.1, 2.0)


def gallego_scans(bands, channels):
    scans = []
    for path in sorted(glob.glob(os.path.join(DERIVED, "sub-*.npz"))):
        d = np.load(path)
        if "bold" not in d.files and not SMOKE:
            continue
        names = [str(c) for c in d["channels"]]
        mats, masks = zip(*[base.band_matrix(d["power"][names.index(c)], d["freqs"], bands) for c in channels])
        image_times = d["trigger_times"] + TR / 2
        keep = ct.usable(d["window_times"], np.any(masks, axis=0), image_times)
        if SMOKE:
            bold = np.random.default_rng(int(os.path.basename(path)[4:7])).standard_normal((len(image_times), 66))   # different noise per person
            regions = [str(r) for r in np.load(base.glob.glob(os.path.join(track.NEUROBOLT, "sub*-scan*.npz"))[0])["regions"]]
        else:
            bold, regions = d["bold"].astype(float), [str(r) for r in d["regions"]]
        dmn = track.zscore(bold[:, [regions.index(r) for r in DMN]]).mean(axis=1)
        whole = bold[:, regions.index("global signal clean")]
        y = np.column_stack([dmn, whole, remove(dmn, [whole]), bold[:, regions.index("Cingulate cortex posterior")]])
        x = np.hstack(mats)
        scans.append({"person": os.path.basename(path)[:7], "eeg_times": d["window_times"], "x_all": x,
                      "x_pz": x[:, channels.index("Pz") * len(bands):(channels.index("Pz") + 1) * len(bands)],
                      "image_times": image_times[keep], "y": track.zscore(y[keep])})
    return scans


def low_pass(pred, t_r):
    return sosfiltfilt(butter(4, 0.15, fs=1 / t_r, output="sos"), pred, axis=0)


def train(nb, which, kind, delays):
    base.DELAYS = delays
    xs = {kind: base.design(nb, which, kind)}
    ys = [s["y"] for s in nb]
    grams = {kind: [x.T @ x for x in xs[kind]]}
    cross = {kind: [x.T @ y for x, y in zip(xs[kind], ys)]}
    people = [s["person"] for s in nb]
    idx = list(range(len(nb)))
    choice = base.inner_choice(xs, grams, cross, ys, idx, people, [kind])
    weights = base.solver(grams[kind], cross[kind], idx)
    return np.column_stack([weights[pen][:, j] for j, (_, pen) in enumerate(choice)]), [pen for _, pen in choice]


def apply(scans, which, kind, delays, w, smooth, rng):
    base.DELAYS = delays
    rows = []
    for s in scans:
        x = track.zscore(base.features(s[which], s["eeg_times"], s["image_times"], TR, kind))
        pred = x @ w
        if smooth:
            pred = low_pass(pred, TR)
        low = int(round(60 / TR))
        shifts = rng.integers(low, len(s["y"]) - low, base.N_SHIFTS)
        chance = np.mean([base.corr(pred, np.roll(s["y"], int(k), axis=0)) for k in shifts], axis=0)
        rows.append({"person": s["person"], **{f"r {t}": v for t, v in zip(base.TARGETS, base.corr(pred, s["y"]))},
                     **{f"chance {t}": v for t, v in zip(base.TARGETS, chance)}})
    return pd.DataFrame(rows)


def main():
    rng = np.random.default_rng(base.SEED)
    bands = [tuple(b) for b in np.load(track.MODEL)["bands"]]
    channels = [c for c in base.SHARED if c != "Cz"]
    nb = [s for s in (base.load_neurobolt(p, bands) for p in sorted(glob.glob(os.path.join(track.NEUROBOLT, "sub*-scan*.npz"))))
          if len(s["image_times"]) >= ct.MIN_VOLUMES]
    for s in nb:                                               # same 25 electrodes on the training side
        s["x_all"] = np.hstack([s["x_all"][:, base.SHARED.index(c) * len(bands):(base.SHARED.index(c) + 1) * len(bands)]
                                for c in channels])
    ga = gallego_scans(bands, channels)
    print(f"NeuroBOLT {len(nb)} scans for training; Gallego-Rudolf {len(ga)} people to test", flush=True)
    plans = [("PRIMARY M2, 25 electrodes, free delays 0-20 s", "x_all", "delays", SHORT, False),
             ("M0 Pz, canonical kernel", "x_pz", (5.0, 1 / 6), SHORT, False),
             ("M1 Pz, free delays", "x_pz", "delays", SHORT, False),
             ("V3 (post hoc) 25 electrodes, delays 0-30 s, low-passed", "x_all", "delays", LONG, True)]
    rows = []
    for label, which, kind, delays, smooth in plans:
        w, pens = train(nb, which, kind, delays)
        frame = apply(ga, which, kind, delays, w, smooth, rng)
        for t in base.TARGETS:
            r, c = frame[f"r {t}"], frame[f"chance {t}"]
            rows.append({"model": label, "target": t, "mean_r": r.mean(), "median_r": r.median(), "chance_r": c.mean(),
                         "positive": int((r > 0).sum()), "people": len(r), "p_vs_chance": wilcoxon(r - c).pvalue})
        print(f"  {label}: done (penalties {pens})", flush=True)
    table = pd.DataFrame(rows)
    if SMOKE:
        print(table.round(3).to_string(index=False))
        print("smoke run finished; made-up fMRI, nothing written")
        return
    table.to_csv(os.path.join(track.HERE, "results", "gallego_test.csv"), index=False)
    primary = table[(table["model"].str.startswith("PRIMARY")) & (table["target"] == "DMN")].iloc[0]
    lines = ["CONFIRMATION ON AN UNTOUCHED DATASET: trained on NeuroBOLT, applied unchanged to Gallego-Rudolf", "",
             f"{len(ga)} people, eyes-closed rest, 10 min, simultaneous EEG-fMRI (GE scanner, EGI net).", "",
             f"{'Model':<56}{'Target':<24}{'mean r':>8}{'median':>8}{'chance':>8}{'pos':>7}{'p':>9}"]
    for _, r in table.iterrows():
        lines.append(f"{r['model']:<56}{r['target']:<24}{r['mean_r']:>8.3f}{r['median_r']:>8.3f}{r['chance_r']:>8.3f}"
                     f"{int(r['positive']):>4}/{int(r['people']):<2}{r['p_vs_chance']:>9.4f}")
    lines += ["", f"PRIMARY (DMN): mean r {primary['mean_r']:.3f}; bar set in advance 0.50: "
              + ("MET." if primary["mean_r"] >= 0.5 else "NOT met."),
              "", "CAVEATS: image-1 timing is an assumption (see GALLEGO_PREPARE.txt); cap, reference, scanner and",
              "heartbeat cleaning differ from NeuroBOLT; 14 people."]
    text = "\n".join(lines)
    with open(os.path.join(track.HERE, "results", "GALLEGO_TEST.txt"), "w") as handle:
        handle.write(text + "\n")
    print("\n" + text)


if __name__ == "__main__":
    main()
