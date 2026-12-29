# Retest: does an EEG-to-fMRI model work on new people?

A model that predicts fMRI from EEG was trained on NeuroBOLT and frozen. Here it is applied unchanged to 28 new people from another laboratory (gradCPT), then to 28 people whose EEG and fMRI were recorded on separate occasions (PsiConnect), where it should fail.

**Result: it transfers, weakly, and it fails where it should.**

## Results

| Target | Frozen model on new people | p | Recorded together | Recorded apart |
|---|---:|---:|---:|---:|
| Whole brain (main test) | 0.223 | 0.001 | 0.218 | 0.006 |
| Posterior cingulate | 0.073 | 0.002 | 0.073 | 0.007 |
| Visual cortex | 0.196 | | 0.167 | 0.020 |
| Auditory cortex | 0.276 | | 0.295 | 0.011 |

Scores are mean correlations with measured fMRI. The last two columns use the same 12 to 300 second stretch in both datasets, so they differ slightly from the first. Refitting the model on gradCPT itself gave 0.233 for the whole brain, about the same as the frozen model.

![Recorded together against recorded apart](figures/together_vs_apart.png)

Left, red: EEG and fMRI recorded together. Right, blue: recorded apart. The top rows show three people each. The bottom row shows the average over time and one dot per person: the link is there only when both signals come from the same moments.

## Run it

Python 3.13 with numpy, scipy, pandas, matplotlib, nilearn, nibabel and h5py. Replace `/path/to/datasets` near the top of each script with your own data folder.

The scripts import each other by folder name, so clone them side by side:

```bash
git clone https://github.com/mfala22ss/eeg-fmri-replication.git EFP-NeuroBOLT
git clone https://github.com/mfala22ss/eeg-fmri-retest.git EFP-gradCPT
```

```bash
cd EFP-gradCPT
bash gradcpt_download.sh       # about 15.5 GB
python gradcpt_prepare.py
python gradcpt_test.py         # the frozen model on new people
python psiconnect_prepare.py
python together_vs_apart.py    # the control
```

## Limits

- The scores are small: about 5% of the whole-brain variance.
- These scores are before head motion and heartbeat are removed. [The cleaning study](https://github.com/mfala22ss/eeg-fmri-cleaning-and-timing) shows the whole-brain score drops to 0.13 and the posterior cingulate score to zero.
- The authors of gradCPT left seven people out for quality. Leaving them out here gives 0.237.

## Related repositories

- [eeg-fmri-replication](https://github.com/mfala22ss/eeg-fmri-replication): fit the model on NeuroBOLT.
- [eeg-fmri-retest](https://github.com/mfala22ss/eeg-fmri-retest): test the frozen model on new people.
- [eeg-fmri-cleaning-and-timing](https://github.com/mfala22ss/eeg-fmri-cleaning-and-timing): what survives cleaning, and when the fMRI follows.
- [neurobolt-timing](https://github.com/mfala22ss/neurobolt-timing): the timing result in one script.
- [eeg-to-fmri](https://github.com/mfala22ss/eeg-to-fmri): slides explaining all of it.

## Licence

Free to use with credit to Meshaal Alenezi. Code is [MIT](LICENSE); documents and figures are [CC BY 4.0](LICENSE-CC-BY-4.0.txt). To cite: Meshaal Alenezi (2026). https://github.com/mfala22ss/eeg-fmri-retest. The datasets keep their own terms and are not included.

## References

1. Cha et al. (2026). gradCPT, OpenNeuro `ds006040`. Scientific Data. https://doi.org/10.1038/s41597-026-06616-6
2. Li, Y., et al. (2024). NeuroBOLT: resting-state EEG-to-fMRI synthesis with multi-dimensional feature mapping. https://arxiv.org/abs/2410.05341
3. Novelli et al. (2026). PsiConnect, OpenNeuro `ds006110`. Scientific Data. https://doi.org/10.1038/s41597-026-07312-1
4. Stoliker et al. (2026). Psychedelics align brain activity with context. Nature 656, 936-947. https://doi.org/10.1038/s41586-026-10910-z
5. Meir-Hasson, Y., et al. (2014). An EEG Finger-Print of fMRI deep regional activation. NeuroImage 102, 128-141. https://doi.org/10.1016/j.neuroimage.2013.11.004
