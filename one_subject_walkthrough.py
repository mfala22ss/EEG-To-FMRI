"""One person, every stage on the same fMRI clock: voltage -> 45 frequencies -> 10 bands -> fMRI.

Person: Gallego-Rudolf sub-001 (eyes-closed rest), electrode Pz (EGI E19).
Stages shown (all from files already on disk; nothing is fitted here):
  1. Voltage at Pz after gradient correction (authors) and heartbeat removal (gallego_prepare.py), 250 Hz.
  2. Power at 1, 2, ..., 45 Hz in 1 s Hann windows every 0.5 s (the 45 numbers), and the same 45 numbers
     divided by their sum (the 'normalised' spectrum, each window sums to 1).
  3. The 10 bands M2 uses (log power summed inside each band, standardised over the session).
  4. fMRI on the 2 s image clock: DMN mean of the 11 regions, whole-brain signal, posterior cingulate.
  5. Alpha (10-12 Hz) convolved with SPM's canonical HRF, sampled at each image, next to the fMRI.
Time 0 = first fMRI image (image times from gallego_prepare.py; that timing is an assumption, see
results/GALLEGO_PREPARE.txt).

Writes results/one_subject_sub-001.png, .pdf and results/one_subject_sub-001_per_image.csv.
Run: ../.venv/bin/python -u one_subject_walkthrough.py
Status: TESTED 2026-10-04 (ran on sub-001; figures checked by eye).
"""

import os
from math import gamma

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.signal import resample_poly

import gallego_prepare as gp
import track
from dmn_band_test import DMN

SUB, CHANNEL, EGI = "sub-001", "Pz", "E19"
TR, ZOOM = 2.0, (100.0, 130.0)          # seconds after image 1 for the close-up
BANDS = [tuple(b) for b in np.load(track.MODEL)["bands"]]
OUT = os.path.join(track.HERE, "results")


def canonical_hrf(dt, length=32.0):
    """SPM canonical shape: gamma(6) minus gamma(16)/6, sampled every dt seconds, peak scaled to 1."""
    t = np.arange(0, length, dt)
    g = lambda a: t ** (a - 1) * np.exp(-t) / gamma(a)
    h = g(6) - g(16) / 6
    return h / h.max()


def cleaned_voltage(t0):
    """Pz voltage after heartbeat removal, 250 Hz, time axis relative to image 1."""
    stem = os.path.join(gp.GAC_DIR, f"{SUB}_task-fmrirestingec_gac_eeg")
    gac, locs = gp.read_set(stem)
    labels = [str(c.labels) for c in locs]
    eeg = np.asarray(gac[[labels.index(EGI)]], float)
    clean, *_ = gp.remove_heartbeat(eeg, np.asarray(gac[labels.index("ECG")], float))
    v = resample_poly(clean, gp.RATE, gp.RATE_IN, axis=1)[0]
    return np.arange(len(v)) / gp.RATE - t0, v


def zstd(x):
    return (x - np.nanmean(x)) / np.nanstd(x)


def main():
    d = np.load(f"/path/to/datasets/gallego-rudolf/derived/{SUB}.npz")
    t0 = float(d["scan_start_s"])
    names = [str(c) for c in d["channels"]]
    power = d["power"][names.index(CHANNEL)]                  # windows x 45
    freqs, wt = d["freqs"], d["window_times"] - t0
    rel = power / np.nansum(power, axis=1, keepdims=True)     # each window sums to 1
    bands = np.column_stack([np.log(power[:, (freqs >= lo) & (freqs <= hi)].sum(1)) for lo, hi in BANDS])
    bands = zstd(bands)

    regions = [str(r) for r in d["regions"]]
    bold = d["bold"].astype(float)
    img_t = d["trigger_times"] - t0 + TR / 2                   # centre of each image
    dmn = zstd(zstd(bold[:, [regions.index(r) for r in DMN]]).mean(1))
    whole = zstd(bold[:, regions.index("global signal clean")])
    pcc = zstd(bold[:, regions.index("Cingulate cortex posterior")])

    # alpha (10-12 Hz) on the 0.5 s grid -> canonical HRF -> value at each image centre
    alpha = np.nan_to_num(bands[:, BANDS.index((10.0, 12.0))])
    conv = np.convolve(alpha, canonical_hrf(0.5))[: len(alpha)]
    pred = zstd(np.interp(img_t, wt, conv))
    r_dmn, r_whole = np.corrcoef(pred, dmn)[0, 1], np.corrcoef(pred, whole)[0, 1]

    # per-image table: the 4 EEG windows inside each 2 s image averaged
    rows = []
    for k, t in enumerate(img_t):
        inside = np.abs(wt - t) <= TR / 2 - 1e-9
        row = {"image": k + 1, "time_s": round(t, 2)}
        row.update({f"band_{int(lo)}-{int(hi)}Hz": np.nanmean(bands[inside, j]) for j, (lo, hi) in enumerate(BANDS)})
        row.update({"alpha_x_HRF": pred[k], "fMRI_DMN": dmn[k], "fMRI_whole_brain": whole[k], "fMRI_PCC": pcc[k]})
        rows.append(row)
    table = pd.DataFrame(rows).round(3)
    table.to_csv(os.path.join(OUT, f"one_subject_{SUB}_per_image.csv"), index=False)

    vt, v = cleaned_voltage(t0)
    z0, z1 = ZOOM
    zw = (wt >= z0) & (wt <= z1)
    zi = (img_t >= z0) & (img_t <= z1)

    fig = plt.figure(figsize=(13, 15))
    gs = fig.add_gridspec(7, 1, height_ratios=[1, 1.3, 1.3, 1.3, 1, 1.2, 1.4], hspace=0.55)
    ax = [fig.add_subplot(gs[i]) for i in range(7)]

    m = (vt >= z0) & (vt <= z1)
    ax[0].plot(vt[m], v[m], lw=0.4, color="0.2")          # EEGLAB stores microvolts
    ax[0].set_title(f"1  Voltage at {CHANNEL}, 250 samples per second (close-up {z0:.0f} to {z1:.0f} s)")
    ax[0].set_ylabel("microvolts")
    ax[1].pcolormesh(wt[zw], freqs, np.log(power[zw]).T, shading="nearest", cmap="magma")
    ax[1].set_title("2  The 45 numbers: power at 1 to 45 Hz, one column per 0.5 s window (log scale)")
    ax[1].set_ylabel("Hz")
    ax[2].pcolormesh(wt[zw], freqs, rel[zw].T, shading="nearest", cmap="magma", vmax=np.nanpercentile(rel[zw], 99))
    ax[2].set_title("3  Normalised: the same 45 numbers divided by their sum (each column sums to 1)")
    ax[2].set_ylabel("Hz")
    ax[3].pcolormesh(wt[zw], np.arange(10), bands[zw].T, shading="nearest", cmap="RdBu_r", vmin=-2.5, vmax=2.5)
    ax[3].set_yticks(range(10), [f"{lo:g}-{hi:g}" for lo, hi in BANDS], fontsize=7)
    ax[3].set_title("4  The 10 bands (log power, standardised over the 10 min session)")
    ax[4].step(img_t[zi], dmn[zi], where="mid", color="C3", label="fMRI DMN")
    ax[4].step(img_t[zi], whole[zi], where="mid", color="C0", label="fMRI whole brain")
    for t in img_t[zi]:
        for a in ax[:5]:
            a.axvline(t - TR / 2, color="0.6", lw=0.3)
    ax[4].set_title("5  fMRI, one value per 2 s image (grey lines = image boundaries; 4 EEG windows per image)")
    ax[4].legend(fontsize=7, loc="upper right")
    for a in ax[:5]:
        a.set_xlim(z0, z1)

    ax[5].pcolormesh(wt, np.arange(10), bands.T, shading="nearest", cmap="RdBu_r", vmin=-2.5, vmax=2.5)
    ax[5].set_yticks(range(10), [f"{lo:g}-{hi:g}" for lo, hi in BANDS], fontsize=7)
    ax[5].axvspan(z0, z1, color="k", alpha=0.15)
    ax[5].set_title("6  Whole session: the 10 bands (shaded box = close-up above)")
    ax[6].plot(img_t, pred, color="k", lw=1.2, label="alpha (10-12 Hz) x canonical HRF")
    ax[6].plot(img_t, dmn, color="C3", lw=0.9, label=f"fMRI DMN  (r = {r_dmn:+.2f})")
    ax[6].plot(img_t, whole, color="C0", lw=0.9, alpha=0.7, label=f"fMRI whole brain  (r = {r_whole:+.2f})")
    ax[6].set_title("7  Whole session: alpha passed through the haemodynamic response, next to the measured fMRI")
    ax[6].set_xlabel("seconds after the first fMRI image")
    ax[6].legend(fontsize=7, loc="upper right")
    for a in ax[5:]:
        a.set_xlim(img_t[0] - 1, img_t[-1] + 1)
    fig.suptitle(f"{SUB}, Gallego-Rudolf eyes-closed rest: from EEG voltage to fMRI on one clock", y=0.905)
    for ext in ("png", "pdf"):
        fig.savefig(os.path.join(OUT, f"one_subject_{SUB}.{ext}"), dpi=170, bbox_inches="tight")
    print(f"image 1 at {t0:.2f} s of the EEG file; {len(img_t)} images; alpha x HRF vs DMN r {r_dmn:+.3f}, whole {r_whole:+.3f}")
    print(table.iloc[50:60].to_string(index=False))


if __name__ == "__main__":
    main()
