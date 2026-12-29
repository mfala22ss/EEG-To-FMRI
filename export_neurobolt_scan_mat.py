"""Export one NeuroBOLT scan (Pz power, image times, fMRI DMN and whole brain) to .mat for neurobolt_scan_grid.m.

Run: ../.venv/bin/python -u export_neurobolt_scan_mat.py [sub01-scan01]
Writes results/neurobolt_<scan>.mat and prints the expected % share per band so the MATLAB output can be checked.
Status: TESTED 2026-10-04 (sub01-scan01).
"""

import os
import sys

import numpy as np
from scipy.io import savemat

import track
from dmn_band_test import DMN

SCAN = sys.argv[1] if len(sys.argv) > 1 else "sub01-scan01"


def zs(x):
    return (x - x.mean(0)) / x.std(0)


def main():
    d = np.load(f"/path/to/datasets/neurobolt/derived/{SCAN}.npz")
    names = [str(c) for c in d["channels"]]
    power = d["power"][names.index("Pz")].astype(float)           # windows x 45
    regions = [str(r) for r in d["regions"]]
    bold = d["bold"].astype(float)
    dmn = zs(zs(bold[:, [regions.index(r) for r in DMN]]).mean(1))
    whole = zs(bold[:, regions.index("global signal clean")])
    bands = np.load(track.MODEL)["bands"].astype(float)
    out = os.path.join(track.HERE, "results", f"neurobolt_{SCAN}.mat")
    savemat(out, {"scan": SCAN, "power": power, "freqs": d["freqs"].astype(float),
                  "window_time": d["window_times"].astype(float), "image_start": d["trigger_times"].astype(float),
                  "TR": float(track.NEUROBOLT_TR), "fmri_dmn": dmn, "fmri_whole": whole, "bands": bands},
             do_compression=True)
    # expected check values: % share per band, windows inside the first N images, averaged
    wt, st, tr = d["window_times"], d["trigger_times"], track.NEUROBOLT_TR
    for n in (500, len(st)):
        inside = (wt >= st[0]) & (wt < st[n - 1] + tr) & np.isfinite(power).all(1)
        bp = np.column_stack([power[:, (d["freqs"] >= lo) & (d["freqs"] <= hi)].sum(1) for lo, hi in bands])
        share = 100 * bp[inside] / bp[inside].sum(1, keepdims=True)
        print(f"first {n} images, {inside.sum()} windows: mean % share",
              " ".join(f"{lo:g}-{hi:g}:{v:.1f}" for (lo, hi), v in zip(bands, share.mean(0))))
    print("wrote", out)


if __name__ == "__main__":
    main()
