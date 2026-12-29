"""The blood response, person by person: how much does it differ between people?

No prediction of new data here. For every person scanned with EEG and fMRI
together, the standard blood curve is slid along (its peak moved from 2 to
12 s) and the peak that best lines the EEG up with that person's own fMRI is
recorded. A second, shape-free view regresses the fMRI on the EEG index at
each delay from 0 to 30 s.

The EEG index is one number per half second: the ten bands combined with one
set of weights. gradCPT people use weights fitted on NeuroBOLT; each NeuroBOLT
person uses weights fitted on the other NeuroBOLT people. So the weights never
come from the person being described; only the timing is read from them.

Fixed before any result was seen:
  signal    whole-brain fMRI signal (the one the EEG tracks best).
  peak      the peak, 2 to 12 s in half-second steps, giving the highest
            correlation for that person.
  clear     a person 'shows a clear response' if their best correlation beats
            the same search run on their fMRI shifted by at least 60 s, in 95%
            of 500 shifts. Timing is summarised for those people only.
  images    after the first 32 s; none whose EEG history touches a gap.

Run:  ../.venv/bin/python hrf_by_person.py
Writes results/HRF_BY_PERSON.txt, results/hrf_by_person.csv, results/hrf_by_person.png.

Status: UNTESTED (written 2026-10-02). Ran to completion with its output
discarded; no number or curve has been looked at.
"""

import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

import bridge_test as bridge  # noqa: E402
import converter_test as ct  # noqa: E402
import track  # noqa: E402
from efp_model import column_correlation  # noqa: E402

RESULTS = os.path.join(track.HERE, "results")
PEAKS = np.arange(2.0, 12.01, 0.5)
TEXTBOOK, FIT_PEAK = 5.0, 5.0
PRIMARY = bridge.PRIMARY
N_SHIFTS, CLEAR_P = 500, 0.05
FIR_LAGS_S = np.arange(0.0, 30.1, 2.0)
SEED = 20261002


def peak_scores(person, weights):
    """Correlation with the person's own whole-brain fMRI at every peak setting."""
    y = person["y"][:, PRIMARY]
    estimates = np.column_stack([person["ten", float(p)] @ weights[:, PRIMARY] for p in PEAKS])
    return column_correlation(estimates, y[:, None] * np.ones(len(PEAKS))), estimates, y


def clear_p(estimates, y, step, best, rng):
    """Share of time-shifted runs whose best-over-peaks score matches the real one."""
    low = int(round(ct.MIN_SHIFT_S / step))
    shifts = rng.integers(low, len(y) - low, N_SHIFTS)
    null = [column_correlation(estimates, np.roll(y, int(s))[:, None] * np.ones(len(PEAKS))).max()
            for s in shifts]
    return float((np.sum(np.array(null) >= best) + 1) / (N_SHIFTS + 1))


def delay_curve(person, weights, model_bands):
    """Shape-free response: fMRI regressed on the EEG index at each delay, 0 to 30 s."""
    kind = "neurobolt" if "scan" in os.path.basename(person["path"]) else "gradcpt"
    eeg_times, _, image_times, _, _ = ct.load(person["path"], kind)
    data = np.load(person["path"])
    power = data["power"][list(data["channels"]).index("Pz")] if kind == "neurobolt" else data["power"]
    index = np.nan_to_num(bridge.ten_bands(power, data["freqs"], model_bands)) @ weights[:, PRIMARY]
    half = person["step"] / 2
    columns = []
    for lag in FIR_LAGS_S:
        centre = person["times"] - lag
        columns.append([index[(eeg_times >= c - half) & (eeg_times < c + half)].mean() for c in centre])
    x = track.zscore(np.array(columns).T)
    ridge = 0.1 * len(x) * np.eye(x.shape[1])
    return np.linalg.solve(x.T @ x + ridge, x.T @ person["y"][:, PRIMARY])


def describe(dataset, people, names, weights_for, bands, rng):
    rows, curves, by_peak = [], [], []
    for name in sorted(set(names)):
        scans = [p for p, n in zip(people, names) if n == name]
        weights = weights_for(name)
        scores, p_values, fir = [], [], []
        for scan in scans:
            r, estimates, y = peak_scores(scan, weights)
            scores.append(r)
            p_values.append(clear_p(estimates, y, scan["step"], r.max(), rng))
            fir.append(delay_curve(scan, weights, bands))
        r = np.mean(scores, axis=0)
        rows.append({"dataset": dataset, "person": name, "best_peak_s": float(PEAKS[r.argmax()]),
                     "r_at_best_peak": round(float(r.max()), 3),
                     "r_at_textbook_5s": round(float(r[list(PEAKS).index(TEXTBOOK)]), 3),
                     "clear_response": bool(np.mean(p_values) < CLEAR_P)})
        curves.append(np.mean(fir, axis=0))
        by_peak.append(r)
    return pd.DataFrame(rows), np.array(curves), np.array(by_peak)


def sentences(table):
    lines = ["THE BLOOD RESPONSE, PERSON BY PERSON", "",
             "For each person: the peak time of the standard blood curve that best lines their EEG up",
             "with their own whole-brain fMRI. Nothing here predicts new data; it describes each person.",
             "The textbook curve peaks at 5 s.", ""]
    for dataset, part in table.groupby("dataset", sort=False):
        clear = part[part["clear_response"]]
        lines += ["=" * 78, dataset.upper(),
                  f"People: {len(part)}. Showing a clear response (beats chance): {len(clear)}."]
        if len(clear) >= 4:
            q1, q2, q3 = clear["best_peak_s"].quantile([0.25, 0.5, 0.75])
            near = int(((clear["best_peak_s"] >= 4) & (clear["best_peak_s"] <= 6)).sum())
            edge = int((clear["best_peak_s"] >= PEAKS[-1]).sum())
            gain = clear["r_at_best_peak"].mean() - clear["r_at_textbook_5s"].mean()
            lines += [f"  Among those {len(clear)} people:",
                      f"    Best-fitting peak: typical person {q2:.1f} s; middle half of people {q1:.1f} to {q3:.1f} s; "
                      f"full range {clear['best_peak_s'].min():.1f} to {clear['best_peak_s'].max():.1f} s.",
                      f"    Within a second of the textbook 5 s: {near} of {len(clear)} people.",
                      f"    At the latest peak tried (12 s), so possibly later still: {edge} of {len(clear)} people.",
                      f"    Fit at their own best peak: r = {clear['r_at_best_peak'].mean():.2f} on average; "
                      f"at the textbook 5 s: r = {clear['r_at_textbook_5s'].mean():.2f}. "
                      f"Moving the peak gains {gain:.2f}."]
        else:
            lines.append("  Too few people with a clear response to summarise timing.")
        lines.append("")
    lines += ["LIMITS",
              "  1. Each person's best peak is picked from their own data, so their fit at that peak is",
              "     flattering. It is a description, not a test.",
              "  2. gradCPT has about 6 minutes per person. With a link this weak, one person's best peak",
              "     is uncertain by several seconds; trust the spread across people more than any one value.",
              "  3. The EEG index is not a direct measure of neural activity, so a late peak may mean a slow",
              "     chain of events (for example drifting alertness) and not slow blood flow.",
              "  4. The curve's shape is fixed; only its peak moves. The delay-by-delay figure shows the",
              "     shape with nothing assumed."]
    return "\n".join(lines)


def draw(tables, curves, by_peak, path):
    fig, axes = plt.subplots(1, 3, figsize=(15, 4))
    colours = ["#16324f", "#b0552e", "#3f7d4f"]
    for i, (dataset, table) in enumerate(tables.items()):
        clear = table[table["clear_response"]]["best_peak_s"]
        axes[0].hist(clear, bins=np.arange(1.75, 12.76, 1.0), alpha=0.6, color=colours[i], label=dataset)
        mean, error = by_peak[dataset].mean(axis=0), by_peak[dataset].std(axis=0, ddof=1) / np.sqrt(len(table))
        axes[1].plot(PEAKS, mean, color=colours[i], label=dataset)
        axes[1].fill_between(PEAKS, mean - error, mean + error, color=colours[i], alpha=0.2)
        fir = curves[dataset]
        mean, error = fir.mean(axis=0), fir.std(axis=0, ddof=1) / np.sqrt(len(fir))
        axes[2].plot(FIR_LAGS_S, mean, color=colours[i], marker="o", markersize=3, label=dataset)
        axes[2].fill_between(FIR_LAGS_S, mean - error, mean + error, color=colours[i], alpha=0.2)
    axes[0].axvline(TEXTBOOK, color="black", linestyle="--", linewidth=0.8)
    axes[0].set(title="Each person's best-fitting peak", xlabel="peak of the blood curve (s); dashed: textbook 5 s",
                ylabel="people with a clear response")
    axes[1].axvline(TEXTBOOK, color="black", linestyle="--", linewidth=0.8)
    axes[1].set(title="How the fit changes as the peak moves", xlabel="peak of the blood curve (s)",
                ylabel="how closely EEG and fMRI track (r), mean across people")
    axes[2].axhline(0, color="black", linewidth=0.6)
    axes[2].set(title="Shape with nothing assumed", xlabel="seconds between the EEG and the fMRI sample",
                ylabel="weight of the EEG index at that delay")
    for axis in axes:
        axis.legend(fontsize=8, frameon=False)
        axis.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(path, dpi=200, transparent=True)
    plt.close(fig)


def main():
    rng = np.random.default_rng(SEED)
    bands = np.load(track.MODEL)["bands"]
    train, train_names = bridge.load_all("neurobolt", os.path.join(track.NEUROBOLT, "sub*-scan*.npz"), bands, PEAKS)
    test, test_names = bridge.load_all("gradcpt", os.path.join(track.GRADCPT, "sub-*.npz"), bands, PEAKS)
    all_weights = bridge.fit(train, ("ten", FIT_PEAK))
    left_out = {name: bridge.fit([p for p, n in zip(train, train_names) if n != name], ("ten", FIT_PEAK))
                for name in set(train_names)}
    jobs = {"gradCPT, eyes closed": (test, test_names, lambda name: all_weights),
            "NeuroBOLT, eyes closed": (train, train_names, lambda name: left_out[name])}
    opened, opened_names = bridge.load_all("gradcpt", os.path.join(track.GRADCPT, "EO", "sub-*.npz"), bands, PEAKS)
    if opened:                                    # eyes-open rest, same 28 people, if it has been prepared
        jobs["gradCPT, eyes open"] = (opened, opened_names, lambda name: all_weights)
    tables, curves, by_peak = {}, {}, {}
    for dataset, (people, names, weights_for) in jobs.items():
        tables[dataset], curves[dataset], by_peak[dataset] = describe(dataset, people, names, weights_for, bands, rng)
        print(f"{dataset}: {len(tables[dataset])} people done", flush=True)
    table = pd.concat(tables.values())
    table.to_csv(os.path.join(RESULTS, "hrf_by_person.csv"), index=False)
    text = sentences(table)
    with open(os.path.join(RESULTS, "HRF_BY_PERSON.txt"), "w") as handle:
        handle.write(text + "\n")
    draw(tables, curves, by_peak, os.path.join(RESULTS, "hrf_by_person.png"))
    print("\n" + text)
    with pd.option_context("display.width", 200, "display.max_rows", 100):
        print("\nEvery person:\n" + table.to_string(index=False))


if __name__ == "__main__":
    main()
