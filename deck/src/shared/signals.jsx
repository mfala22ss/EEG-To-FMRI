import { useMemo, useRef } from "react";
import { motion, useAnimationFrame } from "motion/react";

export const EEG_COLOR = "var(--cool-3)";
export const BOLD_COLOR = "var(--hot-3)";

/* ---------- the textbook blood response ----------
   SPM's canonical curve (spm_hrf.m, p = [6 16 1 1 6 0 32]): a gamma density with shape 6
   minus one sixth of a gamma density with shape 16, both with rate 1 per second. */
const GAMMA_6 = 120; // (6 - 1)!
const GAMMA_16 = 1307674368000; // (16 - 1)!
const UNDERSHOOT_RATIO = 6;
export const TEXTBOOK_PEAK_S = 5;

export function hrf(t) {
  if (t <= 0) return 0;
  const rise = (t ** 5 * Math.exp(-t)) / GAMMA_6;
  const dip = (t ** 15 * Math.exp(-t)) / GAMMA_16;
  return rise - dip / UNDERSHOOT_RATIO;
}
const HRF_MAX = hrf(TEXTBOOK_PEAK_S);
export const hrfUnit = (t) => hrf(t) / HRF_MAX;
/* The same curve stretched in time so that it peaks at `peak` seconds. */
export const hrfPeakAt = (t, peak) => hrfUnit((t * TEXTBOOK_PEAK_S) / peak);

/* ---------- an EEG-like trace for pictures ----------
   Not data. A 10 Hz rhythm whose strength drifts slowly, plus faster and slower components,
   so the picture has the look of a resting posterior channel. Every slide that uses it says so. */
const RHYTHMS = [
  { hz: 10, gain: 1 }, { hz: 9.1, gain: 0.45 }, { hz: 21, gain: 0.22 }, { hz: 5.3, gain: 0.3 }, { hz: 2.1, gain: 0.36 }, { hz: 33, gain: 0.1 },
];
export function alphaEnvelope(t) {
  return 0.55 + 0.45 * Math.sin(0.5 * t) * Math.sin(0.17 * t + 1.2);
}
export function eegSample(t) {
  const env = alphaEnvelope(t);
  return RHYTHMS.reduce((sum, r, k) => sum + r.gain * (k < 2 ? env : 1) * Math.sin(2 * Math.PI * r.hz * t + k * 1.7), 0);
}

const TRACE_POINTS = 480;

/* A live trace that scrolls like a recorder. The path is written straight to the DOM each frame. */
export function EegTrace({ width = 700, height = 120, seconds = 4, color = EEG_COLOR, speed = 1, strokeWidth = 1.6, gain = 1, fn = eegSample }) {
  const ref = useRef(null);
  const start = useRef(Math.random() * 40);
  const draw = (now) => {
    let d = "";
    for (let i = 0; i < TRACE_POINTS; i += 1) {
      const t = now - seconds + (i / (TRACE_POINTS - 1)) * seconds;
      const y = height / 2 - fn(t) * (height / 5) * gain;
      d += `${i === 0 ? "M" : "L"}${((i / (TRACE_POINTS - 1)) * width).toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };
  useAnimationFrame((ms) => {
    if (ref.current) ref.current.setAttribute("d", draw(start.current + (ms / 1000) * speed));
  });
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <path ref={ref} d={draw(start.current)} fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  );
}

/* ---------- plot frame with a time axis in seconds ---------- */
export function pathOf(fn, { t0, t1, n = 240, x, y }) {
  let d = "";
  for (let i = 0; i <= n; i += 1) {
    const t = t0 + ((t1 - t0) * i) / n;
    d += `${i === 0 ? "M" : "L"}${x(t).toFixed(1)} ${y(fn(t)).toFixed(1)}`;
  }
  return d;
}

export function TimeAxis({ x, y, t0, t1, every = 5, label = "seconds", height = 0, minor }) {
  const ticks = [];
  for (let t = Math.ceil(t0 / every) * every; t <= t1 + 1e-9; t += every) ticks.push(t);
  return (
    <g>
      <line x1={x(t0)} x2={x(t1)} y1={y} y2={y} stroke="var(--grey-3)" />
      {minor && Array.from({ length: Math.floor((t1 - t0) / minor) + 1 }, (_, i) => t0 + i * minor).map((t) => (
        <line key={`m${t}`} x1={x(t)} x2={x(t)} y1={y} y2={y + 4} stroke="var(--grey-3)" />
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={y - height} y2={y + 7} stroke="var(--grey-3)" strokeOpacity={height ? 0.35 : 1} />
          <text className="axis-label" x={x(t)} y={y + 22} textAnchor="middle">{t}</text>
        </g>
      ))}
      <text className="axis-label" x={x(t1)} y={y + 40} textAnchor="end">{label}</text>
    </g>
  );
}

/* The textbook blood response drawn as it unfolds, with optional vertical markers. */
export function HrfPlot({ width = 640, height = 300, tmax = 30, markers = [], delay = 0.6, draw = true, sampleEvery = 0, showSamples = false, label = "seconds after a brief burst of neural activity" }) {
  const pad = { l: 16, r: 16, t: 20, b: 46 };
  const x = (t) => pad.l + (t / tmax) * (width - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (v + 0.25) / 1.3) * (height - pad.t - pad.b);
  const d = useMemo(() => pathOf(hrfUnit, { t0: 0, t1: tmax, x, y }), [width, height, tmax]);
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <line x1={x(0)} x2={x(tmax)} y1={y(0)} y2={y(0)} stroke="var(--grey-3)" strokeDasharray="2 5" />
      <TimeAxis x={x} y={height - pad.b} t0={0} t1={tmax} label={label} />
      <motion.path d={d} fill="none" stroke={BOLD_COLOR} strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: draw ? 1 : 0 }} transition={{ duration: 2.2, delay, ease: [0.3, 0, 0.3, 1] }} />
      {sampleEvery > 0 && Array.from({ length: Math.floor(tmax / sampleEvery) + 1 }, (_, i) => i * sampleEvery).map((ts, i) => (
        <motion.g key={`s${ts}`} initial={{ opacity: 0 }} animate={{ opacity: showSamples ? 1 : 0 }} transition={{ delay: showSamples ? 0.1 + i * 0.05 : 0 }}>
          <line x1={x(ts)} x2={x(ts)} y1={height - pad.b} y2={height - pad.b - 9} stroke="var(--fg)" />
          <circle cx={x(ts)} cy={y(hrfUnit(ts))} r="3.5" fill="var(--bg)" stroke="var(--fg)" strokeWidth="1.5" />
        </motion.g>
      ))}
      {markers.map((m, i) => (
        <motion.g key={m.label} initial={{ opacity: 0 }} animate={{ opacity: m.on === false ? 0 : 1 }} transition={{ delay: m.on === false ? 0 : delay + 1.2 + i * 0.25 }}>
          <line x1={x(m.t)} x2={x(m.t)} y1={y(m.v ?? hrfUnit(m.t))} y2={height - pad.b} stroke={m.color ?? "var(--grey-1)"} strokeDasharray="3 4" />
          <circle cx={x(m.t)} cy={y(m.v ?? hrfUnit(m.t))} r="4.5" fill={m.color ?? "var(--fg)"} />
          <text x={x(m.t) + (m.dx ?? 8)} y={y(m.v ?? hrfUnit(m.t)) + (m.dy ?? -10)} fill={m.color ?? "var(--fg)"} fontFamily="var(--mono)" fontSize="13">{m.label}</text>
        </motion.g>
      ))}
    </svg>
  );
}

/* A brief burst of rhythm at time zero, and the blood signal that follows it.
   The burst is a picture; the curve is the textbook response. */
export function DelayDemo({ width = 760, height = 400, step = 0 }) {
  const tmax = 24;
  const t0 = -3;
  const pad = { l: 20, r: 20, t: 16, b: 48 };
  const mid = 150;
  const x = (t) => pad.l + ((t - t0) / (tmax - t0)) * (width - pad.l - pad.r);
  const yEeg = (v) => 78 - v * 46;
  const yBold = (v) => mid + 28 + (1 - (v + 0.25) / 1.3) * (height - mid - 28 - pad.b);
  const burst = (t) => Math.exp(-((t - 0.5) ** 2) / 0.9) * Math.sin(2 * Math.PI * 2.2 * t) + 0.08 * Math.sin(2 * Math.PI * 1.3 * t + 1);
  const eegPath = useMemo(() => pathOf(burst, { t0, t1: tmax, n: 700, x, y: yEeg }), [width, height]);
  const boldPath = useMemo(() => pathOf(hrfUnit, { t0, t1: tmax, n: 300, x, y: yBold }), [width, height]);
  const loop = { duration: 7, repeat: Infinity, repeatDelay: 1.2, ease: "linear" };
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <text className="axis-label" x={x(t0)} y={22} fill={EEG_COLOR} style={{ fill: EEG_COLOR }}>EEG: A BURST OF RHYTHM</text>
      <text className="axis-label" x={x(t0)} y={mid + 22} style={{ fill: BOLD_COLOR }}>fMRI: THE BLOOD SIGNAL</text>
      <path d={eegPath} fill="none" stroke={EEG_COLOR} strokeWidth="1.8" />
      <line x1={x(t0)} x2={x(tmax)} y1={yBold(0)} y2={yBold(0)} stroke="var(--grey-3)" strokeDasharray="2 5" />
      <motion.path d={boldPath} fill="none" stroke={BOLD_COLOR} strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1, 1] }} transition={{ ...loop, times: [0, 0.92, 1] }} />
      <motion.line y1={pad.t + 14} y2={height - pad.b} stroke="var(--fg)" strokeOpacity="0.55"
        initial={{ x1: x(t0), x2: x(t0) }} animate={{ x1: [x(t0), x(tmax)], x2: [x(t0), x(tmax)] }} transition={loop} />
      <TimeAxis x={x} y={height - pad.b} t0={0} t1={tmax} every={4} label="seconds after the burst" />
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 0.5 }}>
        <line x1={x(0.5)} x2={x(0.5)} y1={yEeg(0)} y2={mid + 4} stroke={EEG_COLOR} strokeDasharray="3 4" />
        <line x1={x(TEXTBOOK_PEAK_S)} x2={x(TEXTBOOK_PEAK_S)} y1={mid + 4} y2={yBold(1)} stroke={BOLD_COLOR} strokeDasharray="3 4" />
        <line x1={x(0.5)} x2={x(TEXTBOOK_PEAK_S)} y1={mid + 4} y2={mid + 4} stroke="var(--fg)" />
        <text x={(x(0.5) + x(TEXTBOOK_PEAK_S)) / 2} y={mid - 4} textAnchor="middle" fill="var(--fg)" fontFamily="var(--mono)" fontSize="14">DELAY: HOW MANY SECONDS?</text>
      </motion.g>
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: step >= 2 ? 1 : 0 }} transition={{ duration: 0.5 }}>
        <text x={x(11)} y={yBold(0.62)} fill={BOLD_COLOR} fontFamily="var(--mono)" fontSize="13">slower and wider</text>
        <text x={x(12.2)} y={yBold(-0.21)} fill={BOLD_COLOR} fontFamily="var(--mono)" fontSize="13">dips below the starting level</text>
      </motion.g>
    </svg>
  );
}
