#!/bin/bash
# Fetch only the eyes-closed rest recordings of OpenNeuro ds006040 (gradCPT):
# the cleaned simultaneous EEG and the preprocessed fMRI. About 0.58 GB per
# person, about 16 GB for all 28. The full dataset is 730 GB; nothing else is taken.
#
# Run:  bash gradcpt_download.sh              (everyone)
#       bash gradcpt_download.sh sub-010      (one person, for a first look)
#
# Resumable: files already complete are skipped.
# Status: UNTESTED (written 2026-10-01).

set -euo pipefail

AWS=/opt/homebrew/bin/aws
SRC=s3://openneuro.org/ds006040/derivatives
DEST=/path/to/datasets/gradcpt/ds006040/derivatives     # outside iCloud
ALL="sub-001 sub-002 sub-004 sub-005 sub-006 sub-007 sub-008 sub-009 sub-010 sub-011
sub-012 sub-013 sub-014 sub-015 sub-016 sub-017 sub-018 sub-019 sub-020 sub-021 sub-022
sub-023 sub-024 sub-025 sub-026 sub-027 sub-028 sub-029"
SUBJECTS="${1:-$ALL}"

for sub in $SUBJECTS; do
    # cleaned EEG, eyes closed, scanner on (gradient and heartbeat artefact removed)
    "$AWS" s3 sync --no-sign-request --only-show-errors \
        --exclude "*" --include "${sub}_task-ECON_run-1_desc-anc0qrsrm_eeg.*" \
        "$SRC/$sub/eeg/" "$DEST/$sub/eeg/"
    # preprocessed fMRI in template space, its confounds and brain mask
    "$AWS" s3 sync --no-sign-request --only-show-errors \
        --exclude "*" \
        --include "${sub}_task-EC_run-1_space-MNI152NLin2009cAsym_desc-preproc_bold.*" \
        --include "${sub}_task-EC_run-1_space-MNI152NLin2009cAsym_desc-brain_mask.nii.gz" \
        --include "${sub}_task-EC_run-1_desc-confounds_timeseries.tsv" \
        "$SRC/$sub/func/" "$DEST/$sub/func/"
    echo "$(date '+%H:%M:%S')  $sub done"
done
du -sh "$DEST"
