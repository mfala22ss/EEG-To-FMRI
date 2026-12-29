"""Turn the tracking scores into plain sentences, a table and a figure.

Used by track.py. Nothing here computes a score from data; it summarises
across people and writes the result in words.

Status: UNTESTED on real results (written 2026-10-02). Tried on made-up numbers.
"""

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402
from scipy.stats import wilcoxon  # noqa: E402

NAMES = {"global": "Whole-brain signal",
         "Cingul": "Posterior cingulate (default mode hub)",
         "Calcar": "Visual cortex (calcarine)",
         "Heschl": "Auditory cortex (Heschl's gyrus)"}
PRIMARY = "global"
STRENGTH = ((0.05, "no real link"), (0.10, "a very weak link"), (0.20, "a weak link"),
            (0.35, "a modest link"), (0.50, "a moderate link"))
CHANCE_P = 0.05
SURVIVES, PARTLY = 0.75, 0.40
STEP_COLOURS = ["#9aa5b1", "#5b8db8", "#2f6690", "#16324f"]

HOW_TO_READ = """HOW TO READ THIS
  r is how closely the EEG estimate and the measured fMRI rise and fall together:
  0 means not at all, 1 means perfectly. "Share explained" is r squared: the part
  of the fMRI's ups and downs that the EEG estimate accounts for.
  "Chance check" slides the fMRI out of step by a minute or more, 1000 times. p is
  the share of those slides that scored as well as the real data. Below 0.05 means
  the link is unlikely to be chance.
  Each cleaning step removes one non-brain signal from BOTH the EEG estimate and
  the fMRI, then scores again. If the link was only shared head motion, fluid
  pulsing or heartbeat, it drops to zero.
"""

LIMITS = """LIMITS, READ BEFORE QUOTING ANY NUMBER
  1. White matter and fluid signals also carry part of the whole-brain signal.
     Removing them lowers the whole-brain score even if the link is real brain
     activity. A drop there is expected and is not proof of artefact.
  2. NeuroBOLT ships with head motion already removed and gives no motion values
     and no white matter signal. Its cleaning here is fluid (ventricles) and
     heartbeat only.
  3. Heartbeat timing comes from the ECG recorded inside the scanner. Recordings
     where it could not be measured reliably are left out and named above.
  4. Breathing was not recorded in these files, so it is not removed.
  5. This is one electrode (Pz) and one fixed model. It says how well that model
     tracks fMRI, not how well EEG could track fMRI in general.
"""


def display(target):
    return NAMES.get(target[:6], target)


def strength(r):
    for limit, words in STRENGTH:
        if abs(r) < limit:
            return words
    return "a strong link"


def share(r):
    if r <= 0:
        return "none of the ups and downs"
    percent = 100 * r * r
    return "under 1% of the ups and downs" if percent < 1 else f"about {percent:.0f}% of the ups and downs"


def p_words(p):
    return "p below 0.001" if p < 0.001 else f"p = {p:.3f}"


def verdict(before, after, p_before, p_after):
    """One plain sentence on what the cleaning did to the link."""
    if before <= 0 or p_before >= CHANCE_P:
        return "NO LINK TO START WITH. EEG and fMRI did not track each other here, even before cleaning."
    if after <= 0 or p_after >= CHANCE_P:
        return ("GONE. After cleaning, the link cannot be told apart from chance. "
                "The signals removed here could account for all of it.")
    kept = after / before
    if kept >= SURVIVES:
        return ("SURVIVES. The link is nearly as strong after cleaning. The signals removed "
                "here do not explain it.")
    if kept >= PARTLY:
        return (f"PARTLY EXPLAINED. About {100 * (1 - kept):.0f}% of the link went away with "
                "cleaning. The rest is still above chance.")
    return (f"MOSTLY EXPLAINED. About {100 * (1 - kept):.0f}% of the link went away with "
            "cleaning. A small part is still above chance.")


def drop_p(before, after):
    """Is the change from first to last step consistent across people?"""
    difference = before - after
    if len(difference) < 6 or np.allclose(difference, 0):
        return np.nan
    return float(wilcoxon(difference).pvalue)


def chance_p(observed, surrogate):
    return float((np.sum(surrogate >= observed) + 1) / (len(surrogate) + 1))


def summarise(title, steps, targets, names, scores, chance):
    """Group summary for one dataset. scores: people x steps x targets."""
    complete = np.isfinite(scores).all(axis=(1, 2))
    used, null = scores[complete], chance[complete].mean(axis=0)
    labels = [label for label, _ in steps]
    rows = []
    for k, target in enumerate(targets):
        means = used[:, :, k].mean(axis=0)
        rows.append({"dataset": title, "target": display(target), "people": int(complete.sum()),
                     **{f"r, {label}": round(float(m), 3) for label, m in zip(labels, means)},
                     "p as recorded": round(chance_p(means[0], null[0][:, k]), 4),
                     "p after cleaning": round(chance_p(means[-1], null[1][:, k]), 4),
                     "positive after cleaning": int((used[:, -1, k] > 0).sum()),
                     "p of the change": round(drop_p(used[:, 0, k], used[:, -1, k]), 4)})
    spread = used.std(axis=0, ddof=1) / np.sqrt(max(len(used), 1))
    return {"title": title, "labels": labels, "targets": targets, "table": pd.DataFrame(rows),
            "means": used.mean(axis=0), "spread": spread, "n_all": len(names),
            "left_out": [n for n, ok in zip(names, complete) if not ok]}


def target_lines(row, labels):
    """The plain-words block for one target in one dataset."""
    before, after = row[f"r, {labels[0]}"], row[f"r, {labels[-1]}"]
    steps = "; ".join(f"{label} {row[f'r, {label}']:+.2f}" for label in labels[1:])
    change = row["p of the change"]
    consistent = ("not tested (too few people)" if np.isnan(change) else
                  f"consistent across people ({p_words(change)})" if change < CHANCE_P else
                  f"no bigger than the differences between people ({p_words(change)})")
    return [f"  {row['target']}",
            f"    As recorded:        r = {before:+.2f}  ({strength(before)}; {share(before)}).",
            f"    Step by step:       {steps}.",
            f"    After all cleaning: r = {after:+.2f}  ({strength(after)}; {share(after)}).",
            f"    Still positive in {row['positive after cleaning']} of {row['people']} people. "
            f"Chance check: {p_words(row['p after cleaning'])}.",
            f"    The change from first to last step is {consistent}.",
            f"    Verdict: {verdict(before, after, row['p as recorded'], row['p after cleaning'])}",
            ""]


def report(summaries):
    """The whole plain-words report as one string."""
    lines = ["EEG AND fMRI: DO THEY STILL TRACK EACH OTHER AFTER CLEANING?", "",
             HOW_TO_READ]
    for summary in summaries:
        table, labels = summary["table"], summary["labels"]
        lines += ["=" * 78, summary["title"].upper(),
                  f"People compared: {table['people'].iloc[0]} of {summary['n_all']}."]
        if summary["left_out"]:
            lines.append("Left out (heartbeat could not be measured reliably): "
                         + ", ".join(summary["left_out"]) + ".")
        lines.append("")
        primary_first = sorted(range(len(table)),
                               key=lambda i: summary["targets"][i][:6] != PRIMARY)
        for i in primary_first:
            lines += target_lines(table.iloc[i], labels)
    lines += ["=" * 78, LIMITS]
    return "\n".join(lines)


def figure(summaries, path):
    """Bars: one panel per dataset, one group per target, one bar per cleaning step."""
    fig, axes = plt.subplots(len(summaries), 1, figsize=(11, 3.4 * len(summaries)), squeeze=False)
    for axis, summary in zip(axes[:, 0], summaries):
        n_steps, n_targets = summary["means"].shape
        width = 0.8 / n_steps
        for i, label in enumerate(summary["labels"]):
            axis.bar(np.arange(n_targets) + i * width, summary["means"][i], width,
                     yerr=summary["spread"][i], label=label, color=STEP_COLOURS[i],
                     capsize=2, error_kw={"linewidth": 0.8})
        axis.axhline(0, color="black", linewidth=0.6)
        axis.set_xticks(np.arange(n_targets) + 0.4 - width / 2)
        axis.set_xticklabels([display(t).split(" (")[0] for t in summary["targets"]])
        axis.set_ylabel("How closely they track (r)")
        axis.set_title(summary["title"], loc="left", fontsize=10)
        axis.legend(fontsize=7, frameon=False, loc="upper left", bbox_to_anchor=(1.0, 1.0))
        axis.spines[["top", "right"]].set_visible(False)
    fig.tight_layout()
    fig.savefig(path, dpi=200, transparent=True)
    plt.close(fig)
