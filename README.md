# EEG and fMRI at rest: what survives cleaning, and how late the fMRI follows

Head motion, fluid and heartbeat reach both EEG and fMRI and can create a false link. This study removes them from both sides and scores again. It also measures how many seconds the fMRI follows a change in the EEG.

**Result: with eyes closed, a weak whole-brain link survives and peaks about 8 seconds later. The link to the posterior cingulate does not survive.**

## What survives cleaning

| Dataset | Target | As recorded | Cleaned | p after cleaning |
|---|---|---:|---:|---:|
| NeuroBOLT, eyes closed (22) | whole brain | 0.36 | 0.33 | 0.001 |
| gradCPT, eyes closed (23) | whole brain | 0.22 | 0.13 | 0.001 |
| gradCPT, eyes closed (23) | posterior cingulate | 0.09 | -0.01 | 0.67 |
| gradCPT, eyes open (24) | whole brain | 0.07 | 0.00 | 0.61 |
| gradCPT, checkerboard (25) | whole brain | 0.14 | 0.05 | 0.009 |

![Scores at each cleaning step](figures/tracking.png)

Each group of bars is one brain region. Lighter to darker shows the score as recorded, then after removing head motion, white matter and fluid, and heartbeat. The posterior cingulate falls to zero. Auditory cortex loses the least.

## How late the fMRI follows

| Dataset | Half way up | Peak | Half way down |
|---|---:|---:|---:|
| Textbook blood response | about 3 s | 5 s | about 8 s |
| NeuroBOLT, eyes closed | 4.2 s | 8.0 s | 10.9 s |
| gradCPT, eyes closed | 5.1 s | 8.0 s | 11.5 s |
| gradCPT, eyes open | no clear response | | |
| NatView, eyes open | 7.3 s | 10.0 s | 14.1 s |

![fMRI response after an EEG change](figures/all_datasets_timing.png)

Zero is the moment of the EEG change. Both eyes-closed datasets peak at 8 seconds. The eyes-open gradCPT curve shows no clear response. NatView tracks very weakly (r = 0.03), so its 10 second peak is uncertain.

![Best-fitting peak per person](figures/hrf_by_person.png)

Left: the peak that fits each person best; the dashed line is the textbook 5 seconds. Middle: how the fit changes as that peak moves. Right: the response with no shape assumed.

## Retest on a third dataset

A larger model was trained on NeuroBOLT and applied unchanged to Gallego-Rudolf (14 people). For the default mode network it reached r = 0.151. The pass mark set in advance was 0.50, so **this test failed**. Full table: `results/GALLEGO_TEST.txt`.

## Run it

Python 3.13 with numpy, scipy, pandas, matplotlib, nilearn, nibabel and h5py. Replace `/path/to/datasets` near the top of each script with your own data folder.

The scripts import each other by folder name, so clone them side by side:

```bash
git clone https://github.com/mfala22ss/eeg-fmri-replication.git EFP-NeuroBOLT
git clone https://github.com/mfala22ss/eeg-fmri-retest.git EFP-gradCPT
git clone https://github.com/mfala22ss/eeg-fmri-cleaning-and-timing.git EFP-Confounds
```

```bash
cd EFP-Confounds
bash get_data.sh sizes            # print download sizes first
bash get_data.sh gradcpt
bash get_data.sh natview
python prepare_runs.py
python build_nuisance.py          # motion, fluid and heartbeat signals
python track.py EC EO CB          # scores at each cleaning step
python hrf_by_person.py
python natview_prepare.py
python all_datasets_timing.py
```

The `.txt` files in `results/` are reports in plain words. `natview_test.py` was written but not run. The Gallego-Rudolf fMRI step needs MATLAB and SPM 25.

## Limits

- One fMRI image every 2 seconds: no time here is better than about a second.
- A late peak can be a slow change in alertness, not slow blood flow.
- The timing of the first Gallego-Rudolf image is an assumption, explained in `results/GALLEGO_PREPARE.txt`.

## Related repositories

- [eeg-fmri-replication](https://github.com/mfala22ss/eeg-fmri-replication): fit the model on NeuroBOLT.
- [eeg-fmri-retest](https://github.com/mfala22ss/eeg-fmri-retest): test the frozen model on new people.
- [eeg-fmri-cleaning-and-timing](https://github.com/mfala22ss/eeg-fmri-cleaning-and-timing): what survives cleaning, and when the fMRI follows.
- [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing): the timing result in one script.
- [eeg-to-fmri](https://github.com/mfala22ss/eeg-to-fmri): slides explaining all of it.

## Licence

Free to use with credit to Meshaal Alenezi. Code is [MIT](LICENSE); documents and figures are [CC BY 4.0](LICENSE-CC-BY-4.0.txt). To cite: Meshaal Alenezi (2026). https://github.com/mfala22ss/eeg-fmri-cleaning-and-timing. The datasets keep their own terms and are not included.

## References

1. Li, Y., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. https://arxiv.org/abs/2410.05341
2. Cha et al. (2026). gradCPT, OpenNeuro `ds006040`. Scientific Data. https://doi.org/10.1038/s41597-026-06616-6
3. Telesford, Q. K., et al. (2023). An open-access dataset of naturalistic viewing using simultaneous EEG-fMRI. Scientific Data 10. https://doi.org/10.1038/s41597-023-02458-8
4. Meir-Hasson, Y., et al. (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. https://doi.org/10.1016/j.neuroimage.2013.11.004
