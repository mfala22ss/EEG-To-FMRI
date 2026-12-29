"""Prepare 28 PsiConnect baseline recordings in the same form as the gradCPT ones.

PsiConnect's resting EEG and resting fMRI were recorded on separate occasions.
This writes, per person, the rhythm strength at Pz over the 300 s rest segment
of the EEG and the same four fMRI signals the reference was trained on, cut
from the baseline rest run with the same atlas and settings.

People: the first 28, in subject-number order, who have a usable baseline rest
EEG segment and a preprocessed baseline rest fMRI run. Baseline is ses-01, no
dosing. Chosen by that rule before anything was scored.

Run:  ../.venv/bin/python psiconnect_prepare.py

Status: TESTED (run by the user 2026-10-01; result in CLAUDE.md).
"""

import glob
import os
import sys

import nibabel as nib
import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_apply_psiconnect import ELECTRODE, SESSION, WINDOWS_CSV, read_rest_channel  # noqa: E402
from efp_prepare import band_power  # noqa: E402
from gradcpt_prepare import SPACE, difumo, extract_targets  # noqa: E402

FMRIPREP = "/path/to/datasets/psiconnect/ds006110/derivatives/fmriprep-22.0.2"
OUT_DIR = "/path/to/datasets/psiconnect/derived/efp"
RESULTS = os.path.join(HERE, "results")
N_PEOPLE = 28


def rest_run(subject):
    """Path stem of the baseline rest run; the higher run number where there are two."""
    func = os.path.join(FMRIPREP, subject, SESSION, "func")
    runs = sorted(glob.glob(os.path.join(
        func, f"{subject}_{SESSION}_task-rest_run-*{SPACE}_desc-preproc_bold.nii.gz")))
    return runs[-1].split(SPACE)[0] if runs else None


def choose_people():
    windows = pd.read_csv(WINDOWS_CSV)
    usable = windows[(windows["session"] == SESSION) & (windows["status"] == "ok")]["subject"]
    return [s for s in sorted(usable) if rest_run(s)][:N_PEOPLE]


def prepare(subject, maps, names):
    signal_uv, rate = read_rest_channel(subject, ELECTRODE)
    times, freqs, power = band_power(signal_uv[None, :], rate)
    stem = rest_run(subject)
    bold_path = stem + SPACE + "_desc-preproc_bold.nii.gz"
    t_r = float(nib.load(bold_path).header.get_zooms()[3])
    table = pd.read_csv(stem + "_desc-confounds_timeseries.tsv", sep="\t")
    bold, order, mean_fd = extract_targets(bold_path, stem + SPACE + "_desc-brain_mask.nii.gz",
                                           table, t_r, maps, names)
    bold_times = (np.arange(len(bold)) + 0.5) * t_r            # middle of each image
    np.savez_compressed(os.path.join(OUT_DIR, f"{subject}.npz"), window_times=times, freqs=freqs,
                        power=power[0].astype(np.float32), bold_times=bold_times,
                        bold=bold.astype(np.float32), regions=np.array(order))
    return {"subject": subject, "eeg_seconds": round(len(signal_uv) / rate, 1),
            "n_volumes": len(bold), "t_r": round(t_r, 3),
            "fmri_seconds": round(len(bold) * t_r, 1), "mean_fd": round(mean_fd, 3)}


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(RESULTS, exist_ok=True)
    maps, names = difumo()
    rows = []
    for subject in choose_people():
        rows.append(prepare(subject, maps, names))
        print("  ".join(f"{key} {value}" for key, value in rows[-1].items()), flush=True)
    pd.DataFrame(rows).to_csv(os.path.join(RESULTS, "psiconnect_subjects.csv"), index=False)
    print(f"\n{len(rows)} people prepared")


if __name__ == "__main__":
    main()
