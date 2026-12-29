"""Gallego-Rudolf eyes-closed EEG-fMRI: put the EEG on the fMRI clock and into NeuroBOLT's form.

Facts measured on 2026-10-03 (see CLAUDE.md) that this script relies on:
  * Neither the corrected nor the raw EEG carries any marker.
  * raw minus corrected EEG shows where the authors subtracted the scanner artefact: in 14 of 15 people
    with raw files, a 16.0 s burst (8 images), a 4.0 s gap, then a 596.0 s block (298 images). The
    scanner was imaging in the gap too (same 60-300 Hz power), the authors just did not correct it.
    (sub-001: a 6 s burst). In all 15 the gap (2 images) plus the block (298) make exactly the 300
    saved images, so fMRI image 1 = start of the 596 s block minus 4 s; the burst before is taken as
    scanner warm-up images that are not saved (ASSUMPTION, stated in every report).
  * The first 4 s of the saved scan keep uncorrected scanner artefact in the 'corrected' EEG, so
    those seconds are marked missing.
  * For the 5 people without raw EEG, the gap is found in the corrected EEG as the 4 s stretch of
    very large amplitude; the rule is checked against the 15 people with raw EEG first.
  * Heartbeat (BCG) artefact was NOT removed by the authors (NeuroBOLT's was). Removed here by average
    artefact subtraction (Allen et al. 1998 style): R peaks from the ECG channel, and for each beat the
    mean of the 21 surrounding beats' EEG (-0.2 to +0.8 s around the peak) is subtracted, per channel.
  * Electrodes are numbered E1..E32 (EGI net), reference Cz. Each NeuroBOLT 10-20 electrode is matched
    to the nearest EGI electrode by position on the sphere (EEGLAB theta/radius in both files);
    matches farther than 20 degrees, and Cz (the reference, flat here), are left out.

Output: /path/to/datasets/gallego-rudolf/derived/sub-XXX.npz with NeuroBOLT's keys
(window_times, freqs, power [channels x windows x freqs], channels, trigger_times) plus 'missing'.
The fMRI ('bold', 'regions') is added by gallego_fmri.py after SPM preprocessing.

Run:  ../.venv/bin/python -u gallego_prepare.py
Writes results/GALLEGO_PREPARE.txt.

Status: TESTED (written and run 2026-10-03).
"""

import glob
import os
import sys

import numpy as np
from scipy.io import loadmat
from scipy.signal import butter, find_peaks, resample_poly, sosfiltfilt
from scipy.signal.windows import tukey

import track

sys.path.insert(0, os.path.join(track.HERE, "..", "EFP-NeuroBOLT"))
from efp_prepare import band_power  # noqa: E402

ROOT = "/path/to/datasets/gallego-rudolf"
EEG_DIR = os.path.join(ROOT, "BIDS_dataset_EEG")
GAC_DIR = os.path.join(EEG_DIR, "derivatives", "Gradient_artifact_corrected")
OUT = os.path.join(ROOT, "derived")
NEUROBOLT_SET = sorted(glob.glob("/path/to/datasets/neurobolt/EEG_set/*.set"))[0]
RATE_IN, RATE = 1000, 250
TR, N_IMAGES, WARMUP_S, GAP_S = 2.0, 300, 16.0, 4.0
MAX_MATCH_DEG = 20.0
BEATS_EACH_SIDE = 10
BEAT_WINDOW = (-0.2, 0.8)
HIGH_PASS_HZ = 0.5
TAPER = 0.2


def read_set(stem):
    h = loadmat(stem + ".set", squeeze_me=True, struct_as_record=False)
    e = h["EEG"] if "EEG" in h else None
    get = (lambda k: getattr(e, k)) if e is not None else (lambda k: h[k])
    n, ns = int(get("nbchan")), int(get("pnts"))
    locs = np.atleast_1d(get("chanlocs"))
    data = np.memmap(stem + ".fdt", dtype="<f4", mode="r").reshape(ns, n).T     # the .fdt with the SAME stem
    return data, locs


def unit(theta, radius):
    inc, az = np.deg2rad(radius * 180.0), np.deg2rad(theta)
    return np.array([np.sin(inc) * np.cos(az), np.sin(inc) * np.sin(az), np.cos(inc)])


def electrode_map(gallego_locs):
    h = loadmat(NEUROBOLT_SET, squeeze_me=True, struct_as_record=False)
    e = h["EEG"] if "EEG" in h else None
    nb = np.atleast_1d(e.chanlocs if e is not None else h["chanlocs"])
    from eeg_hemo_model import SHARED
    targets = {str(c.labels): unit(float(c.theta), float(c.radius)) for c in nb if str(c.labels) in SHARED}
    egi = {str(c.labels): unit(float(c.theta), float(c.radius)) for c in gallego_locs
           if str(c.labels).startswith("E") and np.size(c.theta) == 1}
    out = {}
    for name in SHARED:
        if name == "Cz":
            continue                                   # Gallego-Rudolf reference: not recorded
        dist = {k: np.degrees(np.arccos(np.clip(v @ targets[name], -1, 1))) for k, v in egi.items()}
        best = min(dist, key=dist.get)
        out[name] = (best, dist[best])
    return out


def scan_start_raw(sub):
    """Image-1 time from raw minus corrected EEG (end of the 16 s warm-up burst)."""
    raw, _ = read_set(os.path.join(EEG_DIR, sub, "eeg", f"{sub}_task-fmrirestingec_eeg"))
    gac, _ = read_set(os.path.join(GAC_DIR, f"{sub}_task-fmrirestingec_gac_eeg"))
    d = np.abs(np.asarray(raw[18], float) - np.asarray(gac[18], float)) > 1e-3
    blk = d[: len(d) // 10 * 10].reshape(-1, 10).any(axis=1)
    edges = np.flatnonzero(np.diff(np.r_[0, blk.astype(int), 0])) / 100.0
    segs = list(zip(edges[::2], edges[1::2]))
    block = max(segs, key=lambda s: s[1] - s[0])                      # the 596 s corrected block
    before = [s for s in segs if s[1] <= block[0]]
    if abs(block[1] - block[0] - (N_IMAGES - GAP_S / TR) * TR) > 0.05 or not before or abs(block[0] - before[-1][1] - GAP_S) > 0.05:
        raise ValueError(f"unexpected artefact layout {segs[:3]}")
    return block[0] - GAP_S                                           # gap (2 images) + block (298) = 300


def scan_start_corrected(gac):
    """Image-1 time from the corrected EEG alone: start of the 4 s uncorrected (huge) stretch."""
    x = np.abs(np.asarray(gac[18], float))
    sec = x[: 80 * RATE_IN].reshape(-1, RATE_IN // 10).max(axis=1)          # 0.1 s blocks, first 80 s
    big = sec > 10 * np.median(sec)
    runs = np.flatnonzero(np.diff(np.r_[0, big.astype(int), 0]))
    for a, b in zip(runs[::2], runs[1::2]):
        if 3.5 <= (b - a) / 10 <= 4.5:
            return a / 10
    raise ValueError("no 4 s uncorrected stretch found")


def remove_heartbeat(eeg, ecg):
    """Average artefact subtraction on R peaks (per channel, moving average of 2*10+1 beats)."""
    sos = butter(3, [5, 30], btype="band", fs=RATE_IN, output="sos")
    e = sosfiltfilt(sos, ecg)
    e = e if np.abs(e.max()) >= np.abs(e.min()) else -e
    # a fixed 0.4 s spacing double-counted a second wave in some people (gaps 0.4-0.5 s beside the
    # true 0.8-0.9 s): take each person's beat interval from the ECG autocorrelation (0.5 to 1.5 s)
    # and require peaks at least 70% of it apart
    env = np.convolve(e ** 2, np.ones(50) / 50, mode="same")[: 120 * RATE_IN]
    env = env - env.mean()
    ac = np.correlate(env, env, mode="full")[len(env) - 1:]
    lags = np.arange(int(0.5 * RATE_IN), int(1.5 * RATE_IN))
    interval = lags[np.argmax(ac[lags])]
    peaks, _ = find_peaks(e, distance=int(0.7 * interval), height=np.percentile(e, 98) * 0.4)
    # Fix of 2026-10-04: subtracting an untapered template left a step at every window edge, which ADDED
    # 1-4 Hz power (delta share rose 41 -> 56% in sub-012); and slow drift (up to 84% of power below 1 Hz)
    # leaked into the templates. Now: high-pass 0.5 Hz first, then a Tukey-tapered template.
    eeg = sosfiltfilt(butter(4, HIGH_PASS_HZ, btype="high", fs=RATE_IN, output="sos"), eeg, axis=1)
    a, b = int(BEAT_WINDOW[0] * RATE_IN), int(BEAT_WINDOW[1] * RATE_IN)
    peaks = peaks[(peaks + a >= 0) & (peaks + b <= eeg.shape[1])]
    epochs = np.stack([eeg[:, p + a:p + b] for p in peaks], axis=1)               # ch x beats x samples
    taper = tukey(b - a, TAPER)
    clean = eeg.copy()
    for k, p in enumerate(peaks):
        lo, hi = max(0, k - BEATS_EACH_SIDE), min(len(peaks), k + BEATS_EACH_SIDE + 1)
        template = epochs[:, lo:hi].mean(axis=1)
        clean[:, p + a:p + b] -= (template - template.mean(axis=1, keepdims=True)) * taper
    gaps = np.diff(peaks) / RATE_IN
    return clean, len(peaks), float(np.mean((gaps > 0.4) & (gaps < 1.5))), 60.0 / np.median(gaps)


def main():
    os.makedirs(OUT, exist_ok=True)
    subs = sorted(os.path.basename(p)[:7] for p in glob.glob(os.path.join(GAC_DIR, "sub-*_gac_eeg.set")))
    _, locs = read_set(os.path.join(GAC_DIR, f"{subs[0]}_task-fmrirestingec_gac_eeg"))
    mapping = electrode_map(locs)
    labels = [str(c.labels) for c in locs]
    used = {k: v for k, v in mapping.items() if v[1] <= MAX_MATCH_DEG}
    lines = ["GALLEGO-RUDOLF EEG ON THE fMRI CLOCK", "", "Electrode matches (NeuroBOLT name -> EGI electrode, degrees apart):"]
    lines += [f"  {k:<6} -> {v[0]:<4} {v[1]:5.1f}" + ("" if v[1] <= MAX_MATCH_DEG else "  LEFT OUT (too far)") for k, v in mapping.items()]
    lines += ["  Cz     -> left out (the recording reference)", f"Used: {len(used)} electrodes.", "",
              "Scan start check on people with raw EEG (raw rule vs corrected-only rule, seconds):"]
    starts, checks = {}, []
    for sub in subs:
        gac, _ = read_set(os.path.join(GAC_DIR, f"{sub}_task-fmrirestingec_gac_eeg"))
        from_gac = scan_start_corrected(gac)
        raw_path = os.path.join(EEG_DIR, sub, "eeg", f"{sub}_task-fmrirestingec_eeg.fdt")
        if os.path.exists(raw_path):
            from_raw = scan_start_raw(sub)
            checks.append(from_gac - from_raw)
            lines.append(f"  {sub}: raw {from_raw:.2f}, corrected-only {from_gac:.2f}, difference {from_gac - from_raw:+.2f}")
            starts[sub] = (from_raw, "raw")
        else:
            starts[sub] = (from_gac, "corrected-only")
    lines.append(f"  largest difference {np.max(np.abs(checks)):.2f} s over {len(checks)} people")
    if np.max(np.abs(checks)) > 0.2:
        lines.append("  RULE FAILS: people without raw EEG are left out")
    lines += ["", "Per person:"]
    for sub in subs:
        t0, how = starts[sub]
        if how != "raw" and np.max(np.abs(checks)) > 0.2:
            continue
        gac, _ = read_set(os.path.join(GAC_DIR, f"{sub}_task-fmrirestingec_gac_eeg"))
        eeg = np.asarray(gac[[labels.index(v[0]) for v in used.values()]], float)
        clean, n_beats, plausible, bpm = remove_heartbeat(eeg, np.asarray(gac[labels.index("ECG")], float))
        down = resample_poly(clean, RATE, RATE_IN, axis=1)
        times, freqs, power = band_power(down, RATE)
        missing = (times >= t0 - 0.5) & (times <= t0 + GAP_S + 0.5)           # uncorrected first 4 s
        missing |= times > t0 + N_IMAGES * TR + 0.5
        power[:, missing, :] = np.nan
        np.savez(os.path.join(OUT, f"{sub}.npz"), window_times=times, freqs=freqs, power=power,
                 channels=np.array(list(used)), trigger_times=t0 + TR * np.arange(N_IMAGES), missing=missing,
                 scan_start_s=t0, scan_start_from=how)
        lines.append(f"  {sub}: image 1 at {t0:.2f} s ({how}); {n_beats} heartbeats removed, {100 * plausible:.0f}% plausible gaps, "
                     f"{bpm:.0f} per minute; {int(missing.sum())} windows missing")
        print(lines[-1], flush=True)
    lines += ["", "ASSUMPTION: image 1 = start of the 596 s corrected block minus 4 s (2 uncorrected + 298 corrected images = 300 saved)."]
    text = "\n".join(lines)
    with open(os.path.join(track.HERE, "results", "GALLEGO_PREPARE.txt"), "w") as handle:
        handle.write(text + "\n")
    print("\n" + text)


if __name__ == "__main__":
    main()
