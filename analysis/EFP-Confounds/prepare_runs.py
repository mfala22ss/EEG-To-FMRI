"""Prepare the extra gradCPT runs (eyes-open rest, checkerboard) like the eyes-closed one.

Per person and run: rhythm strength at Pz every half second, the time of every
fMRI image from the 'TR' markers, and the same four fMRI targets cut from the
images with the same atlas and settings as before. The work is done by the
functions in ../EFP-gradCPT/gradcpt_prepare.py; only the run name changes.

Run:  ../.venv/bin/python prepare_runs.py            (EO and CB)
      ../.venv/bin/python prepare_runs.py CB         (one run type)

Writes /path/to/datasets/gradcpt/derived/<RUN>/sub-XXX.npz and
results/prepared_<RUN>.csv. It also prints the marker names found in the EEG
file, which the checkerboard timing step will need.

Status: UNTESTED (written 2026-10-02).
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from scipy.io import loadmat

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-gradCPT"))
sys.path.insert(0, os.path.join(HERE, "..", "EFP-NeuroBOLT"))
from efp_prepare import band_power  # noqa: E402
from gradcpt_prepare import DATA, SPACE, T_R, difumo, extract_targets, read_pz  # noqa: E402

OUT_DIR = "/path/to/datasets/gradcpt/derived"
RESULTS = os.path.join(HERE, "results")
RUNS = {"EO": "eyes-open rest", "CB": "flickering checkerboard"}


def marker_names(set_path):
    """Every marker name in the EEG file, with how often it occurs."""
    header = loadmat(set_path, squeeze_me=True, struct_as_record=False)
    names = pd.Series([str(e.type) for e in np.atleast_1d(header["event"])])
    return names.value_counts().to_dict()


def prepare(subject, run, maps, names):
    """Write one .npz for one person and run. Returns a row for the summary table."""
    set_path = os.path.join(DATA, subject, "eeg",
                            f"{subject}_task-{run}ON_run-1_desc-anc0qrsrm_eeg.set")
    func = os.path.join(DATA, subject, "func", f"{subject}_task-{run}_run-1")
    pz, rate, triggers = read_pz(set_path)
    times, freqs, power = band_power(pz[None, :], rate)
    table = pd.read_csv(func + "_desc-confounds_timeseries.tsv", sep="\t")
    bold, order, mean_fd = extract_targets(func + SPACE + "_desc-preproc_bold.nii.gz",
                                           func + SPACE + "_desc-brain_mask.nii.gz",
                                           table, T_R, maps, names)
    spacing = float(np.median(np.diff(triggers))) if len(triggers) > 1 else np.nan
    aligned = len(triggers) == len(bold) and abs(spacing - T_R) < 0.01
    os.makedirs(os.path.join(OUT_DIR, run), exist_ok=True)
    np.savez_compressed(os.path.join(OUT_DIR, run, f"{subject}.npz"), window_times=times,
                        freqs=freqs, power=power[0].astype(np.float32), trigger_times=triggers,
                        bold=bold.astype(np.float32), regions=np.array(order))
    return {"subject": subject, "eeg_seconds": round(len(pz) / rate, 1),
            "n_triggers": len(triggers), "trigger_spacing_s": round(spacing, 4),
            "n_volumes": len(bold), "aligned": aligned, "mean_fd": round(mean_fd, 3),
            "markers": marker_names(set_path)}


def main():
    os.makedirs(RESULTS, exist_ok=True)
    runs = [r.upper() for r in sys.argv[1:]] or list(RUNS)
    maps, names = difumo()
    for run in runs:
        print(f"\n=== {run}: {RUNS[run]} ===")
        rows = []
        for folder in sorted(glob.glob(os.path.join(DATA, "sub-*"))):
            subject = os.path.basename(folder)
            try:
                row = prepare(subject, run, maps, names)
            except Exception as error:                 # keep going, but say what failed
                row = {"subject": subject, "aligned": False,
                       "error": f"{type(error).__name__}: {error}"}
            rows.append(row)
            print("  ".join(f"{key} {value}" for key, value in row.items()), flush=True)
        table = pd.DataFrame(rows)
        table.to_csv(os.path.join(RESULTS, f"prepared_{run}.csv"), index=False)
        print(f"{run}: {len(table)} people, {int(table['aligned'].sum())} with markers "
              f"matching the fMRI images")


if __name__ == "__main__":
    main()
