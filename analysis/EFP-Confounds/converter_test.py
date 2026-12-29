"""Test the 'EEG to BOLD Converter' page against measured fMRI, on every person.

The page (pages/EEG to BOLD Converter.html) is reproduced here
line for line: a weighted sum of five band strengths, passed through SPM's
standard blood curve. The port was checked against outputs pasted from the
page (sub-011 pieces 2, 3 and 6): identical to five decimal places.

Fixed before any score was seen:
  settings   the page's defaults: weights delta 0.10, theta 0.12, alpha -0.35,
             beta 0.18, gamma 0.12; peak 5 s; 0.5 s per row; standardise on.
  PRIMARY    whole-brain signal, gradCPT eyes-closed rest (recorded together).
  also       NeuroBOLT (recorded together), PsiConnect (recorded apart: a control
             that should score zero).
  left out   the first 32 s (the curve's window is still filling) and any image
             whose 32 s of EEG history touches a gap in the EEG file.
  chance     the measured signal shifted in time by at least 60 s, 1000 times.
  benchmark  the project's frozen reference on the same images (gradCPT only).
  secondary  other peak settings (2 s and 9 s, the ones used by hand earlier),
             and gradCPT after head motion, white matter, fluid and heartbeat
             are fitted out. Labelled as secondary; not the result.

Run:  ../.venv/bin/python converter_test.py
Writes results/CONVERTER.txt and results/converter_scores.csv.

Status: TESTED (run 2026-10-02 on the user's instruction).
"""

import glob
import os

import numpy as np
import pandas as pd
from scipy.stats import gamma

import export_person
import track
import wording
from efp_model import column_correlation

RESULTS = os.path.join(track.HERE, "results")
PSICONNECT = export_person.PSICONNECT
WEIGHTS = np.array([0.10, 0.12, -0.35, 0.18, 0.12])    # delta theta alpha beta gamma
STEP_S, WINDOW_S = 0.5, 32.0
DEFAULT_PEAK, OTHER_PEAKS = 5.0, (2.0, 9.0)
MIN_VOLUMES, MIN_SHIFT_S, N_SURROGATES = 120, 60.0, 1000
SEED = 20261002


def kernel(peak):
    """The page's kernel(): step times the two-gamma curve, 32 s long."""
    tau = STEP_S * np.arange(max(2, round(WINDOW_S / STEP_S)))
    first, second = peak + 1, (peak + 1) * 16 / 6
    curve = np.where(tau > 0, gamma.pdf(tau, first) - gamma.pdf(tau, second) / 6, 0.0)
    return STEP_S * curve


def convert(bands, peak):
    """The page's whole calculation. Missing rows count as zero, as on the page."""
    filled = np.nan_to_num(bands)
    z = (filled - filled.mean(axis=0)) / (filled.std(axis=0, ddof=1) + 1e-12)
    return np.convolve(z @ WEIGHTS, kernel(peak))[:len(z)]


def usable(eeg_times, missing, image_times):
    """Images after the first 32 s whose 32 s of EEG history has no gap."""
    keep = (image_times >= WINDOW_S) & (image_times <= eeg_times[-1])
    gaps = eeg_times[missing]
    for i in np.flatnonzero(keep):
        keep[i] = not np.any((gaps > image_times[i] - WINDOW_S) & (gaps <= image_times[i]))
    return keep


def load(path, kind):
    """(EEG times, five bands, image times, fMRI regions x4, region names)."""
    data = np.load(path, allow_pickle=False)
    if kind == "neurobolt":
        column = list(data["channels"]).index("Pz")
        regions = [str(r) for r in data["regions"]]
        wanted = [next(r for r in regions if r[:6] == key) for key in ("Cingul", "global", "Calcar", "Heschl")]
        wanted[1] = "global signal clean"
        data = {"power": data["power"][column], "freqs": data["freqs"],
                "window_times": data["window_times"],
                "bold": data["bold"][:, [regions.index(w) for w in wanted]],
                "regions": np.array(wanted), "times": data["trigger_times"] + track.NEUROBOLT_TR / 2}
    else:
        times = data["bold_times"] if kind == "psiconnect" else data["trigger_times"] + track.GRADCPT_TR / 2
        data = {k: data[k] for k in data.files} | {"times": times}
    table = export_person.band_table(data)
    bands = table[list(export_person.BANDS)].to_numpy()
    return table["time_s"].to_numpy(), bands, data["times"], data["bold"], [str(r) for r in data["regions"]]


def score_person(path, kind, rng, model=None, nuisance_path=None):
    eeg_times, bands, image_times, bold, regions = load(path, kind)
    if len(image_times) != len(bold):
        return None
    keep = usable(eeg_times, np.isnan(bands).any(axis=1), image_times)
    if keep.sum() < MIN_VOLUMES:
        return None
    measured = track.zscore(bold[keep].astype(np.float64))
    step = float(np.median(np.diff(image_times)))
    low = int(round(MIN_SHIFT_S / step))
    shifts = rng.integers(low, keep.sum() - low, N_SURROGATES)
    row = {"regions": regions}
    for peak in (DEFAULT_PEAK,) + OTHER_PEAKS:
        predicted = np.interp(image_times[keep], eeg_times, convert(bands, peak))
        row[f"r_{peak:g}"] = column_correlation(predicted[:, None], measured)
        if peak == DEFAULT_PEAK:
            row["chance"] = np.array([column_correlation(predicted[:, None], np.roll(measured, int(s), axis=0))
                                      for s in shifts])
            default = predicted
    if model is not None:
        loaded = track.gradcpt_estimate(path, model)
        if loaded is not None:
            estimate, _, used = loaded
            both = keep & used
            order = [next(i for i, r in enumerate(regions) if r[:6] == str(t)[:6]) for t in model["targets"]]
            reference = column_correlation(estimate[both[used]][:, np.argsort(order)],
                                           track.zscore(bold[both].astype(np.float64)))
            row["reference"] = reference
    if nuisance_path and os.path.exists(nuisance_path) and bool(np.load(nuisance_path)["heart_ok"]):
        nuisance = track.nuisance_columns(np.load(nuisance_path), ["motion", "fluid", "heart"],
                                          track.GRADCPT_TR)[keep]
        row["r_cleaned"] = column_correlation(track.remove(default[:, None], nuisance),
                                              track.remove(measured, nuisance))
    return row


def summarise(title, rows, people):
    """One table row per region: group mean, chance p, how many positive."""
    regions = rows[0]["regions"]
    names = sorted(set(people))
    def by_person(key):
        return np.array([np.mean([r[key] for r, p in zip(rows, people) if p == n and key in r], axis=0)
                         for n in names if any(key in r for r, p in zip(rows, people) if p == n)])
    scores, chance = by_person(f"r_{DEFAULT_PEAK:g}"), by_person("chance").mean(axis=0)
    out = []
    for k, region in enumerate(regions):
        mean = float(scores[:, k].mean())
        entry = {"dataset": title, "region": wording.display(region).split(" (")[0],
                 "people": len(scores), "r": round(mean, 3),
                 "p": round(wording.chance_p(mean, chance[:, k]), 4),
                 "positive": int((scores[:, k] > 0).sum())}
        for peak in OTHER_PEAKS:
            entry[f"r, peak {peak:g} s"] = round(float(by_person(f"r_{peak:g}")[:, k].mean()), 3)
        for key, label in (("reference", "frozen reference"), ("r_cleaned", "r after cleaning")):
            if any(key in r for r in rows):
                values = by_person(key)[:, k]
                entry[label] = round(float(values.mean()), 3)
                entry[label + ", people"] = len(values)
        out.append(entry)
    return out


def sentences(table):
    lines = ["EEG TO BOLD CONVERTER: TESTED AGAINST MEASURED fMRI", "",
             "The page's own default settings were used: band weights as it sets them, peak at 5 s.",
             "r is how closely its output and the measured fMRI rise and fall together (0 none, 1 perfect).",
             "p is the share of 1000 time-shifted comparisons that scored as well; below 0.05 is unlikely to be chance.",
             ""]
    for dataset, part in table.groupby("dataset", sort=False):
        lines += ["=" * 78, dataset.upper(), f"People: {part['people'].iloc[0]}", ""]
        for _, row in part.iterrows():
            verdict = "unlikely to be chance" if row["p"] < 0.05 and row["r"] > 0 else "cannot be told apart from chance"
            lines.append(f"  {row['region']}: r = {row['r']:+.3f} ({wording.strength(row['r'])}; "
                         f"{wording.share(row['r'])}). {wording.p_words(row['p'])}: {verdict}. "
                         f"Positive in {row['positive']} of {row['people']}.")
            extra = [f"peak 2 s {row['r, peak 2 s']:+.3f}", f"peak 9 s {row['r, peak 9 s']:+.3f}"]
            if "frozen reference" in row and pd.notna(row["frozen reference"]):
                extra.append(f"project's frozen reference on the same images {row['frozen reference']:+.3f}")
            if "r after cleaning" in row and pd.notna(row["r after cleaning"]):
                extra.append(f"after motion, fluid and heartbeat are removed {row['r after cleaning']:+.3f} "
                             f"({int(row['r after cleaning, people'])} people)")
            lines.append("      Other settings and comparisons: " + "; ".join(extra) + ".")
        lines.append("")
    return "\n".join(lines)


def main():
    rng = np.random.default_rng(SEED)
    model = np.load(track.MODEL)
    jobs = [("gradCPT, eyes closed, recorded together", "gradcpt",
             sorted(glob.glob(os.path.join(track.GRADCPT, "sub-*.npz")))),
            ("NeuroBOLT, eyes closed, recorded together", "neurobolt",
             sorted(glob.glob(os.path.join(track.NEUROBOLT, "sub*-scan*.npz")))),
            ("PsiConnect, recorded APART (control, should be zero)", "psiconnect",
             sorted(glob.glob(os.path.join(PSICONNECT, "sub-PC*.npz"))))]
    table = []
    for title, kind, paths in jobs:
        rows, people = [], []
        for path in paths:
            name = os.path.basename(path)[:-4]
            nuisance = os.path.join(track.GRADCPT, "nuisance", "EC", f"{name}.npz") if kind == "gradcpt" else None
            row = score_person(path, kind, rng, model if kind == "gradcpt" else None, nuisance)
            if row is None:
                print(f"  {name}: left out (too few usable images)")
                continue
            rows.append(row)
            people.append(name.split("-scan")[0])
        table += summarise(title, rows, people)
        print(f"{title}: {len(set(people))} people scored", flush=True)
    table = pd.DataFrame(table)
    table.to_csv(os.path.join(RESULTS, "converter_scores.csv"), index=False)
    text = sentences(table)
    with open(os.path.join(RESULTS, "CONVERTER.txt"), "w") as handle:
        handle.write(text + "\n")
    print("\n" + text)


if __name__ == "__main__":
    main()
