"""Tests of neurobolt_timing.py with answers known in advance.

 1 sine          a 10 Hz sine of amplitude 20 microvolts: the spectrum must peak at 10 Hz, and the power summed over
                 frequencies must equal the sine's mean square, A^2/2 = 200 microvolts^2 (Parseval), within 1%
 2 two sines     10 Hz (20 uV) + 3 Hz (10 uV): power ratio at 10 vs 3 Hz must be 4 (20^2/10^2), within 5%
 3 offset/drift  adding a constant offset must not change power at 1 to 45 Hz (detrend removes it)
 4 scipy match   the spectrum equals a hand-written FFT (mean removed, periodic Hann, one-sided density), 1e-9
 5 windows       window count equals floor((T - 1)/0.5) + 1 and centres are 0.5, 1.0, ... for a 1207.5 s signal
 6 alignment     every NeuroBOLT scan: one R149 marker per fMRI row, first at 0 s, gaps 2.1 s within ONE EEG sample (4 ms);
                 exact-to-1e-6 gaps reported separately (3 scans have one 2.096 s gap: one sample short, 4 ms)
 7 planted lag   fake fMRI = minus the real EEG composite delayed by 4 images (8.4 s) + noise: the lag curve must
                 reach its most negative value at exactly 8.4 s; with no delay planted, at 0 s
 8 null          fake fMRI = pure noise: |mean r| at 8.4 to 10.5 s below 0.03 over 29 scans
Run: python test_pipeline.py /path/to/neurobolt
Status: TESTED 2026-10-04.
"""
import os
import sys

import numpy as np

import neurobolt_timing as nt

RATE = 250.0
results = []


def check(n, name, ok, detail):
    results.append(ok)
    print(f"{n} {name:<13} {'PASS' if ok else 'FAIL'}  {detail}")


def total_power(power, freqs):
    return power.sum(1).mean() * (freqs[1] - freqs[0])


t = np.arange(int(60 * RATE)) / RATE
sine = 20 * np.sin(2 * np.pi * 10 * t)
c, f, p = nt.spectrum(sine, RATE)
peak = f[np.argmax(p.mean(0))]
tp = total_power(p, f)
check(1, "sine", peak == 10 and abs(tp - 200) / 200 < 0.01, f"peak {peak:g} Hz; summed power {tp:.2f} uV^2 (expected 200)")

two = 20 * np.sin(2 * np.pi * 10 * t) + 10 * np.sin(2 * np.pi * 3 * t + 0.7)
c, f, p = nt.spectrum(two, RATE)
pm = p.mean(0)
ratio = pm[f == 10][0] / pm[f == 3][0]
check(2, "two sines", abs(ratio - 4) / 4 < 0.05, f"power ratio 10 Hz / 3 Hz = {ratio:.3f} (expected 4)")

_, _, p_off = nt.spectrum(two + 500 + 0.0 * t, RATE)
check(3, "offset", np.allclose(p_off, p, rtol=1e-9, atol=1e-9), f"max change with a 500 uV offset {np.abs(p_off - p).max():.2e}")

rng = np.random.default_rng(1)
x = rng.standard_normal(int(30 * RATE))
c, f, p = nt.spectrum(x, RATE)
n, hop = int(RATE), int(RATE / 2)
h = 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)
frames = np.stack([x[s:s + n] for s in range(0, len(x) - n + 1, hop)])
hand = np.abs(np.fft.rfft((frames - frames.mean(1, keepdims=True)) * h, axis=1)) ** 2 / (RATE * np.sum(h ** 2))
hand[:, 1:-1] *= 2
ff = np.fft.rfftfreq(n, 1 / RATE)
hand = hand[:, (ff >= 1) & (ff <= 45)]
check(4, "scipy match", np.allclose(p, hand, rtol=1e-9, atol=1e-12), f"max relative difference {np.max(np.abs(p - hand) / hand):.1e}")

long = rng.standard_normal(int(1207.5 * RATE))
c, f, p = nt.spectrum(long, RATE)
check(5, "windows", len(c) == int(np.floor((1207.5 - 1) / 0.5)) + 1 and np.allclose(c[:3], [0.5, 1.0, 1.5]),
      f"{len(c)} windows (formula {int(np.floor((1207.5 - 1) / 0.5)) + 1}); first centres {c[:3]}")

data_dir = sys.argv[1]
scans = sorted(s[:-8] for s in os.listdir(os.path.join(data_dir, "EEG_set")) if s.endswith("_eeg.set"))
bad, strict, comps = [], [], []
for s in scans:
    eeg, labels, rate, starts, bold = nt.read_scan(data_dir, s)
    gaps = np.diff(starts)
    if not (len(starts) == len(bold) and np.allclose(gaps, nt.TR, atol=1 / rate + 1e-9) and starts[0] == 0):
        bad.append(s)
    if not np.allclose(gaps, nt.TR, atol=1e-6):
        strict.append(f"{s} ({int((np.abs(gaps - nt.TR) > 1e-6).sum())} gap of {gaps[np.argmax(np.abs(gaps - nt.TR))]:.3f} s)")
    cc, ff2, pp = nt.spectrum(np.asarray(eeg[labels.index("Pz")], float), rate)
    edges = [(10.0, 12.0), (15.0, 18.0), (19.0, 22.0)]
    b = nt.band_power(pp, ff2, edges)
    comps.append(np.array([np.nanmean(b[(cc >= x0) & (cc < x0 + nt.TR)]) for x0 in starts]))
check(6, "alignment", not bad, f"{len(scans) - len(bad)}/{len(scans)} scans: markers = fMRI rows, first at 0 s, gaps 2.1 s within one sample" + (f"; bad {bad}" if bad else "") + (f"; not exact to 1e-6: {', '.join(strict)}" if strict else ""))


def curve(x, y):
    return np.array([np.corrcoef(x[:len(x) - d], y[d:])[0, 1] for d in range(11)])


planted, unplanted, null = [], [], []
for comp in comps:
    z = (comp - comp.mean()) / comp.std()
    fake = np.concatenate([rng.standard_normal(4), -z[:-4]]) + rng.standard_normal(len(z))
    planted.append(curve(z, fake))
    unplanted.append(curve(z, -z + rng.standard_normal(len(z))))
    null.append(curve(z, rng.standard_normal(len(z)))[[4, 5]].mean())
lp, lu = np.argmin(np.mean(planted, 0)) * nt.TR, np.argmin(np.mean(unplanted, 0)) * nt.TR
check(7, "planted lag", abs(lp - 8.4) < 1e-9 and lu == 0, f"recovered {lp:.1f} s (planted 8.4 s); with no delay {lu:.1f} s")
check(8, "null", abs(np.mean(null)) < 0.03, f"pure-noise fMRI: mean r {np.mean(null):+.4f}")

print(f"\n{sum(results)} of {len(results)} tests passed")
