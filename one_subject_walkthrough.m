% one_subject_walkthrough.m
% One person, every stage on the fMRI clock, done in MATLAB:
%   voltage -> 45 frequencies (1 s Hann windows every 0.5 s) -> normalised -> 10 bands -> fMRI,
%   plus alpha (10-12 Hz) passed through the canonical HRF next to the measured fMRI.
%
% Input : results/one_subject_sub-001.mat, written by export_one_subject_mat.py
%         (heartbeat-cleaned Pz voltage at 250 Hz, DiFuMo fMRI, image times; time 0 = first fMRI image).
% Output: results/one_subject_sub-001_matlab.png and _matlab_per_image.csv
% Needs : base MATLAB only (no Signal Processing or Statistics toolbox).
% Check : the script compares its own 45-frequency power with Python's and prints the difference
%         (Python checked the same formula against scipy: max relative difference 3e-13).
% Status: UNTESTED in MATLAB (written 2026-10-04; formula verified in Python, not run in MATLAB yet).

clear; close all;
PROJ = '/path/to/project/EFP-Confounds';
S = load(fullfile(PROJ, 'results', 'one_subject_sub-001.mat'));
sub = strtrim(S.sub); fs = double(S.fs); TR = double(S.TR);
v = double(S.voltage(:)); vt = double(S.voltage_time(:));
regions = cellstr(S.regions); dmnNames = cellstr(S.dmn_regions);
bands = double(S.bands); imgT = double(S.image_time(:));

%% Stage 2: the 45 numbers (one-sided power spectral density per window)
n = round(1.0 * fs); hop = round(0.5 * fs);                 % 250 samples, step 125
h = 0.5 - 0.5 * cos(2 * pi * (0:n-1)' / n);                 % periodic Hann
starts = 1:hop:(numel(v) - n + 1);
P = zeros(numel(starts), n/2 + 1);
for k = 1:numel(starts)
    seg = v(starts(k):starts(k) + n - 1);
    seg = (seg - mean(seg)) .* h;                            % remove mean, taper
    X = fft(seg);
    p = abs(X(1:n/2 + 1)).^2 / (fs * sum(h.^2));
    p(2:end-1) = 2 * p(2:end-1);                             % fold negative frequencies
    P(k, :) = p;
end
f = (0:n/2) * fs / n;
keep = f >= 1 & f <= 45;
power = P(:, keep); freqs = f(keep);                         % windows x 45
wt = vt(starts + n/2);                                       % window centres, relative to image 1
missing = any(isnan(S.power_python), 2);                     % uncorrected first 4 s, after the scan
power(missing, :) = NaN;
ok = ~missing;
fprintf('MATLAB vs Python power: max relative difference %.2e\n', ...
    max(abs(power(ok, :) - S.power_python(ok, :)) ./ S.power_python(ok, :), [], 'all'));

%% Stage 3: normalised spectrum (each window sums to 1)
relp = power ./ sum(power, 2);

%% Stage 4: the 10 bands (log of summed power, standardised over the session)
B = zeros(size(power, 1), size(bands, 1));
for j = 1:size(bands, 1)
    inBand = freqs >= bands(j, 1) & freqs <= bands(j, 2);
    B(:, j) = log(sum(power(:, inBand), 2));
end
B = (B - mean(B, 1, 'omitnan')) ./ std(B, 0, 1, 'omitnan');
bandLabels = arrayfun(@(j) sprintf('%g-%g', bands(j, 1), bands(j, 2)), 1:size(bands, 1), 'UniformOutput', false);

%% Stage 5: fMRI on the 2 s image clock
zs = @(x) (x - mean(x, 'omitnan')) ./ std(x, 0, 'omitnan');
bold = double(S.bold);
idx = cellfun(@(r) find(strcmp(regions, r)), dmnNames);
dmn = zs(mean(zs(bold(:, idx)), 2));
whole = zs(bold(:, strcmp(regions, 'global signal clean')));
pcc = zs(bold(:, strcmp(regions, 'Cingulate cortex posterior')));

%% Stage 6: alpha x canonical HRF (SPM shape: gamma(6) - gamma(16)/6, peak scaled to 1)
th = (0:0.5:31.5)';
g = @(a) th.^(a - 1) .* exp(-th) / gamma(a);
hrf = g(6) - g(16) / 6; hrf = hrf / max(hrf);
alpha = B(:, all(bands == [10 12], 2)); alpha(isnan(alpha)) = 0;
c = conv(alpha, hrf); c = c(1:numel(alpha));
pred = zs(interp1(wt, c, imgT, 'linear', 'extrap'));
R = corrcoef([pred dmn whole]); rD = R(1, 2); rW = R(1, 3);   % base MATLAB (corr2 needs a toolbox)
fprintf('alpha x HRF vs fMRI: DMN r %+.3f, whole brain r %+.3f (Python gave -0.051, -0.070)\n', rD, rW);

%% Per-image table: the 4 EEG windows inside each 2 s image averaged
T = table((1:numel(imgT))', round(imgT, 2), 'VariableNames', {'image', 'time_s'});
for j = 1:size(bands, 1)
    vals = arrayfun(@(t) mean(B(abs(wt - t) <= TR/2 - 1e-9, j), 'omitnan'), imgT);
    T.(sprintf('band_%g_%gHz', bands(j, 1), bands(j, 2))) = round(vals, 3);
end
T.alpha_x_HRF = round(pred, 3); T.fMRI_DMN = round(dmn, 3);
T.fMRI_whole_brain = round(whole, 3); T.fMRI_PCC = round(pcc, 3);
writetable(T, fullfile(PROJ, 'results', [sub '_matlab_per_image.csv']));
disp(T(51:60, :));

%% Figure
z = [100 130]; zw = wt >= z(1) & wt <= z(2); zi = imgT >= z(1) & imgT <= z(2); zv = vt >= z(1) & vt <= z(2);
fig = figure('Color', 'w', 'Position', [50 50 1100 1400]);
tl = tiledlayout(7, 1, 'TileSpacing', 'compact');
title(tl, sprintf('%s, Gallego-Rudolf eyes-closed rest: from EEG voltage to fMRI on one clock', sub));

nexttile; plot(vt(zv), v(zv), 'Color', [0.2 0.2 0.2], 'LineWidth', 0.4);
ylabel('microvolts'); xlim(z); title('1  Voltage at Pz, 250 samples per second');
nexttile; imagesc(wt(zw), freqs, log(power(zw, :))'); axis xy; colormap(gca, hot); ylabel('Hz'); xlim(z);
title('2  The 45 numbers: power at 1 to 45 Hz per 0.5 s window (log)');
nexttile; imagesc(wt(zw), freqs, relp(zw, :)'); axis xy; colormap(gca, hot); ylabel('Hz'); xlim(z);
q = sort(reshape(relp(zw, :), [], 1)); clim([0 q(round(0.99 * numel(q)))]);   % 99th percentile without a toolbox
title('3  Normalised: each column divided by its sum');
nexttile; imagesc(wt(zw), 1:10, B(zw, :)'); axis xy; colormap(gca, redblue()); clim([-2.5 2.5]); xlim(z);
yticks(1:10); yticklabels(bandLabels); title('4  The 10 bands (log power, standardised)');
nexttile; stairs(imgT(zi) - TR/2, dmn(zi), 'r'); hold on; stairs(imgT(zi) - TR/2, whole(zi), 'b'); xlim(z);
xline(imgT(zi) - TR/2, 'Color', [0.7 0.7 0.7]); legend('fMRI DMN', 'fMRI whole brain');
title('5  fMRI, one value per 2 s image (4 EEG windows per image)');
nexttile; imagesc(wt, 1:10, B'); axis xy; colormap(gca, redblue()); clim([-2.5 2.5]);
yticks(1:10); yticklabels(bandLabels); xlim([imgT(1) - 1, imgT(end) + 1]);
title('6  Whole session: the 10 bands');
nexttile; plot(imgT, pred, 'k', 'LineWidth', 1.2); hold on;
plot(imgT, dmn, 'r'); plot(imgT, whole, 'Color', [0.3 0.5 0.9]);
xlim([imgT(1) - 1, imgT(end) + 1]); xlabel('seconds after the first fMRI image');
legend('alpha (10-12 Hz) x canonical HRF', sprintf('fMRI DMN (r = %+.2f)', rD), ...
    sprintf('fMRI whole brain (r = %+.2f)', rW), 'Location', 'northeast');
title('7  Alpha through the haemodynamic response, next to the measured fMRI');
exportgraphics(fig, fullfile(PROJ, 'results', [sub '_matlab.png']), 'Resolution', 170);

function cm = redblue()
% blue (low) to white to red (high), 256 rows
x = linspace(0, 1, 128)';
cm = [[x x ones(128, 1)]; [ones(128, 1) flipud(x) flipud(x)]];
end
