"""Write one person's EEG and fMRI as plain tables, for testing an outside tool.

gradCPT eyes-closed rest, electrode Pz. Three files in results/person/:

  <person>_eeg_input.csv      what the tool is given: five band strengths every
                              0.5 s, z-scored within the recording. No fMRI in it.
  <person>_fmri_measured.csv  the answer: measured fMRI in four regions, one row
                              per image (2 s), z-scored.
  <person>_side_by_side.csv   both on the fMRI time grid, for looking at.

Times are seconds from the start of the EEG file, the same clock in all three.

Run:  ../.venv/bin/python export_person.py sub-011

Status: TESTED on sub-011 (run 2026-10-02).
"""

import os
import sys

import numpy as np
import pandas as pd

import track
import wording

OUT = os.path.join(track.HERE, "results", "person")
BANDS = {"delta": (1, 3), "theta": (4, 7), "alpha": (8, 12), "beta": (13, 30), "gamma": (31, 45)}
HALF_IMAGE_S = track.GRADCPT_TR / 2
PSICONNECT = "/path/to/datasets/psiconnect/derived/efp"


def band_table(data):
    """Log band power at Pz every 0.5 s, z-scored; missing stretches stay empty."""
    power, freqs = data["power"], data["freqs"]
    good = np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)
    values = np.full((len(good), len(BANDS)), np.nan)
    values[good] = np.column_stack([np.log(power[good][:, (freqs >= a) & (freqs <= b)].sum(axis=1))
                                    for a, b in BANDS.values()])
    values = (values - np.nanmean(values, axis=0)) / np.nanstd(values, axis=0)
    table = pd.DataFrame(values, columns=list(BANDS)).round(3)
    table.insert(0, "time_s", np.round(data["window_times"], 2))
    return table


def fmri_table(data):
    """Measured fMRI per image, one column per region, z-scored."""
    names = [wording.display(str(r)).split(" (")[0] for r in data["regions"]]
    table = pd.DataFrame(track.zscore(data["bold"].astype(np.float64)), columns=names).round(3)
    apart = "bold_times" in data.files            # PsiConnect: fMRI from another occasion
    times = data["bold_times"] if apart else data["trigger_times"] + HALF_IMAGE_S
    table.insert(0, "time_s", np.round(times, 2))
    return table


def side_by_side(eeg, fmri):
    """EEG averaged over the 2 s each image covers, next to that image's fMRI."""
    half = float(np.median(np.diff(fmri["time_s"]))) / 2
    rows = [eeg[(eeg["time_s"] >= t - half) & (eeg["time_s"] < t + half)]
            [list(BANDS)].mean() for t in fmri["time_s"]]
    return pd.concat([fmri[["time_s"]], pd.DataFrame(rows).round(2).reset_index(drop=True),
                      fmri.drop(columns="time_s").round(2)], axis=1)


def main():
    person = sys.argv[1] if len(sys.argv) > 1 else "sub-011"
    folder = PSICONNECT if person.startswith("sub-PC") else track.GRADCPT
    data = np.load(os.path.join(folder, f"{person}.npz"))
    if folder == PSICONNECT:
        print("NOTE: PsiConnect EEG and fMRI were recorded on SEPARATE occasions. Their clocks "
              "are unrelated;\n      both are simply counted from the start of each recording.")
    os.makedirs(OUT, exist_ok=True)
    eeg, fmri = band_table(data), fmri_table(data)
    both = side_by_side(eeg, fmri)
    eeg.to_csv(os.path.join(OUT, f"{person}_eeg_input.csv"), index=False)
    fmri.to_csv(os.path.join(OUT, f"{person}_fmri_measured.csv"), index=False)
    both.to_csv(os.path.join(OUT, f"{person}_side_by_side.csv"), index=False)
    print(f"{person}: {len(eeg)} EEG rows (0.5 s), {len(fmri)} fMRI images (2 s)")
    print(both.to_csv(sep="\t", index=False, float_format="%.2f"))


if __name__ == "__main__":
    main()
