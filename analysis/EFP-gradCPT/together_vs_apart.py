"""Lay the EEG estimate over the measured fMRI, together versus apart.

The same frozen reference (common_fingerprint.npz, trained on NeuroBOLT) turns
Pz EEG into an estimate of four fMRI signals. Here that estimate is laid over
the measured fMRI in two datasets and followed over time:

  together  gradCPT, 28 people: EEG and fMRI recorded in the same minutes.
  apart     PsiConnect, 28 people, baseline: EEG and fMRI recorded on separate
            occasions. The two are lined up from the start of each recording,
            which is the only alignment available.

Both are cut to the same stretch (12 to 300 s after the start, one point every
2 s) so the numbers are like for like. PsiConnect's fMRI (one image per 0.91 s)
is read off at those same 2 s points.

Fixed before any result was seen: the primary signal is the whole-brain one;
each mean has a time-shift comparison (at least 60 s, 1000 draws); a control
inside gradCPT pairs each person's EEG with the next person's fMRI.

Run:  ../.venv/bin/python together_vs_apart.py

Status: TESTED (run by the user 2026-10-01; result in CLAUDE.md).
"""

import glob
import os
import sys

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import mannwhitneyu

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_model import band_series, window_index  # noqa: E402
from gradcpt_test import usable_windows  # noqa: E402

MODEL = "/path/to/datasets/neurobolt/derived/common_fingerprint.npz"
SOURCES = {"together": "/path/to/datasets/gradcpt/derived",
           "apart": "/path/to/datasets/psiconnect/derived/efp"}
RESULTS = os.path.join(HERE, "results")

GRID = np.arange(13.0, 300.0, 2.0)       # seconds after the start of the recording
PRIMARY = "global signal clean"
WINDOW, WINDOW_STEP, WINDOW_MIN = 30, 5, 20   # 60 s windows, moved 10 s at a time
MIN_SHIFT = 30                           # points, 60 s
N_SURROGATES = 1000
N_EXAMPLES = 3
SEED = 20261001
COLOURS = {"together": "#c0392b", "apart": "#2471a3"}


def correlation(a, b):
    """Correlation per column over the rows present in both."""
    rows = np.isfinite(a).all(axis=1) & np.isfinite(b).all(axis=1)
    a, b = a[rows] - a[rows].mean(axis=0), b[rows] - b[rows].mean(axis=0)
    return (a * b).sum(axis=0) / (np.sqrt((a ** 2).sum(axis=0) * (b ** 2).sum(axis=0)) + 1e-12)


def zscore(x):
    return (x - x.mean(axis=0)) / (x.std(axis=0) + 1e-12)


def clocks(data):
    """EEG time and measured fMRI for every grid point of one person."""
    if "trigger_times" in data.files:                        # together: the scanner marks time
        triggers = data["trigger_times"]
        half = np.median(np.diff(triggers)) / 2              # middle of each image
        index = np.searchsorted(triggers - triggers[0] + half, GRID - 1e-6)
        return triggers[index] + half, data["bold"][index]
    measured = np.column_stack([np.interp(GRID, data["bold_times"], column)
                                for column in data["bold"].T])
    return GRID.copy(), measured                             # apart: both start at zero


def layer(path, model):
    """Estimate and measured signal on the grid; rows without clean EEG history are empty."""
    data = np.load(path)
    eeg_time, measured = clocks(data)
    good = usable_windows(data["power"])
    series = np.full((len(good), len(model["bands"])), np.nan)
    series[good] = band_series(data["power"][good], data["freqs"], model["bands"])
    n_lags = int(model["n_lags"])
    last = window_index(data["window_times"], eeg_time, 0.0)
    keep = (last >= n_lags - 1) & (last < len(series))
    history = np.clip(last[:, None] - np.arange(n_lags)[None, :], 0, len(series) - 1)
    keep &= good[history].all(axis=1)
    regions = [str(r) for r in data["regions"]]
    order = [next(i for i, r in enumerate(regions) if r[:6] == str(t)[:6])
             for t in model["targets"]]
    estimate = np.full((len(GRID), len(order)), np.nan)
    truth = np.full_like(estimate, np.nan)
    features = zscore(series[history[keep]].reshape(keep.sum(), -1))
    estimate[keep] = features @ model["weights"].T
    truth[keep] = zscore(measured[keep][:, order])
    return estimate, truth


def shifted(estimate, truth, rng):
    """Correlations with the measured signal moved out of step, N_SURROGATES times."""
    rows = np.isfinite(estimate).all(axis=1)
    a, b = estimate[rows], truth[rows]
    shifts = rng.integers(MIN_SHIFT, len(b) - MIN_SHIFT, N_SURROGATES)
    return np.array([correlation(a, np.roll(b, int(s), axis=0)) for s in shifts])


def sliding(estimate, truth, column):
    """Correlation inside each 60 s window, for one signal."""
    starts = range(0, len(GRID) - WINDOW + 1, WINDOW_STEP)
    values = []
    for start in starts:
        a = estimate[start:start + WINDOW, [column]]
        b = truth[start:start + WINDOW, [column]]
        enough = np.isfinite(a).sum() >= WINDOW_MIN
        values.append(correlation(a, b)[0] if enough else np.nan)
    centres = np.array([GRID[s:s + WINDOW].mean() for s in starts])
    return centres, np.array(values)


def score_dataset(name, model, rng):
    """Everything for one dataset: layered series, per-person scores, shifts, windows."""
    targets = [str(t) for t in model["targets"]]
    primary = targets.index(PRIMARY)
    people = {}
    for path in sorted(glob.glob(os.path.join(SOURCES[name], "sub-*.npz"))):
        estimate, truth = layer(path, model)
        centres, windows = sliding(estimate, truth, primary)
        people[os.path.basename(path)[:-4]] = {
            "estimate": estimate, "truth": truth, "r": correlation(estimate, truth),
            "null": shifted(estimate, truth, rng), "windows": windows}
    return {"people": people, "centres": centres, "targets": targets}


def swapped(people, column):
    """Control: each person's EEG estimate against the next person's measured fMRI."""
    names = list(people)
    return np.array([correlation(people[a]["estimate"][:, [column]],
                                 people[b]["truth"][:, [column]])[0]
                     for a, b in zip(names, names[1:] + names[:1])])


def summary(results):
    """One row per signal: mean correlation together, apart, and the difference."""
    rows = []
    for k, target in enumerate(results["together"]["targets"]):
        row = {"signal": ("PRIMARY " if target == PRIMARY else "") + target}
        scores = {}
        for name, result in results.items():
            r = np.array([p["r"][k] for p in result["people"].values()])
            null = np.array([p["null"][:, k] for p in result["people"].values()]).mean(axis=0)
            p_value = (np.sum(null >= r.mean()) + 1) / (N_SURROGATES + 1)
            scores[name] = r
            row.update({f"{name}_mean_r": round(float(r.mean()), 3),
                        f"{name}_p": round(float(p_value), 4),
                        f"{name}_positive": f"{int((r > 0).sum())}/{len(r)}"})
        row["difference"] = round(float(scores["together"].mean() - scores["apart"].mean()), 3)
        row["difference_p"] = round(float(mannwhitneyu(scores["together"], scores["apart"]).pvalue), 4)
        rows.append(row)
    return pd.DataFrame(rows)


def over_time(results):
    """Group mean of the windowed correlation of the primary signal, per dataset."""
    table = pd.DataFrame({"window_centre_s": results["together"]["centres"]})
    for name, result in results.items():
        windows = np.array([p["windows"] for p in result["people"].values()])
        table[f"{name}_mean_r"] = np.nanmean(windows, axis=0).round(3)
        table[f"{name}_se"] = (np.nanstd(windows, axis=0, ddof=1)
                               / np.sqrt(np.isfinite(windows).sum(axis=0))).round(3)
    return table


def save_series(results):
    """Every layered point: dataset, person, time, estimate and measured per signal."""
    frames = []
    for name, result in results.items():
        for subject, person in result["people"].items():
            frame = pd.DataFrame({"dataset": name, "subject": subject, "time_s": GRID})
            for k, target in enumerate(result["targets"]):
                frame[f"estimated | {target}"] = person["estimate"][:, k].round(4)
                frame[f"measured | {target}"] = person["truth"][:, k].round(4)
            frames.append(frame)
    pd.concat(frames).to_csv(os.path.join(RESULTS, "layered_series.csv"), index=False)


def draw(results, timeline, path):
    """Example overlays (first three people of each dataset), then the two summaries."""
    figure = plt.figure(figsize=(14, 12))
    grid = figure.add_gridspec(N_EXAMPLES + 1, 2, hspace=0.55)
    for column, (name, result) in enumerate(results.items()):
        primary = result["targets"].index(PRIMARY)
        for row, (subject, person) in enumerate(list(result["people"].items())[:N_EXAMPLES]):
            axis = figure.add_subplot(grid[row, column])
            axis.plot(GRID, person["truth"][:, primary], color="#555555", label="measured fMRI")
            estimate = person["estimate"][:, primary]
            axis.plot(GRID, estimate / np.nanstd(estimate), color=COLOURS[name],
                      label="estimated from EEG")
            axis.set_title(f"{name}: {subject}, whole-brain signal, r = {person['r'][primary]:+.2f}")
            axis.set_xlabel("seconds from the start of the recording")
            if row == 0:
                axis.legend(frameon=False, ncol=2, loc="upper right")
    axis = figure.add_subplot(grid[N_EXAMPLES, 0])
    for name in results:
        mean, se = timeline[f"{name}_mean_r"], timeline[f"{name}_se"]
        axis.plot(timeline["window_centre_s"], mean, color=COLOURS[name], label=name)
        axis.fill_between(timeline["window_centre_s"], mean - se, mean + se,
                          color=COLOURS[name], alpha=0.2)
    axis.axhline(0, color="#888888", linewidth=0.8)
    axis.set_title("correlation inside 60 s windows, mean across people")
    axis.set_xlabel("window centre, seconds")
    axis.legend(frameon=False)
    axis = figure.add_subplot(grid[N_EXAMPLES, 1])
    for position, (name, result) in enumerate(results.items()):
        primary = result["targets"].index(PRIMARY)
        scores = [p["r"][primary] for p in result["people"].values()]
        axis.scatter(np.full(len(scores), position) + np.linspace(-0.15, 0.15, len(scores)),
                     scores, color=COLOURS[name])
        axis.hlines(np.mean(scores), position - 0.3, position + 0.3, color="#222222")
    axis.axhline(0, color="#888888", linewidth=0.8)
    axis.set_xticks([0, 1], list(results))
    axis.set_title("correlation over the whole stretch, one dot per person")
    figure.savefig(path, dpi=150, transparent=True, bbox_inches="tight")


def main():
    rng = np.random.default_rng(SEED)
    model = np.load(MODEL)
    os.makedirs(RESULTS, exist_ok=True)
    results = {name: score_dataset(name, model, rng) for name in SOURCES}
    for name, result in results.items():
        print(f"{name}: {len(result['people'])} people, {len(GRID)} points each "
              f"(12 to 300 s, one every 2 s)")
    table, timeline = summary(results), over_time(results)
    primary = results["together"]["targets"].index(PRIMARY)
    control = swapped(results["together"]["people"], primary)
    scores = pd.concat({name: pd.DataFrame({s: p["r"] for s, p in result["people"].items()},
                                           index=result["targets"]).T
                        for name, result in results.items()})
    scores.to_csv(os.path.join(RESULTS, "together_vs_apart_scores.csv"))
    table.to_csv(os.path.join(RESULTS, "together_vs_apart_summary.csv"), index=False)
    timeline.to_csv(os.path.join(RESULTS, "together_vs_apart_over_time.csv"), index=False)
    save_series(results)
    draw(results, timeline, os.path.join(RESULTS, "together_vs_apart.png"))
    with pd.option_context("display.width", 220, "display.max_colwidth", 40):
        print("\nWhole stretch, mean correlation across people\n" + table.to_string(index=False))
        print("\nOver time, whole-brain signal, 60 s windows\n" + timeline.to_string(index=False))
    print(f"\ncontrol inside gradCPT (EEG of one person, fMRI of the next): "
          f"mean r = {control.mean():+.3f}, positive {int((control > 0).sum())}/{len(control)}")
    print(f"figure: {os.path.join(RESULTS, 'together_vs_apart.png')}")


if __name__ == "__main__":
    main()
