"""Build the 'things that are not brain activity' signals for every recording.

For each fMRI image of each recording, three groups of nuisance signals:

  motion   head position (6 values) and how fast it is changing (6 values).
           gradCPT only. NeuroBOLT ships with motion already removed and does
           not provide the motion values.
  fluid    gradCPT: mean signal in white matter and in the fluid spaces (CSF),
           from the fMRIPrep table. NeuroBOLT: the atlas's 'ventricles' signal
           as a CSF stand-in; it provides no white matter signal.
  heart    where in the heartbeat cycle each image was taken (4 values) and the
           heart rate now and 4, 8, 12 s earlier (4 values). gradCPT: from the
           authors' heartbeat markers ('qrs'). NeuroBOLT: beats found here in
           the ECG channel.

A recording's heartbeat is used only if at least MIN_SHARE of the gaps between
beats are humanly possible (40 to 150 beats per minute).

Run:  ../.venv/bin/python build_nuisance.py
Writes <dataset>/derived/nuisance/... and results/nuisance_check.csv.

Status: UNTESTED as a whole (written 2026-10-02). Beat finding and the table
reading were tried on one recording per dataset.
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from scipy import ndimage, signal
from scipy.io import loadmat

HERE = os.path.dirname(os.path.abspath(__file__))
RESULTS = os.path.join(HERE, "results")
GRADCPT = "/path/to/datasets/gradcpt"
NEUROBOLT = "/path/to/datasets/neurobolt"

GRADCPT_RUNS = {"EC": "", "EO": "EO", "CB": "CB"}      # run -> folder under derived/
GRADCPT_TR, NEUROBOLT_TR = 2.0, 2.1
MOTION = ["trans_x", "trans_y", "trans_z", "rot_x", "rot_y", "rot_z"]
FLUID = ["white_matter", "csf"]
CSF_STAND_IN = "ventricles"
BEAT_GAP_S = (0.4, 1.5)          # 150 to 40 beats per minute
MIN_SHARE = 0.85
RATE_WINDOW_S = 6.0
RATE_DELAYS_S = (0.0, 4.0, 8.0, 12.0)
ECG_BAND_HZ = (5.0, 20.0)


def heart_signals(beats, sample_times):
    """Heartbeat regressors at the fMRI sample times.

    Returns (images x 8 array, median beats per minute, share of plausible gaps).
    """
    gaps = np.diff(beats)
    plausible = (gaps >= BEAT_GAP_S[0]) & (gaps <= BEAT_GAP_S[1])
    if plausible.sum() < 10:
        return np.zeros((len(sample_times), 8)), np.nan, 0.0
    after = np.clip(np.searchsorted(beats, sample_times), 1, len(beats) - 1)
    gap = beats[after] - beats[after - 1]
    inside = (gap >= BEAT_GAP_S[0]) & (gap <= BEAT_GAP_S[1])
    phase = 2 * np.pi * (sample_times - beats[after - 1]) / gap
    cycle = np.column_stack([np.sin(phase), np.cos(phase), np.sin(2 * phase), np.cos(2 * phase)])
    cycle[~inside] = 0.0
    grid = np.arange(beats[0], beats[-1], 1.0)
    per_second = np.interp(grid, (beats[:-1] + gaps / 2)[plausible], 60.0 / gaps[plausible])
    smooth = ndimage.uniform_filter1d(per_second, int(RATE_WINDOW_S), mode="nearest")
    rate = np.column_stack([np.interp(sample_times - d, grid, smooth) for d in RATE_DELAYS_S])
    return np.hstack([cycle, rate]), float(np.median(60.0 / gaps[plausible])), float(plausible.mean())


def find_beats(ecg, rate):
    """Beat times (s) from an ECG trace: band-pass, square, smooth, pick peaks."""
    sos = signal.butter(3, ECG_BAND_HZ, btype="band", fs=rate, output="sos")
    energy = ndimage.uniform_filter1d(signal.sosfiltfilt(sos, ecg) ** 2, int(0.12 * rate))
    floor = 0.2 * np.percentile(energy, 98)
    peaks, _ = signal.find_peaks(energy, distance=int(BEAT_GAP_S[0] * rate), height=floor)
    return peaks / rate


def save(path, groups, sample_times, beats):
    heart, bpm, share = heart_signals(beats, sample_times)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    np.savez_compressed(path, heart=heart, heart_ok=share >= MIN_SHARE, **groups)
    return {"beats_per_minute": round(bpm, 1), "plausible_share": round(share, 3),
            "heart_ok": bool(share >= MIN_SHARE)}


def gradcpt_one(subject, run):
    folder = GRADCPT_RUNS[run]
    data = np.load(os.path.join(GRADCPT, "derived", folder, f"{subject}.npz"))
    base = os.path.join(GRADCPT, "ds006040", "derivatives", subject)
    table = pd.read_csv(os.path.join(base, "func",
                                     f"{subject}_task-{run}_run-1_desc-confounds_timeseries.tsv"),
                        sep="\t")
    motion = table[MOTION + [m + "_derivative1" for m in MOTION]].fillna(0.0).to_numpy()
    header = loadmat(os.path.join(base, "eeg",
                                  f"{subject}_task-{run}ON_run-1_desc-anc0qrsrm_eeg.set"),
                     squeeze_me=True, struct_as_record=False)
    beats = np.array(sorted(float(e.latency) - 1 for e in np.atleast_1d(header["event"])
                            if str(e.type) == "qrs")) / float(header["srate"])
    groups = {"motion": motion, "fluid": table[FLUID].to_numpy()}
    out = os.path.join(GRADCPT, "derived", "nuisance", run, f"{subject}.npz")
    row = save(out, groups, data["trigger_times"] + GRADCPT_TR / 2, beats)
    return {"dataset": f"gradCPT {run}", "recording": subject, **row}


def neurobolt_one(scan):
    data = np.load(os.path.join(NEUROBOLT, "derived", f"{scan}.npz"))
    regions = [str(r) for r in data["regions"]]
    set_path = os.path.join(NEUROBOLT, "EEG_set", f"{scan}_eeg.set")
    header = loadmat(set_path, squeeze_me=True, struct_as_record=False)
    labels = [str(c.labels) for c in np.atleast_1d(header["chanlocs"])]
    samples = np.memmap(os.path.join(os.path.dirname(set_path), str(header["datfile"])),
                        dtype="<f4", mode="r").reshape(int(header["pnts"]), int(header["nbchan"]))
    ecg = np.asarray(samples[:, labels.index("ECG")], dtype=np.float64)
    beats = find_beats(ecg, float(header["srate"]))
    groups = {"fluid": data["bold"][:, [regions.index(CSF_STAND_IN)]].astype(np.float64)}
    out = os.path.join(NEUROBOLT, "derived", "nuisance", f"{scan}.npz")
    row = save(out, groups, data["trigger_times"] + NEUROBOLT_TR / 2, beats)
    return {"dataset": "NeuroBOLT", "recording": scan, **row}


def jobs():
    """Every recording that has been prepared, as (function, arguments)."""
    found = [(neurobolt_one, (os.path.basename(p)[:-4],))
             for p in sorted(glob.glob(os.path.join(NEUROBOLT, "derived", "sub*-scan*.npz")))]
    for run, folder in GRADCPT_RUNS.items():
        for path in sorted(glob.glob(os.path.join(GRADCPT, "derived", folder, "sub-*.npz"))):
            found.append((gradcpt_one, (os.path.basename(path)[:-4], run)))
    return found


def main():
    os.makedirs(RESULTS, exist_ok=True)
    only = set(sys.argv[1:])
    rows = []
    for function, arguments in jobs():
        if only and arguments[0] not in only:
            continue
        try:
            row = function(*arguments)
        except Exception as error:                     # keep going, but say what failed
            row = {"dataset": function.__name__, "recording": " ".join(arguments),
                   "heart_ok": False, "error": f"{type(error).__name__}: {error}"}
        rows.append(row)
        print("  ".join(f"{key} {value}" for key, value in row.items()), flush=True)
    table = pd.DataFrame(rows)
    if not only:
        table.to_csv(os.path.join(RESULTS, "nuisance_check.csv"), index=False)
    for name, part in table.groupby("dataset"):
        print(f"{name}: heartbeat usable in {int(part['heart_ok'].sum())} of {len(part)} recordings")


if __name__ == "__main__":
    main()
