"""Prepare the NatView rest recordings in the same form as the gradCPT ones.

NatView (Telesford et al. 2023): EEG and fMRI recorded together, shared already
cleaned. Per recording this writes rhythm strength at Pz every half second, the
time of every fMRI image, the four fMRI targets, and the nuisance signals.

Facts measured on the files (2026-10-02):
  EEG    about 60 channels, 250 Hz, average reference, data inside the .set file.
         The authors CUT OUT bad stretches (15 to 20 'boundary' markers, 19 to
         113 s removed per recording), so the file's clock runs short. The cut
         length written on each boundary is right in most places and wrong by up
         to about 1.7 s in some (17 recordings checked), so it cannot be trusted.
  marker 'R128' once per fMRI image (2.1 s apart); 'S  5' once per second;
         'S  1' at the start of the run and 'S 99' at its end; 'QRS' per heartbeat.
  fMRI   288 images, 2.1 s each, in template space, with head motion (24 values),
         white matter and fluid ALREADY removed (func_pp_nofilt_sm0). The raw
         whole-brain signal is in global.1D.

How the clock is rebuilt (fixed before any score was seen):
  Between two cuts the EEG runs in real time, so each such piece needs only one
  number: how far its clock is behind real time. That number must put the
  piece's R128 markers on a 2.1 s grid AND its 'S  5' markers on a 1.0 s grid.
  The two grids agree only once every 21 s, so the answer near the written cut
  length is unique. A piece that has both kinds of marker and fits both grids
  to within 0.03 s is trusted; any other piece is left empty. If more than five
  cuts in a row cannot be checked, the rest of the recording is left empty.
  Image 1 is the R128 just before 'S  1'. If the start was cut, the run is
  anchored from 'S 99' at the end, using the start-to-end time measured on the
  recordings that have both. With neither, the recording is left out.

Electrode: Pz. Where the authors removed Pz, the average of those of P1, P2, POz
and CPz that remain (at least two); otherwise the recording is left out.

Run:  ../.venv/bin/python natview_prepare.py
Writes /path/to/datasets/natview/derived/ and results/prepared_natview.csv.

Status: TESTED (run 2026-10-02 on the recordings downloaded so far).
"""

import glob
import os
import sys

import numpy as np
import pandas as pd
from nilearn import signal as nisignal
from nilearn.maskers import NiftiMapsMasker
from scipy.io import loadmat

import build_nuisance
import track

sys.path.insert(0, os.path.join(track.HERE, "..", "EFP-gradCPT"))
from efp_prepare import band_power  # noqa: E402
from gradcpt_prepare import LOW_PASS_HZ, REGIONS, difumo  # noqa: E402

ROOT = "/path/to/datasets/natview/preproc_data"
OUT = "/path/to/datasets/natview/derived"
RESULTS = os.path.join(track.HERE, "results")
T_R, TICK_S, STEP_S = 2.1, 1.0, 0.5
IMAGE = os.path.join("func_preproc", "func_pp_nofilt_sm0.mni152.3mm.nii.gz")
TRIGGER, TICK, START, END, BEAT, CUT = "R128", "S  5", "S  1", "S 99", "QRS", "boundary"
NEIGHBOURS = ["P1", "P2", "POz", "CPz"]
FIT_S, SEARCH_S = 0.03, 5.0
MAX_SKIPPED = 5                  # written cut lengths err by up to 1.7 s; 5 in a row stays under half of 21 s


def read_electrode(set_path):
    """Samples at Pz (or its neighbours' average), the sampling rate, and what was used."""
    header = loadmat(set_path, squeeze_me=True, struct_as_record=False)
    labels = [str(c.labels) for c in np.atleast_1d(header["chanlocs"])]
    data = header["data"]
    if isinstance(data, str):
        data = np.memmap(os.path.join(os.path.dirname(set_path), data), dtype="<f4",
                         mode="r").reshape(int(header["pnts"]), int(header["nbchan"])).T
    if "Pz" in labels:
        return np.asarray(data[labels.index("Pz")], dtype=np.float64), float(header["srate"]), "Pz"
    near = [n for n in NEIGHBOURS if n in labels]
    if len(near) < 2:
        raise ValueError("Pz was removed and fewer than two neighbouring electrodes remain")
    values = np.mean([np.asarray(data[labels.index(n)], dtype=np.float64) for n in near], axis=0)
    return values, float(header["srate"]), "mean of " + "+".join(near)


def off_grid(values, period):
    """Distance of each value from the nearest point of a grid with that period."""
    return np.abs((values + period / 2) % period - period / 2)


def piece_offsets(events):
    """For each stretch between cuts: (start, end, offset to real time or NaN if not trusted)."""
    cuts = events[(events["value"] == CUT) & (events["onset"] > 0)]
    edges = np.concatenate([[0.0], cuts["onset"].to_numpy(), [np.inf]])
    written = pd.to_numeric(cuts["duration"], errors="coerce").fillna(0).to_numpy()
    triggers = events.loc[events["value"] == TRIGGER, "onset"].to_numpy()
    ticks = events.loc[events["value"] == TICK, "onset"].to_numpy()
    inside = lambda marks, k: marks[(marks >= edges[k]) & (marks < edges[k + 1])]          # noqa: E731
    offsets = np.full(len(edges) - 1, np.nan)
    first = next((k for k in range(len(offsets)) if len(inside(triggers, k)) and len(inside(ticks, k))), None)
    if first is None:
        return edges, offsets
    offsets[first] = 0.0
    phase_image, phase_tick = inside(triggers, first)[0] % T_R, inside(ticks, first)[0] % TICK_S
    known, since, skipped = 0.0, 0.0, 0
    for k in range(first + 1, len(offsets)):
        since += written[k - 1]
        skipped += 1
        if skipped > MAX_SKIPPED:                 # too many unchecked cuts in a row: stop trusting the clock
            break
        r, s = inside(triggers, k), inside(ticks, k)
        if not (len(r) and len(s)):
            continue
        trial = np.arange(max(known, known + since - SEARCH_S), known + since + SEARCH_S, 0.002)
        misfit = np.maximum(off_grid(r[0] + trial - phase_image, T_R), off_grid(s[0] + trial - phase_tick, TICK_S))
        good = np.flatnonzero(misfit < FIT_S)
        if len(good):
            best = good[np.argmin(np.abs(trial[good] - (known + since)))]
            offsets[k], known, since, skipped = trial[best], trial[best], 0.0, 0
    return edges, offsets


def to_real(times, edges, offsets):
    """File times to real times; NaN in pieces that are not trusted."""
    piece = np.clip(np.searchsorted(edges, times, side="right") - 1, 0, len(offsets) - 1)
    return times + offsets[piece]


def first_image_time(events, edges, offsets, run_length):
    """Real time of image 1, from the start marker or, failing that, the end marker."""
    triggers = to_real(events.loc[events["value"] == TRIGGER, "onset"].to_numpy(), edges, offsets)
    triggers = triggers[~np.isnan(triggers)]
    if not len(triggers):
        return np.nan, "no trusted scanner markers", np.nan
    start = to_real(events.loc[events["value"] == START, "onset"].to_numpy(), edges, offsets)
    end = to_real(events.loc[events["value"] == END, "onset"].to_numpy(), edges, offsets)
    start, end = start[~np.isnan(start)], end[~np.isnan(end)]
    measured = np.nan
    if len(start):
        before = triggers[(triggers <= start[0]) & (triggers >= start[0] - 0.3)]
        if len(before):
            if len(end):
                measured = end[0] - before[-1]
            return before[-1], "start marker", measured
    if len(end) and not np.isnan(run_length):
        guess = end[0] - run_length
        snapped = triggers[0] + T_R * np.round((guess - triggers[0]) / T_R)
        if abs(snapped - guess) < 0.1:
            return snapped, "end marker", measured
    return np.nan, "start and end both cut", measured


def band_power_on_real_clock(values, rate, edges, offsets):
    """Band power on a regular half-second grid in real time; untrusted or cut stretches are NaN."""
    centres, freqs, power = band_power(values[None, :], rate)
    power = power[0]
    real = to_real(centres, edges, offsets)
    clear = np.array([not np.any(np.abs(edges[1:-1] - c) < 0.5) for c in centres]) & ~np.isnan(real)
    good_times, good_power = real[clear], power[clear]
    grid = np.arange(STEP_S * np.ceil(good_times[0] / STEP_S), good_times[-1] + 1e-6, STEP_S)
    out = np.full((len(grid), power.shape[1]), np.nan, dtype=np.float32)
    nearest = np.clip(np.searchsorted(good_times, grid), 1, len(good_times) - 1)
    nearest -= (grid - good_times[nearest - 1]) < (good_times[nearest] - grid)
    close = np.abs(good_times[nearest] - grid) <= STEP_S / 2 + 0.01
    out[close] = good_power[nearest[close]]
    return grid, freqs, out


def targets(folder, maps, names):
    """The four fMRI targets in the frozen reference's order, plus the nuisance groups."""
    nuisance = os.path.join(folder, "func_nuisance")
    motion = np.loadtxt(os.path.join(nuisance, "mc_1-6.txt"))
    whole = nisignal.clean(np.loadtxt(os.path.join(nuisance, "global.1D"))[:, None], detrend=True,
                           standardize="zscore_sample", low_pass=LOW_PASS_HZ, t_r=T_R,
                           confounds=motion)[:, 0]
    regions = NiftiMapsMasker(maps_img=maps, detrend=True, standardize="zscore_sample",
                              low_pass=LOW_PASS_HZ, t_r=T_R).fit_transform(os.path.join(folder, IMAGE))
    picked = [next(n for n in names if n.startswith(prefix)) for prefix in REGIONS]
    columns = [regions[:, names.index(n)] for n in picked]
    order = [picked[0], "global signal clean"] + picked[1:]
    change = np.vstack([np.zeros((1, motion.shape[1])), np.diff(motion, axis=0)])
    groups = {"motion": np.hstack([motion, change]),
              "fluid": np.column_stack([np.loadtxt(os.path.join(nuisance, "wm.1D")),
                                        np.loadtxt(os.path.join(nuisance, "csf.1D"))])}
    return np.column_stack([columns[0], whole] + columns[1:]), order, groups


def clock(set_path, run_length=np.nan):
    """Events and the rebuilt clock for one recording."""
    events = pd.read_csv(set_path.replace("_eeg.set", "_events.tsv"), sep="\t")
    edges, offsets = piece_offsets(events)
    first, how, measured = first_image_time(events, edges, offsets, run_length)
    return events, edges, offsets, first, how, measured


def prepare(set_path, maps, names, run_length=np.nan):
    stem = os.path.basename(set_path).replace("_task-rest_eeg.set", "")
    folder = os.path.join(os.path.dirname(os.path.dirname(set_path)), "func", f"{stem}_task-rest_bold")
    events, edges, offsets, first, how, _ = clock(set_path, run_length)
    values, rate, electrode = read_electrode(set_path)
    row = {"recording": stem, "electrode": electrode, "eeg_seconds": round(len(values) / rate, 1),
           "cuts": len(edges) - 2, "pieces_trusted": int((~np.isnan(offsets)).sum()), "anchored_by": how}
    if np.isnan(first):
        return {**row, "aligned": False}
    grid, freqs, power = band_power_on_real_clock(values, rate, edges, offsets)
    bold, order, groups = targets(folder, maps, names)
    times = first + T_R * np.arange(len(bold))
    triggers = to_real(events.loc[events["value"] == TRIGGER, "onset"].to_numpy(), edges, offsets)
    placed = (triggers[~np.isnan(triggers)] - first) / T_R
    index = np.round(placed)
    marker_error = float(np.abs(placed - index).max() * T_R)
    aligned = bool(index.min() >= 0 and index.max() <= len(bold) - 1 and marker_error < 0.1)
    beats = to_real(events.loc[events["value"] == BEAT, "onset"].to_numpy(), edges, offsets)
    os.makedirs(OUT, exist_ok=True)
    np.savez_compressed(os.path.join(OUT, f"{stem}.npz"), window_times=grid, freqs=freqs, power=power,
                        trigger_times=times, bold=bold.astype(np.float32), regions=np.array(order))
    heart = build_nuisance.save(os.path.join(OUT, "nuisance", f"{stem}.npz"), groups, times + T_R / 2,
                                np.sort(beats[~np.isnan(beats)]))
    inside = (grid >= times[0]) & (grid <= times[-1] + T_R)
    return {**row, "n_images": len(bold), "fmri_seconds": round(len(bold) * T_R, 1),
            "fmri_from_s": round(float(times[0]), 1), "fmri_to_s": round(float(times[-1] + T_R), 1),
            "eeg_real_seconds": round(float(grid[-1]), 1),
            "eeg_empty_share": round(float(np.isnan(power[inside]).any(axis=1).mean()), 3),
            "worst_marker_error_s": round(marker_error, 3), "aligned": aligned, **heart}


def run_length_from(paths):
    """Start-to-end time of the run, from recordings whose start and end markers both survive."""
    found = np.array([clock(p)[5] for p in paths])
    found = found[~np.isnan(found)]
    if not len(found):
        return np.nan, 0, np.nan
    typical = float(np.median(found))
    agree = found[np.abs(found - typical) < 0.1]            # a run that was stopped early does not count
    return float(np.median(agree)), len(agree), float(np.ptp(agree))


def main():
    os.makedirs(RESULTS, exist_ok=True)
    only = set(sys.argv[1:])
    paths = sorted(glob.glob(os.path.join(ROOT, "sub-*", "ses-*", "eeg", "*_task-rest_eeg.set")))
    run_length, n_both, spread = run_length_from(paths)
    print(f"start-to-end time of the run: {run_length:.2f} s, from {n_both} recordings (they differ by {spread:.3f} s)")
    maps, names = difumo()
    rows = []
    for set_path in paths:
        if only and os.path.basename(set_path).split("_")[0] not in only:
            continue
        try:
            row = prepare(set_path, maps, names, run_length)
        except Exception as error:                     # keep going, but say what failed
            row = {"recording": os.path.basename(set_path).replace("_task-rest_eeg.set", ""), "aligned": False,
                   "error": f"{type(error).__name__}: {error}"}
        rows.append(row)
        print("  ".join(f"{key} {value}" for key, value in row.items()), flush=True)
    table = pd.DataFrame(rows)
    if not only:
        table.to_csv(os.path.join(RESULTS, "prepared_natview.csv"), index=False)
    print(f"\n{len(table)} recordings, {int(table['aligned'].sum())} placed on the fMRI clock")


if __name__ == "__main__":
    main()
