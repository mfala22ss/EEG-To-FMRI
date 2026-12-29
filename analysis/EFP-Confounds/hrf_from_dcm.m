function hrf_from_dcm(roots)
% HRF_FROM_DCM  The blood response in every fitted resting-state DCM on this Mac.
%
% No EEG and no prediction. Each spectral DCM that has already been fitted
% stores the blood (haemodynamic) response it estimated for every region of
% every person. This reads those files and describes how the response differs
% between people.
%
% From each DCM file, for each region:
%   peak_s        seconds until the region's BOLD response is highest
%   half_rise_s   seconds until it is half way up
%   dip_share     how far it dips below zero afterwards, as a share of the rise
%   transit_s     blood transit time, 2.00*exp(Ep.transit)   (spm_fx_fmri.m line 188)
%   decay_per_s   signal decay rate, 0.64*exp(Ep.decay)      (spm_fx_fmri.m line 184)
%   epsilon       ratio of intra- to extra-vascular signal, exp(Ep.epsilon) (spm_gx_fmri.m line 33)
% The response curve is DCM.H1(:,i,i): region i's BOLD response to its own
% input, 32 points half a second apart (spm_dcm_fmri_csd.m lines 220 to 221, 268, 289).
%
% Usage (from this folder):
%   hrf_from_dcm                       % every default location below
%   hrf_from_dcm({'My label', '/path/to/folder'})
%
% Writes results/HRF_FROM_DCM.txt, results/hrf_from_dcm.csv, results/hrf_from_dcm.png.
% Runs are never pooled: each folder and each model name is summarised on its own.
%
% Status: UNTESTED (written 2026-10-02; MATLAB is run by the user, so this has
% not been executed). Expect a first-run error or two.

PROJ = '/path/to/project';
if nargin < 1
    roots = {'PsiConnect',                   '/path/to/datasets/psiconnect/derived/fmri'; ...
             'ds000030 (archived runs)',     fullfile(PROJ, 'Old DCM ', 'runs'); ...
             'ds000030 brainstem (older)',   '/path/to/datasets/spdcm'};
end
MIN_PEOPLE = 5;                 % groups smaller than this are counted, not summarised
TEXTBOOK_S = 5;                 % peak of SPM's standard response
here   = fileparts(mfilename('fullpath'));
outdir = fullfile(here, 'results');
if ~exist(outdir, 'dir'), mkdir(outdir); end

rows = {};  curves = struct('group', {}, 'region', {}, 't', {}, 'k', {});
skipped = 0;
for r = 1:size(roots, 1)
    files = dir(fullfile(roots{r, 2}, '**', 'DCM*.mat'));
    fprintf('%s: %d DCM files found\n', roots{r, 1}, numel(files));
    for f = 1:numel(files)
        path = fullfile(files(f).folder, files(f).name);
        try
            S = load(path, 'DCM');  D = S.DCM;
            if ~isfield(D, 'H1') || ~isfield(D, 'Ep') || ~isfield(D.Ep, 'transit')
                skipped = skipped + 1;  continue
            end
            H  = D.H1;  n = size(H, 2);
            dt = 0.5;   if isfield(D, 'M') && isfield(D.M, 'dt'), dt = D.M.dt; end
            t  = (0:size(H, 1) - 1)' * dt;
            names = region_names(D, n);
            group = group_label(roots{r, 1}, roots{r, 2}, files(f).folder, files(f).name);
            who   = regexp(path, 'sub-[A-Za-z0-9]+', 'match', 'once');
            if isempty(who), who = files(f).name; end
            transit = full(D.Ep.transit(:));  decay = full(D.Ep.decay(:));  epsilon = full(D.Ep.epsilon(:));
            for i = 1:n
                k = full(H(:, i, i));
                [peak_s, half_rise_s, dip_share] = curve_shape(k, t);
                rows(end + 1, :) = {group, who, names{i}, peak_s, half_rise_s, dip_share, ...
                    2.00 * exp(transit(min(i, end))), 0.64 * exp(decay(min(i, end))), ...
                    exp(epsilon(min(i, end))), D.F}; %#ok<AGROW>
                curves(end + 1) = struct('group', group, 'region', names{i}, 't', t, 'k', k); %#ok<AGROW>
            end
        catch err
            skipped = skipped + 1;
            fprintf('  skipped %s (%s)\n', files(f).name, err.message);
        end
    end
end
if isempty(rows), error('No fitted spectral DCM files with a stored response were found.'); end

T = cell2table(rows, 'VariableNames', {'group', 'person', 'region', 'peak_s', 'half_rise_s', ...
    'dip_share', 'transit_s', 'decay_per_s', 'epsilon', 'free_energy'});
writetable(T, fullfile(outdir, 'hrf_from_dcm.csv'));

% ---------------------------------------------------------------- words
L = {'THE BLOOD RESPONSE IN EVERY FITTED RESTING-STATE MODEL', '', ...
     'Read from the fitted DCM files. No EEG is involved and nothing is predicted.', ...
     sprintf('The textbook response peaks at %d s. Each group below is one folder and one model; groups are never pooled.', TEXTBOOK_S), ''};
groups = unique(T.group, 'stable');
for g = 1:numel(groups)
    G = T(strcmp(T.group, groups{g}), :);
    people = unique(G.person);
    L{end + 1} = repmat('=', 1, 78); %#ok<AGROW>
    L{end + 1} = upper(groups{g}); %#ok<AGROW>
    L{end + 1} = sprintf('People: %d.', numel(people)); %#ok<AGROW>
    if numel(people) < MIN_PEOPLE
        L{end + 1} = sprintf('  Fewer than %d people: not summarised.', MIN_PEOPLE); L{end + 1} = ''; %#ok<AGROW>
        continue
    end
    regions = unique(G.region, 'stable');
    for q = 1:numel(regions)
        R  = G(strcmp(G.region, regions{q}), :);
        pk = R.peak_s(~isnan(R.peak_s));
        if numel(pk) < MIN_PEOPLE
            L{end + 1} = sprintf('  %s: no clear rise in most people; not summarised.', regions{q}); %#ok<AGROW>
            continue
        end
        near = sum(abs(pk - TEXTBOOK_S) <= 1);
        L{end + 1} = sprintf('  %s', regions{q}); %#ok<AGROW>
        L{end + 1} = sprintf('    Peak: typical person %.1f s; middle half of people %.1f to %.1f s; full range %.1f to %.1f s.', ...
            quant(pk, .5), quant(pk, .25), quant(pk, .75), min(pk), max(pk)); %#ok<AGROW>
        L{end + 1} = sprintf('    Within a second of the textbook %d s: %d of %d people. Spread between people: %.2f s (standard deviation).', ...
            TEXTBOOK_S, near, numel(pk), std(pk)); %#ok<AGROW>
        L{end + 1} = sprintf('    Half way up at %.1f s (typical). Dip afterwards: %.0f%% of the rise (typical), inside the 15.5 s the file stores.', ...
            quant(R.half_rise_s, .5), 100 * quant(R.dip_share, .5)); %#ok<AGROW>
        L{end + 1} = sprintf('    Blood transit time %.2f s (middle half %.2f to %.2f); decay rate %.2f per s; signal ratio %.2f.', ...
            quant(R.transit_s, .5), quant(R.transit_s, .25), quant(R.transit_s, .75), ...
            quant(R.decay_per_s, .5), quant(R.epsilon, .5)); %#ok<AGROW>
    end
    L{end + 1} = ''; %#ok<AGROW>
end
L = [L, {repmat('=', 1, 78), 'LIMITS', ...
    '  1. These numbers come from a model fitted to slow resting fMRI, with starting values that pull', ...
    '     every person towards the same response. Differences between people are therefore understated.', ...
    '  2. The stored curve is a region''s BOLD response to its own input inside the fitted network. It', ...
    '     includes the model''s neural dynamics as well as blood flow, so it is not a pure blood curve.', ...
    '  3. The file keeps only the first 15.5 s, so the dip after the peak is cut short.', ...
    '  4. A fit that converged is not a fit that is right. Earlier runs in this project had regions whose', ...
    '     signal turned out to be fluid pulsation. Read each group with its own run notes.', ...
    sprintf('  5. %d files were skipped (no stored response, or could not be read).', skipped)}];
text = strjoin(L, newline);
fid = fopen(fullfile(outdir, 'HRF_FROM_DCM.txt'), 'w');  fprintf(fid, '%s\n', text);  fclose(fid);
fprintf('\n%s\n', text);

% ---------------------------------------------------------------- figure
big = {};
for g = 1:numel(groups)
    if numel(unique(T.person(strcmp(T.group, groups{g})))) >= MIN_PEOPLE, big{end + 1} = groups{g}; end %#ok<AGROW>
end
if ~isempty(big)
    cols = min(3, numel(big));  nrow = ceil(numel(big) / cols);
    fig = figure('Color', 'none', 'Position', [80 80 420 * cols 300 * nrow], 'Visible', 'off');
    for g = 1:numel(big)
        ax = subplot(nrow, cols, g);  hold(ax, 'on');
        C = curves(strcmp({curves.group}, big{g}));
        regions = unique({C.region}, 'stable');
        for q = 1:numel(regions)
            K = [C(strcmp({C.region}, regions{q})).k];
            plot(ax, C(1).t, mean(K, 2), 'LineWidth', 1.6, 'DisplayName', regions{q});
        end
        xline(ax, TEXTBOOK_S, '--', 'HandleVisibility', 'off');
        title(ax, big{g}, 'Interpreter', 'none', 'FontSize', 8);
        xlabel(ax, 'seconds after the input');  ylabel(ax, 'BOLD response (model units)');
        legend(ax, 'Location', 'northeast', 'Interpreter', 'none', 'FontSize', 7);  legend(ax, 'boxoff');
        set(ax, 'Color', 'none');
    end
    exportgraphics(fig, fullfile(outdir, 'hrf_from_dcm.png'), 'BackgroundColor', 'none', 'Resolution', 200);
    close(fig);
end
fprintf('\nTable: %s\n', fullfile(outdir, 'hrf_from_dcm.csv'));
end

% ======================================================================
function [peak_s, half_rise_s, dip_share] = curve_shape(k, t)
% Peak time (refined between samples), time to half the peak, and the dip after it.
peak_s = NaN;  half_rise_s = NaN;  dip_share = NaN;
[top, ip] = max(k);
if top <= 0 || ip == 1 || ip == numel(k), return, end
dt    = t(2) - t(1);
bend  = k(ip - 1) - 2 * k(ip) + k(ip + 1);
shift = 0;  if bend ~= 0, shift = 0.5 * (k(ip - 1) - k(ip + 1)) / bend; end
peak_s = t(ip) + shift * dt;
j = find(k(1:ip) >= top / 2, 1, 'first');
if j > 1
    half_rise_s = t(j - 1) + (top / 2 - k(j - 1)) / (k(j) - k(j - 1)) * dt;
else
    half_rise_s = t(1);
end
dip_share = max(-min(k(ip:end)), 0) / top;
end

function names = region_names(D, n)
names = arrayfun(@(i) sprintf('region %d', i), 1:n, 'UniformOutput', false);
try
    if isfield(D, 'Y') && isfield(D.Y, 'name') && numel(D.Y.name) == n
        names = cellstr(D.Y.name);
    elseif isfield(D, 'xY') && numel(D.xY) == n
        names = arrayfun(@(v) v.name, D.xY, 'UniformOutput', false);
    end
catch
end
names = names(:)';
end

function label = group_label(root_name, root_path, folder, file)
% Dataset name, the run folder inside it, and the model name without the person.
rel   = strrep(folder, root_path, '');
parts = strsplit(rel, filesep);
keep  = ~cellfun(@isempty, parts) & ~strcmp(parts, 'subjects') & ...
        cellfun(@(p) isempty(regexp(p, '^sub-', 'once')), parts);
model = regexprep(file, '(_?sub-[A-Za-z0-9]+)|(\.mat$)', '');
label = strjoin([{root_name}, parts(keep)], ' / ');
label = sprintf('%s | %s', label, model);
end

function v = quant(x, p)
% Quantile by linear interpolation, without the Statistics toolbox.
x = sort(x(~isnan(x)));
if isempty(x), v = NaN; return, end
pos = 1 + (numel(x) - 1) * p;
lo  = floor(pos);  hi = ceil(pos);
v   = x(lo) + (x(hi) - x(lo)) * (pos - lo);
end
