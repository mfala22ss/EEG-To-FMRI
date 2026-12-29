"""Feed one person's EEG to an outside tool that only takes 60 rows of five bands.

The tool reads five columns (delta theta alpha beta gamma), 60 rows, and treats
each row as half a second: 30 s per load. A whole recording is therefore cut
into consecutive 30 s pieces, and the tool's outputs are joined back together.

  make    write the pieces, in the tool's own layout (tab separated, no time column)
  stitch  join the tool's outputs into one prediction file for score_prediction.py

Each piece starts with no history, so the tool's output at the start of a piece
is a warm-up, not a prediction. Stitching marks the first WARM_UP_S seconds of
every piece as not to be scored (column 'use' = 0). The value was fixed before
any stitched prediction was scored.

Run:  ../.venv/bin/python tool_chunks.py make sub-011
      ../.venv/bin/python tool_chunks.py stitch sub-011
      ../.venv/bin/python score_prediction.py sub-011 results/person/sub-011_tool_prediction.csv

Tool outputs go in results/person/<person>_chunks/ as out_01.csv, out_02.csv, ...
each with the tool's own two columns (time_s, bold_percent).

Status: 'make' TESTED on sub-011 (2026-10-02). 'stitch' tried on made-up outputs only.
"""

import glob
import os
import sys

import numpy as np
import pandas as pd

import track

PERSON_DIR = os.path.join(track.HERE, "results", "person")
ROWS, STEP_S = 60, 0.5
PIECE_S = ROWS * STEP_S
WARM_UP_S = 12.0                 # the project's own model needs 12 s of history
BANDS = ["delta", "theta", "alpha", "beta", "gamma"]


def make(person):
    eeg = pd.read_csv(os.path.join(PERSON_DIR, f"{person}_eeg_input.csv"))
    folder = os.path.join(PERSON_DIR, f"{person}_chunks")
    os.makedirs(folder, exist_ok=True)
    values = eeg[BANDS].fillna(0.0)
    pieces = len(values) // ROWS
    for k in range(pieces):
        values.iloc[k * ROWS:(k + 1) * ROWS].to_csv(
            os.path.join(folder, f"in_{k + 1:02d}.tsv"), sep="\t", index=False, float_format="%.2f")
    values.to_csv(os.path.join(folder, "in_all.tsv"), sep="\t", index=False, float_format="%.2f")
    print(f"{person}: {pieces} pieces of {ROWS} rows written to {folder}")
    print(f"  in_01.tsv covers 0 to {PIECE_S:.0f} s, in_02.tsv {PIECE_S:.0f} to {2 * PIECE_S:.0f} s, "
          f"and so on to {pieces * PIECE_S:.0f} s. The last {len(values) - pieces * ROWS} rows "
          f"are not used.")
    print(f"  in_all.tsv holds all {len(values)} rows, in case the tool accepts more than {ROWS}.")


def stitch(person):
    folder = os.path.join(PERSON_DIR, f"{person}_chunks")
    parts = []
    for path in sorted(glob.glob(os.path.join(folder, "out_*.csv"))):
        k = int(os.path.basename(path)[4:6]) - 1
        piece = pd.read_csv(path).select_dtypes("number").iloc[:, :2]
        piece.columns = ["time_s", "bold_percent"]
        piece["use"] = (piece["time_s"] >= WARM_UP_S).astype(int)
        piece = piece[piece["time_s"] > 0] if k else piece        # pieces share their end points
        piece["time_s"] = piece["time_s"] + k * PIECE_S
        parts.append(piece)
        print(f"  {os.path.basename(path)}: {len(piece)} rows, placed at {k * PIECE_S:.0f} s")
    if not parts:
        sys.exit(f"no out_*.csv files found in {folder}")
    joined = pd.concat(parts).sort_values("time_s")
    out = os.path.join(PERSON_DIR, f"{person}_tool_prediction.csv")
    joined.to_csv(out, index=False)
    print(f"{person}: {len(parts)} pieces joined, {int(joined['use'].sum())} of {len(joined)} "
          f"rows to be scored (first {WARM_UP_S:.0f} s of each piece left out)\n  {out}")


if __name__ == "__main__":
    mode, person = sys.argv[1], sys.argv[2]
    {"make": make, "stitch": stitch}[mode](person)
