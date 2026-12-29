"""NeuroBOLT, start to finish in one file: which EEG bands go with the fMRI, and how many seconds later.

Every step of presentation 4, in order, with nothing hidden in other modules:
  1. read each scan's EEG (EEGLAB .set header + .fdt samples) and fMRI region table (.pkl)
  2. find the electrode Pz by its label
  3. cut Pz into 1 s windows every 0.5 s; power at 1, 2, ..., 45 Hz in each window (the 45 numbers)
  4. choose ten band edges once, from all scans together (equal area under the mean log spectrum at Pz)
  5. ten band powers per window: log of the summed power, standardised within the scan
  6. put the windows on the fMRI clock: average the windows whose centre falls inside each 2.1 s image
  7. fMRI targets: DMN (mean of 11 regions), whole brain, and DMN with the whole-brain part removed
  8. correlate each band at image j with the fMRI at image j + d, d = 0..10 images (0 to 21 s);
     average over the 29 scans and count how many scans share the sign of the average

Input (download first, see README.md): DATA/EEG_set/<scan>_eeg.set + .fdt and DATA/fMRI_difumo64/<scan>_difumo64_roi.pkl
Output: results/band_edges.json, results/lag_response.csv, results/pz_example.csv (printed summary as well)
Needs : Python 3.11 or newer with numpy, scipy, pandas.
Run   : python neurobolt_timing.py /path/to/neurobolt
Status: TESTED 2026-10-04 (29 scans; reproduces EFP-Confounds/results/lag_response.csv to 3 decimals).
"""

import json
import os
import pickle
import sys

import numpy as np
import pandas as pd
from scipy import signal
from scipy.io import loadmat

TRIGGER = "R149"                  # the marker the scanner writes into the EEG at every fMRI image
TR = 2.1                          # seconds between fMRI images (dataset paper)
WINDOW_S, HOP_S = 1.0, 0.5        # 1 s windows, a new one every 0.5 s
FREQ_HZ = (1.0, 45.0)             # frequencies kept
N_BANDS = 10
LAGS = range(11)                  # 0..10 images = 0..21 s
DMN = ["Cingulate cortex posterior", "Precuneus anterior", "Precuneus superior", "Angular gyrus superior",
       "Angular gyrus inferior", "Superior temporal sulcus with angular gyrus", "Superior frontal gyrus medial",
       "Dorsomedial prefrontal cortex antero-superior", "Superior rostral gyrus", "Superior fornix and isthmus",
       "Middle temporal gyrus"]
WHOLE = "global signal clean"


# ---------------------------------------------------------------- step 1: read the files
class TableOnly(pickle.Unpickler):
    """A pickle can run code when opened; accept only the pandas/numpy pieces a data table needs."""
    OK = {"builtins", "numpy", "numpy.core.multiarray", "numpy.core.numeric", "numpy._core.multiarray",
          "numpy._core.numeric", "pandas._libs.internals", "pandas.core.frame", "pandas.core.indexes.base",
          "pandas.core.indexes.range", "pandas.core.internals.managers"}

    def find_class(self, module, name):
        if module not in self.OK:
            raise pickle.UnpicklingError(f"refused {module}.{name}")
        return super().find_class(module, name)


def read_scan(data_dir, scan):
    header = loadmat(os.path.join(data_dir, "EEG_set", f"{scan}_eeg.set"), squeeze_me=True, struct_as_record=False)
    n_ch, n_s = int(header["nbchan"]), int(header["pnts"])
    fdt = os.path.join(data_dir, "EEG_set", str(header["datfile"]))
    eeg = np.memmap(fdt, dtype="<f4", mode="r").reshape(n_s, n_ch).T        # channels x samples, microvolts
    labels = [str(c.labels) for c in np.atleast_1d(header["chanlocs"])]
    rate = float(header["srate"])
    image_starts = np.array([float(e.latency) - 1 for e in np.atleast_1d(header["event"]) if str(e.type) == TRIGGER]) / rate
    with open(os.path.join(data_dir, "fMRI_difumo64", f"{scan}_difumo64_roi.pkl"), "rb") as fh:
        bold = TableOnly(fh).load()
    return eeg, labels, rate, image_starts, bold


# ---------------------------------------------------------------- step 3: the 45 numbers
def spectrum(voltage, rate):
    """Power at each whole frequency in 1 s Hann windows every 0.5 s. Returns window centres, freqs, windows x freqs."""
    n = int(round(WINDOW_S * rate))
    freqs, centres, power = signal.spectrogram(voltage, fs=rate, window="hann", nperseg=n, noverlap=n - int(round(HOP_S * rate)),
                                               detrend="constant", scaling="density")
    keep = (freqs >= FREQ_HZ[0]) & (freqs <= FREQ_HZ[1])
    return centres, freqs[keep], power[keep].T


# ---------------------------------------------------------------- step 4: band edges, once for all scans
def equal_area_edges(mean_log_spectrum, freqs):
    area = mean_log_spectrum - mean_log_spectrum.min()
    cumulative = np.cumsum(area) / area.sum()
    cuts = np.searchsorted(cumulative, np.arange(1, N_BANDS) / N_BANDS)
    edges = np.concatenate([[0], cuts + 1, [len(freqs)]])
    return [(float(freqs[a]), float(freqs[b - 1])) for a, b in zip(edges[:-1], edges[1:])]


# ---------------------------------------------------------------- step 5: ten bands
def band_power(power, freqs, edges):
    """Log of the summed power in each band, standardised over the scan. Rejected windows become NaN."""
    good = np.isfinite(power).all(1) & (power > 0).any(1)
    out = np.full((len(power), len(edges)), np.nan)
    for j, (lo, hi) in enumerate(edges):
        v = np.log(power[good][:, (freqs >= lo) & (freqs <= hi)].sum(1))
        out[good, j] = (v - v.mean()) / v.std()
    return out


def zs(x):
    return (x - x.mean(0)) / x.std(0)


def remove(y, x):
    """y with the part explained by x (and a constant) regressed out."""
    design = np.column_stack([np.ones(len(y)), x])
    return y - design @ np.linalg.lstsq(design, y, rcond=None)[0]


def main(data_dir):
    here = os.path.dirname(os.path.abspath(__file__))
    out_dir = os.path.join(here, "results")
    os.makedirs(out_dir, exist_ok=True)
    scans = sorted(f[:-8] for f in os.listdir(os.path.join(data_dir, "EEG_set")) if f.endswith("_eeg.set"))

    # pass 1: the 45 numbers at Pz for every scan
    prepared = []
    for scan in scans:
        eeg, labels, rate, image_starts, bold = read_scan(data_dir, scan)
        pz = labels.index("Pz")                                               # step 2: find Pz by name
        centres, freqs, power = spectrum(np.asarray(eeg[pz], float), rate)
        prepared.append((scan, centres, freqs, power, image_starts, bold))
        if scan == scans[0]:
            first = int(100 * rate)
            pd.DataFrame({"time_s": np.arange(10) / rate + 100, "pz_microvolts": np.asarray(eeg[pz, first:first + 10], float)}).round(3) \
                .to_csv(os.path.join(out_dir, "pz_example.csv"), index=False)
            print(f"{scan}: {len(labels)} channels, Pz is row {pz + 1}, {rate:g} samples/s, {eeg.shape[1]:,} samples, "
                  f"{len(image_starts)} images, {len(centres)} windows")

    # step 4: one set of band edges from the mean log spectrum over all scans
    mean_log = np.mean([np.log(p).mean(0) for _, _, _, p, _, _ in prepared], axis=0)
    edges = equal_area_edges(mean_log, prepared[0][2])
    json.dump(edges, open(os.path.join(out_dir, "band_edges.json"), "w"))
    print("band edges (Hz):", ", ".join(f"{a:g}-{b:g}" for a, b in edges))

    # pass 2: bands -> images -> lagged correlations
    targets = ["DMN", "whole brain", "DMN minus whole"]
    curves = {t: [] for t in targets}
    for scan, centres, freqs, power, image_starts, bold in prepared:
        bands = band_power(power, freqs, edges)
        per_image = np.array([np.nanmean(bands[(centres >= s) & (centres < s + TR)], 0) for s in image_starts])  # step 6
        dmn = zs(zs(bold[DMN].to_numpy(float)).mean(1))                                                            # step 7
        whole = zs(bold[WHOLE].to_numpy(float))
        ys = {"DMN": dmn, "whole brain": whole, "DMN minus whole": zs(remove(dmn, whole))}
        for t in targets:
            r = np.zeros((len(edges), len(LAGS)))
            for j in range(len(edges)):
                for k, lag in enumerate(LAGS):                                                                      # step 8
                    a, f = per_image[:len(per_image) - lag, j], ys[t][lag:]
                    ok = np.isfinite(a)
                    r[j, k] = np.corrcoef(a[ok], f[ok])[0, 1]
            curves[t].append(r)

    rows = []
    for t in targets:
        stack = np.stack(curves[t])
        mean, positive = stack.mean(0), (stack > 0).sum(0)
        for j, (lo, hi) in enumerate(edges):
            for k, lag in enumerate(LAGS):
                rows.append({"target": t, "band_Hz": f"{lo:g}-{hi:g}", "delay_s": round(lag * TR, 1),
                             "r_mean": round(mean[j, k], 3), "scans_positive": int(positive[j, k]), "scans": len(stack)})
    table = pd.DataFrame(rows)
    table.to_csv(os.path.join(out_dir, "lag_response.csv"), index=False)
    for t in targets:
        print(f"\n{t}: mean r over {len(prepared)} scans (rows: band in Hz; columns: seconds after the EEG)")
        print(table[table.target == t].pivot(index="band_Hz", columns="delay_s", values="r_mean")
              .reindex([f"{lo:g}-{hi:g}" for lo, hi in edges]).to_string())


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python neurobolt_timing.py /path/to/neurobolt   (the folder holding EEG_set/ and fMRI_difumo64/)")
    main(sys.argv[1])
