"""The bridge: keep the blood curve fixed, learn only the band weights.

Between the hand-weighted converter (5 guessed numbers times SPM's blood curve)
and the trained model (240 free weights) sits a middle model: SPM's blood curve
as the time shape, with the band weights fitted to data. It shows how much of
the trained model's advantage is better band weights and how much is its
non-blood timing.

Fixed before any score was seen:
  train     band weights fitted on NeuroBOLT only (ordinary least squares, all 22 people).
  PRIMARY   whole-brain signal on gradCPT eyes-closed rest, weights unchanged.
  models    hand-set 5 bands (the converter); fitted 5 bands; fitted 10 bands;
            all with SPM's curve, peak 5 s, 32 s window. Benchmark: the 240-weight
            frozen reference on the same images.
  also      NeuroBOLT with each person left out of the fit in turn; PsiConnect
            (recorded apart) as the control for the 5-band models.
  images    after the first 32 s; none whose 32 s of EEG history touches a gap.
  chance    measured signal shifted by at least 60 s, 1000 times.
  secondary the peak chosen on NeuroBOLT (2 to 9 s) instead of fixed at 5 s;
            gradCPT after motion, white matter, fluid and heartbeat are removed.

Run:  ../.venv/bin/python bridge_test.py
Writes results/BRIDGE.txt and results/bridge_scores.csv.

Status: TESTED (run 2026-10-02 on the user's instruction).
"""

import glob
import os

import numpy as np
import pandas as pd

import converter_test as ct
import export_person
import track
import wording
from efp_model import band_series, column_correlation

RESULTS = os.path.join(track.HERE, "results")
REGIONS = ["Cingul", "global", "Calcar", "Heschl"]          # the frozen reference's order
PRIMARY = 1
PEAKS = np.arange(2.0, 9.01, 0.5)
SEED = 20261002


def ten_bands(power, freqs, bands):
    """The trained model's inputs: log power in its ten bands, clipped, standardised."""
    good = np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)
    z = np.full((len(good), len(bands)), np.nan)
    z[good] = track.zscore(band_series(power[good], freqs, bands))
    return z


def person(path, kind, bands, peaks):
    """Per person: blood-curve regressors for both band sets at the usable images, and the fMRI."""
    eeg_times, five, image_times, bold, regions = ct.load(path, kind)
    if len(image_times) != len(bold):
        return None
    data = np.load(path)
    power = data["power"][list(data["channels"]).index("Pz")] if kind == "neurobolt" else data["power"]
    ten = ten_bands(power, data["freqs"], bands)
    keep = ct.usable(eeg_times, np.isnan(five).any(axis=1) | np.isnan(ten).any(axis=1), image_times)
    if keep.sum() < ct.MIN_VOLUMES:
        return None
    five_z = track.zscore(np.nan_to_num(five))
    out = {"keep": keep, "times": image_times[keep], "step": float(np.median(np.diff(image_times))),
           "y": track.zscore(bold[keep][:, [next(i for i, r in enumerate(regions) if r[:6] == k)
                                            for k in REGIONS]].astype(np.float64))}
    for name, z in (("five", five_z), ("ten", np.nan_to_num(ten))):
        for peak in peaks:
            g = ct.kernel(peak)
            curves = np.column_stack([np.convolve(z[:, b], g)[:len(z)] for b in range(z.shape[1])])
            out[name, float(peak)] = np.column_stack([np.interp(out["times"], eeg_times, curves[:, b])
                                                      for b in range(z.shape[1])])
    return out


def fit(people, key):
    x = np.vstack([p[key] for p in people])
    y = np.vstack([p["y"] for p in people])
    return np.linalg.lstsq(x, y, rcond=None)[0]             # bands x regions


def scores(people, key, weights, rng=None):
    """Per-person r for each region; chance scores too if a generator is given."""
    r = np.array([column_correlation(p[key] @ weights, p["y"]) for p in people])
    if rng is None:
        return r, None
    null = []
    for p in people:
        low = int(round(ct.MIN_SHIFT_S / p["step"]))
        shifts = rng.integers(low, len(p["y"]) - low, ct.N_SURROGATES)
        estimate = p[key] @ weights
        null.append([column_correlation(estimate, np.roll(p["y"], int(s), axis=0)) for s in shifts])
    return r, np.array(null).mean(axis=0)


def by_subject(values, names):
    return pd.DataFrame(values).groupby(np.array(names)).mean().to_numpy()


def load_all(kind, pattern, bands, peaks):
    people, names = [], []
    for path in sorted(glob.glob(pattern)):
        loaded = person(path, kind, bands, peaks)
        if loaded is not None:
            loaded["path"] = path
            people.append(loaded)
            names.append(os.path.basename(path)[:-4].split("-scan")[0])
    return people, names


def leave_one_out(people, names, key):
    out = []
    for held in sorted(set(names)):
        w = fit([p for p, n in zip(people, names) if n != held], key)
        out += [(n, column_correlation(p[key] @ w, p["y"])) for p, n in zip(people, names) if n == held]
    return by_subject([r for _, r in out], [n for n, _ in out])


def best_peak(people, names, band_set):
    """Peak chosen on NeuroBOLT alone, by leave-one-person-out score on the whole-brain signal."""
    means = [leave_one_out(people, names, (band_set, float(p)))[:, PRIMARY].mean() for p in PEAKS]
    return float(PEAKS[int(np.argmax(means))])


def main():
    rng = np.random.default_rng(SEED)
    model = np.load(track.MODEL)
    bands = model["bands"]
    train, train_names = load_all("neurobolt", os.path.join(track.NEUROBOLT, "sub*-scan*.npz"), bands, PEAKS)
    test, test_names = load_all("gradcpt", os.path.join(track.GRADCPT, "sub-*.npz"), bands, PEAKS)
    apart, _ = load_all("psiconnect", os.path.join(ct.PSICONNECT, "sub-PC*.npz"), bands, [5.0])
    hand = np.tile(ct.WEIGHTS[:, None], (1, len(REGIONS)))
    rows, lines = [], []

    def add(label, n_fitted, key, weights, loo=None):
        r, null = scores(test, key, weights, rng)
        mean = r.mean(axis=0)
        cleaned = []
        for p in test:
            name = os.path.basename(p["path"])[:-4]
            path = os.path.join(track.GRADCPT, "nuisance", "EC", f"{name}.npz")
            if os.path.exists(path) and bool(np.load(path)["heart_ok"]):
                n = track.nuisance_columns(np.load(path), ["motion", "fluid", "heart"], track.GRADCPT_TR)[p["keep"]]
                cleaned.append(column_correlation(track.remove(p[key] @ weights, n), track.remove(p["y"], n)))
        control = scores(apart, key, weights)[0].mean(axis=0) if key[0] == "five" and key[1] == 5.0 else None
        rows.append({"model": label, "fitted numbers": n_fitted,
                     "gradCPT whole-brain": round(float(mean[PRIMARY]), 3),
                     "p": round(wording.chance_p(mean[PRIMARY], null[:, PRIMARY]), 4),
                     "positive": f"{int((r[:, PRIMARY] > 0).sum())}/{len(r)}",
                     "gradCPT cingulate": round(float(mean[0]), 3),
                     "gradCPT cleaned whole-brain": round(float(np.mean(cleaned, axis=0)[PRIMARY]), 3),
                     "NeuroBOLT left-out whole-brain": None if loo is None else round(float(loo[:, PRIMARY].mean()), 3),
                     "PsiConnect whole-brain": None if control is None else round(float(control[PRIMARY]), 3)})
        return r

    hand_r = add("Converter: hand-set 5 bands, blood curve", 0, ("five", 5.0), hand,
                 by_subject(scores(train, ("five", 5.0), hand)[0], train_names))
    w5 = fit(train, ("five", 5.0))
    fit5_r = add("Fitted 5 bands, blood curve", 5, ("five", 5.0), w5, leave_one_out(train, train_names, ("five", 5.0)))
    w10 = fit(train, ("ten", 5.0))
    fit10_r = add("Fitted 10 bands, blood curve", 10, ("ten", 5.0), w10, leave_one_out(train, train_names, ("ten", 5.0)))
    peak = best_peak(train, train_names, "ten")
    add(f"Fitted 10 bands, curve peak chosen on NeuroBOLT ({peak:g} s)", 11, ("ten", peak),
        fit(train, ("ten", peak)), leave_one_out(train, train_names, ("ten", peak)))

    reference, cleaned = [], []
    for p in test:
        estimate, _, used = track.gradcpt_estimate(p["path"], model)
        both = p["keep"] & used
        est, y = estimate[both[used]], p["y"][both[p["keep"]]]
        reference.append(column_correlation(est, y))
    reference = np.array(reference)
    rows.append({"model": "Trained model: 240 free weights", "fitted numbers": 240,
                 "gradCPT whole-brain": round(float(reference[:, PRIMARY].mean()), 3),
                 "positive": f"{int((reference[:, PRIMARY] > 0).sum())}/{len(reference)}",
                 "gradCPT cingulate": round(float(reference[:, 0].mean()), 3),
                 "gradCPT cleaned whole-brain": 0.13, "NeuroBOLT left-out whole-brain": 0.359,
                 "PsiConnect whole-brain": 0.006})
    table = pd.DataFrame(rows)
    table.to_csv(os.path.join(RESULTS, "bridge_scores.csv"), index=False)

    from scipy.stats import wilcoxon
    gap = lambda a, b: float(wilcoxon(a[:, PRIMARY], b[:, PRIMARY]).pvalue)
    lines += ["THE BRIDGE: BLOOD CURVE FIXED, BAND WEIGHTS LEARNED", "",
              f"Weights fitted on NeuroBOLT ({len(set(train_names))} people), tested unchanged on gradCPT "
              f"({len(test)} people). r is the mean across people.", "",
              table.to_string(index=False), "",
              "Fitted band weights for the whole-brain signal (blood curve, peak 5 s):",
              "  five bands  " + "  ".join(f"{n} {v:+.2f}" for n, v in zip(export_person.BANDS, w5[:, PRIMARY])),
              "  hand-set    " + "  ".join(f"{n} {v:+.2f}" for n, v in zip(export_person.BANDS, ct.WEIGHTS)),
              "  ten bands   " + "  ".join(f"{a:g}-{b:g}Hz {v:+.2f}" for (a, b), v in zip(bands, w10[:, PRIMARY])), "",
              "Are the differences on gradCPT consistent across the 28 people? (paired test, whole-brain)",
              f"  fitted 5 bands vs hand-set:        p = {gap(fit5_r, hand_r):.3f}",
              f"  fitted 10 bands vs fitted 5:       p = {gap(fit10_r, fit5_r):.3f}",
              f"  trained 240 vs fitted 10 bands:    p = {gap(reference, fit10_r):.3f}",
              f"  trained 240 vs hand-set converter: p = {gap(reference, hand_r):.3f}"]
    text = "\n".join(lines)
    with open(os.path.join(RESULTS, "BRIDGE.txt"), "w") as handle:
        handle.write(text + "\n")
    with pd.option_context("display.width", 250):
        print(text)


if __name__ == "__main__":
    main()
