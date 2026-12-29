"""Verification of the brain-wide finding: alpha/beta power at Pz up -> whole-brain BOLD lower about 8 to 10 s later.

Checks fixed BEFORE running (4 October 2026); the report states each as PASS or FAIL against these rules:
  primary measure  composite = mean of the 10-12, 15-18 and 19-22 Hz bands (z) at Pz, per fMRI image;
                   r(composite at image j, whole-brain BOLD at image j + d), d = 0..10 images (0 to 21 s);
                   summary = mean r over d = 4 and 5 (8.4 and 10.5 s); one value per PERSON (scans averaged)
  1 reproduce      the 10-12 Hz whole-brain table equals results/lag_response.csv            rule: max difference < 0.001
  2 people         summary < 0 in most of the 22 people                                     rule: sign test p < 0.01
  3 chance, timing EEG phase-randomised within each scan (same spectrum, timing scrambled),
                   1000 surrogates; group summary compared with the surrogate distribution  rule: p < 0.01
  4 chance, people each person's EEG paired with every other person's fMRI (cut to equal length)
                                                                                           rule: real summary more negative than
                                                                                           all-pairs mean, p < 0.01 (permutation)
  5 drop start     first 20 s (10 images) removed                                           rule: summary still < 0, sign test p < 0.01
  6 slow drift     band series and BOLD high-passed above 0.01 Hz                           rule: same
  7 split half     people split by ID (odd/even); both halves                               rule: summary < 0 in both
  8 electrode      P3, P4, POz instead of Pz (same Pz-derived band edges)                                                rule: summary < 0 at all three
  9 trough         lag of the most negative mean r                                          rule: between 6.3 and 12.6 s
Writes results/VERIFY_BRAINWIDE_DIP.txt, results/verify_brainwide_dip.csv, results/verify_brainwide_dip.png
Run: python verify_brainwide_dip.py /path/to/neurobolt
Status: TESTED 2026-10-04 (see the report for the outcome).
"""
import hashlib
import json
import os
import platform
import sys
from datetime import datetime

import numpy as np
import pandas as pd
import scipy
from scipy import signal, stats

import neurobolt_timing as nt

LAGS = np.arange(11)
TROUGH = [4, 5]                                   # 8.4 and 10.5 s
COMPOSITE = [(10.0, 12.0), (15.0, 18.0), (19.0, 22.0)]
SEED, N_SURR = 20261004, 1000
HERE = os.path.dirname(os.path.abspath(__file__))


def lag_curve(x, y):
    return np.array([np.corrcoef(x[:len(x) - d], y[d:])[0, 1] for d in LAGS])


def phase_randomise(x, rng):
    f = np.fft.rfft(x - x.mean())
    ph = rng.uniform(0, 2 * np.pi, len(f)); ph[0] = 0
    if len(x) % 2 == 0:
        ph[-1] = 0
    return np.fft.irfft(np.abs(f) * np.exp(1j * ph), n=len(x))


def highpass(x, cutoff=0.01):
    sos = signal.butter(2, cutoff, "highpass", fs=1 / nt.TR, output="sos")
    return signal.sosfiltfilt(sos, x)


def sign_p(values):
    neg = int((np.asarray(values) < 0).sum())
    return neg, stats.binomtest(neg, len(values), 0.5, alternative="greater").pvalue


def load(data_dir, electrode="Pz", edges=None):
    """Band edges are fixed from Pz (as in the main analysis) and reused for any other electrode."""
    scans = sorted(f[:-8] for f in os.listdir(os.path.join(data_dir, "EEG_set")) if f.endswith("_eeg.set"))
    out, mean_logs, spectra = [], [], []
    for s in scans:
        eeg, labels, rate, starts, bold = nt.read_scan(data_dir, s)
        c, f, p = nt.spectrum(np.asarray(eeg[labels.index(electrode)], float), rate)
        spectra.append((s, c, f, p, starts, nt.zs(bold[nt.WHOLE].to_numpy(float))))
        mean_logs.append(np.log(p).mean(0))
    if edges is None:
        edges = nt.equal_area_edges(np.mean(mean_logs, 0), spectra[0][2])
    for s, c, f, p, starts, whole in spectra:
        b = nt.band_power(p, f, edges)
        img = np.array([np.nanmean(b[(c >= x) & (c < x + nt.TR)], 0) for x in starts])
        comp = np.nanmean(img[:, [edges.index(e) for e in COMPOSITE]], 1)
        out.append({"scan": s, "person": s.split("-")[0], "comp": comp, "alpha": img[:, edges.index((10.0, 12.0))], "whole": whole})
    return out, edges


def per_person(scans, key="comp", trim=0, hp=False):
    curves = {}
    for d in scans:
        x, y = d[key][trim:], d["whole"][trim:]
        if hp:
            x, y = highpass(x), highpass(y)
        curves.setdefault(d["person"], []).append(lag_curve(x, y))
    people = sorted(curves)
    c = np.array([np.mean(curves[p], 0) for p in people])
    return people, c, c[:, TROUGH].mean(1)


def main(data_dir):
    rng = np.random.default_rng(SEED)
    os.makedirs(os.path.join(HERE, "results"), exist_ok=True)
    scans, edges = load(data_dir)
    lines, rows = [], []
    verdicts = []

    def verdict(n, name, ok, text):
        verdicts.append((n, name, ok))
        lines.append(f"{n} {name:<14} {'PASS' if ok else 'FAIL'}  {text}")
        rows.append({"check": n, "name": name, "pass": ok, "detail": text})

    # 1 reproduce
    ref = pd.read_csv(os.path.join(HERE, "results", "lag_response.csv"))
    ref = ref[(ref.target == "whole brain") & (ref.band_Hz == "10-12")].sort_values("delay_s").r_mean.to_numpy()
    mine = np.mean([lag_curve(d["alpha"], d["whole"]) for d in scans], 0)
    diff = float(np.abs(np.round(mine, 3) - ref).max())
    verdict(1, "reproduce", diff < 0.001, f"10-12 Hz whole-brain curve vs lag_response.csv: max difference {diff:.4f}")

    # primary
    people, curves, summ = per_person(scans)
    mean_curve = curves.mean(0)
    neg, p = sign_p(summ)
    t, pt = stats.ttest_1samp(summ, 0)
    verdict(2, "people", p < 0.01, f"composite r at 8.4-10.5 s: mean {summ.mean():+.3f}, {neg}/{len(summ)} people negative, "
            f"sign test p {p:.2g}; t({len(summ) - 1}) = {t:.2f}, p {pt:.2g}")

    # 3 phase randomisation
    real = summ.mean()
    null = np.empty(N_SURR)
    for i in range(N_SURR):
        sc = [dict(d, comp=phase_randomise(d["comp"], rng)) for d in scans]
        null[i] = per_person(sc)[2].mean()
    p3 = (np.sum(null <= real) + 1) / (N_SURR + 1)
    verdict(3, "chance-timing", p3 < 0.01, f"real {real:+.3f}; phase-randomised EEG: mean {null.mean():+.3f}, 1st percentile {np.percentile(null, 1):+.3f}; p {p3:.3g}")

    # 4 wrong-person pairing
    pair_vals = []
    for a in scans:
        for b in scans:
            if a["person"] != b["person"]:
                n = min(len(a["comp"]), len(b["whole"]))
                pair_vals.append(lag_curve(a["comp"][:n], b["whole"][:n])[TROUGH].mean())
    pair_vals = np.array(pair_vals)
    perm = np.array([rng.choice(pair_vals, len(summ)).mean() for _ in range(N_SURR)])
    p4 = (np.sum(perm <= real) + 1) / (N_SURR + 1)
    verdict(4, "chance-people", p4 < 0.01, f"real {real:+.3f}; other people's fMRI: mean {pair_vals.mean():+.3f} over {len(pair_vals)} pairs; p {p4:.3g}")

    # 5 drop first 20 s
    s5 = per_person(scans, trim=10)[2]; n5, p5 = sign_p(s5)
    verdict(5, "drop-start", s5.mean() < 0 and p5 < 0.01, f"mean {s5.mean():+.3f}, {n5}/{len(s5)} negative, p {p5:.2g}")

    # 6 high-pass
    s6 = per_person(scans, hp=True)[2]; n6, p6 = sign_p(s6)
    verdict(6, "slow-drift", s6.mean() < 0 and p6 < 0.01, f"mean {s6.mean():+.3f}, {n6}/{len(s6)} negative, p {p6:.2g}")

    # 7 split half
    odd = np.array([int(p[3:]) % 2 == 1 for p in people])
    verdict(7, "split-half", summ[odd].mean() < 0 and summ[~odd].mean() < 0,
            f"odd IDs {summ[odd].mean():+.3f} (n {odd.sum()}), even IDs {summ[~odd].mean():+.3f} (n {(~odd).sum()})")

    # 8 electrodes
    res8 = {}
    for el in ["P3", "P4", "POz"]:
        sc, _ = load(data_dir, el, edges)
        res8[el] = per_person(sc)[2]
    verdict(8, "electrode", all(v.mean() < 0 for v in res8.values()),
            "; ".join(f"{el} {v.mean():+.3f} ({(v < 0).sum()}/{len(v)} neg)" for el, v in res8.items()))

    # 9 trough location
    tr = int(np.argmin(mean_curve))
    verdict(9, "trough", 3 <= tr <= 6, f"most negative mean r at {tr * nt.TR:.1f} s ({mean_curve[tr]:+.3f})")

    # record
    passed = sum(ok for _, _, ok in verdicts)
    fp = {}
    for d in scans[:3]:
        for ext in ("EEG_set/{s}_eeg.set", "fMRI_difumo64/{s}_difumo64_roi.pkl"):
            path = os.path.join(data_dir, ext.format(s=d["scan"]))
            fp[os.path.basename(path)] = hashlib.md5(open(path, "rb").read()).hexdigest()
    head = [
        "VERIFICATION: alpha/beta at Pz up -> whole-brain BOLD lower 8 to 10 s later (NeuroBOLT)",
        f"run {datetime.now().isoformat(timespec='seconds')}  python {platform.python_version()}  numpy {np.__version__}  scipy {scipy.__version__}  pandas {pd.__version__}",
        f"data {data_dir}: {len(scans)} scans, {len(people)} people; bands {', '.join(f'{a:g}-{b:g}' for a, b in edges)}",
        f"composite = mean of 10-12, 15-18, 19-22 Hz; seed {SEED}; {N_SURR} surrogates",
        "file fingerprints (md5): " + json.dumps(fp),
        "",
        "mean composite curve over people (r, by seconds after the EEG):",
        "  " + "  ".join(f"{d * nt.TR:.1f}s {v:+.3f}" for d, v in zip(LAGS, mean_curve)),
        "",
        f"RESULT: {passed} of {len(verdicts)} checks passed", "",
    ]
    text = "\n".join(head + lines) + "\n"
    open(os.path.join(HERE, "results", "VERIFY_BRAINWIDE_DIP.txt"), "w").write(text)
    pd.DataFrame(rows).to_csv(os.path.join(HERE, "results", "verify_brainwide_dip.csv"), index=False)
    pd.DataFrame(curves, index=people, columns=[f"{d * nt.TR:.1f}s" for d in LAGS]).round(4).to_csv(
        os.path.join(HERE, "results", "verify_brainwide_dip_per_person.csv"))
    import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
    fig, ax = plt.subplots(1, 2, figsize=(12, 4))
    sec = LAGS * nt.TR
    for c in curves:
        ax[0].plot(sec, c, color="0.75", lw=0.8)
    ax[0].plot(sec, mean_curve, color="#c0392b", lw=2.5, label="mean of 22 people")
    ax[0].axhline(0, color="k", lw=0.6); ax[0].set_xlabel("seconds after the EEG"); ax[0].set_ylabel("r, alpha/beta vs whole-brain BOLD"); ax[0].legend()
    ax[1].hist(null, 40, color="0.7", label="EEG timing scrambled"); ax[1].hist(perm, 40, color="#7fb3d5", alpha=0.7, label="other people's fMRI")
    ax[1].axvline(real, color="#c0392b", lw=2.5, label="real"); ax[1].set_xlabel("group mean r at 8.4-10.5 s"); ax[1].legend()
    fig.tight_layout(); fig.savefig(os.path.join(HERE, "results", "verify_brainwide_dip.png"), dpi=140)
    print(text)


if __name__ == "__main__":
    main(sys.argv[1])
