#!/usr/bin/env python3
"""Copy the measured numbers the slides draw into one JSON file.

Every value comes from a file the analysis wrote; nothing is typed in here. If a result is
rerun, run this again and rebuild the decks.

Run from the deck folder with a Python that has numpy and pandas: python3 scripts/export_data.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

HERE = Path(__file__).resolve().parent
ANALYSIS = HERE.parents[1] / "analysis"
RESULTS = ANALYSIS / "EFP-Confounds" / "results"
GRADCPT = ANALYSIS / "EFP-gradCPT" / "results"
MODEL = ANALYSIS / "model" / "common_fingerprint.npz"
OUT = HERE.parent / "src" / "shared" / "data.json"

EXAMPLE_PERSON = "sub-013"
WHOLE_BRAIN = "global signal clean"
DECIMALS = 3


def weights():
    model = np.load(MODEL, allow_pickle=True)
    targets = [str(t) for t in model["targets"]]
    lags, step = int(model["n_lags"]), float(model["step"])
    sheet = model["weights"][targets.index(WHOLE_BRAIN)].reshape(lags, -1)
    bands = [f"{int(lo)} to {int(hi)}" for lo, hi in model["bands"]]
    return {"bands": bands, "step_s": step, "lags": lags, "sheet": np.round(sheet, 4).tolist()}


def layered():
    series = pd.read_csv(GRADCPT / "layered_series.csv")
    rows = series[(series["dataset"] == "together") & (series["subject"] == EXAMPLE_PERSON)]
    estimate = rows[f"estimated | {WHOLE_BRAIN}"].to_numpy()
    measured = rows[f"measured | {WHOLE_BRAIN}"].to_numpy()
    return {"person": EXAMPLE_PERSON, "time_s": rows["time_s"].round(1).tolist(),
            "estimate": np.round(estimate / estimate.std(), DECIMALS).tolist(),
            "measured": np.round(measured / measured.std(), DECIMALS).tolist(),
            "r": round(float(np.corrcoef(estimate, measured)[0, 1]), 2)}


def peaks():
    table = pd.read_csv(RESULTS / "hrf_by_person.csv")
    clear = table[table["clear_response"]]
    return [{"dataset": name, "people": int((table["dataset"] == name).sum()),
             "peaks": sorted(group["best_peak_s"].tolist())}
            for name, group in clear.groupby("dataset", sort=False)]


def timing():
    table = pd.read_csv(RESULTS / "all_datasets_timing.csv")
    return json.loads(table.to_json(orient="records"))


def natview_spans():
    table = pd.read_csv(RESULTS / "prepared_natview.csv")
    placed = table[table["aligned"] == True]  # noqa: E712  (column holds booleans and blanks)
    return [{"recording": row.recording, "eeg_s": float(row.eeg_real_seconds),
             "fmri_from_s": float(row.fmri_from_s), "fmri_to_s": float(row.fmri_to_s)}
            for row in placed.itertuples()]


def tracking():
    table = pd.read_csv(RESULTS / "tracking.csv")
    table.columns = ["dataset", "target", "people", "recorded", "motion", "fluid", "heart",
                     "p_recorded", "p_cleaned", "positive", "p_change"]
    return json.loads(table.to_json(orient="records"))


def main():
    payload = {"weights": weights(), "layered": layered(), "peaks": peaks(), "timing": timing(),
               "natview": natview_spans(), "tracking": tracking()}
    OUT.write_text(json.dumps(payload, separators=(",", ":")) + "\n")
    print(f"wrote {OUT.name}: {OUT.stat().st_size / 1000:.0f} kB, example person {EXAMPLE_PERSON} "
          f"r = {payload['layered']['r']}, {len(payload['natview'])} NatView recordings placed")


if __name__ == "__main__":
    main()
