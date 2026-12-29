"""What the Fourier transform does to one second of real EEG (NeuroBOLT sub01-scan01, Pz, 100 to 101 s).

Shows: the 250 voltages; the power at 1..45 Hz; three of the separated waves (2, 10, 20 Hz) with their real
amplitude and phase; and that adding ALL the separated waves back together rebuilds the original second exactly.
No Hann taper here, so the rebuild is exact; the analysis itself tapers each window (see neurobolt_timing.py).
Run: python fourier_one_second.py /path/to/neurobolt     Writes results/fourier_one_second.png
Status: TESTED 2026-10-04.
"""
import sys
import matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import neurobolt_timing as nt

eeg, labels, rate, _, _ = nt.read_scan(sys.argv[1], "sub01-scan01")
x = np.asarray(eeg[labels.index("Pz"), 25000:25250], float)            # 250 voltages = 1 s
t = np.arange(250) / rate
X = np.fft.rfft(x)                                                       # 126 complex numbers: 0, 1, ..., 125 Hz
amp = np.abs(X) / 125; amp[0] /= 2; amp[125] /= 2   # 0 Hz and 125 Hz occur once, not twice                                      # amplitude of each wave in microvolts
phase = np.angle(X)
wave = lambda f: amp[f] * np.cos(2 * np.pi * f * t + phase[f])
rebuilt = sum(wave(f) for f in range(126))
print("first 8 voltages:", np.round(x[:8], 2))
print("largest waves (Hz: microvolts):", ", ".join(f"{f}: {amp[f]:.1f}" for f in np.argsort(amp[1:46])[::-1][:6] + 1))
print("rebuild error, largest:", float(np.abs(rebuilt - x).max()))
power = amp[1:46] ** 2
print("share of 1-45 Hz power in 8-12 Hz: %.0f%%" % (100 * power[7:12].sum() / power.sum()))

fig, ax = plt.subplots(4, 1, figsize=(12, 11), gridspec_kw={"height_ratios": [1, 1.1, 1.4, 1]})
ax[0].plot(t, x, color="0.15"); ax[0].set_title("1  One second of voltage at Pz: 250 numbers (microvolts)"); ax[0].set_xlabel("seconds")
ax[1].bar(range(1, 46), power, color=["#ffb000" if 8 <= f <= 12 else "#1f9cf0" for f in range(1, 46)])
ax[1].set_title("2  After the Fourier transform: how strong each whole-hertz wave is, 1 to 45 Hz (amplitude squared)"); ax[1].set_xlabel("Hz")
for k, f in enumerate([2, 10, 20]):
    ax[2].plot(t, wave(f) - 60 * k, label=f"{f} Hz wave, amplitude {amp[f]:.1f} microvolts")
ax[2].set_title("3  Three of the separated waves (offset for clarity): each is a pure rhythm at one frequency"); ax[2].legend(loc="upper right", fontsize=8); ax[2].set_yticks([])
ax[3].plot(t, x, color="0.15", lw=3, label="original"); ax[3].plot(t, rebuilt, color="#ffb000", lw=1, label="all separated waves added back")
ax[3].set_title("4  Adding every separated wave back rebuilds the original exactly"); ax[3].legend(loc="upper right", fontsize=8); ax[3].set_xlabel("seconds")
fig.tight_layout(); fig.savefig("results/fourier_one_second.png", dpi=140)
