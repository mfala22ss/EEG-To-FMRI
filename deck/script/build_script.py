#!/usr/bin/env python3
"""Build the two speaker scripts (markdown and typeset PDF) from each deck's notes.json, the
same file the deck's notes drawer reads, so the handout and the deck cannot disagree.

Run: python3 script/build_script.py   (after script/capture_thumbs.mjs has made the thumbnails)
Needs: pandoc and xelatex.
"""
import json
import re
import shutil
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
DECK = HERE.parent
OUT = DECK.parent
WPM = 130  # assumed speaking pace, words per minute
BANNED = {"—": "em dash", "–": "en dash", "·": "middle dot"}
DATE = "2 October 2026"
DECKS = {
    "intro": {"title": "Can EEG predict fMRI?", "subtitle": "Thesis introduction: speaker script and slide-by-slide glossary",
              "file": "1 Thesis introduction - speaker script"},
    "results": {"title": "EEG to fMRI: what was run, and what it showed", "subtitle": "Methods and results: speaker script and slide-by-slide glossary",
                "file": "2 Methods and results - speaker script"},
    "pipeline": {"title": "From EEG voltage to the fMRI clock", "subtitle": "How the EEG becomes band power, and what was learned from NeuroBOLT: speaker script",
                 "file": "3 From EEG to band power - speaker script"},
    "timing": {"title": "Which EEG rhythms go with the blood signal, and when", "subtitle": "Timing and bands: speaker script and slide-by-slide glossary",
               "file": "4 Timing and bands - speaker script"},
}


def cell(text):
    return (text or "").replace("|", "/").replace("\n", " ")


def words(text):
    return len(re.findall(r"[A-Za-z0-9']+", text))


def build_md(deck, meta, notes):
    total = sum(words(step["say"]) for slide in notes for step in slide["steps"])
    clicks = sum(len(slide["steps"]) for slide in notes)
    out = [
        "---", f'title: "{meta["title"]}"', f'subtitle: "{meta["subtitle"]}"', f'date: "{DATE}"', "---", "",
        "# How to use this script", "",
        "Each slide gets one section: a picture of the slide with every step shown, then what appears on screen at each "
        "click and what to say, then a table of the terms on that slide. The same text is inside the deck: press **N** "
        "while presenting to open it for the current step.", "",
        f"**Length.** {total:,} spoken words across {len(notes)} slides and {clicks} clicks: about "
        f"**{total / WPM:.0f} minutes** at {WPM} words per minute (an assumed pace; time one rehearsal).", "",
        "**Sources.** Every paper named in the script was checked against its DOI on Crossref on 2 October 2026. "
        "Numbers that describe this project come from the analysis output files, not from memory.", "",
    ]
    for n, slide in enumerate(notes, 1):
        out += [f"# Slide {n}: {slide['title']}", "", f"![](thumbs/{deck}/slide-{n:02d}.png){{width=78%}}", "",
                "| Click | On screen | Say |", "|---|--------|------------------|"]
        out += [f"| {k} | {cell(step['screen'])} | {cell(step['say'])} |" for k, step in enumerate(slide["steps"], 1)]
        out.append("")
        if slide["terms"]:
            out += ["**Terms on this slide**", "", "| Term | Say it | Meaning | Value |", "|-----|----|----------------|-----|"]
            out += [f"| **{cell(t)}** | {cell(say)} | {cell(meaning)} | {cell(value)} |" for t, say, meaning, value in slide["terms"]]
            out.append("")
        out += ["\\newpage", ""]
    seen = {}
    for number, slide in enumerate(notes, 1):
        for term, say, meaning, _ in slide["terms"]:
            seen.setdefault(term.lower(), (term, say, meaning, number))
    out += ["# All terms, A to Z", "", "| Term | Say it | Meaning | First on slide |", "|-----|----|----------------|--|"]
    out += [f"| **{cell(t)}** | {cell(say)} | {cell(meaning)} | {number} |" for _, (t, say, meaning, number) in sorted(seen.items())]
    return "\n".join(out) + "\n"


def build(deck, meta):
    notes = json.loads((DECK / "src" / deck / "notes.json").read_text())
    md = build_md(deck, meta, notes)
    for ch, name in BANNED.items():
        if ch in md:
            raise SystemExit(f"{deck} script contains a {name}")
    md_path = HERE / f"{deck}-script.md"
    md_path.write_text(md)
    header = HERE / f"{deck}-header.tex"
    header.write_text((HERE / "header.tex").read_text()
                      .replace("How SPM and DCM were built: speaker script", f"{meta['title']} Speaker script")
                      .replace("history for newcomers", "master thesis"))
    pdf = HERE / f"{deck}-script.pdf"
    subprocess.run([
        "pandoc", str(md_path), "-o", str(pdf), "--pdf-engine=xelatex", "--columns=60", "--resource-path", str(HERE),
        "-H", str(header), "-V", "mainfont=Charter", "-V", "sansfont=Helvetica Neue", "-V", "monofont=Menlo",
        "-V", "fontsize=10pt", "-V", "geometry:margin=1.8cm", "-V", "papersize=a4",
        "-V", "colorlinks=true", "-V", "linkcolor=NavyBlue", "-V", "urlcolor=NavyBlue", "--toc", "--toc-depth=1",
    ], check=True, cwd=HERE)
    shutil.copyfile(pdf, OUT / f"{meta['file']}.pdf")
    print(f"wrote {meta['file']}.pdf ({len(notes)} slides)")


if __name__ == "__main__":
    for name, meta in DECKS.items():
        build(name, meta)
