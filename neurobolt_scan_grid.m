% neurobolt_scan_grid.m
% One NeuroBOLT scan, every fMRI image in time order:
%   fMRI DMN and whole brain (z), then the 10 EEG bands at Pz for every 0.5 s window inside the image,
%   each band shown as its % share of total 1-45 Hz power in that window (each column sums to 100).
% Then a total over the first NIMG images: mean % share of each band.
%
% Input : results/neurobolt_sub01-scan01.mat (from export_neurobolt_scan_mat.py)
% Output: printed in the Command Window and saved to results/neurobolt_sub01-scan01_grid.txt
% Needs : base MATLAB only.
% Check : the total for 500 images should read
%         1-2: 12.8  3-5: 7.7  6-7: 4.8  8-9: 28.8  10-12: 37.7  13-14: 1.4  15-18: 2.7  19-22: 1.9  23-28: 1.0  29-45: 1.2
%         (computed in Python from the same file).
% Status: UNTESTED in MATLAB (written 2026-10-04; first run failed in cellfun printing, replaced by diary).

clear;
PROJ = '/path/to/project/EFP-Confounds';
S = load(fullfile(PROJ, 'results', 'neurobolt_sub01-scan01.mat'));
NIMG = 500;                                   % images in the total; set to numel(S.image_start) for all 575

power = double(S.power); freqs = double(S.freqs(:))'; wt = double(S.window_time(:));
st = double(S.image_start(:)); TR = double(S.TR); bands = double(S.bands);
nb = size(bands, 1);
labels = arrayfun(@(j) sprintf('%g-%g Hz', bands(j, 1), bands(j, 2)), 1:nb, 'UniformOutput', false);

% band power per window, then % share of the total (each window sums to 100)
bp = zeros(size(power, 1), nb);
for j = 1:nb
    bp(:, j) = sum(power(:, freqs >= bands(j, 1) & freqs <= bands(j, 2)), 2);
end
share = 100 * bp ./ sum(bp, 2);                % NaN where the window was rejected

outFile = fullfile(PROJ, 'results', [strtrim(S.scan) '_grid.txt']);
if exist(outFile, 'file'), delete(outFile); end
diary(outFile);                                % everything printed below also goes to the file

fprintf('%s  (Pz, %% share of 1-45 Hz power per 0.5 s window)\n', strtrim(S.scan));
for k = 1:numel(st)
    in = find(wt >= st(k) & wt < st(k) + TR);
    fprintf('\nIMAGE %d   %.1f to %.1f s\n', k, st(k), st(k) + TR);
    fprintf('  %-12s%+.2f      fMRI whole brain %+.2f\n', 'fMRI DMN', S.fmri_dmn(k), S.fmri_whole(k));
    fprintf('  %-12s', 'EEG at Pz'); fprintf('%8.1fs', wt(in)); fprintf('\n');
    for j = nb:-1:1                            % fast bands on top, as before
        fprintf('  %-12s', labels{j}); fprintf('%8.1f%%', share(in, j)); fprintf('\n');
    end
end

% total over the first NIMG images
NIMG = min(NIMG, numel(st));
inAll = wt >= st(1) & wt < st(NIMG) + TR & all(isfinite(share), 2);
meanShare = mean(share(inAll, :), 1);
fprintf('\nTOTAL over the first %d images (%d windows): mean %% share of each band\n', NIMG, nnz(inAll));
for j = nb:-1:1
    fprintf('  %-12s%6.1f%%  %s\n', labels{j}, meanShare(j), repmat('#', 1, round(meanShare(j))));
end
fprintf('  %-12s%6.1f%%\n', 'sum', sum(meanShare));
diary off
fprintf('\nsaved %s\n', outFile);
