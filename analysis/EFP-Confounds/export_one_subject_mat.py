"""Export one person's data to a .mat file so one_subject_walkthrough.m can redo every step in MATLAB.

The .mat holds the inputs MATLAB cannot easily make itself (heartbeat-cleaned voltage, DiFuMo fMRI), plus
Python's 45-frequency power so MATLAB can check its own spectrogram against it.
Also checks here that the hand-written spectrogram formula used in the .m file equals scipy's.

Run: ../.venv/bin/python -u export_one_subject_mat.py [sub-001]
Writes results/one_subject_<sub>.mat
Status: TESTED 2026-10-04 (sub-001; formula check max relative difference printed).
"""

import os
import sys

import numpy as np
from scipy.io import savemat

import one_subject_walkthrough as w
import track
from dmn_band_test import DMN

SUB = sys.argv[1] if len(sys.argv) > 1 else w.SUB


def manual_spectrogram(v, fs, win_s=1.0, hop_s=0.5):
    """The exact steps the MATLAB file uses: frame, remove mean, periodic Hann, FFT, one-sided PSD."""
    n, hop = int(round(win_s * fs)), int(round(hop_s * fs))
    h = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)              # periodic Hann
    starts = np.arange(0, len(v) - n + 1, hop)
    frames = np.stack([v[s:s + n] for s in starts])
    frames = (frames - frames.mean(1, keepdims=True)) * h
    p = np.abs(np.fft.rfft(frames, axis=1)) ** 2 / (fs * np.sum(h ** 2))
    p[:, 1:-1] *= 2
    f = np.fft.rfftfreq(n, 1 / fs)
    keep = (f >= 1) & (f <= 45)
    return (starts + n / 2) / fs, f[keep], p[:, keep]


def main():
    w.SUB = SUB
    d = np.load(f"/path/to/datasets/gallego-rudolf/derived/{SUB}.npz")
    t0 = float(d["scan_start_s"])
    names = [str(c) for c in d["channels"]]
    vt, v = w.cleaned_voltage(t0)                    # time relative to image 1
    times, freqs, p = manual_spectrogram(v, w.gp.RATE)
    ref = d["power"][names.index(w.CHANNEL)]
    ok = np.isfinite(ref).all(1)
    rel = np.max(np.abs(p[ok] - ref[ok]) / ref[ok])
    print(f"hand-written spectrogram vs saved power: max relative difference {rel:.2e} "
          f"({p.shape[0]} vs {ref.shape[0]} windows)")
    out = os.path.join(track.HERE, "results", f"one_subject_{SUB}.mat")
    savemat(out, {
        "sub": SUB, "channel": w.CHANNEL, "fs": float(w.gp.RATE), "t0": t0,
        "voltage": v.astype(np.float64), "voltage_time": vt,
        "power_python": ref, "freqs": freqs, "window_time": d["window_times"] - t0,
        "bands": np.array(w.BANDS), "TR": w.TR,
        "bold": d["bold"].astype(np.float64), "regions": np.array([str(r) for r in d["regions"]], dtype=object),
        "image_time": d["trigger_times"] - t0 + w.TR / 2, "dmn_regions": np.array(DMN, dtype=object),
    }, do_compression=True)
    print("wrote", out)


if __name__ == "__main__":
    main()
