"""Score an outside tool's fMRI prediction against one person's measured fMRI.

The prediction is a CSV with a time column in seconds (same clock as
<person>_eeg_input.csv) and one column of predicted values. Units do not
matter: only whether it rises and falls with the measured signal.

Fixed before any prediction was scored:
  PRIMARY   whole-brain signal, no time shift allowed.
  chance    the measured signal shifted by at least 60 s, 1000 times.
  benchmark the project's frozen reference on the same person, same rows.
  A second line reports the best score over shifts of -10 to +20 s. Picking
  the best shift flatters the tool, so that line is labelled and is not the result.

Run:  ../.venv/bin/python score_prediction.py sub-011 /path/to/prediction.csv

Status: UNTESTED on a real prediction (written 2026-10-02). Tried on a made-up one.
"""

import os
import sys

import numpy as np
import pandas as pd

import track
import wording
from efp_model import column_correlation

PERSON_DIR = os.path.join(track.HERE, "results", "person")
PRIMARY = "Whole-brain signal"
SHIFTS_S = np.arange(-10.0, 20.5, 1.0)
SEED = 20261002


def read_prediction(path):
    """(times, values, use) from a CSV: time, value, and an optional 'use' column of 1 and 0."""
    table = pd.read_csv(path).select_dtypes("number").dropna()
    if table.shape[1] < 2:
        raise ValueError("the prediction file needs a time column and a value column")
    use = table["use"].to_numpy() if "use" in table else np.ones(len(table))
    return table.iloc[:, 0].to_numpy(), table.iloc[:, 1].to_numpy(), use


def chance(prediction, measured, rng):
    shifts = rng.integers(track.MIN_SHIFT, len(measured) - track.MIN_SHIFT, track.N_SURROGATES)
    return np.array([column_correlation(prediction, np.roll(measured, int(s))) for s in shifts])


def reference_score(person, keep_times, measured):
    """The frozen reference's score on the same person and the same images."""
    model = np.load(track.MODEL)
    loaded = track.gradcpt_estimate(os.path.join(track.GRADCPT, f"{person}.npz"), model)
    if loaded is None:
        return np.nan
    estimate, _, keep = loaded
    data = np.load(os.path.join(track.GRADCPT, f"{person}.npz"))
    times = np.round(data["trigger_times"] + track.GRADCPT_TR / 2, 2)[keep]
    column = [str(t)[:6] for t in model["targets"]].index("global")
    shared = np.isin(times, keep_times)
    return float(column_correlation(estimate[shared, column],
                                    measured[np.isin(keep_times, times)]))


def main():
    person, path = sys.argv[1], sys.argv[2]
    fmri = pd.read_csv(os.path.join(PERSON_DIR, f"{person}_fmri_measured.csv"))
    times, values, use = read_prediction(path)
    inside = ((fmri["time_s"] >= times.min()) & (fmri["time_s"] <= times.max())
              & (np.interp(fmri["time_s"], times, use) > 0.99))
    fmri = fmri[inside].reset_index(drop=True)
    predicted = np.interp(fmri["time_s"], times, values)
    rng = np.random.default_rng(SEED)
    print(f"{person}: prediction covers {len(fmri)} fMRI images "
          f"({fmri['time_s'].iloc[0]:.0f} to {fmri['time_s'].iloc[-1]:.0f} s)\n")
    for region in [c for c in fmri.columns if c != "time_s"]:
        measured = fmri[region].to_numpy()
        r = float(column_correlation(predicted, measured))
        p = float((np.sum(chance(predicted, measured, rng) >= r) + 1) / (track.N_SURROGATES + 1))
        verdict = "unlikely to be chance" if p < 0.05 else "cannot be told apart from chance"
        label = "PRIMARY " if region == PRIMARY else ""
        print(f"  {label}{region}: r = {r:+.2f} ({wording.strength(r)}; {wording.share(r)}). "
              f"Chance check {wording.p_words(p)}: {verdict}.")
    measured = fmri[PRIMARY].to_numpy()
    shifted = [float(column_correlation(np.interp(fmri["time_s"] - s, times, values), measured))
               for s in SHIFTS_S]
    best = int(np.argmax(shifted))
    print(f"\n  Best over time shifts (flatters the tool, not the result): r = {shifted[best]:+.2f} "
          f"with the prediction moved {SHIFTS_S[best]:+.0f} s.")
    print(f"  Benchmark, the project's frozen reference on the same images: "
          f"r = {reference_score(person, fmri['time_s'].to_numpy(), measured):+.2f}.")


if __name__ == "__main__":
    sys.path.insert(0, os.path.join(track.HERE, "..", "EFP-NeuroBOLT"))
    main()
