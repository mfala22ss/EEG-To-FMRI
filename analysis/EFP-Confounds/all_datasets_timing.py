"""One run for every dataset recorded with EEG and fMRI together, at rest.

For each dataset this prints:
  the length of the EEG recording, start to finish, in seconds, and where the
  fMRI images sit inside it;
  how well the EEG tracks the whole-brain fMRI signal;
  the timing of the blood signal after a change in the EEG, in seconds: when it
  starts to rise, is half way up, is highest, has fallen to half, and is back
  to zero.

How the timing is measured (the same for every dataset, nothing assumed about
the shape): the EEG at Pz is reduced to one index per half second (ten bands,
weights fitted on NeuroBOLT; each NeuroBOLT person uses weights from the other
NeuroBOLT people). The whole-brain fMRI signal is then regressed on that index
at every delay from 0 to 30 s. Each person gives one curve; the group curve is
their average, and all people are included (no picking of good responders).
The range given for each time comes from re-drawing the people 1000 times.

A dataset 'shows a clear response' only if its group peak is more than
3 standard errors above zero; otherwise no times are printed for it.

NatView recordings that have been downloaded but not yet prepared are prepared
first (about a minute each).

Run:  ../.venv/bin/python all_datasets_timing.py
Writes results/ALL_DATASETS_TIMING.txt, results/all_datasets_timing.csv, results/all_datasets_timing.png.

Status: UNTESTED (written 2026-10-02). Ran to completion with its output
discarded; no number or curve from it has been looked at.
"""

import glob
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

import bridge_test as bridge  # noqa: E402
import converter_test as ct  # noqa: E402
import hrf_by_person  # noqa: E402
import natview_prepare  # noqa: E402
import natview_test  # noqa: E402
import track  # noqa: E402
from efp_model import column_correlation  # noqa: E402

RESULTS = os.path.join(track.HERE, "results")
LAGS = hrf_by_person.FIR_LAGS_S
FINE = np.arange(0.0, 30.01, 0.1)
PRIMARY = bridge.PRIMARY
CLEAR_SE, RISE_SHARE = 3.0, 0.10
N_DRAWS = 1000
SEED = 20261002


def prepare_natview():
    """Prepare any downloaded NatView rest recording that has not been prepared yet."""
    listing = os.path.join(RESULTS, "prepared_natview.csv")
    rows = pd.read_csv(listing).to_dict("records") if os.path.exists(listing) else []
    done = {r["recording"] for r in rows if "error" not in r or pd.isna(r.get("error"))}
    waiting = [p for p in sorted(glob.glob(os.path.join(natview_prepare.ROOT, "sub-*", "ses-*", "eeg", "*_task-rest_eeg.set")))
               if os.path.basename(p).replace("_task-rest_eeg.set", "") not in done]
    if waiting:
        every = sorted(glob.glob(os.path.join(natview_prepare.ROOT, "sub-*", "ses-*", "eeg", "*_task-rest_eeg.set")))
        run_length = natview_prepare.run_length_from(every)[0]
        maps, names = natview_prepare.difumo()
        rows = [r for r in rows if r["recording"] in done]
        for path in waiting:
            try:
                row = natview_prepare.prepare(path, maps, names, run_length)
            except Exception as error:                 # an unfinished download lands here
                row = {"recording": os.path.basename(path).replace("_task-rest_eeg.set", ""), "aligned": False,
                       "error": f"{type(error).__name__}: {error}"}
            rows.append(row)
            print(f"  prepared {row['recording']}: aligned {row['aligned']}", flush=True)
        pd.DataFrame(rows).to_csv(listing, index=False)
    return pd.DataFrame(rows)


def span(paths, t_r):
    """Typical EEG length and where the fMRI images sit inside it, in seconds."""
    ends, first, last = [], [], []
    for path in paths:
        data = np.load(path)
        ends.append(float(data["window_times"][-1]) + 0.5)
        first.append(float(data["trigger_times"][0]))
        last.append(float(data["trigger_times"][-1]) + t_r)
    return np.median(ends), np.min(ends), np.max(ends), np.median(first), np.median(last)


def standard_datasets(model):
    """gradCPT (eyes closed, eyes open) and NeuroBOLT: per-person curves and tracking scores."""
    bands = model["bands"]
    train, train_names = bridge.load_all("neurobolt", os.path.join(track.NEUROBOLT, "sub*-scan*.npz"), bands, [5.0])
    everyone = bridge.fit(train, ("ten", 5.0))
    left_out = {n: bridge.fit([p for p, m in zip(train, train_names) if m != n], ("ten", 5.0))
                for n in set(train_names)}
    jobs = [("NeuroBOLT, eyes closed", train, train_names, lambda n: left_out[n], track.NEUROBOLT_TR)]
    for label, folder in (("gradCPT, eyes closed", ""), ("gradCPT, eyes open", "EO")):
        people, names = bridge.load_all("gradcpt", os.path.join(track.GRADCPT, folder, "sub-*.npz"), bands, [5.0])
        if people:
            jobs.append((label, people, names, lambda n: everyone, track.GRADCPT_TR))
    out = []
    for label, people, names, weights_for, t_r in jobs:
        curves, scores = {}, {}
        for person, name in zip(people, names):
            w = weights_for(name)
            curves.setdefault(name, []).append(hrf_by_person.delay_curve(person, w, bands))
            scores.setdefault(name, []).append(
                float(column_correlation(person["ten", 5.0] @ w, person["y"])[PRIMARY]))
        out.append({"dataset": label, "recordings": len(people), "t_r": t_r,
                    "span": span([p["path"] for p in people], t_r),
                    "curves": np.array([np.mean(v, axis=0) for v in curves.values()]),
                    "scores": np.array([np.mean(v) for v in scores.values()])})
        print(f"{label}: {len(curves)} people done", flush=True)
    return out, everyone


def natview_dataset(model, weights, listing):
    """NatView rest, with its own rule for the stretches its authors cut out of the EEG."""
    if listing.empty:
        return None
    aligned = set(listing.loc[listing["aligned"] == True, "recording"])               # noqa: E712
    curves, scores, paths = {}, {}, []
    for path in sorted(glob.glob(os.path.join(natview_test.DATA, "sub-*.npz"))):
        stem = os.path.basename(path)[:-4]
        if stem not in aligned:
            continue
        data = np.load(path)
        grid, sample_times = data["window_times"], data["trigger_times"] + natview_test.T_R / 2
        ten_z, _, cut = natview_test.inputs(data, model)
        keep = natview_test.usable(grid, cut, sample_times, ct.WINDOW_S)
        if keep.sum() < natview_test.MIN_IMAGES:
            continue
        y = track.zscore(data["bold"].astype(np.float64)[keep])[:, PRIMARY]
        w = weights[:, PRIMARY]
        name = stem.split("_")[0]
        curves.setdefault(name, []).append(natview_test.delay_curve(grid, ten_z @ w, sample_times[keep], y))
        scores.setdefault(name, []).append(
            float(np.corrcoef(natview_test.blood_estimate(grid, ten_z, w, sample_times[keep]), y)[0, 1]))
        paths.append(path)
    if not curves:
        return None
    print(f"NatView, rest: {len(curves)} people done", flush=True)
    return {"dataset": "NatView, rest", "recordings": len(paths), "t_r": natview_test.T_R,
            "span": span(paths, natview_test.T_R), "not_aligned": len(listing) - len(aligned),
            "curves": np.array([np.mean(v, axis=0) for v in curves.values()]),
            "scores": np.array([np.mean(v) for v in scores.values()])}


def times(curve):
    """Start of rise, half way up, peak, fallen to half, back to zero, lowest point: in seconds."""
    f = np.interp(FINE, LAGS, curve)
    ip = int(f.argmax())
    top, before, after = f[ip], f[:ip + 1], f[ip:]

    def last_below(level):
        below = np.flatnonzero(before <= level)
        return FINE[below[-1]] if len(below) else 0.0

    def first_below(level):
        below = np.flatnonzero(after <= level)
        return FINE[ip + below[0]] if len(below) else np.nan

    return {"start": last_below(RISE_SHARE * top), "half_up": last_below(top / 2), "peak": FINE[ip],
            "half_down": first_below(top / 2), "zero": first_below(0.0),
            "lowest": FINE[ip + int(after.argmin())], "dip_share": max(-after.min(), 0) / top}


def describe(entry, rng):
    curves = entry["curves"]
    mean = curves.mean(axis=0)
    error = curves.std(axis=0, ddof=1) / np.sqrt(len(curves))
    typical, shortest, longest, first, last = entry["span"]
    scores = entry["scores"]
    lines = ["=" * 78, entry["dataset"].upper(),
             f"  People: {len(curves)} ({entry['recordings']} recordings).",
             f"  EEG recording: 0 to {typical:.0f} s in the typical recording "
             f"(shortest {shortest:.0f} s, longest {longest:.0f} s).",
             f"  fMRI images inside it: from {first:.1f} s to {last:.1f} s, one every {entry['t_r']:.1f} s.",
             f"  How closely EEG and fMRI track here: r = {scores.mean():+.2f} on average; "
             f"positive in {int((scores > 0).sum())} of {len(scores)} people."]
    row = {"dataset": entry["dataset"], "people": len(curves), "eeg_seconds": round(typical, 1),
           "fmri_from_s": round(first, 1), "fmri_to_s": round(last, 1), "tracking_r": round(float(scores.mean()), 3)}
    if entry.get("not_aligned"):
        lines.append(f"  Recordings left out because the scanner markers did not line up: {entry['not_aligned']}.")
    ip = int(mean.argmax())
    if mean[ip] <= CLEAR_SE * error[ip]:
        lines += ["  Blood signal after an EEG change: NO CLEAR RESPONSE in this dataset",
                  "  (the group peak is within 3 standard errors of zero), so no times are given.", ""]
        return lines, row, mean, error
    t = times(mean)
    draws = [times(curves[rng.integers(0, len(curves), len(curves))].mean(axis=0)) for _ in range(N_DRAWS)]

    def likely(key):
        values = np.array([d[key] for d in draws], dtype=float)
        return f"likely {np.nanpercentile(values, 5):.1f} to {np.nanpercentile(values, 95):.1f} s"

    late = "" if not np.isnan(t["zero"]) else " (not within the 30 s measured)"
    lines += ["  Blood signal after an EEG change, in seconds:",
              f"    starts rising    {t['start']:5.1f} s",
              f"    half way up      {t['half_up']:5.1f} s",
              f"    highest          {t['peak']:5.1f} s   ({likely('peak')})",
              f"    fallen to half   {t['half_down']:5.1f} s   ({t['half_down'] - t['peak']:.1f} s after the peak; {likely('half_down')})",
              f"    back to zero     {t['zero']:5.1f} s   ({t['zero'] - t['peak']:.1f} s after the peak; {likely('zero')}){late}",
              f"    then dips to {100 * t['dip_share']:.0f}% of the rise, lowest at {t['lowest']:.0f} s"
              + (" (the 30 s window ends there, so it may go on)" if t["lowest"] >= 29.9 else ""), ""]
    row.update({k + "_s": round(float(v), 1) for k, v in t.items() if k != "dip_share"})
    row["dip_share"] = round(float(t["dip_share"]), 2)
    return lines, row, mean, error


def main():
    os.makedirs(RESULTS, exist_ok=True)
    rng = np.random.default_rng(SEED)
    model = np.load(track.MODEL)
    listing = prepare_natview()
    entries, weights = standard_datasets(model)
    extra = natview_dataset(model, weights, listing)
    if extra:
        entries.append(extra)
    lines = ["EEG AND fMRI RECORDED TOGETHER AT REST: EVERY DATASET, TIMING IN SECONDS", "",
             "Delay 0 is the moment of the EEG. The textbook blood response is half way up at about 3 s,",
             "highest at 5 s, fallen to half by 8 s and back to zero by about 12 s.", ""]
    rows, drawn = [], []
    for entry in entries:
        block, row, mean, error = describe(entry, rng)
        lines += block
        rows.append(row)
        drawn.append((entry["dataset"], mean, error))
    lines += ["=" * 78, "READ THIS WITH THE NUMBERS",
              "  1. One fMRI image every 2.0 or 2.1 s: every time above is good to about a second at best.",
              "  2. The EEG index is a blend of rhythms at one electrode, not neural firing. A late peak can",
              "     mean a slow change of state (such as alertness), not slow blood flow.",
              "  3. The curves are small. They describe an average over people, not any one recording.",
              "  4. The band weights come from NeuroBOLT; only the timing is read from each dataset."]
    text = "\n".join(lines)
    with open(os.path.join(RESULTS, "ALL_DATASETS_TIMING.txt"), "w") as handle:
        handle.write(text + "\n")
    pd.DataFrame(rows).to_csv(os.path.join(RESULTS, "all_datasets_timing.csv"), index=False)
    fig, axis = plt.subplots(figsize=(9, 4.5))
    for (label, mean, error), colour in zip(drawn, ["#16324f", "#b0552e", "#3f7d4f", "#7a4fa3"]):
        axis.plot(LAGS, mean, marker="o", markersize=3, color=colour, label=label)
        axis.fill_between(LAGS, mean - error, mean + error, color=colour, alpha=0.18)
    axis.axhline(0, color="black", linewidth=0.6)
    axis.set(xlabel="seconds after the EEG", ylabel="weight of the EEG index at that delay",
             title="Whole-brain fMRI signal after a change in the EEG, by dataset")
    axis.legend(fontsize=8, frameon=False)
    axis.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(os.path.join(RESULTS, "all_datasets_timing.png"), dpi=200, transparent=True)
    plt.close(fig)
    print("\n" + text)


if __name__ == "__main__":
    main()
