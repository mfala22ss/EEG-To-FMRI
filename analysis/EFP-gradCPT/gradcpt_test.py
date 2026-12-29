"""Does the frozen reference predict BOLD from EEG on a different dataset?

The reference (common_fingerprint.npz) was trained on NeuroBOLT. Here it is
applied, unchanged, to the gradCPT eyes-closed recordings: different people,
scanner, EEG cap and cleaning. Because EEG and fMRI were recorded together,
each estimate is scored against the fMRI from the same moments.

Fixed before any result was seen:
  PRIMARY    frozen reference -> whole-brain signal, everyone included.
  secondary  the posterior cingulate and two sensory regions;
             the same leaving out the seven people the dataset's authors excluded.
  ceiling    the same kind of model trained on this dataset alone, leaving one
             person out at a time. It says what is achievable here at all.
  null       the measured signal shifted in time by a random amount of at
             least 60 s, 1000 times per person.

Added 2026-10-01 after the first run crashed, before any score existed: four
published EEG files contain stretches with no data on any channel (sub-007,
008, 016, 017). fMRI images whose 12 s of EEG history touches such a stretch
are left out; a person needs MIN_VOLUMES usable images to be scored.

Run:  ../.venv/bin/python gradcpt_test.py

Status: TESTED (run by the user 2026-10-01, 28 people; result in CLAUDE.md).
"""

import os
import sys

import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_model import band_series, column_correlation, ridge_path, window_index  # noqa: E402

DATA = "/path/to/datasets/gradcpt/derived"
MODEL = "/path/to/datasets/neurobolt/derived/common_fingerprint.npz"
RESULTS = os.path.join(HERE, "results")

T_R = 2.0
PRIMARY = "global signal clean"
AUTHORS_EXCLUDED = ["sub-006", "sub-007", "sub-008", "sub-024", "sub-025", "sub-026", "sub-027"]
MIN_SHIFT = 30                   # images, 60 s
MIN_VOLUMES = 120                # a person needs 4 of the 6 minutes; set before any score was seen
N_SURROGATES = 1000
N_INNER_GROUPS = 4
SEED = 20261001


def zscore(x):
    return (x - x.mean(axis=0)) / (x.std(axis=0) + 1e-12)


def usable_windows(power):
    """False where the published EEG has a gap: missing values or a flat-zero window."""
    return np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)


def load(subject, model):
    """Features and targets for one person, built exactly as in training.

    fMRI images whose 12 s of EEG history touches a gap are left out.
    """
    data = np.load(os.path.join(DATA, f"{subject}.npz"))
    good = usable_windows(data["power"])
    series = np.full((len(good), len(model["bands"])), np.nan)
    series[good] = band_series(data["power"][good], data["freqs"], model["bands"])
    n_lags = int(model["n_lags"])
    sample_times = data["trigger_times"] + T_R / 2
    last = window_index(data["window_times"], sample_times, 0.0)
    keep = (last >= n_lags - 1) & (last < len(series))
    history = last[keep, None] - np.arange(n_lags)[None, :]
    clean = good[history].all(axis=1)
    keep[keep] = clean
    lags = last[keep, None] - np.arange(n_lags)[None, :]
    regions = [str(r) for r in data["regions"]]
    # match on the first six letters: the two sources may spell an apostrophe differently
    order = [next(i for i, r in enumerate(regions) if r[:6] == str(t)[:6])
             for t in model["targets"]]
    features = zscore(series[lags].reshape(keep.sum(), -1))
    return features, zscore(data["bold"][keep][:, order]), int((~clean).sum())


def shifted_scores(predicted, measured, rng):
    """Correlation with the measured signal moved out of step, N_SURROGATES times."""
    shifts = rng.integers(MIN_SHIFT, len(measured) - MIN_SHIFT, N_SURROGATES)
    return np.array([column_correlation(predicted, np.roll(measured, int(s), axis=0))
                     for s in shifts])


def choose_alpha(people, train):
    """Penalty per target, by leaving groups of people out inside the training set."""
    errors = 0
    for group in np.array_split(np.array(train), N_INNER_GROUPS):
        fit = [s for s in train if s not in group]
        x_fit = np.vstack([people[s][0] for s in fit])
        y_fit = np.vstack([people[s][1] for s in fit])
        x_val = np.vstack([people[s][0] for s in group])
        y_val = np.vstack([people[s][1] for s in group])
        errors = errors + ((ridge_path(x_fit, y_fit, x_val) - y_val[None]) ** 2).mean(axis=1)
    return errors.argmin(axis=0)


def refit_prediction(people, held_out):
    """Prediction for one person from a model trained on everyone else in this dataset."""
    train = [s for s in people if s != held_out]
    choice = choose_alpha(people, train)
    x_fit = np.vstack([people[s][0] for s in train])
    y_fit = np.vstack([people[s][1] for s in train])
    path = ridge_path(x_fit, y_fit, people[held_out][0])
    return path[choice, :, np.arange(len(choice))].T


def summarise(label, scores, nulls, subjects, targets, rows):
    """One row per target: group mean, p against the shifted data, how many are positive."""
    index = [i for i, s in enumerate(scores.index) if s in subjects]
    for k, target in enumerate(targets):
        observed = scores.iloc[index, k].mean()
        surrogate = nulls[index, :, k].mean(axis=0)
        p = (np.sum(surrogate >= observed) + 1) / (N_SURROGATES + 1)
        mark = "PRIMARY " if label.startswith("frozen") and target == PRIMARY \
            and len(index) == len(scores) else ""
        rows.append({"test": f"{mark}{label} -> {target}", "people": len(index),
                     "mean_r": round(float(observed), 3), "p": round(float(p), 4),
                     "positive": f"{int((scores.iloc[index, k] > 0).sum())}/{len(index)}"})


def main():
    rng = np.random.default_rng(SEED)
    model = np.load(MODEL)
    targets = [str(t) for t in model["targets"]]
    listing = pd.read_csv(os.path.join(RESULTS, "subjects.csv"))
    subjects = listing[listing["aligned"] == True]["subject"].to_list()       # noqa: E712
    people = {s: load(s, model) for s in subjects}
    short = [s for s in subjects if len(people[s][0]) < MIN_VOLUMES]
    subjects = [s for s in subjects if s not in short]
    people = {s: people[s] for s in subjects}
    counts = pd.Series({s: len(people[s][0]) for s in subjects})
    print(f"{len(subjects)} of {len(listing)} people usable; fMRI images used per person: "
          f"{counts.min()} to {counts.max()}")
    for s in subjects:
        if people[s][2]:
            print(f"  {s}: {people[s][2]} images left out for gaps in the EEG file")
    if short:
        print(f"  left out, fewer than {MIN_VOLUMES} usable images: {short}")

    frozen, frozen_null, refit, refit_null = [], [], [], []
    for subject in subjects:
        x, y, _ = people[subject]
        estimate = x @ model["weights"].T
        frozen.append(column_correlation(estimate, y))
        frozen_null.append(shifted_scores(estimate, y, rng))
        own = refit_prediction(people, subject)
        refit.append(column_correlation(own, y))
        refit_null.append(shifted_scores(own, y, rng))
        print(f"{subject}  frozen reference r = {frozen[-1][targets.index(PRIMARY)]:+.3f}"
              f"   refit on this dataset r = {refit[-1][targets.index(PRIMARY)]:+.3f}", flush=True)

    frozen = pd.DataFrame(frozen, index=subjects, columns=targets)
    refit = pd.DataFrame(refit, index=subjects, columns=targets)
    frozen.join(refit, lsuffix=" | frozen", rsuffix=" | refit").to_csv(
        os.path.join(RESULTS, "gradcpt_scores.csv"))
    kept = [s for s in subjects if s not in AUTHORS_EXCLUDED]
    rows = []
    summarise("frozen reference", frozen, np.array(frozen_null), subjects, targets, rows)
    summarise("frozen reference, authors' exclusions removed", frozen, np.array(frozen_null),
              kept, targets, rows)
    summarise("ceiling: refit on this dataset", refit, np.array(refit_null), subjects, targets, rows)
    report = pd.DataFrame(rows)
    report.to_csv(os.path.join(RESULTS, "gradcpt_results.csv"), index=False)
    with pd.option_context("display.width", 200, "display.max_colwidth", 90):
        print("\n" + report.to_string(index=False))


if __name__ == "__main__":
    main()
