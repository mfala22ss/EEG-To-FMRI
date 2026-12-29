"""One NeuroBOLT scan as a time grid: each fMRI image, its haemodynamic-response number, and under it the
10 EEG bands at Pz in every 0.5 s window that falls inside that image.

Rows per image block:
  fMRI DMN / fMRI whole brain   measured, one value per 2.1 s image (z-scores)
  HRF prediction                alpha (10-12 Hz) convolved with SPM's canonical HRF, read at the image centre
                                (z-scored over the scan): the fMRI value the EEG alone would expect
  10 band rows                  log power at Pz, standardised (z), one column per 0.5 s window (time = window centre)
A 2.1 s image holds 4 or 5 windows because 2.1 is not a multiple of 0.5.

Run: ../.venv/bin/python -u neurobolt_time_grid.py [sub01-scan01] [first_image] [n_images]
Writes results/neurobolt_<scan>_time_grid.csv (all images, long format) and prints the requested images.
Status: TESTED 2026-10-04 (sub01-scan01).
"""

import os
import sys
from math import gamma

import numpy as np
import pandas as pd

import eeg_hemo_model as base
import track
from dmn_band_test import DMN

SCAN = sys.argv[1] if len(sys.argv) > 1 else "sub01-scan01"
FIRST = int(sys.argv[2]) if len(sys.argv) > 2 else 11
COUNT = int(sys.argv[3]) if len(sys.argv) > 3 else 6
CHANNEL, DT = "Pz", 0.5


def zs(x):
    return (x - np.nanmean(x)) / np.nanstd(x)


def canonical_hrf(dt, length=32.0):
    t = np.arange(0, length, dt)
    g = lambda a: t ** (a - 1) * np.exp(-t) / gamma(a)
    h = g(6) - g(16) / 6
    return h / h.max()


def main():
    d = np.load(f"/path/to/datasets/neurobolt/derived/{SCAN}.npz")
    bands = [tuple(b) for b in np.load(track.MODEL)["bands"]]
    labels = [f"{lo:g}-{hi:g} Hz" for lo, hi in bands]
    names = [str(c) for c in d["channels"]]
    x, bad = base.band_matrix(d["power"][names.index(CHANNEL)].astype(float), d["freqs"], bands)
    x[bad] = np.nan
    wt, tr, starts = d["window_times"], track.NEUROBOLT_TR, d["trigger_times"]
    regions = [str(r) for r in d["regions"]]
    bold = d["bold"].astype(float)
    dmn = zs(zs(bold[:, [regions.index(r) for r in DMN]]).mean(1))
    whole = zs(bold[:, regions.index("global signal clean")])
    alpha = np.nan_to_num(x[:, bands.index((10.0, 12.0))])
    conv = np.convolve(alpha, canonical_hrf(DT))[: len(alpha)]
    hrf_pred = zs(np.interp(starts + tr / 2, wt, conv))

    long = []
    for k, s in enumerate(starts):
        inside = np.where((wt >= s) & (wt < s + tr))[0]
        for i in inside:
            row = {"image": k + 1, "image_start_s": round(s, 2), "window_centre_s": wt[i],
                   "fMRI_DMN": dmn[k], "fMRI_whole": whole[k], "HRF_prediction": hrf_pred[k]}
            row.update({lab: x[i, j] for j, lab in enumerate(labels)})
            long.append(row)
    out = os.path.join(track.HERE, "results", f"neurobolt_{SCAN}_time_grid.csv")
    pd.DataFrame(long).round(3).to_csv(out, index=False)

    for k in range(FIRST - 1, FIRST - 1 + COUNT):
        s = starts[k]
        inside = np.where((wt >= s) & (wt < s + tr))[0]
        print(f"\nIMAGE {k + 1}   {s:.1f} to {s + tr:.1f} s")
        print(f"  {'fMRI DMN':<16}{dmn[k]:+.2f}      fMRI whole brain {whole[k]:+.2f}")
        print(f"  {'HRF prediction':<16}{hrf_pred[k]:+.2f}      (alpha x canonical HRF, from the EEG of the previous ~30 s)")
        print("  " + f"{'EEG at Pz':<16}" + "".join(f"{wt[i]:>8.1f}s" for i in inside))
        for j, lab in enumerate(reversed(labels)):
            jj = len(labels) - 1 - j
            print("  " + f"{lab:<16}" + "".join(f"{x[i, jj]:>+9.2f}" for i in inside))
    print(f"\nwrote {out}")


if __name__ == "__main__":
    main()
