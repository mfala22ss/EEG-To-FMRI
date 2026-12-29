"""Prepare the gradCPT eyes-closed recordings in the same form as the NeuroBOLT ones.

Per person: rhythm strength at Pz every half second (same windows as the
reference was trained with), the time of every fMRI image from the 'TR'
markers in the EEG file, and the fMRI targets cut from the images with the
same atlas and settings the reference's targets were made with.

Run:  ../.venv/bin/python gradcpt_prepare.py

The first run downloads the DiFuMo atlas (a small file) through nilearn.

Format facts measured on sub-010 (2026-10-01): 64 channels at 5000 Hz, float32,
391.9 s; marker 'TR' 190 times, exactly 2.000 s apart; fMRI 190 images, TR 2 s.

Status: TESTED (run by the user 2026-10-01: 28 of 28 aligned). `extract_targets` was split out
of `fmri_targets` afterwards with no change to what is computed.
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from nilearn import datasets
from nilearn.maskers import NiftiLabelsMasker, NiftiMapsMasker
from scipy.io import loadmat

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_prepare import band_power  # noqa: E402  (same windows as the reference)

DATA = "/path/to/datasets/gradcpt/ds006040/derivatives"
OUT_DIR = "/path/to/datasets/gradcpt/derived"
RESULTS = os.path.join(HERE, "results")

ELECTRODE = "Pz"
TRIGGER = "TR"
T_R = 2.0
LOW_PASS_HZ = 0.15               # as stated on the NeuroBOLT dataset page
MOTION = ["trans_x", "trans_y", "trans_z", "rot_x", "rot_y", "rot_z"]
FD = "framewise_displacement"
REGIONS = ["Cingulate cortex posterior", "Calcarine cortex posterior", "Heschl"]  # by prefix
SPACE = "_space-MNI152NLin2009cAsym"


def read_pz(set_path):
    """Return (Pz samples, sampling rate, trigger times in seconds)."""
    header = loadmat(set_path, squeeze_me=True, struct_as_record=False)
    n_channels, n_samples, rate = int(header["nbchan"]), int(header["pnts"]), float(header["srate"])
    labels = [str(c.labels) for c in np.atleast_1d(header["chanlocs"])]
    fdt = os.path.join(os.path.dirname(set_path), str(header["datfile"]))
    data = np.memmap(fdt, dtype="<f4", mode="r").reshape(n_samples, n_channels)
    pz = np.asarray(data[:, labels.index(ELECTRODE)], dtype=np.float64)
    triggers = np.array([float(e.latency) - 1 for e in np.atleast_1d(header["event"])
                         if str(e.type) == TRIGGER]) / rate
    return pz, rate, triggers


def difumo():
    """The 64-region atlas and its region names."""
    atlas = datasets.fetch_atlas_difumo(dimension=64, resolution_mm=2)
    labels = atlas.labels
    if isinstance(labels, (list, tuple)):              # some nilearn versions give plain names
        return atlas.maps, [str(name) for name in labels]
    table = pd.DataFrame(labels)
    column = next(c for c in table.columns if str(c).lower() == "difumo_names")
    return atlas.maps, [str(name) for name in table[column]]


def extract_targets(bold, mask, table, t_r, maps, names):
    """Whole-brain signal and three regions from one fMRI run, with motion removed."""
    motion = table[MOTION].to_numpy()
    regions = NiftiMapsMasker(maps_img=maps, detrend=True, standardize="zscore_sample",
                              low_pass=LOW_PASS_HZ, t_r=t_r).fit_transform(bold, confounds=motion)
    whole = NiftiLabelsMasker(mask, detrend=False, standardize="zscore_sample",
                              low_pass=LOW_PASS_HZ, t_r=t_r).fit_transform(bold, confounds=motion)
    picked = [next(n for n in names if n.startswith(prefix)) for prefix in REGIONS]
    columns = [regions[:, names.index(n)] for n in picked]
    order = [picked[0], "global signal clean"] + picked[1:]       # same order as the reference
    stacked = np.column_stack([columns[0], whole[:, 0]] + columns[1:])
    return stacked, order, float(table[FD].iloc[1:].mean())


def fmri_targets(subject, maps, names):
    """The gradCPT eyes-closed run of one person, as the reference's targets were made."""
    func = os.path.join(DATA, subject, "func")
    stem = f"{subject}_task-EC_run-1"
    bold = os.path.join(func, stem + SPACE + "_desc-preproc_bold.nii.gz")
    mask = os.path.join(func, stem + SPACE + "_desc-brain_mask.nii.gz")
    table = pd.read_csv(os.path.join(func, stem + "_desc-confounds_timeseries.tsv"), sep="\t")
    return extract_targets(bold, mask, table, T_R, maps, names)


def prepare(subject, maps, names):
    stem = f"{subject}_task-ECON_run-1_desc-anc0qrsrm_eeg"
    pz, rate, triggers = read_pz(os.path.join(DATA, subject, "eeg", stem + ".set"))
    times, freqs, power = band_power(pz[None, :], rate)
    bold, order, mean_fd = fmri_targets(subject, maps, names)
    spacing = float(np.median(np.diff(triggers))) if len(triggers) > 1 else np.nan
    aligned = len(triggers) == len(bold) and abs(spacing - T_R) < 0.01
    np.savez_compressed(os.path.join(OUT_DIR, f"{subject}.npz"), window_times=times, freqs=freqs,
                        power=power[0].astype(np.float32), trigger_times=triggers,
                        bold=bold.astype(np.float32), regions=np.array(order))
    return {"subject": subject, "eeg_seconds": round(len(pz) / rate, 1),
            "n_triggers": len(triggers), "trigger_spacing_s": round(spacing, 4),
            "n_volumes": len(bold), "aligned": aligned, "mean_fd": round(mean_fd, 3)}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(RESULTS, exist_ok=True)
    maps, names = difumo()
    rows = []
    for folder in sorted(glob.glob(os.path.join(DATA, "sub-*"))):
        subject = os.path.basename(folder)
        try:
            row = prepare(subject, maps, names)
        except Exception as error:                     # keep going, but say what failed
            row = {"subject": subject, "aligned": False, "error": f"{type(error).__name__}: {error}"}
        rows.append(row)
        print("  ".join(f"{key} {value}" for key, value in row.items()), flush=True)
    table = pd.DataFrame(rows)
    table.to_csv(os.path.join(RESULTS, "subjects.csv"), index=False)
    print(f"\n{len(table)} people, {int(table['aligned'].sum())} with triggers matching the fMRI images")


if __name__ == "__main__":
    main()
