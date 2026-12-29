"""Build the 'EEG to BOLD Converter: trained model' page.

Same layout as the user's hand-weighted converter page, but the weights are
the frozen reference learned on NeuroBOLT (common_fingerprint.npz): ten bands,
24 half-second delays, four fMRI regions. The page is one self-contained HTML
file; the weights and one example recording are written into it.

Run:  ../.venv/bin/python build_trained_converter.py
Writes pages/EEG to BOLD Converter (trained model).html

Status: TESTED (built and checked 2026-10-02: the page's arithmetic, run in
Node, matches the Python model on real recordings; see converter_trained_check.py).
"""

import json
import os

import numpy as np

import track
from efp_model import band_series  # noqa: F401  (documents where the clipping rule comes from)

HERE = track.HERE
TEMPLATE = os.path.join(HERE, "trained_converter_template.html")
OUT = os.path.join(HERE, "pages", "EEG to BOLD Converter (trained model).html")
EXAMPLE_PERSON, EXAMPLE_ROWS = "sub-010", 160
NAMES = {"global": ("whole_brain", "Whole-brain signal"),
         "Cingul": ("posterior_cingulate", "Posterior cingulate"),
         "Calcar": ("visual_cortex", "Visual cortex"),
         "Heschl": ("auditory_cortex", "Auditory cortex")}
ORDER = ["global", "Cingul", "Calcar", "Heschl"]


def band_label(low, high):
    return f"{low:g}-{high:g}Hz"


def log_band_power(person, bands):
    """Log power in the model's ten bands at Pz, one row per half second."""
    data = np.load(os.path.join(track.GRADCPT, f"{person}.npz"))
    power, freqs = data["power"], data["freqs"]
    columns = [power[:, (freqs >= a) & (freqs <= b)].sum(axis=1) for a, b in bands]
    with np.errstate(divide="ignore", invalid="ignore"):
        return np.log(np.column_stack(columns)), data["window_times"]


def model_json():
    model = np.load(track.MODEL)
    keys = [str(t)[:6] for t in model["targets"]]
    targets = [{"key": NAMES[k][0], "name": NAMES[k][1],
                "w": [float(f"{v:.6g}") for v in model["weights"][keys.index(k)]]} for k in ORDER]
    return {"step": float(model["step"]), "lags": int(model["n_lags"]),
            "bands": [band_label(a, b) for a, b in model["bands"]], "targets": targets}, model["bands"]


def example_text(bands):
    values, _ = log_band_power(EXAMPLE_PERSON, bands)
    rows = values[:EXAMPLE_ROWS]
    header = "\t".join(band_label(a, b) for a, b in bands)
    return header + "\n" + "\n".join("\t".join(f"{v:.3f}" for v in row) for row in rows)


def main():
    model, bands = model_json()
    with open(TEMPLATE) as handle:
        page = handle.read()
    page = page.replace("/*__MODEL__*/null", json.dumps(model, separators=(",", ":")))
    page = page.replace("__EXAMPLE__", example_text(bands).replace("\\", "\\\\").replace("`", "'"))
    with open(OUT, "w") as handle:
        handle.write(page)
    print(f"written: {OUT}  ({len(page) / 1000:.0f} kB)")


if __name__ == "__main__":
    main()
