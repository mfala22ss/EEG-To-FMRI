"""When does the fMRI respond to each EEG band? Correlation of band power at time t with fMRI at t + d.

For each NeuroBOLT scan: Pz, the 10 bands (base.band_matrix), averaged into each image (windows whose centre
falls inside the image, matched through the scanner markers), then r(band at image j, fMRI at image j + lag)
for lag 0..10 images (0..21 s). Targets: DMN mean, whole brain, DMN minus whole brain.
Prints sub01-scan01 alone and the mean over all 29 scans (with how many scans are positive).
Run: ../.venv/bin/python -u lag_response.py      Writes results/lag_response.csv and .png
Status: TESTED 2026-10-04.
"""
import glob, os
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np, pandas as pd
import eeg_hemo_model as base, track
from dmn_band_test import DMN, remove

LAGS = np.arange(11)
def zs(x): return (x - x.mean(0)) / x.std(0)

def scan_curves(path, bands):
    d = np.load(path); names = [str(c) for c in d["channels"]]
    x, bad = base.band_matrix(d["power"][names.index("Pz")].astype(float), d["freqs"], bands)
    wt, st, tr = d["window_times"], d["trigger_times"], track.NEUROBOLT_TR
    img = np.array([x[(wt >= s) & (wt < s + tr) & ~bad].mean(0) for s in st])
    reg = [str(r) for r in d["regions"]]; b = d["bold"].astype(float)
    dmn = zs(zs(b[:, [reg.index(r) for r in DMN]]).mean(1)); whole = zs(b[:, reg.index("global signal clean")])
    targets = {"DMN": dmn, "whole brain": whole, "DMN minus whole": zs(remove(dmn, [whole]))}
    out = {}
    for name, y in targets.items():
        r = np.zeros((len(bands), len(LAGS)))
        for j in range(len(bands)):
            for k, L in enumerate(LAGS):
                a, f = img[:len(img) - L, j], y[L:]
                ok = np.isfinite(a); r[j, k] = np.corrcoef(a[ok], f[ok])[0, 1]
        out[name] = r
    return out

def main():
    bands = [tuple(b) for b in np.load(track.MODEL)["bands"]]
    labels = [f"{lo:g}-{hi:g}" for lo, hi in bands]
    paths = sorted(glob.glob("/path/to/datasets/neurobolt/derived/sub*-scan*.npz"))
    allc = [scan_curves(p, bands) for p in paths]
    one = allc[[os.path.basename(p) for p in paths].index("sub01-scan01.npz")]
    secs = LAGS * track.NEUROBOLT_TR
    rows = []
    fig, ax = plt.subplots(1, 3, figsize=(15, 4.5), sharey=True)
    for i, t in enumerate(["DMN", "whole brain", "DMN minus whole"]):
        stack = np.stack([c[t] for c in allc]); mean = stack.mean(0); pos = (stack > 0).sum(0)
        im = ax[i].imshow(mean, aspect="auto", cmap="RdBu_r", vmin=-0.08, vmax=0.08,
                          extent=[secs[0] - 1.05, secs[-1] + 1.05, len(bands) - 0.5, -0.5])
        ax[i].set_yticks(range(len(bands)), labels); ax[i].set_title(f"{t}: mean r over {len(allc)} scans")
        ax[i].set_xlabel("fMRI this many seconds after the EEG")
        for j, lab in enumerate(labels):
            for k, s in enumerate(secs):
                rows.append({"target": t, "band_Hz": lab, "delay_s": round(s, 1), "r_sub01": one[t][j, k],
                             "r_mean_29": mean[j, k], "scans_positive": int(pos[j, k])})
    fig.colorbar(im, ax=ax, shrink=0.8, label="r")
    fig.savefig(os.path.join(track.HERE, "results", "lag_response.png"), dpi=160, bbox_inches="tight")
    df = pd.DataFrame(rows).round(3); df.to_csv(os.path.join(track.HERE, "results", "lag_response.csv"), index=False)
    for t in ["DMN", "whole brain", "DMN minus whole"]:
        sub = df[df.target == t]
        print(f"\n{t}: mean r over 29 scans (rows band, columns delay s)")
        print(sub.pivot(index="band_Hz", columns="delay_s", values="r_mean_29").reindex(labels).to_string())
    print("\nsub01-scan01 alone, DMN:")
    print(df[df.target == "DMN"].pivot(index="band_Hz", columns="delay_s", values="r_sub01").reindex(labels).to_string())

if __name__ == "__main__":
    main()
