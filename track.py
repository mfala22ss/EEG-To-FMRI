"""Do EEG and fMRI still move together once the non-brain signals are removed?

For every recording the EEG estimate of the fMRI signal is compared with the
measured fMRI, first as recorded and then after fitting out, step by step:
head motion, white matter and fluid (CSF), and heartbeat. The same signals are
removed from BOTH the EEG estimate and the fMRI, so anything they share through
those routes cannot count towards the score.

  NeuroBOLT  the model is trained on 21 people and tested on the 22nd, in turn.
  gradCPT    the frozen reference (trained on NeuroBOLT) is applied unchanged.

Fixed before any result was seen:
  PRIMARY  whole-brain signal, after all cleaning steps, each dataset.
  chance   the measured signal shifted in time by at least 60 s, 1000 times.
  people   only those with every cleaning step available are compared.

Run:  ../.venv/bin/python track.py                 (everything that is prepared)
      ../.venv/bin/python track.py EC EO CB        (gradCPT only; skips NeuroBOLT)

Writes results/REPORT.txt (plain words), results/tracking.csv, results/tracking.png.
Run build_nuisance.py first.

Status: UNTESTED (written 2026-10-02). The wording and the figure were tried on
made-up numbers only; no real score has been seen.
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from nilearn.signal import clean

import wording

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_model import band_series, build_design, column_correlation, window_index  # noqa: E402

GRADCPT = "/path/to/datasets/gradcpt/derived"
NEUROBOLT = "/path/to/datasets/neurobolt/derived"
MODEL = os.path.join(NEUROBOLT, "common_fingerprint.npz")
RESULTS = os.path.join(HERE, "results")

GRADCPT_RUNS = {"EC": ("", "eyes closed rest"), "EO": ("EO", "eyes open rest"),
                "CB": ("CB", "flickering checkerboard")}
GRADCPT_TR, NEUROBOLT_TR = 2.0, 2.1
LOW_PASS_HZ = 0.15               # the fMRI targets were low-passed here; nuisance must match
MIN_VOLUMES = 120
MIN_SHIFT = 30                   # images: at least 60 s
N_SURROGATES = 1000
SEED = 20261002
STEPS_GRADCPT = [("as recorded", []),
                 ("head motion removed", ["motion"]),
                 ("plus white matter and fluid", ["motion", "fluid"]),
                 ("plus heartbeat", ["motion", "fluid", "heart"])]
STEPS_NEUROBOLT = [("as recorded", []),
                   ("fluid (ventricles) removed", ["fluid"]),
                   ("plus heartbeat", ["fluid", "heart"])]


def zscore(x):
    return (x - x.mean(axis=0)) / (x.std(axis=0) + 1e-12)


def nuisance_columns(saved, groups, t_r):
    """The named nuisance groups, filtered the same way the fMRI targets were."""
    if not groups:
        return None
    columns = np.hstack([saved[g] for g in groups]).astype(np.float64)
    columns = columns[:, np.ptp(columns, axis=0) > 0]
    return clean(columns, detrend=True, standardize="zscore_sample",
                 low_pass=LOW_PASS_HZ, t_r=t_r)


def remove(series, nuisance):
    """What is left of each column once the nuisance signals are fitted out."""
    if nuisance is None:
        return series
    design = np.column_stack([np.ones(len(nuisance)), nuisance])
    return series - design @ np.linalg.lstsq(design, series, rcond=None)[0]


def shifted(estimate, measured, rng):
    """Scores with the measured signal moved out of step, N_SURROGATES times."""
    shifts = rng.integers(MIN_SHIFT, len(measured) - MIN_SHIFT, N_SURROGATES)
    return np.array([column_correlation(estimate, np.roll(measured, int(s), axis=0))
                     for s in shifts])


def score(estimate, measured, keep, nuisance_path, steps, t_r, rng):
    """r at every cleaning step (steps x targets) and chance scores for first and last."""
    saved = np.load(nuisance_path)
    n_targets = estimate.shape[1]
    scores = np.full((len(steps), n_targets), np.nan)
    chance = np.full((2, N_SURROGATES, n_targets), np.nan)
    for i, (_, groups) in enumerate(steps):
        if "heart" in groups and not bool(saved["heart_ok"]):
            continue
        nuisance = nuisance_columns(saved, groups, t_r)
        nuisance = None if nuisance is None else nuisance[keep]
        left_estimate, left_measured = remove(estimate, nuisance), remove(measured, nuisance)
        scores[i] = column_correlation(left_estimate, left_measured)
        if i in (0, len(steps) - 1):
            chance[min(i, 1)] = shifted(left_estimate, left_measured, rng)
    return scores, chance


def gradcpt_estimate(path, model):
    """Frozen-reference estimate, measured fMRI and the images used, for one person."""
    data = np.load(path)
    if len(data["trigger_times"]) != len(data["bold"]):
        return None
    power = data["power"]
    good = np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)
    series = np.full((len(good), len(model["bands"])), np.nan)
    series[good] = band_series(power[good], data["freqs"], model["bands"])
    n_lags = int(model["n_lags"])
    last = window_index(data["window_times"], data["trigger_times"] + GRADCPT_TR / 2, 0.0)
    keep = (last >= n_lags - 1) & (last < len(series))
    keep[keep] = good[last[keep, None] - np.arange(n_lags)[None, :]].all(axis=1)
    if keep.sum() < MIN_VOLUMES:
        return None
    lags = last[keep, None] - np.arange(n_lags)[None, :]
    regions = [str(r) for r in data["regions"]]
    order = [next(i for i, r in enumerate(regions) if r[:6] == str(t)[:6])
             for t in model["targets"]]
    features = zscore(series[lags].reshape(keep.sum(), -1))
    return features @ model["weights"].T, zscore(data["bold"][keep][:, order]), keep


def gradcpt_dataset(run, model, rng):
    """One entry per person: scores at each cleaning step and chance scores."""
    folder = GRADCPT_RUNS[run][0]
    people = []
    for path in sorted(glob.glob(os.path.join(GRADCPT, folder, "sub-*.npz"))):
        person = os.path.basename(path)[:-4]
        nuisance_path = os.path.join(GRADCPT, "nuisance", run, f"{person}.npz")
        loaded = gradcpt_estimate(path, model)
        if loaded is None or not os.path.exists(nuisance_path):
            print(f"  {person}: left out (not aligned, too short, or nuisance not built)")
            continue
        scores, chance = score(*loaded, nuisance_path, STEPS_GRADCPT, GRADCPT_TR, rng)
        people.append({"person": person, "scores": scores, "chance": chance})
        print(f"  {person} done", flush=True)
    return people


def neurobolt_dataset(rng):
    """One entry per scan, each predicted by a model that never saw that person."""
    from efp_transfer import load_scans, predict
    loaded, _, _ = load_scans()
    subjects = sorted({s.split("-")[0] for s in loaded})
    scans = []
    for held_out in subjects:
        others = [s for s in subjects if s != held_out]
        for scan in [s for s in loaded if s.split("-")[0] == held_out]:
            x, y = loaded[scan]
            keep = build_design(scan)["spans"]["image"] - 1
            nuisance_path = os.path.join(NEUROBOLT, "nuisance", f"{scan}.npz")
            scores, chance = score(predict(loaded, others, x), y, keep, nuisance_path,
                                   STEPS_NEUROBOLT, NEUROBOLT_TR, rng)
            scans.append({"person": held_out, "scores": scores, "chance": chance})
            print(f"  {scan} done", flush=True)
    return scans


def per_person(entries):
    """Average a person's recordings. Returns (names, people x steps x targets, chance)."""
    names = sorted({e["person"] for e in entries})
    scores = np.array([np.mean([e["scores"] for e in entries if e["person"] == n], axis=0)
                       for n in names])
    chance = np.array([np.mean([e["chance"] for e in entries if e["person"] == n], axis=0)
                       for n in names])
    return names, scores, chance


def main():
    os.makedirs(RESULTS, exist_ok=True)
    rng = np.random.default_rng(SEED)
    model = np.load(MODEL)
    targets = [str(t) for t in model["targets"]]
    wanted = [a.upper() for a in sys.argv[1:]] or ["NEUROBOLT"] + list(GRADCPT_RUNS)
    sections = []
    if "NEUROBOLT" in wanted:
        print("NeuroBOLT")
        sections.append(("NeuroBOLT, eyes closed rest", STEPS_NEUROBOLT, neurobolt_dataset(rng)))
    for run in [r for r in GRADCPT_RUNS if r in wanted]:
        print(f"gradCPT {run}")
        people = gradcpt_dataset(run, model, rng)
        if people:
            sections.append((f"gradCPT, {GRADCPT_RUNS[run][1]}", STEPS_GRADCPT, people))
    summaries = [wording.summarise(title, steps, targets, *per_person(entries))
                 for title, steps, entries in sections]
    text = wording.report(summaries)
    with open(os.path.join(RESULTS, "REPORT.txt"), "w") as handle:
        handle.write(text)
    pd.concat([s["table"] for s in summaries]).to_csv(os.path.join(RESULTS, "tracking.csv"),
                                                     index=False)
    wording.figure(summaries, os.path.join(RESULTS, "tracking.png"))
    print("\n" + text)


if __name__ == "__main__":
    main()
