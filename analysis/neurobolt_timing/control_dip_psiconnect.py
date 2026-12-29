"""Negative control: the same dip measure on PsiConnect, where EEG and fMRI were recorded on SEPARATE occasions.

EEG: Pz, baseline rest segment (ses-01), as recorded; 1 s Hann windows every 0.5 s; NeuroBOLT band edges;
composite = mean of 10-12, 15-18, 19-22 Hz. fMRI: fMRIPrep 'global_signal' of the ses-01 rest run (TR 0.91 s), z-scored.
Both put on one arbitrary clock starting at 0 (there is no shared clock), cut to the shorter length; the EEG windows are
averaged into 0.91 s bins; r at delays covering 8 to 11 s (images 9 to 12). One value per person.
Rule fixed before running: NOT significantly different from zero (two-sided t-test p > 0.05) and |mean| < 0.05.
Run: python control_dip_psiconnect.py      Writes results/CONTROL_DIP_PSICONNECT.txt
Status: TESTED 2026-10-04.
"""
import glob, json, os, sys
import numpy as np
import pandas as pd
from scipy import stats
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "..", "EFP-NeuroBOLT"))
import efp_apply_psiconnect as psi
from scipy import signal as sg
HP = "--highpass" in sys.argv
import neurobolt_timing as nt

edges = [tuple(e) for e in json.load(open(os.path.join(HERE, "results", "band_edges.json")))]
COMP = [(10.0, 12.0), (15.0, 18.0), (19.0, 22.0)]
TR, DELAYS = 0.91, np.arange(9, 13)                       # 8.2 to 10.9 s
FMRIPREP = "/path/to/datasets/psiconnect/ds006110/derivatives/fmriprep-22.0.2"
rows, skipped = [], []
for conf in sorted(glob.glob(f"{FMRIPREP}/sub-*/ses-01/func/*task-rest_run-1_desc-confounds_timeseries.tsv")):
    sub = conf.split("/")[-4]
    try:
        v, rate = psi.read_rest_channel(sub, "Pz")
    except Exception as err:
        skipped.append(f"{sub} ({err})"); continue
    gs = pd.read_csv(conf, sep="\t")["global_signal"].to_numpy(float)
    c, f, p = nt.spectrum(v, rate)
    b = nt.band_power(p, f, edges)
    comp = np.nanmean(b[:, [edges.index(e) for e in COMP]], 1)
    n = int(min(c[-1], len(gs) * TR) // TR)
    per_img = np.array([np.nanmean(comp[(c >= k * TR) & (c < (k + 1) * TR)]) if np.any((c >= k * TR) & (c < (k + 1) * TR)) else np.nan for k in range(n)])
    y = nt.zs(gs[:n])
    if HP:                                                   # post hoc diagnostic: remove trends slower than 0.01 Hz
        sos = sg.butter(2, 0.01, "highpass", fs=1 / TR, output="sos")
        good = np.isfinite(per_img); per_img[good] = sg.sosfiltfilt(sos, per_img[good]); y = sg.sosfiltfilt(sos, y)
    r = []
    for d in DELAYS:
        a, yy = per_img[:n - d], y[d:]
        ok = np.isfinite(a)
        r.append(np.corrcoef(a[ok], yy[ok])[0, 1])
    rows.append((sub, float(np.mean(r)), n))
vals = np.array([r[1] for r in rows])
t, p = stats.ttest_1samp(vals, 0)
ok = p > 0.05 and abs(vals.mean()) < 0.05
text = "\n".join([
    "NEGATIVE CONTROL, PsiConnect (EEG and fMRI recorded on separate occasions)" + ("  [POST HOC: both high-passed at 0.01 Hz]" if HP else ""),
    f"{len(vals)} people (skipped {len(skipped)}: {'; '.join(skipped[:5])}{' ...' if len(skipped) > 5 else ''})",
    f"composite 10-12/15-18/19-22 Hz at Pz vs fMRIPrep global signal, delays 8.2 to 10.9 s; images per person: median {int(np.median([r[2] for r in rows]))}",
    f"mean r {vals.mean():+.3f} (SD {vals.std(ddof=1):.3f}); {(vals < 0).sum()}/{len(vals)} negative; t({len(vals) - 1}) = {t:.2f}, p {p:.2g}",
    "for comparison, the same measure with simultaneous recordings: NeuroBOLT -0.264 (21/22), Gallego-Rudolf -0.113 (13/14)",
    f"RULE (p > 0.05 and |mean| < 0.05): {'PASS' if ok else 'FAIL'}"]) + "\n"
open(os.path.join(HERE, "results", "CONTROL_DIP_PSICONNECT" + ("_HIGHPASS_POSTHOC" if HP else "") + ".txt"), "w").write(text); print(text)
