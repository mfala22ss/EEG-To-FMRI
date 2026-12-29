"""NatView rest: a third dataset for the EEG-to-fMRI link, and its timing in seconds.

The models are applied unchanged; nothing is fitted on NatView.

Fixed before any score was seen (2026-10-02):
  PRIMARY   frozen reference (trained on NeuroBOLT) -> whole-brain signal, as
            recorded (only the 6 motion values removed), everyone aligned.
  also      the hand-weighted converter (blood curve, peak 5 s); the same after
            head motion, then white matter and fluid, then heartbeat are fitted
            out of both sides; the three regions, which NatView ships only in
            already-cleaned form.
  gaps      NatView's authors cut bad stretches out of the EEG. A cut stretch
            counts as average (zero after standardising). An fMRI image is used
            only if no more than a quarter of its EEG history window is cut.
  chance    measured signal shifted by at least 60 s, 1000 times.
  timing    the fMRI regressed on the EEG index at each delay from 0 to 30 s
            (weights for the index fitted on NeuroBOLT). Peak, time to fall to
            half, and return to zero are read from the group curve.
  people    a person's sessions are averaged; a person needs 120 usable images.

Run:  ../.venv/bin/python natview_test.py
Writes results/NATVIEW.txt and results/natview_scores.csv. Run natview_prepare.py first.

Status: TESTED (run 2026-10-02 on the user's instruction).
"""

import glob
import os

import numpy as np
import pandas as pd

import bridge_test as bridge
import converter_test as ct
import export_person
import track
import wording
from efp_model import band_series, column_correlation

DATA = "/path/to/datasets/natview/derived"
RESULTS = os.path.join(track.HERE, "results")
T_R = 2.1
MAX_CUT_SHARE = 0.25
MIN_IMAGES = 120
N_SHIFTS, MIN_SHIFT_S = 1000, 60.0
LEVELS = [("as recorded", []), ("head motion removed", ["motion"]),
          ("plus white matter and fluid", ["motion", "fluid"]),
          ("plus heartbeat", ["motion", "fluid", "heart"])]
FIR_LAGS_S = np.arange(0.0, 30.1, 2.0)
PRIMARY = 1                      # whole-brain signal, in the frozen reference's order
SEED = 20261002


def standardised(values):
    """Standardise each column over the rows that exist; empty rows become zero."""
    present = ~np.isnan(values).any(axis=1)
    z = np.zeros_like(values, dtype=np.float64)
    z[present] = track.zscore(values[present])
    return z, ~present


def inputs(data, model):
    """Ten-band and five-band standardised series on the half-second grid, and which rows are cut."""
    power, freqs = data["power"].astype(np.float64), data["freqs"]
    good = np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)
    ten = np.full((len(good), len(model["bands"])), np.nan)
    ten[good] = band_series(power[good], freqs, model["bands"])
    five = np.full((len(good), len(export_person.BANDS)), np.nan)
    five[good] = np.column_stack([np.log(power[good][:, (freqs >= a) & (freqs <= b)].sum(axis=1))
                                  for a, b in export_person.BANDS.values()])
    ten_z, cut = standardised(ten)
    return ten_z, standardised(five)[0], cut


def usable(grid, cut, sample_times, window_s):
    """Images with a full history window of which no more than a quarter is cut."""
    keep = np.zeros(len(sample_times), dtype=bool)
    for i, t in enumerate(sample_times):
        inside = (grid > t - window_s) & (grid <= t)
        keep[i] = t - window_s >= grid[0] - 0.5 and t <= grid[-1] and cut[inside].mean() <= MAX_CUT_SHARE
    return keep


def frozen_estimate(grid, ten_z, sample_times, model):
    n_lags = int(model["n_lags"])
    last = np.searchsorted(grid, sample_times, side="right") - 1
    rows = np.clip(last[:, None] - np.arange(n_lags)[None, :], 0, len(grid) - 1)
    return ten_z[rows].reshape(len(sample_times), -1) @ model["weights"].T


def blood_estimate(grid, z, weights, sample_times):
    index = z @ weights
    return np.interp(sample_times, grid, np.convolve(index, ct.kernel(ct.DEFAULT_PEAK))[:len(index)])


def delay_curve(grid, index, sample_times, measured):
    columns = [[index[(grid >= t - lag - T_R / 2) & (grid < t - lag + T_R / 2)].mean() for t in sample_times]
               for lag in FIR_LAGS_S]
    x = track.zscore(np.array(columns).T)
    return np.linalg.solve(x.T @ x + 0.1 * len(x) * np.eye(x.shape[1]), x.T @ measured)


def shifted(estimate, measured, rng):
    low = int(round(MIN_SHIFT_S / T_R))
    return np.array([column_correlation(estimate, np.roll(measured, int(s), axis=0))
                     for s in rng.integers(low, len(measured) - low, N_SHIFTS)])


def recording(path, model, band_weights, rng):
    data = np.load(path)
    stem = os.path.basename(path)[:-4]
    grid, sample_times = data["window_times"], data["trigger_times"] + T_R / 2
    ten_z, five_z, cut = inputs(data, model)
    saved = np.load(os.path.join(DATA, "nuisance", f"{stem}.npz"))
    out = {"person": stem.split("_")[0], "cut_share": float(cut.mean())}
    keep = usable(grid, cut, sample_times, 12.0)
    wide = usable(grid, cut, sample_times, ct.WINDOW_S)
    out["images"], out["images_32s"] = int(keep.sum()), int(wide.sum())
    if keep.sum() < MIN_IMAGES:
        return out
    measured = track.zscore(data["bold"].astype(np.float64)[keep])
    estimate = frozen_estimate(grid, ten_z, sample_times[keep], model)
    out["frozen"] = column_correlation(estimate, measured)
    out["chance"] = shifted(estimate, measured, rng)
    levels = np.full(len(LEVELS), np.nan)
    for i, (_, groups) in enumerate(LEVELS):
        if "heart" in groups and not bool(saved["heart_ok"]):
            continue
        nuisance = track.nuisance_columns(saved, groups, T_R)
        nuisance = None if nuisance is None else nuisance[keep]
        levels[i] = column_correlation(track.remove(estimate[:, [PRIMARY]], nuisance),
                                       track.remove(measured[:, [PRIMARY]], nuisance))[0]
    out["levels"] = levels
    if wide.sum() >= MIN_IMAGES:
        y = track.zscore(data["bold"].astype(np.float64)[wide])[:, PRIMARY]
        for name, z, w in (("converter", five_z, ct.WEIGHTS), ("fitted_blood", ten_z, band_weights[:, PRIMARY])):
            out[name] = float(np.corrcoef(blood_estimate(grid, z, w, sample_times[wide]), y)[0, 1])
        out["curve"] = delay_curve(grid, ten_z @ band_weights[:, PRIMARY], sample_times[wide], y)
    return out


def per_person(rows, key):
    names = sorted({r["person"] for r in rows if key in r})
    return names, np.array([np.mean([r[key] for r in rows if r["person"] == n and key in r], axis=0) for n in names])


def timing(curve):
    fine = np.arange(0, 30.01, 0.1)
    f = np.interp(fine, FIR_LAGS_S, curve)
    ip = int(f.argmax())
    after = f[ip:]
    half = fine[ip:][np.argmax(after <= f[ip] / 2)] if (after <= f[ip] / 2).any() else np.nan
    zero = fine[ip:][np.argmax(after <= 0)] if (after <= 0).any() else np.nan
    return fine[ip], half, zero


def main():
    rng = np.random.default_rng(SEED)
    model = np.load(track.MODEL)
    targets = [wording.display(str(t)).split(" (")[0] for t in model["targets"]]
    train, _ = bridge.load_all("neurobolt", os.path.join(track.NEUROBOLT, "sub*-scan*.npz"), model["bands"], [5.0])
    band_weights = bridge.fit(train, ("ten", 5.0))
    listing = pd.read_csv(os.path.join(RESULTS, "prepared_natview.csv"))
    aligned = set(listing.loc[listing["aligned"] == True, "recording"])           # noqa: E712
    rows = []
    for path in sorted(glob.glob(os.path.join(DATA, "sub-*.npz"))):
        if os.path.basename(path)[:-4] in aligned:
            rows.append(recording(path, model, band_weights, rng))
            print(f"  {os.path.basename(path)[:-4]}: {rows[-1]['images']} images usable", flush=True)
    scored = [r for r in rows if "frozen" in r]
    names, frozen = per_person(scored, "frozen")
    _, chance = per_person(scored, "chance")
    _, levels = per_person(scored, "levels")
    lines = ["NATVIEW REST: A THIRD DATASET, MODELS UNCHANGED", "",
             f"Recordings on disk: {len(listing)}. Markers matching the fMRI images: {len(aligned)}. "
             f"People scored: {len(names)} ({len(scored)} recordings).",
             f"Each recording: {listing['fmri_seconds'].median():.0f} s of fMRI (typical). "
             f"Share of the EEG cut out or not placeable on the clock: {100 * listing['eeg_empty_share'].median():.0f}% "
             f"per recording (typical), up to {100 * listing['eeg_empty_share'].max():.0f}%.",
             f"Images usable per recording: {np.median([r['images'] for r in rows]):.0f} of "
             f"{listing['n_images'].median():.0f} (typical).", ""]
    table = []
    for k, target in enumerate(targets):
        mean = float(frozen[:, k].mean())
        p = wording.chance_p(mean, chance.mean(axis=0)[:, k])
        note = "" if k == PRIMARY else "  [region shipped already cleaned of motion, white matter and fluid]"
        verdict = "unlikely to be chance" if p < 0.05 and mean > 0 else "cannot be told apart from chance"
        lines.append(f"  {'PRIMARY ' if k == PRIMARY else ''}{target}: r = {mean:+.3f} ({wording.strength(mean)}; "
                     f"{wording.share(mean)}). {wording.p_words(p)}: {verdict}. "
                     f"Positive in {int((frozen[:, k] > 0).sum())} of {len(names)}.{note}")
        table.append({"model": "frozen reference", "target": target, "people": len(names), "r": round(mean, 3), "p": round(p, 4)})
    full = ~np.isnan(levels).any(axis=1)
    lines += ["", "Whole-brain signal, frozen reference, step by step:"]
    for i, (label, _) in enumerate(LEVELS):
        who = full if i == len(LEVELS) - 1 else np.ones(len(levels), dtype=bool)
        if who.sum():
            lines.append(f"  {label}: r = {np.nanmean(levels[who, i]):+.3f} ({int(who.sum())} people)")
            table.append({"model": "frozen reference", "target": f"whole-brain, {label}", "people": int(who.sum()),
                          "r": round(float(np.nanmean(levels[who, i])), 3)})
    lines.append(f"  Heartbeat could be measured reliably in {int(full.sum())} of {len(names)} people.")
    for key, label in (("converter", "Hand-weighted converter (blood curve, peak 5 s)"),
                       ("fitted_blood", "Blood curve with band weights fitted on NeuroBOLT")):
        who, values = per_person(scored, key)
        if len(who):
            lines.append(f"  {label}: r = {values.mean():+.3f} ({len(who)} people, positive in {int((values > 0).sum())}).")
            table.append({"model": label, "target": "whole-brain", "people": len(who), "r": round(float(values.mean()), 3)})
    who, curves = per_person(scored, "curve")
    if len(who) >= 5:
        mean, error = curves.mean(axis=0), curves.std(axis=0, ddof=1) / np.sqrt(len(curves))
        peak, half, zero = timing(mean)
        lines += ["", f"TIMING, in seconds ({len(who)} people, nothing assumed about the shape)",
                  "  delay (s):  " + " ".join(f"{lag:5.0f}" for lag in FIR_LAGS_S),
                  "  weight:     " + " ".join(f"{v:+5.2f}" for v in mean),
                  "  std error:  " + " ".join(f"{v:5.2f}" for v in error),
                  f"  fMRI is highest {peak:.1f} s after the EEG; it has fallen to half by {half:.1f} s "
                  f"({half - peak:.1f} s after the peak); it is back to zero at {zero:.1f} s."]
    text = "\n".join(lines)
    with open(os.path.join(RESULTS, "NATVIEW.txt"), "w") as handle:
        handle.write(text + "\n")
    pd.DataFrame(table).to_csv(os.path.join(RESULTS, "natview_scores.csv"), index=False)
    print("\n" + text)


if __name__ == "__main__":
    main()
