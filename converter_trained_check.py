"""Check the trained-model page against the Python model, and write inputs for it.

1. Writes each person's ten-band table in the page's layout:
   results/person/<person>_ten_bands.tsv (log band power at Pz, one row per 0.5 s).
2. Runs the page's own arithmetic (the block between CORE-START and CORE-END in
   the built HTML) in Node on those tables.
3. Compares it with the project's exact pipeline (track.gradcpt_estimate) at the
   fMRI image times, and scores both against the measured fMRI.

The page standardises each band once over the whole recording; the pipeline
standardises each of the 240 inputs over the images used. This check measures
how much that difference matters.

Run:  ../.venv/bin/python converter_trained_check.py
Status: TESTED (run 2026-10-02).
"""

import glob
import json
import os
import subprocess
import tempfile

import numpy as np

import build_trained_converter as build
import track
from efp_model import column_correlation, window_index

PERSON_DIR = os.path.join(track.HERE, "results", "person")
NODE = "/opt/homebrew/bin/node"
HARNESS = """
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const core = html.split('/*CORE-START*/')[1].split('/*CORE-END*/')[0];
const run = new Function(core + '; return {parse, prepare, estimate, MODEL};')();
const out = {};
for (const file of process.argv.slice(3)) {
  const p = run.parse(fs.readFileSync(file, 'utf8'));
  const prep = run.prepare(p.rows, p.missing, 'log');
  out[file] = run.MODEL.targets.map(T => Array.from(run.estimate(prep.Z, prep.gap, T.w), v => Number.isFinite(v) ? v : null));
}
process.stdout.write(JSON.stringify({keys: run.MODEL.targets.map(T => T.key), out}));
"""


def write_tables(bands):
    os.makedirs(PERSON_DIR, exist_ok=True)
    header = "\t".join(build.band_label(a, b) for a, b in bands)
    paths = {}
    for path in sorted(glob.glob(os.path.join(track.GRADCPT, "sub-*.npz"))):
        person = os.path.basename(path)[:-4]
        values, _ = build.log_band_power(person, bands)
        out = os.path.join(PERSON_DIR, f"{person}_ten_bands.tsv")
        with open(out, "w") as handle:
            handle.write(header + "\n" + "\n".join("\t".join(f"{v:.4f}" for v in row) for row in values) + "\n")
        paths[person] = out
    return paths


def run_page(paths):
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as handle:
        handle.write(HARNESS)
    result = subprocess.run([NODE, handle.name, build.OUT] + list(paths.values()),
                            capture_output=True, text=True, check=True)
    os.unlink(handle.name)
    return json.loads(result.stdout)


def main():
    build.main()
    model = np.load(track.MODEL)
    paths = write_tables(model["bands"])
    page = run_page(paths)
    keys = [build.NAMES[str(t)[:6]][0] for t in model["targets"]]       # model order
    column = [page["keys"].index(k) for k in keys]
    agree, page_scores, exact_scores, worst = [], [], [], 0.0
    for person, path in paths.items():
        loaded = track.gradcpt_estimate(os.path.join(track.GRADCPT, f"{person}.npz"), model)
        if loaded is None:
            continue
        exact, measured, keep = loaded
        data = np.load(os.path.join(track.GRADCPT, f"{person}.npz"))
        rows = window_index(data["window_times"], data["trigger_times"] + track.GRADCPT_TR / 2, 0.0)[keep]
        from_page = np.array([[np.nan if v is None else v for v in series] for series in page["out"][path]])
        estimate = from_page[column][:, rows].T
        if not np.isfinite(estimate).all():
            print(f"  {person}: page left {int((~np.isfinite(estimate)).any(axis=1).sum())} of these images blank")
            ok = np.isfinite(estimate).all(axis=1)
            estimate, exact, measured = estimate[ok], exact[ok], measured[ok]
        agree.append(column_correlation(estimate, exact))
        worst = max(worst, float(np.abs(estimate - exact).max()))
        page_scores.append(column_correlation(estimate, measured))
        exact_scores.append(column_correlation(exact, measured))
    agree, page_scores, exact_scores = map(np.array, (agree, page_scores, exact_scores))
    names = [build.NAMES[str(t)[:6]][1] for t in model["targets"]]
    print(f"\n{len(agree)} people. Page arithmetic (Node) against the exact pipeline (Python):")
    for k, name in enumerate(names):
        print(f"  {name:20s} page vs pipeline r = {agree[:, k].mean():.4f} (lowest person {agree[:, k].min():.4f});  "
              f"score against fMRI: page {page_scores[:, k].mean():+.3f}, pipeline {exact_scores[:, k].mean():+.3f}")
    print(f"  largest difference in any single estimate: {worst:.4f} (estimates have a spread of about 0.2 to 0.4)")
    print(f"  ten-band tables written to {PERSON_DIR}/<person>_ten_bands.tsv")


if __name__ == "__main__":
    main()
