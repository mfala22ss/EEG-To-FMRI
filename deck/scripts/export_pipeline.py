#!/usr/bin/env python3
"""Real data for presentation 3 (from EEG to band power), written to src/shared/pipeline.json.

Needs the downloaded datasets for the first run; the values it reads are then cached in
analysis/model/pipeline_cache.json so the deck can be rebuilt without the data.

  gradCPT sub-013, eyes closed: file facts, 3 s of raw voltage at Pz, the spectrum of one
  1 s piece (same settings as the analysis), the scanner markers, and the ten band series.
  NeuroBOLT: the mean log spectrum at Pz over all 29 scans, and the ten band edges cut from it.

Run from the deck folder with a Python that has numpy, scipy and pandas:
  python3 scripts/export_pipeline.py
"""
import glob
import json
import os
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import signal
from scipy.io import loadmat

HERE = Path(__file__).resolve().parent
ANALYSIS = HERE.parents[1] / "analysis"
CACHE = ANALYSIS / "model" / "pipeline_cache.json"
OUT = HERE.parent / "src" / "shared" / "pipeline.json"

GRADCPT_SET = "/path/to/datasets/gradcpt/ds006040/derivatives/sub-013/eeg/sub-013_task-ECON_run-1_desc-anc0qrsrm_eeg.set"
TEN_BANDS = ANALYSIS / "EFP-Confounds" / "results" / "person" / "sub-013_ten_bands.tsv"
NEUROBOLT = "/path/to/datasets/neurobolt/derived"
SHOW_FROM_S, SHOW_S = 100.0, 3.0           # stretch of raw voltage drawn on the slides
DISPLAY_HZ = 1000                          # raw voltage thinned for drawing only
PIECE_CENTRE_S = 101.5                     # the 1 s piece whose spectrum is shown
F_LO, F_HI = 1.0, 45.0


def gradcpt_facts():
    header = loadmat(GRADCPT_SET, squeeze_me=True, struct_as_record=False)
    rate, n_ch, n = float(header["srate"]), int(header["nbchan"]), int(header["pnts"])
    labels = [str(c.labels) for c in np.atleast_1d(header["chanlocs"])]
    fdt = os.path.join(os.path.dirname(GRADCPT_SET), str(header["datfile"]))
    data = np.memmap(fdt, dtype="<f4", mode="r").reshape(n, n_ch)
    pz = np.asarray(data[:, labels.index("Pz")], dtype=np.float64)
    marks = np.array([float(e.latency) - 1 for e in np.atleast_1d(header["event"]) if str(e.type) == "TR"]) / rate
    a, b = int(SHOW_FROM_S * rate), int((SHOW_FROM_S + SHOW_S) * rate)
    shown = pz[a:b][:: int(rate // DISPLAY_HZ)]
    start = int((PIECE_CENTRE_S - 0.5) * rate)
    piece = pz[start:start + int(rate)]
    freqs, power = signal.periodogram(piece, fs=rate, window="hann", detrend="constant", scaling="density")
    keep = (freqs >= F_LO) & (freqs <= F_HI)
    return {
        "channels": n_ch, "rate_hz": rate, "seconds": round(n / rate, 1), "samples_per_channel": n,
        "labels_sample": labels[:12], "pz_row": labels.index("Pz") + 1,
        "markers": len(marks), "marker_spacing_s": round(float(np.median(np.diff(marks))), 3),
        "first_marker_s": round(float(marks[0]), 2),
        "raw_from_s": SHOW_FROM_S, "raw_hz": DISPLAY_HZ, "raw_uv": np.round(shown - shown.mean(), 2).tolist(),
        "piece_centre_s": PIECE_CENTRE_S, "piece_freqs": freqs[keep].round(1).tolist(),
        "piece_power": np.round(power[keep], 4).tolist(),
    }


def ten_band_series():
    table = pd.read_csv(TEN_BANDS, sep="\t")
    z = (table - table.mean()) / table.std(ddof=0)
    return {"bands": list(table.columns), "rows": len(table), "z": np.round(z.to_numpy(), 2).tolist()}


def neurobolt_spectrum():
    spectra = []
    for path in sorted(glob.glob(os.path.join(NEUROBOLT, "sub*-scan*.npz"))):
        data = np.load(path)
        pz = list(data["channels"]).index("Pz")
        spectra.append(np.log(data["power"][pz]).mean(axis=0))
        freqs = data["freqs"]
    with open(os.path.join(NEUROBOLT, "bands.json")) as handle:
        edges = json.load(handle)
    return {"scans": len(spectra), "freqs": np.round(freqs, 1).tolist(),
            "mean_log": np.round(np.mean(spectra, axis=0), 3).tolist(), "edges": edges}


def main():
    try:
        payload = {"gradcpt": gradcpt_facts(), "ten": ten_band_series(), "neurobolt": neurobolt_spectrum()}
        CACHE.write_text(json.dumps(payload, separators=(",", ":")))
        print("read from the datasets; cache refreshed")
    except (FileNotFoundError, OSError) as error:
        payload = json.loads(CACHE.read_text())
        print(f"datasets not found ({error}); using {CACHE.name}")
    OUT.write_text(json.dumps(payload, separators=(",", ":")) + "\n")
    g = payload["gradcpt"]
    print(f"wrote {OUT.name}: {g['channels']} channels at {g['rate_hz']:.0f} Hz, {g['seconds']} s, "
          f"{g['markers']} markers {g['marker_spacing_s']} s apart; ten-band rows {payload['ten']['rows']}; "
          f"NeuroBOLT scans {payload['neurobolt']['scans']}")


if __name__ == "__main__":
    main()
