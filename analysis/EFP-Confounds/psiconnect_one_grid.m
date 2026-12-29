% psiconnect_one_grid.m
% One PsiConnect person (baseline rest, sub-PC002), same layout as neurobolt_scan_grid.m, with one difference:
% PsiConnect's EEG and fMRI were recorded on DIFFERENT occasions, so they are printed in two separate parts
% and never paired row by row.
%   PART 1  EEG at Pz in blocks of one fMRI-image length (0.91 s), each 0.5 s window shown as the % share
%           of total 1-45 Hz power in each of the 10 bands (each column sums to 100).
%   PART 2  fMRI: the four default mode nodes (mPFC, PCC, LIPC, RIPC), z-scored, one row per volume.
%   PART 3  Total: mean % share of each band over the whole EEG rest segment.
%
% Input : results/psiconnect_sub-PC002.mat (from ../EFP-NeuroBOLT/export_psiconnect_one_mat.py)
%         Pz voltage in microvolts, 500 Hz, as recorded (reference FCz, no artefact cleaning), about 300 s.
% Output: Command Window, and results/psiconnect_sub-PC002_grid.txt
% Check : PART 3 should read 1-2: 12.4  3-5: 7.6  6-7: 13.5  8-9: 30.8  10-12: 19.3  13-14: 2.9
%         15-18: 6.5  19-22: 3.6  23-28: 1.9  29-45: 1.6  (Python, same file and same steps).
% Needs : base MATLAB only.
% Status: UNTESTED in MATLAB (written 2026-10-04).

clear;
PROJ = '/path/to/project/EFP-Confounds';
S = load(fullfile(PROJ, 'results', 'psiconnect_sub-PC002.mat'));
sub = strtrim(S.subject); fs = double(S.fs); v = double(S.voltage_uV(:));
bands = double(S.bands); nb = size(bands, 1); TR = double(S.fmri_TR);
labels = arrayfun(@(j) sprintf('%g-%g Hz', bands(j, 1), bands(j, 2)), 1:nb, 'UniformOutput', false);

%% EEG: 45 numbers per 0.5 s window (1 s periodic Hann, mean removed, one-sided power density)
n = round(fs); hop = round(fs / 2);
h = 0.5 - 0.5 * cos(2 * pi * (0:n-1)' / n);
starts = 1:hop:(numel(v) - n + 1);
f = (0:n/2) * fs / n; keep = f >= 1 & f <= 45; freqs = f(keep);
power = zeros(numel(starts), nnz(keep));
for k = 1:numel(starts)
    seg = v(starts(k):starts(k) + n - 1);
    X = fft((seg - mean(seg)) .* h);
    p = abs(X(1:n/2 + 1)).^2 / (fs * sum(h.^2)); p(2:end-1) = 2 * p(2:end-1);
    power(k, :) = p(keep);
end
wt = (starts' - 1 + n/2) / fs;                       % window centre, seconds into the rest segment

%% 45 -> 10 bands -> % share per window
bp = zeros(numel(starts), nb);
for j = 1:nb
    bp(:, j) = sum(power(:, freqs >= bands(j, 1) & freqs <= bands(j, 2)), 2);
end
share = 100 * bp ./ sum(bp, 2);

outFile = fullfile(PROJ, 'results', [sub '_grid.txt']);
if exist(outFile, 'file'), delete(outFile); end
diary(outFile);

fprintf('%s  PsiConnect baseline rest. EEG and fMRI were recorded on different occasions: NOT paired.\n', sub);
fprintf('\nPART 1  EEG at Pz, %% share of 1-45 Hz power per 0.5 s window, blocks of %.2f s (one fMRI-image length)\n', TR);
nBlocks = floor(wt(end) / TR);
for k = 1:nBlocks
    in = find(wt >= (k - 1) * TR & wt < k * TR);
    if isempty(in), continue; end
    fprintf('\nEEG BLOCK %d   %.2f to %.2f s\n', k, (k - 1) * TR, k * TR);
    fprintf('  %-12s', 'EEG at Pz'); fprintf('%8.1fs', wt(in)); fprintf('\n');
    for j = nb:-1:1
        fprintf('  %-12s', labels{j}); fprintf('%8.1f%%', share(in, j)); fprintf('\n');
    end
end

fprintf('\nPART 2  fMRI (separate session), four default mode nodes, z-scored, TR %.2f s\n', TR);
F = double(S.fmri); F = (F - mean(F)) ./ std(F);
nodes = cellstr(S.nodes);
fprintf('  %-8s%-9s', 'volume', 'time_s'); fprintf('%8s', nodes{:}); fprintf('\n');
for k = 1:size(F, 1)
    fprintf('  %-8d%-9.2f', k, (k - 1) * TR); fprintf('%+8.2f', F(k, :)); fprintf('\n');
end

meanShare = mean(share, 1);
fprintf('\nPART 3  TOTAL over the whole EEG rest segment (%.0f s, %d windows): mean %% share of each band\n', ...
    numel(v) / fs, numel(starts));
for j = nb:-1:1
    fprintf('  %-12s%6.1f%%  %s\n', labels{j}, meanShare(j), repmat('#', 1, round(meanShare(j))));
end
fprintf('  %-12s%6.1f%%\n', 'sum', sum(meanShare));
diary off
fprintf('\nsaved %s\n', outFile);
