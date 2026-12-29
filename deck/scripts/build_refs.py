#!/usr/bin/env python3
"""Build the citation labels and the full reference list from records fetched from Crossref.

crossref.json holds, for each DOI, what api.crossref.org returned on 2 October 2026 (15 more added 4 October 2026).
Nothing is typed from memory: a key appears in cites.json only if its DOI resolved.
The one exception is the NeuroBOLT preprint, which has no Crossref DOI and was checked
against the arXiv listing on the same day.

Run: python3 scripts/build_refs.py
"""
import html
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
SHARED = HERE.parent / "src" / "shared"
MAX_AUTHORS = 6

KEYS = {
    "10.1007/BF01797193": "berger1929",
    "10.1093/brain/57.4.355": "adrian1934",
    "10.1136/jnnp.74.1.9": "haas2003",
    "10.1016/S1388-2457(00)00527-7": "oostenveld2001",
    "10.1090/S0025-5718-1965-0178586-1": "cooley1965",
    "10.1109/PROC.1978.10837": "harris1978",
    "10.1016/j.neuroimage.2020.117126": "dadi2020",
    "10.1152/jn.00721.2004": "feige2005",
    "10.1002/hbm.20580": "shmuel2008",
    "10.1016/j.neuroimage.2005.09.062": "goncalves2006",
    "10.1016/j.neuroimage.2010.05.053": "wu2010",
    "10.1523/JNEUROSCI.3286-05.2005": "debener2005",
    "10.1016/j.neuroimage.2017.06.020": "mullinger2017",
    "10.3988/jcn.2022.18.5.535": "lee2022",
    "10.1523/JNEUROSCI.0447-12.2012": "huster2012",
    "10.3389/fnhum.2018.00029": "abreu2018",
    "10.1038/nrn3241": "buzsaki2012",
    "10.1016/j.tins.2017.02.004": "cohen2017",
    "10.1113/jphysiol.1890.sp000321": "roy1890",
    "10.1073/pnas.22.4.210": "pauling1936",
    "10.1038/242190a0": "lauterbur1973",
    "10.1088/0022-3719/10/3/004": "mansfield1977",
    "10.1016/0304-4165(82)90333-6": "thulborn1982",
    "10.1073/pnas.87.24.9868": "ogawa1990",
    "10.1126/science.1948051": "belliveau1991",
    "10.1073/pnas.89.12.5675": "kwong1992",
    "10.1073/pnas.89.13.5951": "ogawa1992",
    "10.1002/mrm.1910250220": "bandettini1992",
    "10.1002/mrm.1910340409": "biswal1995",
    "10.1523/JNEUROSCI.16-13-04207.1996": "boynton1996",
    "10.1006/nimg.1997.0306": "friston1998",
    "10.1002/mrm.1910390602": "buxton1998",
    "10.1006/nimg.1998.0369": "aguirre1998",
    "10.1016/j.neuroimage.2003.11.029": "handwerker2004",
    "10.1038/35084005": "logothetis2001",
    "10.1016/0013-4694(93)90156-P": "ives1993",
    "10.1006/nimg.1998.0361": "allen1998",
    "10.1006/nimg.2000.0599": "allen2000",
    "10.1097/01.wnr.0000047685.08940.d0": "goldman2002",
    "10.1016/S1053-8119(03)00286-6": "laufs2003a",
    "10.1073/pnas.1831638100": "laufs2003b",
    "10.1016/S1053-8119(03)00344-6": "moosmann2003",
    "10.1016/j.neuroimage.2007.01.022": "demunck2007",
    "10.1073/pnas.0700668104": "mantini2007",
    "10.1016/j.neuron.2010.11.044": "scheeringa2011",
    "10.1073/pnas.0913110107": "scholvinck2010",
    "10.1016/j.neuroimage.2013.07.057": "wong2013",
    "10.1016/j.neuroimage.2013.11.004": "meirhasson2014",
    "10.1371/journal.pone.0154968": "meirhasson2016",
    "10.1016/j.neuroimage.2005.06.067": "niazy2005",
    "10.1016/j.neubiorev.2006.06.008": "ritter2006",
    "10.1038/s41597-026-06616-6": "cha2026",
    "10.1038/s41597-023-02458-8": "telesford2023",
    "10.1016/j.dib.2023.109059": "gu2023",
    "10.1016/j.dib.2016.03.001": "vandermeer2016",
    "10.1016/j.dib.2023.109661": "gallego2023",
    "10.1038/s41597-026-07312-1": "novelli2026",
    "10.1038/sdata.2016.110": "poldrack2016",
    "10.1080/00401706.1970.10488634": "hoerl1970",
    "10.1002/1522-2594(200007)44:1<162::AID-MRM23>3.0.CO;2-E": "glover2000",
    "10.1016/j.neuroimage.2008.09.029": "chang2009",
    "10.1002/mrm.1910350312": "friston1996",
    "10.1016/j.neuroimage.2007.04.042": "behzadi2007",
    "10.1016/j.neuroimage.2013.12.009": "friston2014",
    "10.1016/j.neuroimage.2007.07.040": "stephan2007",
    "10.1016/j.physrep.2018.06.001": "lancaster2018",
    "10.1038/s41586-020-2649-2": "harris2020",
    "10.1038/s41592-019-0686-2": "virtanen2020",
    "10.25080/Majora-92bf1922-00a": "mckinney2010",
    "10.1109/MCSE.2007.55": "hunter2007",
    "10.3389/fninf.2014.00014": "abraham2014",
    "10.21105/joss.08103": "tierney2025",
    "10.1007/978-3-030-79876-5_37": "moura2021",
    "10.1145/3372885.3373824": "mathlib2020",
    "10.1016/j.jneumeth.2003.10.009": "delorme2004",
    "10.1016/j.neuroimage.2005.06.008": "kilner2005",
    "10.1016/j.neuroimage.2009.09.011": "rosa2010",
    "10.1016/j.neuroimage.2012.12.024": "bridwell2013",
    "10.1016/j.jneumeth.2019.02.012": "labounek2019",
    "10.1038/s41467-017-02815-3": "liu2018",
    "10.3389/fnins.2025.1549172": "jiricek2025",
    "10.1016/j.neuron.2014.03.020": "tagliazucchi2014",
    "10.1038/s42003-019-0659-0": "ozbay2019",
    "10.3389/fnins.2022.951321": "gallego2022",
    "10.1016/j.neuroimage.2011.06.094": "jansen2012",
    "10.1016/j.neuroimage.2006.09.037": "mantini2007b",
    "10.1016/j.neuroimage.2008.11.014": "olbrich2009",
    "10.3389/fnhum.2014.00186": "sclocco2014",
    "10.7554/eLife.62376": "goodale2021",
    "10.1016/j.jneumeth.2018.09.019": "moehlman2019",
}

# Crossref stores some surnames and titles in a form that needs tidying for display.
SURNAMES = {"ADRIAN": "Adrian", "MATTHEWS": "Matthews", "LAUTERBUR": "Lauterbur", "Moura": "de Moura",
            "Zerrin Yetkin": "Yetkin"}
TITLES = {
    "adrian1934": "The Berger rhythm: potential changes from the occipital lobes in man",
    "buzsaki2012": "The origin of extracellular fields and currents: EEG, ECoG, LFP and spikes",
    "ritter2006": "Simultaneous EEG-fMRI",
    "glover1999": "Deconvolution of impulse response in event-related BOLD fMRI",
}
GROUPS = {
    "data": {"cha2026", "telesford2023", "gu2023", "vandermeer2016", "gallego2023", "novelli2026", "li2024", "poldrack2016"},
    "software": {"harris2020", "virtanen2020", "mckinney2010", "hunter2007", "abraham2014", "tierney2025",
                 "moura2021", "mathlib2020", "delorme2004"},
}
MANUAL = {
    "li2024": {
        "label": "Li et al., 2024",
        "full": "Li, Y., Lou, A., Xu, Z., Zhang, S., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis "
                "with multi-dimensional feature mapping. arXiv preprint 2410.05341.",
        "doi": "arXiv:2410.05341", "year": 2024, "sort": "li",
    },
}
DASHES = {"—": ": ", "–": "-", "‐": "-", "‑": "-", "·": " "}


def clean(text):
    text = html.unescape(text or "")
    for bad, good in DASHES.items():
        text = text.replace(" " + bad + " ", good if bad == "—" else "-").replace(bad, "-")
    return " ".join(text.split()).rstrip(".")


def surname(name):
    return SURNAMES.get(name, name)


def label(authors, year):
    names = [surname(a) for a in authors]
    if len(names) == 1:
        return f"{names[0]}, {year}"
    if len(names) == 2:
        return f"{names[0]} & {names[1]}, {year}"
    return f"{names[0]} et al., {year}"


def full(key, rec):
    names = [surname(a) for a in rec["authors"]]
    shown = ", ".join(names[:MAX_AUTHORS]) + (", et al." if len(names) > MAX_AUTHORS else "")
    title = TITLES.get(key, clean(rec["title"]))
    where = clean(rec["journal"])
    if rec.get("volume"):
        where += f" {rec['volume']}"
    if rec.get("page"):
        where += f", {clean(rec['page'])}"
    return f"{shown} ({rec['year']}). {title}. {where}."


def group_of(key):
    return next((name for name, keys in GROUPS.items() if key in keys), "literature")


def main():
    records = json.loads((HERE / "crossref.json").read_text())
    cites, refs = {}, []
    for doi, key in KEYS.items():
        rec = records[doi]
        cites[key] = label(rec["authors"], rec["year"])
        refs.append({"key": key, "label": cites[key], "full": full(key, rec), "doi": doi, "year": rec["year"],
                     "group": group_of(key), "sort": surname(rec["authors"][0]).lower()})
    for key, rec in MANUAL.items():
        cites[key] = rec["label"]
        refs.append({"key": key, "label": rec["label"], "full": rec["full"], "doi": rec["doi"], "year": rec["year"],
                     "group": group_of(key), "sort": rec["sort"]})
    refs.sort(key=lambda r: (r["sort"], r["year"]))
    for name, payload in (("cites.json", dict(sorted(cites.items()))), ("refs.json", refs)):
        text = json.dumps(payload, indent=1, ensure_ascii=False)
        for bad in DASHES:
            if bad in text:
                raise SystemExit(f"{name} still contains a banned character")
        (SHARED / name).write_text(text + "\n")
    print(f"wrote {len(cites)} citation labels and {len(refs)} references")


if __name__ == "__main__":
    main()
