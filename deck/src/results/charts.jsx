import { useMemo, useRef, useState } from "react";
import { motion, useAnimationFrame } from "motion/react";
import { animated, useSprings, useTrail } from "@react-spring/web";
import DATA from "../shared/data.json";
import { BOLD_COLOR, EEG_COLOR, TimeAxis } from "../shared/signals.jsx";

const linePath = (values, x, y) => values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");

function correlation(a, b) {
  const n = a.length;
  const ma = a.reduce((s, v) => s + v, 0) / n;
  const mb = b.reduce((s, v) => s + v, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i += 1) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return sab / Math.sqrt(saa * sbb);
}

/* ---------- the fitted weights for the whole-brain signal: 10 bands by 24 delays ---------- */
const CELL_W = 33;
const CELL_H = 30;
export function HeatMap({ on = true }) {
  const { sheet, bands, step_s: stepS, lags } = DATA.weights;
  const peak = Math.max(...sheet.flat().map(Math.abs));
  const colour = (w) => (w >= 0 ? `color-mix(in srgb, var(--hot-3) ${Math.round((w / peak) * 100)}%, transparent)` : `color-mix(in srgb, var(--cool-2) ${Math.round((-w / peak) * 100)}%, transparent)`);
  const left = 96;
  return (
    <svg width={left + lags * CELL_W + 10} height={bands.length * CELL_H + 84} style={{ display: "block", overflow: "visible" }}>
      {bands.map((b, r) => (
        <text key={b} className="axis-label" x={left - 10} y={r * CELL_H + CELL_H / 2 + 4} textAnchor="end">{b} Hz</text>
      ))}
      {sheet.map((row, k) => row.map((w, b) => (
        <motion.rect key={`${k}-${b}`} x={left + k * CELL_W} y={b * CELL_H} width={CELL_W - 2} height={CELL_H - 2} fill={colour(w)} stroke="var(--line)"
          initial={{ opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.3, delay: on ? 0.3 + k * 0.045 : 0 }} />
      )))}
      {Array.from({ length: lags / 4 + 1 }, (_, i) => i * 4).map((k) => (
        <text key={k} className="axis-label" x={left + k * CELL_W} y={bands.length * CELL_H + 20} textAnchor="middle">{k * stepS}</text>
      ))}
      <text className="axis-label" x={left} y={bands.length * CELL_H + 42}>SECONDS BEFORE THE fMRI IMAGE</text>
      <text className="axis-label" x={left} y={bands.length * CELL_H + 64}>
        <tspan style={{ fill: "var(--hot-3)" }}>WARM: MORE POWER, HIGHER SIGNAL</tspan>
        <tspan dx="26" style={{ fill: "var(--cool-2)" }}>COOL: MORE POWER, LOWER SIGNAL</tspan>
      </text>
    </svg>
  );
}

/* ---------- one person's prediction laid over their measured whole-brain signal ---------- */
export function Layered({ width = 1420, height = 300 }) {
  const { time_s: time, estimate, measured } = DATA.layered;
  const t0 = time[0];
  const t1 = time[time.length - 1];
  const x = (t) => 10 + ((t - t0) / (t1 - t0)) * (width - 20);
  const y = (v) => height / 2 - 20 - v * 38;
  const xi = (i) => x(time[i]);
  const loop = { duration: 12, repeat: Infinity, ease: "linear" };
  return (
    <svg width={width} height={height} style={{ display: "block", overflow: "visible" }}>
      <line x1={x(t0)} x2={x(t1)} y1={y(0)} y2={y(0)} stroke="var(--grey-3)" strokeDasharray="2 5" />
      <motion.path d={linePath(measured, xi, y)} fill="none" stroke={BOLD_COLOR} strokeWidth="2.6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.5 }} />
      <motion.path d={linePath(estimate, xi, y)} fill="none" stroke={EEG_COLOR} strokeWidth="1.8" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2.4, delay: 0.9 }} />
      <motion.line y1="10" y2={height - 50} stroke="var(--fg)" strokeOpacity="0.5" initial={{ x1: x(t0), x2: x(t0) }} animate={{ x1: [x(t0), x(t1)], x2: [x(t0), x(t1)] }} transition={loop} />
      <TimeAxis x={x} y={height - 46} t0={Math.ceil(t0 / 30) * 30} t1={t1} every={30} label="seconds into the recording" />
    </svg>
  );
}

/* ---------- the chance check, shown on that one person ----------
   The measured signal is slid round against the prediction by every whole number of images
   that moves it at least 60 s, and r is recomputed each time. */
const MIN_SHIFT_S = 60;
const SHIFT_MS = 260;
export function ShiftDemo({ width = 1420 }) {
  const { time_s: time, estimate, measured, r } = DATA.layered;
  const n = measured.length;
  const tr = time[1] - time[0];
  const nulls = useMemo(() => {
    const first = Math.ceil(MIN_SHIFT_S / tr);
    return Array.from({ length: n - 2 * first + 1 }, (_, i) => {
      const k = first + i;
      return { k, r: correlation(estimate, measured.map((_, j) => measured[(j + k) % n])) };
    });
  }, []);
  const [shown, setShown] = useState(0);
  const path = useRef(null);
  const plotW = width - 470;
  const xi = (i) => 10 + (i / (n - 1)) * (plotW - 20);
  const y = (v) => 96 - v * 30;
  const rx = (v) => plotW + 60 + ((v + 0.5) / 1.0) * 390;
  const beat = useRef(-1);
  useAnimationFrame((ms) => {
    const tick = Math.floor(ms / SHIFT_MS) % (nulls.length + 14);
    if (tick === beat.current) return;
    beat.current = tick;
    const index = Math.min(tick, nulls.length - 1);
    const { k } = nulls[index];
    path.current?.setAttribute("d", linePath(measured.map((_, j) => measured[(j + k) % n]), xi, y));
    setShown(index + 1);
  });
  const beaten = nulls.filter((s) => s.r >= r).length;
  return (
    <svg width={width} height="250" style={{ display: "block", overflow: "visible" }}>
      <text className="axis-label" x="10" y="8" style={{ fill: EEG_COLOR }}>PREDICTION, FIXED</text>
      <text className="axis-label" x="200" y="8" style={{ fill: BOLD_COLOR }}>MEASURED fMRI, SLID BY {String(Math.round(nulls[Math.max(shown - 1, 0)].k * tr)).padStart(3, " ")} S</text>
      <path d={linePath(estimate, xi, y)} fill="none" stroke={EEG_COLOR} strokeWidth="1.6" />
      <path ref={path} fill="none" stroke={BOLD_COLOR} strokeWidth="2.2" strokeOpacity="0.85" />
      <line x1={rx(-0.5)} x2={rx(0.5)} y1="150" y2="150" stroke="var(--grey-3)" />
      {[-0.4, -0.2, 0, 0.2, 0.4].map((v) => (
        <text key={v} className="axis-label" x={rx(v)} y="170" textAnchor="middle">{v > 0 ? `+${v}` : v}</text>
      ))}
      <text className="axis-label" x={rx(0.5)} y="190" textAnchor="end">r AT EACH SHIFT</text>
      {nulls.slice(0, shown).map((s, i) => (
        <circle key={s.k} cx={rx(s.r)} cy={140 - (i % 9) * 11} r="3.6" fill="var(--grey-1)" fillOpacity="0.75" />
      ))}
      <line x1={rx(r)} x2={rx(r)} y1="30" y2="150" stroke="var(--hot-3)" strokeWidth="2" />
      <text x={rx(r) - 8} y="24" textAnchor="end" fill="var(--hot-3)" fontFamily="var(--mono)" fontSize="13">not shifted: r = +{r.toFixed(2)}</text>
      <text className="axis-label" x={rx(-0.5)} y="222">{beaten} OF {nulls.length} SHIFTS SCORE AS HIGH FOR THIS PERSON</text>
    </svg>
  );
}

/* ---------- each person's best-fitting peak, one dot per person ---------- */
const PEAK_AXIS = [2, 12];
export function PeakDots({ width = 900, on = true }) {
  const rows = DATA.peaks.filter((d) => d.peaks.length >= 5);
  const x = (t) => 250 + ((t - PEAK_AXIS[0]) / (PEAK_AXIS[1] - PEAK_AXIS[0])) * (width - 280);
  const dots = rows.flatMap((d, row) => {
    const seen = {};
    return d.peaks.map((p) => { seen[p] = (seen[p] ?? 0) + 1; return { row, p, stack: seen[p] - 1 }; });
  });
  const trail = useSprings(dots.length, dots.map((_, i) => ({ from: { s: 0 }, to: { s: on ? 1 : 0 }, delay: 500 + i * 55, config: { tension: 260, friction: 16 } })));
  const rowY = (row) => 120 + row * 130;
  return (
    <svg width={width} height={rows.length * 130 + 90} style={{ display: "block", overflow: "visible" }}>
      <line x1={x(5)} x2={x(5)} y1="10" y2={rowY(rows.length - 1) + 22} stroke="var(--grey-1)" strokeDasharray="4 5" />
      <text className="axis-label" x={x(5) + 8} y="18" style={{ fill: "var(--grey-1)" }}>TEXTBOOK PEAK: 5 S</text>
      {rows.map((d, row) => (
        <g key={d.dataset}>
          <text x="0" y={rowY(row) - 26} fill="var(--fg)" fontFamily="var(--display)" fontWeight="600" fontSize="23">{d.dataset}</text>
          <text className="axis-label" x="0" y={rowY(row) - 6}>{d.peaks.length} OF {d.people} PEOPLE WITH A CLEAR RESPONSE</text>
          <line x1={x(PEAK_AXIS[0])} x2={x(PEAK_AXIS[1])} y1={rowY(row) + 12} y2={rowY(row) + 12} stroke="var(--grey-3)" />
        </g>
      ))}
      {dots.map((d, i) => (
        <animated.circle key={i} cx={x(d.p)} cy={rowY(d.row) - d.stack * 17} r="7" fill="var(--hot-3)" stroke="var(--bg)" strokeWidth="2"
          style={{ transformOrigin: `${x(d.p)}px ${rowY(d.row) - d.stack * 17}px`, transform: trail[i].s.to((s) => `scale(${s})`) }} />
      ))}
      <TimeAxis x={x} y={rowY(rows.length - 1) + 34} t0={PEAK_AXIS[0]} t1={PEAK_AXIS[1]} every={1} label="best-fitting peak of the blood curve, seconds" />
    </svg>
  );
}

/* ---------- when the blood signal rises and falls after an EEG change, dataset by dataset ---------- */
// Half way up at about 3 s, peak 5 s, half way down at about 8 s, zero at about 12 s. The bar is drawn
// from the half-way point because the textbook curve has no measured "start".
const TEXTBOOK = { dataset: "Textbook curve (SPM)", start_s: 3, half_up_s: 3, peak_s: 5, half_down_s: 8, zero_s: 12, textbook: true };
const LAG_MAX = 30;
export function LagRows({ width = 1420, on = true }) {
  const rows = [TEXTBOOK, ...DATA.timing];
  const left = 330;
  const x = (t) => left + (t / LAG_MAX) * (width - left - 20);
  const springs = useSprings(rows.length, rows.map((r, i) => ({ p: on ? 1 : 0, delay: 400 + i * 260, config: { tension: 50, friction: 18 } })));
  const rowH = 78;
  return (
    <svg width={width} height={rows.length * rowH + 60} style={{ display: "block", overflow: "visible" }}>
      {[0, 5, 10, 15, 20, 25, 30].map((t) => <line key={t} x1={x(t)} x2={x(t)} y1="0" y2={rows.length * rowH} stroke="var(--grey-3)" strokeOpacity="0.35" />)}
      {rows.map((r, i) => {
        const y = i * rowH + 44;
        const has = r.peak_s !== null && r.peak_s !== undefined;
        const colour = r.textbook ? "var(--grey-1)" : "var(--hot-3)";
        return (
          <g key={r.dataset}>
            <text x="0" y={y - 6} fill={r.textbook ? "var(--grey-1)" : "var(--fg)"} fontFamily="var(--display)" fontWeight="600" fontSize="23">{r.dataset}</text>
            <text className="axis-label" x="0" y={y + 14}>{r.textbook ? "FOR COMPARISON" : `${r.people} PEOPLE   r = ${r.tracking_r >= 0 ? "+" : ""}${r.tracking_r.toFixed(2)}`}</text>
            {!has && <text x={x(1)} y={y + 4} fill="var(--grey-2)" fontFamily="var(--mono)" fontSize="14">no clear response: no times given</text>}
            {has && (
              <>
                <animated.line x1={x(r.start_s)} y1={y} y2={y} stroke={colour} strokeWidth="9" x2={springs[i].p.to((p) => x(r.start_s + (r.peak_s - r.start_s) * p))} />
                <animated.line x1={x(r.peak_s)} y1={y} y2={y} stroke={colour} strokeWidth="9" strokeOpacity="0.4" x2={springs[i].p.to((p) => x(r.peak_s + (r.zero_s - r.peak_s) * p))} />
                {r.lowest_s && <animated.line x1={x(r.zero_s)} y1={y} y2={y} stroke="var(--cool-2)" strokeWidth="3" x2={springs[i].p.to((p) => x(r.zero_s + (r.lowest_s - r.zero_s) * p))} />}
                {[["half_up_s", 4], ["peak_s", 8], ["half_down_s", 4]].map(([key, radius]) => (
                  <circle key={key} cx={x(r[key])} cy={y} r={radius} fill={key === "peak_s" ? "var(--hot-4)" : "var(--bg)"} stroke={colour} strokeWidth="2" />
                ))}
                {!r.textbook && <text x={x(r.start_s)} y={y - 16} textAnchor="middle" fill="var(--grey-1)" fontFamily="var(--mono)" fontSize="12.5">{r.start_s}</text>}
                <text x={x(r.peak_s)} y={y - 16} textAnchor="middle" fill="var(--fg)" fontFamily="var(--mono)" fontSize="15">{r.peak_s}</text>
                <text x={x(r.half_down_s)} y={y + 24} textAnchor="middle" fill="var(--grey-1)" fontFamily="var(--mono)" fontSize="12.5">{r.half_down_s}</text>
                <text x={x(r.zero_s)} y={y - 16} textAnchor="middle" fill="var(--grey-1)" fontFamily="var(--mono)" fontSize="12.5">{r.zero_s}</text>
                {r.dip_share && <text x={x(r.zero_s) + 16} y={y + 24} fill="var(--cool-2)" fontFamily="var(--mono)" fontSize="12.5">dip {Math.round(r.dip_share * 100)}% of the rise, lowest at {r.lowest_s} s</text>}
              </>
            )}
          </g>
        );
      })}
      <TimeAxis x={x} y={rows.length * rowH + 10} t0={0} t1={LAG_MAX} every={5} minor={1} label="seconds after the EEG change" />
    </svg>
  );
}

/* ---------- NatView: where each fMRI run sits on its EEG recording's clock ---------- */
const SPAN_MAX = 900;
export function Spans({ width = 900, on = true }) {
  const rows = useMemo(() => [...DATA.natview].sort((a, b) => a.fmri_from_s - b.fmri_from_s), []);
  const x = (t) => 20 + ((t + 20) / (SPAN_MAX + 20)) * (width - 40);
  const trail = useSprings(rows.length, rows.map((_, i) => ({ from: { p: 0 }, to: { p: on ? 1 : 0 }, delay: 400 + i * 35, config: { tension: 120, friction: 22 } })));
  const rowH = 12.5;
  return (
    <svg width={width} height={rows.length * rowH + 50} style={{ display: "block", overflow: "visible" }}>
      {rows.map((r, i) => (
        <g key={r.recording}>
          <animated.line x1={x(r.fmri_from_s)} y1={i * rowH + 7} y2={i * rowH + 7} stroke="var(--hot-3)" strokeWidth="5" x2={trail[i].p.to((p) => x(r.fmri_from_s + (r.fmri_to_s - r.fmri_from_s) * p))} />
          <animated.line x1={x(0)} y1={i * rowH + 2} y2={i * rowH + 2} stroke="var(--cool-3)" strokeWidth="2.2" x2={trail[i].p.to((p) => x(Math.min(r.eeg_s, SPAN_MAX) * p))} />
        </g>
      ))}
      <TimeAxis x={x} y={rows.length * rowH + 8} t0={0} t1={SPAN_MAX} every={100} label="seconds on the EEG recording's clock" />
    </svg>
  );
}
