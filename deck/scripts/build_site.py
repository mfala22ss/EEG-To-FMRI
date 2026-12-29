#!/usr/bin/env python3
"""Build index.html, the front page of the GitHub Pages site.

Reads the slide titles from each deck's notes.json and the measured band by delay map from
analysis/EFP-Confounds/results/lag_response.csv, so nothing on the page is typed in twice.
Also makes the small slide pictures in index_files/thumbs/ if any are missing.

Run from the top folder:  python deck/scripts/build_site.py      (needs Pillow for new thumbnails)
"""
import csv
import html
import json
import os
from urllib.parse import quote

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
REPO = "https://github.com/mfala22ss/EEG-To-FMRI"
THUMB = (480, 270)
DECKS = [
    ("intro", "1 Introduction", "1-introduction", "Introduction",
     "Where EEG and fMRI come from, how each is recorded, why a delay is expected, and how the question will be tested."),
    ("results", "2 Methods and results", "2-methods-and-results", "Methods and results",
     "Every dataset and test that was run, what survived cleaning, how late the fMRI follows, and what it does not show."),
    ("pipeline", "3 From EEG to band power", "3-eeg-to-band-power", "From EEG to band power",
     "The method slowly, on one real recording: from a table of voltages to ten rhythms lined up with each fMRI image."),
    ("timing", "4 Timing and bands", "4-timing-and-bands", "Timing and bands",
     "Which EEG rhythms go with the fMRI signal, how many seconds later, and whether it holds in a second dataset."),
]
TOOLS = [
    ("EEG to BOLD Bench", "Paint a pattern of EEG rhythms and watch the fMRI signal that would follow. A simulation, not data."),
    ("EEG to BOLD Converter", "Paste EEG band strengths and pass them through the textbook blood response."),
    ("EEG to BOLD Converter (trained model)", "The same idea with the 240 weights learned from 22 people."),
]
PAPERS = [
    ("The experiment so far - a simple guide", "Every test in plain words"),
    ("Timing protocol - step by step", "How to repeat the timing analysis, with the mathematics"),
    ("NeuroBOLT timing - how to run", "Run the timing result from nothing"),
    ("EEG to fMRI - why not yet and how", "Why fMRI is not yet obtained from EEG"),
    ("Literature synthesis - EEG to fMRI", "What the literature says"),
    ("Full review synthesis - simultaneous EEG-fMRI", "12,025 records, read and classified"),
]
STUDIES = [
    ("eeg-fmri-replication", "the method repeated on NeuroBOLT"),
    ("eeg-fmri-retest", "the frozen model on new people"),
    ("eeg-fmri-cleaning-and-timing", "what survives cleaning, and when fMRI follows"),
    ("neurobolt-timing", "the timing result in one script"),
]
COOL = [(12, 15, 17), (20, 80, 216), (31, 156, 240), (57, 224, 200)]
HOT = [(12, 15, 17), (179, 0, 27), (255, 77, 0), (255, 176, 0)]


def colour(r, top):
    """Background and text colour for a correlation: cool map below zero, hot map above."""
    ramp = HOT if r > 0 else COOL
    x = min(abs(r) / top, 1) * (len(ramp) - 1)
    k = min(int(x), len(ramp) - 2)
    rgb = [round(a + (b - a) * (x - k)) for a, b in zip(ramp[k], ramp[k + 1])]
    linear = [c / 3294.6 if c <= 10 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in rgb]
    light = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
    return "#%02x%02x%02x" % tuple(rgb), "#000" if light > 0.179 else "#fff"


def band_map():
    path = os.path.join(ROOT, "analysis", "EFP-Confounds", "results", "lag_response.csv")
    rows = [r for r in csv.DictReader(open(path)) if r["target"] == "whole brain"]
    bands = list(dict.fromkeys(r["band_Hz"] for r in rows))
    delays = list(dict.fromkeys(r["delay_s"] for r in rows))
    cell = {(r["band_Hz"], r["delay_s"]): r for r in rows}
    top = max(abs(float(r["r_mean_29"])) for r in rows)
    lowest = min(rows, key=lambda r: float(r["r_mean_29"]))
    out = ['<table class="map"><thead><tr><th class="rowhead" scope="col">EEG, Hz</th>']
    out += [f'<th scope="col">{float(d):g}<i> s</i></th>' for d in delays]
    out.append("</tr></thead><tbody>")
    for b in reversed(bands):
        out.append(f'<tr><th scope="row">{b.replace("-", " to ")}</th>')
        for d in delays:
            r = cell[b, d]
            v = float(r["r_mean_29"])
            shown = "0.00" if abs(v) < 0.005 else f"{v:.2f}"
            bg, ink = colour(v, top)
            first = " data-start" if r is lowest else ""
            out.append(f'<td{first} style="background:{bg};color:{ink}" data-band="{b.replace("-", " to ")}" data-delay="{d}" '
                       f'data-r="{v:.3f}" data-n="{r["scans_positive"]}">{shown.replace("0.", "<i>0</i>.")}</td>')
        out.append("</tr>")
    return "".join(out) + "</tbody></table>"


def thumbs(folder, count):
    for n in range(1, count + 1):
        small = os.path.join(ROOT, "index_files", "thumbs", folder, f"{n:02d}.webp")
        if os.path.exists(small):
            continue
        from PIL import Image
        os.makedirs(os.path.dirname(small), exist_ok=True)
        Image.open(os.path.join(ROOT, "slides", folder, f"{n:02d}.webp")).convert("RGB").resize(THUMB).save(small, quality=78)


def series(deck, name, folder, title, about):
    notes = json.load(open(os.path.join(ROOT, "deck", "src", deck, "notes.json")))
    thumbs(folder, len(notes))
    page = quote(f"{name}.html")
    strip = "".join(
        f'<li><a href="{page}#/{k}/0"><img src="index_files/thumbs/{folder}/{k + 1:02d}.webp" width="208" height="117" loading="lazy" alt="">'
        f'{k + 1}. {html.escape(n["title"])}</a></li>' for k, n in enumerate(notes))
    return f"""
<section class="series" id="{folder}" aria-labelledby="{folder}-t">
  <div class="top">
    <a class="cover" href="{page}" aria-label="Open the presentation: {title}"><img src="slides/{folder}/01.webp" width="1600" height="900" alt="First slide of {title}"></a>
    <div>
      <h2 id="{folder}-t">{title}</h2>
      <p class="about">{about}</p>
      <div class="actions"><a class="btn main" href="{page}">Open the {len(notes)} slides</a><a class="btn" href="{quote(name + " - speaker script.pdf")}">Read the script (PDF)</a></div>
      <p class="more">Same slides in another design: <a href="{quote("Other designs/Chart recorder/" + name + ".html")}">chart recorder</a> or <a href="{quote("Other designs/Anatomy plate/" + name + ".html")}">anatomy plate</a></p>
    </div>
  </div>
  <ul class="film" tabindex="0" aria-label="All slides of {title}. Choose one to open the presentation there.">{strip}</ul>
</section>"""


def main():
    def items(rows):
        return "".join(f'<li><a href="{href}">{name}</a><span>{text}</span></li>' for href, name, text in rows)
    tools = items((quote(f"analysis/EFP-Confounds/pages/{n}.html"), n, t) for n, t in TOOLS)
    papers = items((quote(f"{n}.pdf"), n.replace(" - ", ": "), t) for n, t in PAPERS)
    studies = items((f"https://github.com/mfala22ss/{n}", n, t) for n, t in STUDIES)
    page = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>EEG to fMRI</title>
<meta name="description" content="Can the brain's electrical signal predict its blood signal? Four presentations, three interactive tools and the measured results.">
<link rel="icon" href="data:,">
<link rel="stylesheet" href="index_files/site.css">
</head>
<body>
<div id="progress" aria-hidden="true"></div>
<a class="skip" href="#1-introduction">Skip to the presentations</a>
<main>
<header class="open">
  <div>
    <h1>Can the brain's electrical signal predict its blood signal?</h1>
    <p class="answer">At rest with eyes closed, the whole-brain fMRI signal follows the EEG by <b>about 8 seconds</b>. The link is real but small: <b>r = 0.13</b> after cleaning, in people the model had never seen.</p>
    <div class="actions"><a class="btn main" href="{quote("1 Introduction.html")}">Start with the introduction</a><a class="btn" href="{REPO}#readme">Read the study on GitHub</a></div>
  </div>
  <figure class="screen">
    <div class="read" aria-hidden="true"></div>
    <div class="mapwrap">{band_map()}<div class="cross" aria-hidden="true"></div></div>
    <figcaption>Measured in 29 NeuroBOLT scans. Each square is the average correlation between one EEG rhythm at electrode Pz and the whole-brain fMRI signal that many seconds later. Blue and negative: when the rhythm gets stronger, the fMRI signal is lower. Orange and positive: higher.</figcaption>
  </figure>
</header>
{"".join(series(*d) for d in DECKS)}
<section class="rest">
  <div><h2>Try it yourself</h2><ul>{tools}</ul></div>
  <div><h2>Read more</h2><ul>{papers}</ul></div>
  <div><h2>Moving through the slides</h2><ul>
    <li><kbd>&rarr;</kbd> or click: next<span>On a phone, turn it sideways and tap the right side.</span></li>
    <li><kbd>&larr;</kbd>: back<span>Or tap the left side.</span></li>
    <li><kbd>N</kbd>: what the presenter says<span>With a glossary for that slide.</span></li>
    <li><kbd>F</kbd>: full screen</li></ul>
    <h2 style="margin-top:2rem">The studies</h2><ul>{studies}</ul></div>
</section>
</main>
<footer><p>Meshaal Alenezi, 2026. Free to use with credit: code under MIT, slides and documents under CC BY 4.0. <a href="{REPO}">Code, data sources and references</a></p></footer>
<script src="index_files/motion.js"></script>
<script src="index_files/site.js"></script>
</body>
</html>
"""
    with open(os.path.join(ROOT, "index.html"), "w") as f:
        f.write(page)
    print(f"index.html  {len(page) / 1e3:.0f} KB")


if __name__ == "__main__":
    main()
