"""Checkerboard timing: from the stimulus starting to the blood signal rising and falling.

gradCPT checkerboard run: the pattern flickers at 15 Hz for 35 s, then 15 s of
nothing, seven times. The EEG file marks each start ('S254') and stop ('S155').
For every person and region the fMRI signal is cut out around each start,
averaged over the blocks, and described by four numbers:

  half rise   seconds after the START until the signal is half way up
  peak        seconds after the START when it is highest
  half fall   seconds after the STOP until it is half way back down
  dip         how far below the starting level it goes after the stop,
              as a share of the rise

The same four numbers are worked out for SPM's standard blood curve given the
same 35 s on, 15 s off pattern, so measured and textbook can be compared.

Fixed before any result was seen:
  PRIMARY   visual cortex (calcarine): the region a checkerboard drives.
  cleaning  head motion, white matter and fluid, heartbeat fitted out first;
            people whose heartbeat could not be measured are left out.
  a region 'responds' only if its group peak is more than 3 standard errors
  above the starting level.

Run:  ../.venv/bin/python checker_timing.py
Writes results/TIMING.txt, results/timing_curves.csv, results/timing.png.
Run prepare_runs.py and build_nuisance.py first.

Status: UNTESTED (written 2026-10-02). Ran to completion on two people with
its output discarded; no real curve or number has been looked at.
"""

import glob
import os
import sys

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from scipy.io import loadmat  # noqa: E402
from scipy.stats import gamma  # noqa: E402

import track  # noqa: E402
import wording  # noqa: E402

DATA = "/path/to/datasets/gradcpt/ds006040/derivatives"
DERIVED = "/path/to/datasets/gradcpt/derived"
RESULTS = os.path.join(track.HERE, "results")

START, STOP = "S254", "S155"
ON_S, CYCLE_S = 35.0, 50.0       # measured on sub-010: 34.92 s on, 49.89 s between starts
LAGS = np.arange(-6.0, 48.5, 0.5)
BASELINE = (LAGS >= -6) & (LAGS < 0)
GROUPS = ["motion", "fluid", "heart"]
FLICKER_HZ = (14.0, 16.0)        # the checkerboard flickers at 15 Hz
MAX_BAD_EEG = 0.10               # people with more missing EEG than this get no EEG curve
RESPONDS_SE = 3.0
SPM_HRF = (6.0, 16.0, 6.0)       # spm_hrf.m line 42: response shape, undershoot shape, ratio
PRIMARY = "Calcar"


def marker_times(subject):
    """Start times of the checkerboard blocks, in seconds of the EEG file."""
    path = os.path.join(DATA, subject, "eeg", f"{subject}_task-CBON_run-1_desc-anc0qrsrm_eeg.set")
    header = loadmat(path, squeeze_me=True, struct_as_record=False)
    rate = float(header["srate"])
    return np.array([(float(e.latency) - 1) / rate for e in np.atleast_1d(header["event"])
                     if str(e.type) == START])


def block_average(times, series, starts):
    """Mean over blocks of the series cut out around each start (lags x columns)."""
    inside = [t for t in starts if t + LAGS[0] >= times[0] and t + LAGS[-1] <= times[-1]]
    cuts = [np.column_stack([np.interp(t + LAGS, times, column) for column in series.T])
            for t in inside]
    average = np.mean(cuts, axis=0)
    return average - average[BASELINE].mean(axis=0)


def crossing(lags, curve, level, rising):
    """First lag at which the curve passes the level, by straight-line interpolation."""
    passed = curve >= level if rising else curve <= level
    if not passed.any():
        return np.nan
    i = int(np.argmax(passed))
    if i == 0:
        return float(lags[0])
    a, b = curve[i - 1], curve[i]
    return float(lags[i - 1] + (level - a) / (b - a) * (lags[i] - lags[i - 1]))


def shape(curve):
    """The four timing numbers of one block-averaged curve."""
    during, after = (LAGS >= 0) & (LAGS <= ON_S), LAGS >= ON_S
    peak = float(curve[during].max())
    t_peak = float(LAGS[during][curve[during].argmax()])
    rise = (LAGS >= 0) & (LAGS <= t_peak)
    trough = float(curve[after].min())
    return {"peak": peak, "peak_s": t_peak,
            "half_rise_s": crossing(LAGS[rise], curve[rise], peak / 2, rising=True),
            "half_fall_s": crossing(LAGS[after], curve[after], peak / 2, rising=False) - ON_S,
            "dip_share": max(-trough, 0.0) / peak if peak > 0 else np.nan,
            "dip_s": float(LAGS[after][curve[after].argmin()]) - ON_S}


def standard_curve():
    """SPM's standard blood curve under the same on and off pattern, at the same lags."""
    step = 0.1
    t = np.arange(0, 32, step)
    hrf = gamma.pdf(t, SPM_HRF[0]) - gamma.pdf(t, SPM_HRF[1]) / SPM_HRF[2]
    clock = np.arange(0, 6 * CYCLE_S, step)
    response = np.convolve((clock % CYCLE_S) < ON_S, hrf)[:len(clock)] * step
    curve = np.interp(4 * CYCLE_S + LAGS, clock, response)      # a block after start-up
    return curve - curve[BASELINE].mean()


def person(subject, targets):
    """Block-averaged cleaned fMRI (lags x regions) and Pz flicker power (lags) or None."""
    data = np.load(os.path.join(DERIVED, "CB", f"{subject}.npz"))
    saved = np.load(os.path.join(DERIVED, "nuisance", "CB", f"{subject}.npz"))
    if not bool(saved["heart_ok"]) or len(data["trigger_times"]) != len(data["bold"]):
        return None
    regions = [str(r) for r in data["regions"]]
    order = [next(i for i, r in enumerate(regions) if r[:6] == t[:6]) for t in targets]
    nuisance = track.nuisance_columns(saved, GROUPS, track.GRADCPT_TR)
    bold = track.remove(track.zscore(data["bold"][:, order].astype(np.float64)), nuisance)
    starts = marker_times(subject)
    fmri = block_average(data["trigger_times"] + track.GRADCPT_TR / 2, bold, starts)
    power, freqs = data["power"], data["freqs"]
    good = np.isfinite(power).all(axis=1) & (power > 0).any(axis=1)
    eeg = None
    if (~good).mean() <= MAX_BAD_EEG:
        band = (freqs >= FLICKER_HZ[0]) & (freqs <= FLICKER_HZ[1])
        flicker = track.zscore(np.log(power[good][:, band].sum(axis=1)))[:, None]
        eeg = block_average(data["window_times"][good], flicker, starts)[:, 0]
    return fmri, eeg


def region_lines(name, mean, error, people_shapes, standard):
    """Plain sentences for one region."""
    group, at_peak = shape(mean), int(np.argmax(mean * ((LAGS >= 0) & (LAGS <= ON_S))))
    lines = [f"  {name}"]
    if group["peak"] <= RESPONDS_SE * error[at_peak]:
        return lines + ["    No clear response to the checkerboard here (the rise is within "
                        "3 standard errors of the starting level).", ""]
    spread = pd.DataFrame(people_shapes)[["half_rise_s", "half_fall_s"]].quantile([0.25, 0.75])
    return lines + [
        f"    Blood signal is half way up {group['half_rise_s']:.1f} s after the checkerboard "
        f"STARTS (standard curve: {standard['half_rise_s']:.1f} s). "
        f"Middle half of people: {spread['half_rise_s'].iloc[0]:.1f} to "
        f"{spread['half_rise_s'].iloc[1]:.1f} s.",
        f"    It is highest {group['peak_s']:.0f} s after the start "
        f"(standard curve: {standard['peak_s']:.0f} s).",
        f"    It is half way back down {group['half_fall_s']:.1f} s after the checkerboard "
        f"STOPS (standard curve: {standard['half_fall_s']:.1f} s). "
        f"Middle half of people: {spread['half_fall_s'].iloc[0]:.1f} to "
        f"{spread['half_fall_s'].iloc[1]:.1f} s.",
        f"    Dip below the starting level after the stop: {100 * group['dip_share']:.0f}% of "
        f"the rise (standard curve: {100 * standard['dip_share']:.0f}%).", ""]


def eeg_lines(curves):
    """Plain sentences for the Pz response at the flicker frequency."""
    if len(curves) < 6:
        return ["  EEG at Pz: too few people with complete EEG to describe.", ""]
    mean = np.mean(curves, axis=0)
    error = np.std(curves, axis=0, ddof=1) / np.sqrt(len(curves))
    during = (LAGS >= 2) & (LAGS <= ON_S)
    level = float(mean[during].mean())
    clear = abs(level) > RESPONDS_SE * float(error[during].mean())
    direction = "rises" if level > 0 else "falls"
    first = crossing(LAGS[LAGS >= 0], mean[LAGS >= 0] * np.sign(level), abs(level) / 2, True)
    return [f"  EEG at Pz, 14 to 16 Hz (the flicker rate), {len(curves)} people",
            f"    Power {direction} by {abs(level):.2f} standard units while the checkerboard is on"
            + (f", and is half way there {first:.1f} s after the start." if clear else
               ". This is within 3 standard errors of no change: no clear response at Pz."), ""]


def draw(curves, error, targets, standard, eeg, path):
    """One panel per region plus the EEG, with the on period shaded."""
    fig, axes = plt.subplots(1, len(targets) + 1, figsize=(4 * (len(targets) + 1), 3.4))
    for k, (axis, target) in enumerate(zip(axes, targets)):
        axis.fill_between(LAGS, curves[:, k] - error[:, k], curves[:, k] + error[:, k],
                          color="#5b8db8", alpha=0.3)
        axis.plot(LAGS, curves[:, k], color="#16324f", label="measured")
        scaled = standard * curves[:, k].max() / standard.max()
        axis.plot(LAGS, scaled, color="#b0552e", linestyle="--", label="standard curve, same height")
        axis.set_title(wording.display(target).split(" (")[0], fontsize=10)
    if len(eeg):
        axes[-1].plot(LAGS, np.mean(eeg, axis=0), color="#16324f")
    axes[-1].set_title("EEG at Pz, 14 to 16 Hz", fontsize=10)
    for axis in axes:
        axis.axvspan(0, ON_S, color="#e8d9a8", alpha=0.4)
        axis.axhline(0, color="black", linewidth=0.6)
        axis.set_xlabel("seconds after the checkerboard starts")
        axis.spines[["top", "right"]].set_visible(False)
    axes[0].set_ylabel("change from starting level (standard units)")
    axes[0].legend(fontsize=7, frameon=False)
    fig.tight_layout()
    fig.savefig(path, dpi=200, transparent=True)
    plt.close(fig)


def main():
    os.makedirs(RESULTS, exist_ok=True)
    targets = [str(t) for t in np.load(track.MODEL)["targets"]]
    targets.sort(key=lambda t: t[:6] != PRIMARY)
    only = set(sys.argv[1:])
    fmri, eeg, used = [], [], []
    for path in sorted(glob.glob(os.path.join(DERIVED, "CB", "sub-*.npz"))):
        subject = os.path.basename(path)[:-4]
        if only and subject not in only:
            continue
        result = person(subject, targets)
        if result is None:
            print(f"  {subject}: left out (heartbeat not measurable, or markers do not match)")
            continue
        fmri.append(result[0])
        used.append(subject)
        if result[1] is not None:
            eeg.append(result[1])
    fmri = np.array(fmri)
    mean = fmri.mean(axis=0)
    error = fmri.std(axis=0, ddof=1) / np.sqrt(len(fmri))
    standard = standard_curve()
    lines = ["CHECKERBOARD TIMING: STIMULUS START TO BLOOD SIGNAL UP AND DOWN", "",
             f"{len(used)} people. The checkerboard is on for 35 s, off for 15 s, seven times.",
             "Head motion, white matter, fluid and heartbeat were fitted out of the fMRI first.",
             "'Standard curve' is SPM's textbook blood response given the same on and off pattern.",
             ""]
    for k, target in enumerate(targets):
        shapes = [shape(p[:, k]) for p in fmri]
        lines += region_lines(wording.display(target), mean[:, k], error[:, k], shapes,
                              shape(standard))
    lines += eeg_lines(eeg)
    lines += ["LIMITS",
              "  1. One image every 2 s, and the fMRI was smoothed in time (nothing faster than",
              "     0.15 Hz kept). Timings are good to about a second or two, not better.",
              "  2. Only 15 s between blocks, so the dip has not finished before the next block",
              "     starts, and the 'starting level' is taken inside that dip.",
              "  3. A 35 s block shows when the signal rises and falls. It cannot show the shape",
              "     of the response to one brief event; that needs short, spaced events.",
              "  4. EEG is one electrode at the back-centre (Pz), not over visual cortex (Oz)."]
    text = "\n".join(lines)
    with open(os.path.join(RESULTS, "TIMING.txt"), "w") as handle:
        handle.write(text + "\n")
    table = pd.DataFrame(mean, columns=[wording.display(t) for t in targets])
    table.insert(0, "seconds_after_start", LAGS)
    table["standard_curve"] = standard
    table.to_csv(os.path.join(RESULTS, "timing_curves.csv"), index=False)
    draw(mean, error, targets, standard, eeg, os.path.join(RESULTS, "timing.png"))
    print(text)


if __name__ == "__main__":
    main()
