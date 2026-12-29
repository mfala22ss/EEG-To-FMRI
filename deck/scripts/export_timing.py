#!/usr/bin/env python3
"""Write src/shared/timing.json, the numbers presentation 4 draws (timing and bands).

Sources, all produced by the analysis copied under ../analysis/EFP-Confounds/:
  results/lag_response.csv   band x delay correlations, 29 NeuroBOLT scans (lag_response.py)
  results/gallego_test.csv   the frozen-model confirmation on Gallego-Rudolf (gallego_test.py, corrected run)
Plus two worked examples computed here from the prepared data on this machine:
  NeuroBOLT sub01-scan01, Pz: window counts and the % share of each band in image 11 and overall
  PsiConnect sub-PC002, Pz: window count and overall % share (EEG and fMRI on separate occasions)

Run: python3 scripts/export_timing.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.io import loadmat

HERE = Path(__file__).resolve().parent
ANALYSIS = HERE.parent.parent / "analysis" / "EFP-Confounds" / "results"
PROJECT = HERE.parent.parent.parent / "EFP-Confounds" / "results"
NEUROBOLT = Path("/path/to/datasets/neurobolt/derived")
BANDS = np.load(NEUROBOLT / "common_fingerprint.npz")["bands"].astype(float)
LABELS = [f"{lo:g}-{hi:g}" for lo, hi in BANDS]
TR_NB = 2.1


def shares(power, freqs):
    bp = np.column_stack([power[:, (freqs >= lo) & (freqs <= hi)].sum(1) for lo, hi in BANDS])
    return 100 * bp / bp.sum(1, keepdims=True)


def lag_block():
    df = pd.read_csv(ANALYSIS / "lag_response.csv")
    delays = sorted(df.delay_s.unique())
    out = {"bands": LABELS, "delays_s": delays, "scans": 29, "targets": {}}
    for t in ["DMN", "whole brain", "DMN minus whole"]:
        sub = df[df.target == t]
        r = sub.pivot(index="band_Hz", columns="delay_s", values="r_mean_29").reindex(LABELS)
        pos = sub.pivot(index="band_Hz", columns="delay_s", values="scans_positive").reindex(LABELS)
        out["targets"][t] = {"r": np.round(r.values, 3).tolist(), "positive": pos.values.astype(int).tolist()}
    return out


def gallego_block():
    df = pd.read_csv(ANALYSIS / "gallego_test.csv")
    return [{"model": m, "target": t, "r": round(r, 3), "chance": round(c, 3), "pos": int(p), "n": int(n), "p": round(pv, 4)}
            for m, t, r, c, p, n, pv in df[["model", "target", "mean_r", "chance_r", "positive", "people", "p_vs_chance"]].itertuples(index=False)]


def neurobolt_example():
    d = np.load(NEUROBOLT / "sub01-scan01.npz")
    names = [str(c) for c in d["channels"]]
    power = d["power"][names.index("Pz")].astype(float)
    sh = shares(power, d["freqs"])
    wt, st = d["window_times"], d["trigger_times"]
    k = 10                                                     # image 11
    inside = np.where((wt >= st[k]) & (wt < st[k] + TR_NB))[0]
    first500 = (wt >= st[0]) & (wt < st[499] + TR_NB)
    per_image = [int(((wt >= s) & (wt < s + TR_NB)).sum()) for s in st]
    from scipy.io import loadmat as _lm
    hdr = _lm("/path/to/datasets/neurobolt/EEG_set/sub01-scan01_eeg.set", squeeze_me=True, struct_as_record=False)
    n_ch, n_s = int(hdr["nbchan"]), int(hdr["pnts"])
    raw = np.memmap("/path/to/datasets/neurobolt/EEG_set/" + str(hdr["datfile"]), dtype="<f4", mode="r").reshape(n_s, n_ch).T
    pz_row = [str(c.labels) for c in np.atleast_1d(hdr["chanlocs"])].index("Pz")
    trace = np.asarray(raw[pz_row, 25000:25750], float)                                   # 100 to 103 s
    return {"pz_trace": np.round(trace, 2).tolist(), "pz_sd": round(float(raw[pz_row].std()), 1),
            "pz_row": pz_row + 1, "channels": n_ch, "samples": n_s,
            "windows": int(len(wt)), "seconds": float(len(st) * TR_NB), "images": int(len(st)),
            "windows_first500": int(first500.sum()), "images_with_5": int(sum(n == 5 for n in per_image)),
            "image11": {"start": round(float(st[k]), 1), "centres": [round(float(wt[i]), 1) for i in inside],
                        "share": np.round(sh[inside], 1).tolist()},
            "total_share": np.round(sh.mean(0), 1).tolist()}


def psiconnect_example():
    S = loadmat(PROJECT / "psiconnect_sub-PC002.mat", squeeze_me=True)
    v, fs = S["voltage_uV"].astype(float), float(S["fs"])
    n, hop = int(fs), int(fs / 2)
    h = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)
    starts = np.arange(0, len(v) - n + 1, hop)
    frames = np.stack([v[s:s + n] for s in starts])
    p = np.abs(np.fft.rfft((frames - frames.mean(1, keepdims=True)) * h, axis=1)) ** 2 / (fs * np.sum(h ** 2))
    p[:, 1:-1] *= 2
    f = np.fft.rfftfreq(n, 1 / fs)
    keep = (f >= 1) & (f <= 45)
    return {"seconds": round(len(v) / fs, 3), "rate": fs, "windows": int(len(starts)),
            "fmri_volumes": int(S["fmri"].shape[0]), "fmri_tr": float(S["fmri_TR"]),
            "total_share": np.round(shares(p[:, keep], f[keep]).mean(0), 1).tolist()}


def main():
    data = {"lag": lag_block(), "gallego": gallego_block(), "neurobolt": neurobolt_example(),
            "psiconnect": psiconnect_example(), "band_labels": LABELS}
    (HERE.parent / "src" / "shared" / "timing.json").write_text(json.dumps(data, indent=1) + "\n")
    nb, pc = data["neurobolt"], data["psiconnect"]
    print(f"NeuroBOLT windows {nb['windows']}, first 500 images {nb['windows_first500']}, images with 5 windows {nb['images_with_5']}")
    print(f"PsiConnect windows {pc['windows']}; NeuroBOLT total share {nb['total_share']}; PsiConnect {pc['total_share']}")


if __name__ == "__main__":
    main()
