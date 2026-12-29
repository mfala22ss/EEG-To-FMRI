"""Gallego-Rudolf fMRI -> the 64 DiFuMo regions plus whole-brain signal, exactly as NeuroBOLT's authors
made theirs (NeuroBOLT/making_difumo.py, read 2026-10-03):
  NiftiMapsMasker(DiFuMo 64, 2 mm, detrend=True, standardize=True, standardize_confounds=True),
  confounds = the 6 head-motion values; whole brain = mean inside compute_epi_mask(mean image),
  standardised, with ('global signal clean') and without ('global signal raw') the motion confounds.
  No temporal filter (the authors' 0.15 Hz low-pass is only in their training-set builder).
Input: the SPM output of gallego_spm_preprocess.m (wr*.nii, rp_*.txt), MNI space, 2 mm.
Adds 'bold' (300 x 66) and 'regions' to /path/to/datasets/gallego-rudolf/derived/sub-XXX.npz.

Run after the MATLAB step:  ../.venv/bin/python -u gallego_fmri.py
Status: TESTED 2026-10-04 (18 of 19 people with fMRI extracted; sub-019 has no SPM output).
"""

import glob
import os

import numpy as np
from nilearn import datasets, image, masking
from nilearn.maskers import NiftiLabelsMasker, NiftiMapsMasker

ROOT = "/path/to/datasets/gallego-rudolf"
SPM_DIR = os.path.join(ROOT, "derivatives", "spm")
DERIVED = os.path.join(ROOT, "derived")
NEUROBOLT_EXAMPLE = sorted(glob.glob("/path/to/datasets/neurobolt/derived/sub*-scan*.npz"))[0]
T_R = 2.0


def main():
    atlas = datasets.fetch_atlas_difumo(dimension=64, resolution_mm=2)
    names = list(atlas.labels["difumo_names"])
    expected = [str(r) for r in np.load(NEUROBOLT_EXAMPLE)["regions"]][:64]
    if names != expected:
        raise ValueError("DiFuMo region names or order differ from NeuroBOLT's files")
    masker = NiftiMapsMasker(maps_img=atlas.maps, detrend=True, standardize=True, standardize_confounds=True,
                             high_variance_confounds=False)
    for npz in sorted(glob.glob(os.path.join(DERIVED, "sub-*.npz"))):
        sub = os.path.basename(npz)[:7]
        wbold = glob.glob(os.path.join(SPM_DIR, sub, "wr*_bold.nii"))
        rp = glob.glob(os.path.join(SPM_DIR, sub, "rp_*_bold.txt"))
        if not wbold or not rp:
            print(f"  {sub}: no SPM output, skipped")
            continue
        motion = np.loadtxt(rp[0])
        # SPM writes the normalised images as int16; nilearn 0.14 keeps the input dtype, which truncated every
        # standardised value to an integer (bug found 2026-10-04). Load as float32 first.
        img = image.load_img(wbold[0], dtype="float32")
        signals = masker.fit_transform(img, confounds=motion)
        mask = masking.compute_epi_mask(image.mean_img(img))
        whole = NiftiLabelsMasker(mask, detrend=False, standardize=True, standardize_confounds=True, t_r=T_R)
        clean = whole.fit_transform(img, confounds=motion)
        raw = whole.fit_transform(img)
        bold = np.column_stack([signals, clean, raw]).astype(np.float32)
        if min(len(np.unique(bold[:, j])) for j in range(bold.shape[1])) < 100:
            raise ValueError(f"{sub}: extracted signals are quantised; check the image dtype")
        saved = dict(np.load(npz))
        saved.update(bold=bold, regions=np.array(names + ["global signal clean", "global signal raw"]))
        np.savez(npz, **saved)
        print(f"  {sub}: {bold.shape[0]} images, {bold.shape[1]} columns", flush=True)


if __name__ == "__main__":
    main()
