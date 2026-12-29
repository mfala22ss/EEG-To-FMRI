"""One NeuroBOLT scan as a table: per fMRI image, the 10 EEG bands at Pz next to the fMRI, in time order.

EEG: Pz power in 1 s Hann windows every 0.5 s (already on disk), turned into the 10 bands exactly as the
models do (log of summed power, standardised over the scan; base.band_matrix), then averaged over the
windows that fall inside each 2.1 s image. fMRI: DMN mean of the 11 regions, whole brain, posterior cingulate
(each standardised). No delay is applied: an EEG row and the fMRI in the SAME row are simultaneous, so the
blood response to that EEG shows up about 2 to 3 rows (5 s) further down.

Run: ../.venv/bin/python -u neurobolt_one_scan_table.py [sub01-scan01]
Writes results/neurobolt_<scan>_per_image.csv
Status: TESTED 2026-10-04 (sub01-scan01).
"""

import os
import sys

import numpy as np
import pandas as pd

import eeg_hemo_model as base
import track
from dmn_band_test import DMN

SCAN = sys.argv[1] if len(sys.argv) > 1 else "sub01-scan01"
CHANNEL = "Pz"


def zs(x):
    return (x - x.mean(0)) / x.std(0)


def main():
    d = np.load(f"/path/to/datasets/neurobolt/derived/{SCAN}.npz")
    bands = [tuple(b) for b in np.load(track.MODEL)["bands"]]
    names = [str(c) for c in d["channels"]]
    x, bad = base.band_matrix(d["power"][names.index(CHANNEL)].astype(float), d["freqs"], bands)
    wt, tr = d["window_times"], track.NEUROBOLT_TR
    starts = d["trigger_times"]
    regions = [str(r) for r in d["regions"]]
    bold = d["bold"].astype(float)
    dmn = zs(zs(bold[:, [regions.index(r) for r in DMN]]).mean(1))
    rows = []
    for k, s in enumerate(starts):
        inside = (wt >= s) & (wt < s + tr) & ~bad
        row = {"image": k + 1, "start_s": round(s, 1), "eeg_windows": int(inside.sum())}
        row.update({f"{lo:g}-{hi:g}Hz": x[inside, j].mean() if inside.any() else np.nan
                    for j, (lo, hi) in enumerate(bands)})
        row.update({"fMRI_DMN": dmn[k], "fMRI_whole": zs(bold[:, regions.index("global signal clean")])[k],
                    "fMRI_PCC": zs(bold[:, regions.index("Cingulate cortex posterior")])[k]})
        rows.append(row)
    table = pd.DataFrame(rows).round(2)
    out = os.path.join(track.HERE, "results", f"neurobolt_{SCAN}_per_image.csv")
    table.to_csv(out, index=False)
    with pd.option_context("display.width", 200, "display.max_columns", 20):
        print(table.head(25).to_string(index=False))
    print(f"... {len(table)} images; wrote {out}")


if __name__ == "__main__":
    main()
