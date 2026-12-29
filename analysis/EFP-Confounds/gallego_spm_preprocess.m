function report = gallego_spm_preprocess(subs)
%GALLEGO_SPM_PREPROCESS  SPM preprocessing of the Gallego-Rudolf eyes-closed rest fMRI (ses-001).
%
%   For each person: unzip the BOLD and T1 into
%   /path/to/datasets/gallego-rudolf/derivatives/spm/sub-XXX/, realign the BOLD (two passes, to
%   the mean; writes rp_*.txt motion values and the mean image), coregister the T1 to the mean EPI,
%   segment the T1 (forward deformation y_*), and normalise the realigned BOLD to MNI space at 2 mm.
%   No smoothing: the DiFuMo regions are averaged afterwards in Python (gallego_prepare.py).
%   Job fields follow SPM-DCM-Guide/STEP-02-PREPROCESSING/step02_spm_preprocess.m, without unwarp
%   (the NeuroBOLT data the model was trained on used motion correction, not unwarping).
%
%   Run in MATLAB:
%     PROJ = '/path/to/project';
%     addpath(fullfile(PROJ,'spm')); spm('defaults','FMRI'); spm_jobman('initcfg');
%     addpath(fullfile(PROJ,'EFP-Confounds'));
%     diary(fullfile(PROJ,'EFP-Confounds','results','gallego_spm.log'));
%     report = gallego_spm_preprocess();      % all 19 people with ses-001 rest fMRI
%     diary off
%
%   Status: UNTESTED. First run 2026-10-04 failed on every person at realign: spm_select('expand')
%   returned a char matrix, the job needs a cellstr; fixed with cellstr() in realign and normalise.

ROOT = '/path/to/datasets/gallego-rudolf';
OUT  = fullfile(ROOT, 'derivatives', 'spm');
if nargin < 1
    d = dir(fullfile(ROOT, 'BIDS_dataset_MRI', 'sub-*', 'ses-001', 'func', '*_task-rest_bold.nii.gz'));
    subs = unique(cellfun(@(n) n(1:7), {d.name}, 'UniformOutput', false));
end
report = struct('id', subs, 'status', '', 'message', '');
for s = 1:numel(subs)
    try
        report(s).status = one_subject(ROOT, OUT, subs{s});
    catch err
        report(s).status  = 'FAILED';
        report(s).message = err.message;
    end
    fprintf('%s  %s  %s\n', subs{s}, report(s).status, report(s).message);
end
fprintf('%d of %d without failure\n', sum(~strcmp({report.status}, 'FAILED')), numel(subs));
end

function status = one_subject(ROOT, OUT, sid)
src = fullfile(ROOT, 'BIDS_dataset_MRI', sid, 'ses-001');
dst = fullfile(OUT, sid);
if ~isfolder(dst), mkdir(dst); end
bold = unpack(fullfile(src, 'func', [sid '_ses-001_task-rest_bold.nii.gz']), dst);
t1g  = dir(fullfile(src, 'anat', '*T1w.nii.gz'));
t1   = unpack(fullfile(t1g(1).folder, t1g(1).name), dst);
[p, n] = fileparts(bold);
wbold = fullfile(p, ['wr' n '.nii']);
if isfile(wbold)
    status = 'done before';
    return
end
spm_jobman('run', realign_job(bold));
meanb = fullfile(p, ['mean' n '.nii']);
spm_jobman('run', coreg_job(meanb, t1));
spm_jobman('run', segment_job(t1));
[tp, tn] = fileparts(t1);
spm_jobman('run', normalise_job(fullfile(tp, ['y_' tn '.nii']), fullfile(p, ['r' n '.nii']), meanb));
need = {fullfile(p, ['rp_' n '.txt']), wbold, fullfile(p, ['wmean' n '.nii'])};
missing = need(~cellfun(@isfile, need));
if ~isempty(missing)
    error('gallego:missing', 'Expected output not written: %s', strjoin(missing, ', '));
end
status = 'ok';
end

function dest = unpack(src, dst)
[~, n] = fileparts(src);                       % strips .gz
dest = fullfile(dst, n);
if ~isfile(dest)
    gunzip(src, dst);
end
end

function job = realign_job(bold)
d = spm_get_defaults('realign.estimate');
r = spm_get_defaults('realign.write');
re.data = {cellstr(spm_select('expand', bold))};   % expand returns char for char input (spm_select.m:130)
re.eoptions = struct('quality', d.quality, 'sep', d.sep, 'fwhm', d.fwhm, 'rtm', 1, ...
    'interp', d.interp, 'wrap', d.wrap, 'weight', {{''}});   % weight is a file list (spm_cfg_realign.m:220)
re.roptions = struct('which', [2 1], 'interp', r.interp, 'wrap', r.wrap, 'mask', r.mask, 'prefix', 'r');
job{1}.spm.spatial.realign.estwrite = re;
end

function job = coreg_job(meanb, t1)
e = spm_get_defaults('coreg.estimate');
co.ref = {[meanb ',1']};
co.source = {[t1 ',1']};
co.other = {''};
co.eoptions = struct('cost_fun', e.cost_fun, 'sep', e.sep, 'tol', e.tol, 'fwhm', e.fwhm);
job{1}.spm.spatial.coreg.estimate = co;
end

function job = segment_job(t1)
tpm = fullfile(spm('Dir'), 'tpm', 'TPM.nii');
ngaus = [1 1 2 3 4 2];
pp.channel = struct('vols', {{[t1 ',1']}}, 'biasreg', 0.0001, 'biasfwhm', 60, 'write', [0 0]);
for k = 1:6
    pp.tissue(k).tpm = {sprintf('%s,%d', tpm, k)};
    pp.tissue(k).ngaus = ngaus(k);
    pp.tissue(k).native = double(k <= 3) * [1 0];
    pp.tissue(k).warped = [0 0];
end
pp.warp = struct('mrf', 1, 'cleanup', 1, 'reg', [0 0 0.1 0.01 0.04], 'affreg', 'mni', ...
    'fwhm', 0, 'samp', 3, 'write', [0 1], 'vox', NaN, 'bb', [NaN NaN NaN; NaN NaN NaN]);
job{1}.spm.spatial.preproc = pp;
end

function job = normalise_job(y, rbold, meanb)
w = spm_get_defaults('normalise.write');
job{1}.spm.spatial.normalise.write.subj.def = {y};
job{1}.spm.spatial.normalise.write.subj.resample = [cellstr(spm_select('expand', rbold)); {[meanb ',1']}];
job{1}.spm.spatial.normalise.write.woptions = struct('bb', w.bb, 'vox', [2 2 2], 'interp', w.interp, 'prefix', 'w');
end
