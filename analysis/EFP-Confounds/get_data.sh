#!/bin/bash
# Fetch the extra simultaneous EEG-fMRI data. Everything lands under
# /path/to/datasets (outside iCloud). Resumable: complete files are skipped.
#
#   bash get_data.sh sizes      print how big each download is; fetches nothing
#   bash get_data.sh gradcpt    ds006040: eyes-open rest and checkerboard, 28 people
#   bash get_data.sh natview    NatView: rest and checkerboard, 22 people (preprocessed)
#   bash get_data.sh sleep      ds003768: rest and sleep, 33 people (RAW, not preprocessed)
#
# File names and locations were read from the public listings on 2026-10-02.
# Status: UNTESTED (written 2026-10-02).

set -euo pipefail

AWS=/opt/homebrew/bin/aws
MODE="${1:-sizes}"

GC_SRC=s3://openneuro.org/ds006040/derivatives
GC_DEST=/path/to/datasets/gradcpt/ds006040/derivatives
NV_SRC=s3://fcp-indi/data/Projects/NATVIEW_EEGFMRI/preproc_data
NV_DEST=/path/to/datasets/natview/preproc_data
SL_SRC=s3://openneuro.org/ds003768
SL_DEST=/path/to/datasets/sleep-ds003768

GC_ALL="sub-001 sub-002 sub-004 sub-005 sub-006 sub-007 sub-008 sub-009 sub-010 sub-011
sub-012 sub-013 sub-014 sub-015 sub-016 sub-017 sub-018 sub-019 sub-020 sub-021 sub-022
sub-023 sub-024 sub-025 sub-026 sub-027 sub-028 sub-029"
GC_WANTED='task-(EOON|CBON)_run-1_desc-anc0qrsrm_eeg\.|task-(EO|CB)_run-1_(space-MNI152NLin2009cAsym_desc-(preproc_bold|brain_mask)|desc-confounds_timeseries)'
NV_WANTED='task-(rest|checker)_'

# Total size of the files in a listing whose path matches a pattern.
total() {
    "$AWS" s3 ls --no-sign-request --recursive "$1/" \
        | awk -v pattern="$2" '$4 ~ pattern { bytes += $3; files += 1 }
              END { printf "%8.1f GB in %d files\n", bytes / 1e9, files }'
}

case "$MODE" in
sizes)
    echo "Free space on this disk:"; df -h /path/to/datasets | tail -1
    printf "gradCPT eyes-open + checkerboard: "; total "$GC_SRC" "$GC_WANTED"
    printf "NatView rest + checkerboard:      "; total "$NV_SRC" "$NV_WANTED"
    printf "Sleep dataset, everything:        "; total "$SL_SRC" "sub-"
    ;;
gradcpt)
    for sub in $GC_ALL; do
        "$AWS" s3 sync --no-sign-request --only-show-errors --exclude "*" \
            --include "${sub}_task-EOON_run-1_desc-anc0qrsrm_eeg.*" \
            --include "${sub}_task-CBON_run-1_desc-anc0qrsrm_eeg.*" \
            "$GC_SRC/$sub/eeg/" "$GC_DEST/$sub/eeg/"
        for task in EO CB; do
            "$AWS" s3 sync --no-sign-request --only-show-errors --exclude "*" \
                --include "${sub}_task-${task}_run-1_space-MNI152NLin2009cAsym_desc-preproc_bold.*" \
                --include "${sub}_task-${task}_run-1_space-MNI152NLin2009cAsym_desc-brain_mask.nii.gz" \
                --include "${sub}_task-${task}_run-1_desc-confounds_timeseries.tsv" \
                "$GC_SRC/$sub/func/" "$GC_DEST/$sub/func/"
        done
        echo "$(date '+%H:%M:%S')  $sub done"
    done
    du -sh "$GC_DEST"
    ;;
natview)
    # Optional second argument: one person, e.g. "bash get_data.sh natview sub-01".
    WHO="${2:-}"
    "$AWS" s3 sync --no-sign-request --only-show-errors --exclude "*" \
        --include "*task-rest_*" --include "*task-checker_*" \
        "$NV_SRC/${WHO:+$WHO/}" "$NV_DEST/${WHO:+$WHO/}"
    du -sh "$NV_DEST"
    ;;
sleep)
    # Rest runs and anatomy only. The whole dataset is 312.9 GB (measured
    # 2026-10-02), more than the free space on this disk, so it is never fetched.
    "$AWS" s3 sync --no-sign-request --only-show-errors --exclude "*" \
        --include "sub-*/anat/*" --include "sub-*/eeg/*task-rest*" \
        --include "sub-*/func/*task-rest*" --include "*.json" --include "README" \
        "$SL_SRC/" "$SL_DEST/"
    du -sh "$SL_DEST"
    ;;
*)
    echo "usage: bash get_data.sh sizes|gradcpt|natview|sleep" >&2
    exit 2
    ;;
esac
