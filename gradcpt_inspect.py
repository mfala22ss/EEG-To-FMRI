"""Look inside one downloaded gradCPT recording before any analysis is written.

Prints the facts the analysis code must match: how the EEG file is stored,
its channel names, sampling rate and length, which markers it carries and how
far apart they are, and the size and timing of the fMRI run. Reads only;
changes nothing.

Run:  ../.venv/bin/python gradcpt_inspect.py sub-010

Status: UNTESTED (written 2026-10-01).
"""

import collections
import json
import os
import sys

import numpy as np

DATA = "/path/to/datasets/gradcpt/ds006040/derivatives"


def inspect_set(path):
    with open(path, "rb") as handle:
        banner = handle.read(120)
    print("EEG header file:", os.path.basename(path), f"({os.path.getsize(path) / 1e6:.1f} MB)")
    print("  first bytes:", banner[:76].decode("latin-1").strip())
    if b"MATLAB 7.3" in banner:
        inspect_hdf5(path)
    else:
        inspect_mat5(path)


def inspect_mat5(path):
    from scipy.io import loadmat
    data = loadmat(path, squeeze_me=True, struct_as_record=False)
    eeg = data["EEG"] if "EEG" in data else None
    get = (lambda key: getattr(eeg, key)) if eeg is not None else (lambda key: data[key])
    print("  stored as: older MATLAB format; top-level names:",
          [k for k in data if not k.startswith("__")][:8])
    for key in ("nbchan", "srate", "pnts", "trials", "xmax", "ref", "datfile"):
        try:
            print(f"  {key} = {get(key)}")
        except (KeyError, AttributeError):
            print(f"  {key}: not present")
    labels = [str(c.labels) for c in np.atleast_1d(get("chanlocs"))]
    print(f"  {len(labels)} channels:", " ".join(labels))
    print("  Pz present:", "Pz" in labels)
    events = np.atleast_1d(get("event"))
    types = [str(e.type) for e in events]
    print(f"  {len(events)} markers. Counts by name:", collections.Counter(types).most_common(10))
    rate = float(get("srate"))
    for name, _ in collections.Counter(types).most_common(4):
        times = np.array([float(e.latency) for e in events if str(e.type) == name]) / rate
        if len(times) > 1:
            gaps = np.diff(times)
            print(f"  marker {name!r}: first at {times[0]:.2f} s, last at {times[-1]:.2f} s, "
                  f"spacing median {np.median(gaps):.3f} s (min {gaps.min():.3f}, max {gaps.max():.3f})")


def inspect_hdf5(path):
    import h5py
    print("  stored as: MATLAB 7.3 (HDF5). Listing its contents:")
    with h5py.File(path, "r") as handle:
        def show(name, item):
            if name.count("/") <= 1:
                shape = getattr(item, "shape", "")
                print(f"    {name}  {shape}")
        handle.visititems(show)
        for key in ("EEG/srate", "EEG/nbchan", "EEG/pnts", "EEG/xmax", "srate", "nbchan", "pnts"):
            if key in handle:
                print(f"  {key} = {np.array(handle[key]).ravel()[:3]}")


def inspect_fmri(subject):
    import nibabel as nib
    import pandas as pd
    func = os.path.join(DATA, subject, "func")
    stem = f"{subject}_task-EC_run-1"
    image = nib.load(os.path.join(func, stem + "_space-MNI152NLin2009cAsym_desc-preproc_bold.nii.gz"))
    print("fMRI image: shape", image.shape, "| voxel size and timing", np.round(image.header.get_zooms(), 3))
    sidecar = os.path.join(func, stem + "_space-MNI152NLin2009cAsym_desc-preproc_bold.json")
    if os.path.isfile(sidecar):
        print("  sidecar:", json.load(open(sidecar)))
    table = pd.read_csv(os.path.join(func, stem + "_desc-confounds_timeseries.tsv"), sep="\t")
    wanted = ["trans_x", "trans_y", "trans_z", "rot_x", "rot_y", "rot_z", "framewise_displacement",
              "global_signal", "csf", "white_matter"]
    print(f"  confounds: {len(table)} rows, {table.shape[1]} columns; present:",
          [c for c in wanted if c in table.columns])
    print(f"  mean framewise displacement: {table['framewise_displacement'].iloc[1:].mean():.3f} mm")


def main():
    subject = sys.argv[1] if len(sys.argv) > 1 else "sub-010"
    eeg_dir = os.path.join(DATA, subject, "eeg")
    stem = f"{subject}_task-ECON_run-1_desc-anc0qrsrm_eeg"
    inspect_set(os.path.join(eeg_dir, stem + ".set"))
    fdt = os.path.join(eeg_dir, stem + ".fdt")
    print(f"EEG samples file: {os.path.getsize(fdt):,} bytes")
    sidecar = os.path.join(eeg_dir, stem + ".json")
    if os.path.isfile(sidecar):
        print("  EEG sidecar:", json.load(open(sidecar)))
    inspect_fmri(subject)


if __name__ == "__main__":
    main()
