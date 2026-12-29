"""Out-of-sample confirmation: the SAME measure as verify_brainwide_dip.py, unchanged, on Gallego-Rudolf (14 people).

Composite = mean of the 10-12, 15-18 and 19-22 Hz bands at Pz (NeuroBOLT-derived edges), per fMRI image (TR 2.0 s);
r with the whole-brain BOLD (global signal clean) 0..10 images later; summary = mean r at 8 and 10 s (images 4 and 5).
Input: the prepared files /path/to/datasets/gallego-rudolf/derived/sub-*.npz (gallego_prepare.py + gallego_fmri.py,
float32-corrected run of 4 October 2026). Rule fixed before running: summary < 0, sign test p < 0.01.
Run: python confirm_dip_gallego.py      Writes results/CONFIRM_DIP_GALLEGO.txt
Status: TESTED 2026-10-04.
"""
import glob, json, os
import numpy as np
from scipy import stats
import neurobolt_timing as nt

TR, LAGS = 2.0, np.arange(11)
edges = [tuple(e) for e in json.load(open("results/band_edges.json"))]
COMP = [(10.0, 12.0), (15.0, 18.0), (19.0, 22.0)]
rows, curves = [], []
for path in sorted(glob.glob("/path/to/datasets/gallego-rudolf/derived/sub-*.npz")):
    d = np.load(path)
    if "bold" not in d.files:
        continue
    names = [str(c) for c in d["channels"]]
    b = nt.band_power(d["power"][names.index("Pz")].astype(float), d["freqs"], edges)
    wt, st = d["window_times"], d["trigger_times"]
    img = np.array([np.nanmean(b[(wt >= s) & (wt < s + TR)], 0) for s in st])
    comp = np.nanmean(img[:, [edges.index(e) for e in COMP]], 1)
    reg = [str(r) for r in d["regions"]]
    whole = nt.zs(d["bold"][:, reg.index("global signal clean")].astype(float))
    ok = np.isfinite(comp)
    c = np.array([np.corrcoef(comp[:len(comp) - k][ok[:len(comp) - k]], whole[k:][ok[:len(comp) - k]])[0, 1] for k in LAGS])
    curves.append(c); rows.append((os.path.basename(path)[:7], c[[4, 5]].mean()))
curves = np.array(curves); summ = np.array([r[1] for r in rows])
neg = int((summ < 0).sum()); p = stats.binomtest(neg, len(summ), 0.5, alternative="greater").pvalue
t, pt = stats.ttest_1samp(summ, 0)
m = curves.mean(0)
text = "\n".join([
    "CONFIRMATION ON GALLEGO-RUDOLF (untouched by the band choice): alpha/beta at Pz -> whole-brain BOLD later",
    f"{len(summ)} people; TR 2.0 s; NeuroBOLT band edges; composite 10-12, 15-18, 19-22 Hz",
    "mean curve: " + "  ".join(f"{k * TR:.0f}s {v:+.3f}" for k, v in zip(LAGS, m)),
    f"summary (8 and 10 s): mean {summ.mean():+.3f}, {neg}/{len(summ)} negative, sign test p {p:.2g}; t({len(summ) - 1}) = {t:.2f}, p {pt:.2g}",
    f"trough at {np.argmin(m) * TR:.0f} s ({m.min():+.3f})",
    f"RULE (summary < 0, sign test p < 0.01): {'PASS' if summ.mean() < 0 and p < 0.01 else 'FAIL'}",
    "per person: " + ", ".join(f"{s} {v:+.3f}" for s, v in rows)]) + "\n"
open("results/CONFIRM_DIP_GALLEGO.txt", "w").write(text); print(text)
