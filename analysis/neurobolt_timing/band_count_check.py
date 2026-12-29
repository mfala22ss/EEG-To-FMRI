"""Post hoc: does the number of equal-area bands matter? NeuroBOLT, Pz, leave-one-person-out ridge.

For N = 3, 5, 10, 15, 20 and 45 (every frequency alone) equal-area bands: features are each band at
0..10 images before the fMRI image (0 to 21 s), so N x 11 weights; ridge with penalty 0.1 x samples;
trained on all other people, scored on the left-out person's scans (r with the measured fMRI).
Run: python band_count_check.py /path/to/neurobolt     Status: TESTED 2026-10-04. Post hoc, not part of any frozen design.
"""
import sys
import numpy as np
import neurobolt_timing as nt

data_dir = sys.argv[1]
scans = sorted(f[:-8] for f in __import__("os").listdir(data_dir + "/EEG_set") if f.endswith("_eeg.set"))
prep = []
for s in scans:
    eeg, labels, rate, starts, bold = nt.read_scan(data_dir, s)
    c, f, p = nt.spectrum(np.asarray(eeg[labels.index("Pz")], float), rate)
    dmn = nt.zs(nt.zs(bold[nt.DMN].to_numpy(float)).mean(1)); whole = nt.zs(bold[nt.WHOLE].to_numpy(float))
    prep.append((s.split("-")[0], c, f, p, starts, {"whole brain": whole, "DMN minus whole": nt.zs(nt.remove(dmn, whole))}))
mean_log = np.mean([np.log(p).mean(0) for _, _, _, p, _, _ in prep], axis=0)
L = 11
for n in (3, 5, 10, 15, 20, 45):
    nt.N_BANDS = n
    edges = nt.equal_area_edges(mean_log, prep[0][2]) if n < 45 else [(float(x), float(x)) for x in prep[0][2]]
    rows = []
    for subj, c, f, p, starts, ys in prep:
        b = nt.band_power(p, f, edges)
        img = np.nan_to_num(np.array([np.nanmean(b[(c >= s) & (c < s + nt.TR)], 0) for s in starts]))
        X = np.hstack([np.vstack([np.zeros((d, img.shape[1])), img[:len(img) - d]]) for d in range(L)])[L - 1:]
        rows.append((subj, X, {k: v[L - 1:] for k, v in ys.items()}))
    out = []
    for target in ("whole brain", "DMN minus whole"):
        rs = []
        for subj in sorted({r[0] for r in rows}):
            tr = [r for r in rows if r[0] != subj]; te = [r for r in rows if r[0] == subj]
            X = np.vstack([r[1] for r in tr]); y = np.concatenate([r[2][target] for r in tr])
            mu, sd = X.mean(0), X.std(0) + 1e-12; Xs = (X - mu) / sd
            w = np.linalg.solve(Xs.T @ Xs + 0.1 * len(y) * np.eye(Xs.shape[1]), Xs.T @ (y - y.mean()))
            rs.append(np.mean([np.corrcoef(((r[1] - mu) / sd) @ w, r[2][target])[0, 1] for r in te]))
        out.append(f"{target} r {np.mean(rs):.3f} ({sum(x > 0 for x in rs)}/{len(rs)} people > 0)")
    print(f"{n:>2} bands, {n * L:>3} weights: " + ";  ".join(out) + ("   edges " + ", ".join(f"{a:g}-{b:g}" for a, b in edges) if n <= 5 else ""), flush=True)
