import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useAnimationFrame } from "motion/react";
import { animated, useSprings, useTrail } from "@react-spring/web";
import PIPE from "../shared/pipeline.json";
import { Cites, Head, spring, stagger } from "../shared/primitives.jsx";
import { Head1020 } from "../shared/charts.jsx";
import { BOLD_COLOR, EEG_COLOR, TimeAxis } from "../shared/signals.jsx";

const G = PIPE.gradcpt;
const RAW = G.raw_uv;
const RAW_S = RAW.length / G.raw_hz;
const PIECE_START = G.piece_centre_s - 0.5 - G.raw_from_s;          // seconds into the drawn stretch
const PIECES = Math.round((G.seconds - 1) / 0.5) + 1;
const fmtInt = (n) => Math.round(n).toLocaleString("en-GB");

/* A stretch of the real voltage at Pz. */
function rawPath(width, height, from = 0, to = RAW_S, scale = 1) {
  const a = Math.floor(from * G.raw_hz), b = Math.min(RAW.length, Math.ceil(to * G.raw_hz));
  const peak = Math.max(...RAW.map(Math.abs));
  let d = "";
  for (let i = a; i < b; i += 1) {
    const x = ((i - a) / (b - a - 1)) * width;
    const y = height / 2 - (RAW[i] / peak) * (height / 2 - 4) * scale;
    d += `${i === a ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/* ------------------------------------------------------------------ title */
const STEPS = [
  ["What arrives", "a table of voltages, 5,000 per second, per electrode"],
  ["Chop into pieces", "1 second long, a new one every half second"],
  ["Fourier transform", "each piece split into the strength of each rhythm"],
  ["Ten bands", "neighbouring rhythms added together; log, cap, rescale"],
  ["Onto the fMRI clock", "scanner markers line each image up with the EEG"],
];

export function Title() {
  const trail = useTrail(STEPS.length, { from: { o: 0, x: 26 }, to: { o: 1, x: 0 }, delay: 900, config: { tension: 150, friction: 20 } });
  return (
    <>
      <div className="abs" style={{ left: 90, top: 132, width: 760 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>Master thesis / the method, slowly</motion.div>
        <motion.h1 style={{ margin: "18px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: 92, lineHeight: 0.95 }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, delay: 0.5, ease: [0.3, 0, 0.2, 1] }}>
          From <span className="cool-text">EEG voltage</span> to the <span className="hot-text">fMRI clock</span>
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 26, width: 680 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1.1 }}>
          How a recording of voltages becomes ten band strengths every half second, how those are lined up with one fMRI image every two seconds, and what was learned from the NeuroBOLT dataset along the way.
        </motion.p>
      </div>
      <motion.svg className="abs" style={{ left: 90, top: 600 }} width="700" height="120" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.4 }}>
        <motion.path d={rawPath(700, 120)} fill="none" stroke={EEG_COLOR} strokeWidth="1" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 1.4 }} />
      </motion.svg>
      <div className="plot-note" style={{ left: 90, top: 730 }}>real data: 3 seconds of voltage at Pz, gradCPT sub-013, eyes closed</div>
      <div className="abs" style={{ left: 900, top: 150, width: 610 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>Five steps, then NeuroBOLT</motion.div>
        <ol className="topics" style={{ marginTop: 14 }}>
          {STEPS.map(([head, sub], i) => (
            <animated.li key={head} style={{ opacity: trail[i].o, transform: trail[i].x.to((x) => `translateX(${x}px)`) }}>
              <span className="num">{String(i + 1).padStart(2, "0")}</span>
              <span><b>{head}</b><br />{sub}</span>
            </animated.li>
          ))}
        </ol>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ 1. what arrives */
const ROWS_SHOWN = 12;

export function Arrives({ step }) {
  const labels = [...G.labels_sample.slice(0, 10), "...", "Pz"];
  return (
    <>
      <Head eyebrow={["Step 1", "what arrives in the EEG file"]} title="A table of voltages" strand="E" />
      <div className="abs" style={{ left: 90, top: 250, width: 660 }}>
        {labels.map((label, i) => {
          const pz = label === "Pz";
          return (
            <motion.div key={label + i} style={{ display: "grid", gridTemplateColumns: "70px 1fr", alignItems: "center", height: 25, borderBottom: "1px solid var(--line)" }}
              initial={{ opacity: 0, x: -12 }} animate={{ opacity: pz && step >= 1 ? 1 : pz ? 0.35 : step >= 1 ? 0.3 : 1, x: 0 }} transition={stagger(i, 0.4, 0.04)}>
              <span className="mono" style={{ fontSize: 13, color: pz ? "var(--cool-3)" : "var(--grey-1)" }}>{label === "..." ? "" : `${label === "Pz" ? G.pz_row : i + 1}  ${label}`}</span>
              <div className="mono" style={{ fontSize: 11.5, color: pz ? "var(--cool-3)" : "var(--grey-2)", overflow: "hidden", whiteSpace: "nowrap" }}>
                {label === "..." ? "rows 11 to 64" : pz ? `${RAW.slice(0, 8).map((v) => v.toFixed(1)).join("   ")}  ...` : `${fmtInt(G.samples_per_channel)} numbers`}
              </div>
            </motion.div>
          );
        })}
        <div className="plot-note" style={{ position: "static", marginTop: 10 }}>each row an electrode, each column one moment. the Pz row shows its first real values from 100 s, in microvolts</div>
      </div>
      <div className="abs" style={{ left: 800, top: 250, width: 710 }}>
        {[
          ["Electrodes", `${G.channels} rows (63 on the scalp, 1 heart channel)`],
          ["Speed", `${fmtInt(G.rate_hz)} voltages per second, per electrode`],
          ["Length", `${G.seconds} s: ${fmtInt(G.samples_per_channel)} numbers per row`],
          ["Kept", `one row: Pz, row ${G.pz_row} of ${G.channels}`],
          ["Markers", `"TR" written ${G.markers} times, ${G.marker_spacing_s.toFixed(1)} s apart, first at ${G.first_marker_s} s: one per fMRI image`],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ display: "grid", gridTemplateColumns: "150px 1fr", padding: "11px 0", borderBottom: "1px solid var(--line)" }}
            initial={{ opacity: 0, x: 16 }} animate={{ opacity: i < 3 || step >= 1 ? 1 : 0.15, x: 0 }} transition={stagger(i, 0.6, 0.08)}>
            <span className="eyebrow" style={{ paddingTop: 4, color: "var(--cool-3)" }}>{head}</span>
            <span className="p" style={{ fontSize: 20 }}>{text}</span>
          </motion.div>
        ))}
      </div>
      <motion.div className="abs" style={{ left: 800, top: 620, width: 710 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        <Head1020 size={180} />
      </motion.div>
      <motion.p className="p abs" style={{ left: 1000, top: 650, width: 510, fontSize: 18 }} animate={{ opacity: step >= 1 ? 1 : 0 }}>
        Pz: P for parietal, z for the midline. The code finds the row whose label is "Pz" and keeps only that row.
      </motion.p>
      <Cites keys={["cha2026", "delorme2004", "oostenveld2001", "allen2000"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 2. chop */
const CHOP_W = 1420;
const CHOP_H = 220;

export function Chop() {
  const x = (t) => (t / RAW_S) * CHOP_W;
  const box = useRef(null);
  const label = useRef(null);
  useAnimationFrame((ms) => {
    const k = Math.floor(ms / 700) % (Math.floor((RAW_S - 1) / 0.5) + 1);
    box.current?.setAttribute("x", x(k * 0.5));
    if (label.current) label.current.textContent = `piece ${k + 1}: ${(G.raw_from_s + k * 0.5).toFixed(1)} to ${(G.raw_from_s + k * 0.5 + 1).toFixed(1)} s`;
  });
  return (
    <>
      <Head eyebrow={["Step 2", "cut the line into pieces"]} title="1-second pieces, every half second" strand="E" size={64} />
      <svg className="abs" style={{ left: 90, top: 280, overflow: "visible" }} width={CHOP_W} height={CHOP_H + 60}>
        {Array.from({ length: Math.floor((RAW_S - 1) / 0.5) + 1 }, (_, k) => (
          <rect key={k} x={x(k * 0.5)} y={k % 2 ? 6 : 0} width={x(1)} height={CHOP_H - 6} fill="none" stroke="var(--grey-3)" strokeDasharray="3 4" />
        ))}
        <path d={rawPath(CHOP_W, CHOP_H)} fill="none" stroke={EEG_COLOR} strokeWidth="1" />
        <rect ref={box} y="0" width={x(1)} height={CHOP_H} fill="color-mix(in srgb, var(--cool-3) 14%, transparent)" stroke={EEG_COLOR} strokeWidth="2" />
        <text ref={label} x="0" y="-12" fill="var(--fg)" fontFamily="var(--mono)" fontSize="15" />
        <TimeAxis x={(t) => x(t - G.raw_from_s)} y={CHOP_H + 10} t0={G.raw_from_s} t1={G.raw_from_s + RAW_S} every={0.5} label="seconds into the recording" />
      </svg>
      <div className="abs" style={{ left: 90, top: 620, width: 1420, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 30 }}>
        {[[`${fmtInt(G.rate_hz)}`, "voltages in each piece"], ["50%", "overlap: each moment sits in two pieces"], [`about ${fmtInt(PIECES)}`, `pieces in ${G.seconds} s of recording`]].map(([big, small], i) => (
          <motion.div key={small} className="fact" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={stagger(i, 0.8, 0.12)}><b>{big}</b><span>{small}</span></motion.div>
        ))}
      </div>
      <div className="plot-note" style={{ left: 90, top: 760, width: 1420 }}>real voltage at Pz, gradCPT sub-013, {G.raw_from_s} to {G.raw_from_s + RAW_S} s. why 1 s: long enough to tell rhythms 1 Hz apart, short enough to follow change. why every 0.5 s: four EEG values per 2 s fMRI image</div>
    </>
  );
}

/* ------------------------------------------------------------------ 3. Fourier transform */
const SPEC_W = 700;
const SPEC_H = 330;

function Spectrum({ on }) {
  const f = G.piece_freqs, p = G.piece_power;
  const logs = p.map((v) => Math.log10(Math.max(v, 1e-3)));
  const lo = Math.min(...logs), hi = Math.max(...logs);
  const bw = SPEC_W / f.length;
  const springs = useSprings(f.length, f.map((_, i) => ({ h: on ? ((logs[i] - lo) / (hi - lo)) * (SPEC_H - 40) + 6 : 0, delay: 200 + i * 25, config: { tension: 170, friction: 20 } })));
  return (
    <svg width={SPEC_W} height={SPEC_H + 50} style={{ display: "block", overflow: "visible" }}>
      {springs.map((s, i) => (
        <animated.rect key={f[i]} x={i * bw + 1} width={bw - 2} y={s.h.to((h) => SPEC_H - h)} height={s.h} fill={f[i] >= 8 && f[i] <= 12 ? "var(--cool-3)" : "var(--grey-1)"} />
      ))}
      <TimeAxis x={(hz) => (hz - 0.5) * bw} y={SPEC_H + 4} t0={1} t1={45} every={4} label="rhythm, cycles per second (Hz)" />
      <text className="axis-label" x="0" y="-8">STRENGTH (LOG SCALE)</text>
    </svg>
  );
}

const SINES = [[2, 1], [10, 0.7], [21, 0.35]];
const sinePath = (hz, amp, w, h) => Array.from({ length: 301 }, (_, i) => `${i ? "L" : "M"}${(i / 300 * w).toFixed(1)} ${(h / 2 - Math.sin(2 * Math.PI * hz * i / 300) * amp * (h / 2 - 2)).toFixed(1)}`).join("");

export function Fourier({ step }) {
  const pieceW = 600;
  return (
    <>
      <Head eyebrow={["Step 3", "the Fourier transform, one piece at a time"]} title="Split each second into its rhythms" strand="E" size={64} />
      <div className="abs" style={{ left: 90, top: 250, width: pieceW }}>
        <div className="eyebrow">One real 1-second piece ({(G.piece_centre_s - 0.5).toFixed(1)} to {(G.piece_centre_s + 0.5).toFixed(1)} s)</div>
        <svg width={pieceW} height="130" style={{ display: "block", marginTop: 8 }}>
          <path d={rawPath(pieceW, 130, PIECE_START, PIECE_START + 1, 1)} fill="none" stroke={EEG_COLOR} strokeWidth="1.3" />
          <motion.path d={Array.from({ length: 201 }, (_, i) => `${i ? "L" : "M"}${(i / 200 * pieceW).toFixed(1)} ${(128 - Math.sin(Math.PI * i / 200) ** 2 * 120).toFixed(1)}`).join("")}
            fill="none" stroke={BOLD_COLOR} strokeWidth="2" strokeDasharray="5 5" animate={{ opacity: step >= 1 ? 1 : 0 }} />
        </svg>
        <motion.div className="plot-note" style={{ position: "static" }} animate={{ opacity: step >= 1 ? 1 : 0 }}>dashed: the Hann taper, which fades each piece's edges to zero before the transform</motion.div>
        <div className="eyebrow" style={{ marginTop: 22 }}>The idea: a mix is a sum of steady waves</div>
        {SINES.map(([hz, amp]) => (
          <div key={hz} style={{ display: "grid", gridTemplateColumns: "80px 1fr", alignItems: "center" }}>
            <span className="mono" style={{ fontSize: 13, color: "var(--grey-1)" }}>{hz} Hz</span>
            <svg width={pieceW - 80} height="34"><path d={sinePath(hz, amp, pieceW - 80, 34)} fill="none" stroke="var(--grey-1)" strokeWidth="1.2" /></svg>
          </div>
        ))}
        <div className="plot-note" style={{ position: "static" }}>three steady waves drawn for the idea; real EEG mixes every rate at once</div>
      </div>
      <div className="abs" style={{ left: 810, top: 262 }}>
        <div className="eyebrow" style={{ marginBottom: 18 }}>What the transform gives for that piece (real)</div>
        <Spectrum on />
      </div>
      <motion.div className="abs eq" style={{ left: 90, top: 742, width: 1420, fontSize: 19 }} animate={{ opacity: step >= 2 ? 1 : 0 }}>
        strength at f = | sum over the piece of ( taper x voltage x a wave at f ) |<sup>2</sup>
        <span className="mono" style={{ fontSize: 13, color: "var(--grey-2)", marginLeft: 20 }}>45 numbers, 1 to 45 Hz, for every piece. This is the only Fourier step in the whole method.</span>
      </motion.div>
      <Cites keys={["cooley1965", "harris1978"]} />
    </>
  );
}

/* ------------------------------------------------------------------ 4. ten bands */
const N = PIPE.neurobolt;
const EDGES = N.edges;
const BAND_COLOURS = ["var(--cool-1)", "var(--cool-2)", "var(--cool-3)", "var(--hot-3)", "var(--hot-2)", "var(--hot-1)", "var(--grey-1)", "var(--grey-2)", "var(--cool-2)", "var(--hot-2)"];

export function BandSpectrum({ width = 700, height = 300, on = true }) {
  const f = N.freqs, s = N.mean_log;
  const lo = Math.min(...s), hi = Math.max(...s);
  const x = (hz) => ((hz - 1) / 44) * width;
  const y = (v) => height - ((v - lo) / (hi - lo)) * (height - 20);
  const areas = EDGES.map(([a, b], k) => {
    const pts = f.map((hz, i) => [hz, s[i]]).filter(([hz]) => hz >= a - 0.5 && hz <= b + 0.5).map(([hz, v]) => [Math.min(Math.max(hz, a - 0.5), b + 0.5), v]);
    const d = `M${x(pts[0][0])} ${height} ` + pts.map(([hz, v]) => `L${x(hz)} ${y(v)}`).join(" ") + ` L${x(pts[pts.length - 1][0])} ${height} Z`;
    return { k, d, mid: (a + b) / 2, label: `${a}-${b}` };
  });
  return (
    <svg width={width} height={height + 54} style={{ display: "block", overflow: "visible" }}>
      {areas.map((a) => (
        <motion.path key={a.k} d={a.d} fill={BAND_COLOURS[a.k]} fillOpacity="0.55" stroke="var(--bg)" strokeWidth="1.5"
          initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={{ delay: 0.3 + a.k * 0.12 }} />
      ))}
      <path d={f.map((hz, i) => `${i ? "L" : "M"}${x(hz)} ${y(s[i])}`).join(" ")} fill="none" stroke="var(--fg)" strokeWidth="2" />
      {areas.map((a) => (
        <text key={`t${a.k}`} x={x(a.mid)} y={height + 18} textAnchor="middle" fontFamily="var(--mono)" fontSize="10.5" fill="var(--grey-1)">{a.label}</text>
      ))}
      <text className="axis-label" x={width} y={height + 40} textAnchor="end">BAND, Hz</text>
      <text className="axis-label" x="0" y="-6">AVERAGE LOG POWER AT Pz, NEUROBOLT, {N.scans} SCANS</text>
    </svg>
  );
}

export function Bands({ step }) {
  return (
    <>
      <Head eyebrow={["Step 4", "from 45 rhythms to 10 bands"]} title="Neighbouring rhythms added into ten bands" strand="E" size={60} />
      <div className="abs" style={{ left: 90, top: 270 }}><BandSpectrum width={760} height={300} /></div>
      <div className="abs" style={{ left: 920, top: 262, width: 590 }}>
        {[
          ["Add up", "Each piece's 45 strengths are summed inside each band. The ten band edges are the same for every person and every dataset."],
          ["Logarithm", "Strengths span a thousandfold; the log makes a doubling count the same at any level."],
          ["Cap spikes", "Any value beyond 4 robust standard deviations is pulled back to that limit, so one leftover artefact cannot dominate."],
          ["Rescale", "Each band is shifted and scaled to average 0 with spread 1 over the recording, so people and caps can be compared."],
        ].map(([head, text], i) => (
          <motion.div key={head} style={{ padding: "11px 0", borderBottom: "1px solid var(--line)" }} initial={{ opacity: 0, x: 16 }} animate={{ opacity: step >= (i ? 1 : 0) ? 1 : 0.15, x: 0 }} transition={stagger(i, 0.5, 0.1)}>
            <div className="eyebrow" style={{ color: "var(--cool-3)", marginBottom: 4 }}>{head}</div>
            <div className="p" style={{ fontSize: 18.5 }}>{text}</div>
          </motion.div>
        ))}
      </div>
      <div className="plot-note" style={{ left: 90, top: 660, width: 760 }}>each coloured slice holds an equal share of the area under the curve: that is how the ten edges were chosen (slide 11)</div>
      <Cites keys={["meirhasson2016"]} />
    </>
  );
}

/* ------------------------------------------------------------------ the result: a table of ten bands */
function BandImage({ width, height }) {
  const ref = useRef(null);
  const T = PIPE.ten;
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const css = getComputedStyle(canvas);
    const hot = css.getPropertyValue("--hot-3").trim();
    const cool = css.getPropertyValue("--cool-2").trim();
    const cw = width / T.rows, rh = height / T.bands.length;
    T.z.forEach((row, t) => row.forEach((v, b) => {
      const a = Math.min(Math.abs(v) / 2.5, 1);
      ctx.fillStyle = v >= 0 ? hot : cool;
      ctx.globalAlpha = a;
      ctx.fillRect(t * cw, b * rh, Math.ceil(cw), rh - 1);
    }));
  }, [width, height]);
  return <canvas ref={ref} width={width} height={height} style={{ display: "block" }} />;
}

export function BandTable() {
  const T = PIPE.ten;
  return (
    <>
      <Head eyebrow={["The result of steps 2 to 4", "one person, the whole recording"]} title={`${T.rows} rows of 10 numbers`} strand="E" />
      <div className="abs" style={{ left: 200, top: 270 }}>
        <motion.div initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 2.4, delay: 0.5, ease: "linear" }}>
          <BandImage width={1300} height={330} />
        </motion.div>
      </div>
      {T.bands.map((b, i) => (
        <div key={b} className="mono abs" style={{ left: 90, top: 270 + i * 33 + 9, width: 100, fontSize: 12, color: "var(--grey-1)", textAlign: "right" }}>{b.replace("Hz", " Hz")}</div>
      ))}
      <svg className="abs" style={{ left: 200, top: 610, overflow: "visible" }} width="1300" height="40">
        <TimeAxis x={(t) => (t / (T.rows * 0.5)) * 1300} y={4} t0={0} t1={T.rows * 0.5} every={50} label="seconds into the recording (one column every half second)" />
      </svg>
      <motion.p className="p abs" style={{ left: 90, top: 700, width: 1420, fontSize: 20 }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.8 }}>
        <b>From about 2 million voltages to {T.rows * 10} numbers.</b> Warm: that band stronger than usual for this person; cool: weaker. This table is what every later step works with.
      </motion.p>
      <div className="plot-note" style={{ left: 90, top: 768, width: 1420 }}>real data: gradCPT sub-013, eyes closed, Pz, standardised log band power</div>
    </>
  );
}

/* ------------------------------------------------------------------ 5. onto the fMRI clock */
const T0 = 74;
const T1 = 116;
const TL_W = 1420;
const IMAGE_MARK = 107.2;            // a real marker time for this person: 13.2 + 2 x 47
const LAGS = Array.from({ length: 16 }, (_, j) => j * 2);

export function Clock({ step }) {
  const x = (t) => ((t - T0) / (T1 - T0)) * TL_W;
  const stamp = IMAGE_MARK + 1.0;
  const [lag, setLag] = useState(8);
  useAnimationFrame((ms) => {
    if (step < 2) return;
    const next = LAGS[Math.floor(ms / 900) % LAGS.length];
    if (next !== lag) setLag(next);
  });
  const shown = step >= 2 ? lag : 8;
  const rows = useMemo(() => Array.from({ length: (T1 - T0) * 2 + 1 }, (_, i) => T0 + i * 0.5), []);
  const marks = useMemo(() => Array.from({ length: 30 }, (_, k) => G.first_marker_s + 2 * k + 2 * 28).filter((t) => t >= T0 && t <= T1), []);
  const inImage = (t) => t >= stamp - 1 && t < stamp + 1;
  const inLook = (t) => t >= stamp - shown - 1 && t < stamp - shown + 1;
  return (
    <>
      <Head eyebrow={["Step 5", "lining the EEG up with each fMRI image"]} title="Fast rows, slow images, one clock" size={64} />
      <svg className="abs" style={{ left: 90, top: 270, overflow: "visible" }} width={TL_W} height="300">
        <text className="axis-label" x="0" y="0" style={{ fill: EEG_COLOR }}>EEG ROWS: ONE EVERY 0.5 s</text>
        {rows.map((t) => (
          <rect key={t} x={x(t) - 3} y="14" width="6" height="56" rx="1"
            fill={(step >= 1 && inImage(t)) || (step >= 1 && inLook(t)) ? EEG_COLOR : "var(--grey-3)"} opacity={(step >= 1 && (inImage(t) || inLook(t))) ? 1 : 0.6} />
        ))}
        <text className="axis-label" x="0" y="110" style={{ fill: BOLD_COLOR }}>fMRI IMAGES: ONE EVERY 2 s, PLACED BY THE "TR" MARKERS</text>
        {marks.map((m) => (
          <g key={m}>
            <rect x={x(m)} y="122" width={x(m + 2) - x(m) - 3} height="44" fill={Math.abs(m - IMAGE_MARK) < 0.01 && step >= 1 ? BOLD_COLOR : "color-mix(in srgb, var(--hot-3) 22%, transparent)"} />
            <line x1={x(m)} x2={x(m)} y1="112" y2="176" stroke="var(--fg)" strokeWidth="1" />
          </g>
        ))}
        <motion.g animate={{ opacity: step >= 1 ? 1 : 0 }}>
          <line x1={x(stamp)} x2={x(stamp)} y1="10" y2="196" stroke="var(--fg)" strokeDasharray="3 4" />
          <text x={x(stamp) + 6} y="212" fill="var(--fg)" fontFamily="var(--mono)" fontSize="13">image stamped at {stamp.toFixed(1)} s</text>
          <motion.rect animate={{ x: x(stamp - shown - 1) }} transition={{ type: "spring", stiffness: 140, damping: 20 }} y="6" width={x(T0 + 2)} height="72" fill="none" stroke={EEG_COLOR} strokeWidth="2.5" />
          <motion.text animate={{ x: x(stamp - shown - 1) }} transition={{ type: "spring", stiffness: 140, damping: 20 }} y="96" fill={EEG_COLOR} fontFamily="var(--mono)" fontSize="13">look back {shown} s: average of these rows</motion.text>
        </motion.g>
        <TimeAxis x={x} y={250} t0={T0} t1={T1} every={4} minor={1} label="seconds on the EEG clock" />
      </svg>
      <div className="abs" style={{ left: 90, top: 600, width: 1420, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 28 }}>
        {[
          ["The markers", `Each "TR" marker is the moment an image began. The image is stamped at its middle: marker + 1.0 s (half of 2.0 s).`],
          ["Same moment", "The four EEG rows inside that image's 2 seconds are the EEG at the same moment."],
          ["Looking back", "For every image, the EEG index is averaged 0, 2, 4 ... 30 s earlier: 16 numbers per image. Which look-back matches the fMRI best is the delay."],
        ].map(([head, text], i) => (
          <motion.div key={head} className="card" style={{ position: "relative", height: 150 }} initial={{ opacity: 0, y: 16 }} animate={{ opacity: step >= i ? 1 : 0.15, y: 0 }} transition={spring}>
            <b style={{ fontSize: 22 }}>{head}</b><p>{text}</p>
          </motion.div>
        ))}
      </div>
      <div className="plot-note" style={{ left: 90, top: 772, width: 1420 }}>marker times are this person's real ones (first at {G.first_marker_s} s, then every {G.marker_spacing_s.toFixed(1)} s)</div>
    </>
  );
}
