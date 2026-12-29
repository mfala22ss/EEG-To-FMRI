import { motion } from "motion/react";
import { animated, useSprings, useTrail } from "@react-spring/web";
import REFS from "./refs.json";
import { GlassBrain } from "./brain.jsx";
import { spring } from "./primitives.jsx";

const SOFT = { tension: 90, friction: 18 };

/* ---------- horizontal bars on a spring, for correlation scores ---------- */
export function Bars({ rows, width = 620, max = 0.5, on = true, rowH = 46, labelW = 250, format = (v) => v.toFixed(2) }) {
  const track = width - labelW - 70;
  const springs = useSprings(rows.length, rows.map((r, i) => ({ v: on ? r.v : 0, delay: 250 + i * 110, config: SOFT })));
  const zero = rows.some((r) => r.v < 0) ? track * 0.12 : 0;
  const scale = (track - zero) / max;
  return (
    <div style={{ width }}>
      {rows.map((r, i) => (
        <div key={r.label} style={{ display: "grid", gridTemplateColumns: `${labelW}px ${track}px 70px`, alignItems: "center", height: rowH, borderBottom: "1px solid var(--line)" }}>
          <span style={{ fontSize: 17, color: r.dim ? "var(--grey-2)" : "var(--fg)", lineHeight: 1.15 }}>{r.label}</span>
          <div style={{ position: "relative", height: 16 }}>
            <div style={{ position: "absolute", left: zero, top: -6, bottom: -6, width: 1, background: "var(--grey-3)" }} />
            <animated.div style={{
              position: "absolute", top: 0, height: 16, background: r.cool ? "var(--cool)" : "var(--hot)", opacity: r.dim ? 0.45 : 1,
              left: springs[i].v.to((v) => (v >= 0 ? zero : zero + v * scale)), width: springs[i].v.to((v) => Math.abs(v) * scale),
            }} />
          </div>
          <animated.span className="mono" style={{ fontSize: 16, textAlign: "right", color: r.dim ? "var(--grey-2)" : "var(--fg)" }}>
            {springs[i].v.to((v) => (on ? format(v) : ""))}
          </animated.span>
        </div>
      ))}
    </div>
  );
}

/* ---------- the scalp from above: a schematic of the international 10-20 layout ---------- */
const ELECTRODES = [
  ["Fp1", -0.25, -0.77], ["Fp2", 0.25, -0.77], ["F7", -0.65, -0.47], ["F3", -0.32, -0.4], ["Fz", 0, -0.4], ["F4", 0.32, -0.4], ["F8", 0.65, -0.47],
  ["T7", -0.8, 0], ["C3", -0.4, 0], ["Cz", 0, 0], ["C4", 0.4, 0], ["T8", 0.8, 0],
  ["P7", -0.65, 0.47], ["P3", -0.32, 0.4], ["Pz", 0, 0.4], ["P4", 0.32, 0.4], ["P8", 0.65, 0.47], ["O1", -0.25, 0.77], ["O2", 0.25, 0.77],
];
export function Head1020({ size = 380, highlight = "Pz", showHighlight = true }) {
  const r = size * 0.42;
  const c = size / 2;
  const trail = useTrail(ELECTRODES.length, { from: { s: 0 }, to: { s: 1 }, delay: 500, config: { tension: 220, friction: 16 } });
  return (
    <svg width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <motion.circle cx={c} cy={c} r={r} fill="var(--tint)" stroke="var(--grey-1)" strokeWidth="1.2"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.3 }} />
      <motion.path d={`M ${c - 16} ${c - r + 2} L ${c} ${c - r - 20} L ${c + 16} ${c - r + 2}`} fill="none" stroke="var(--grey-1)" strokeWidth="1.2"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay: 1 }} />
      <text className="axis-label" x={c} y={c - r - 30} textAnchor="middle">NOSE</text>
      <text className="axis-label" x={c - r - 12} y={c + 4} textAnchor="end">L</text>
      <text className="axis-label" x={c + r + 12} y={c + 4}>R</text>
      {ELECTRODES.map(([id, ex, ey], i) => {
        const hot = showHighlight && id === highlight;
        return (
          <animated.g key={id} style={{ transformOrigin: `${c + ex * r}px ${c + ey * r}px`, transform: trail[i].s.to((s) => `scale(${s})`) }}>
            {hot && (
              <motion.circle cx={c + ex * r} cy={c + ey * r} fill="none" stroke="var(--cool-3)" strokeWidth="1.5"
                initial={{ r: 9, opacity: 0.9 }} animate={{ r: [9, 26], opacity: [0.9, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />
            )}
            <circle cx={c + ex * r} cy={c + ey * r} r={hot ? 9 : 5} fill={hot ? "var(--cool-3)" : "var(--grey-3)"} />
            <text x={c + ex * r} y={c + ey * r - (hot ? 15 : 10)} textAnchor="middle" fontFamily="var(--mono)" fontSize={hot ? 15 : 10.5} fill={hot ? "var(--cool-3)" : "var(--grey-2)"}>{id}</text>
          </animated.g>
        );
      })}
    </svg>
  );
}

/* ---------- how long each recording runs, drawn to one scale, one tick per fMRI image ---------- */
export function RecordingBars({ rows, width = 900, on = true }) {
  const max = Math.max(...rows.map((r) => r.seconds));
  const springs = useSprings(rows.length, rows.map((r, i) => ({ w: on ? r.seconds / max : 0, delay: 300 + i * 220, config: { tension: 60, friction: 20 } })));
  return (
    <div style={{ width }}>
      {rows.map((r, i) => (
        <div key={r.label} style={{ marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
            <span style={{ fontFamily: "var(--display)", fontWeight: 600, fontSize: 24, color: "var(--fg)" }}>{r.label}</span>
            <span className="mono" style={{ fontSize: 13.5, color: "var(--grey-1)" }}>{r.note}</span>
          </div>
          <div style={{ height: 22, background: "var(--tint)", position: "relative" }}>
            <animated.div style={{ position: "absolute", left: 0, top: 0, height: 9, background: "var(--cool)", width: springs[i].w.to((w) => `${w * 100}%`) }} />
            <animated.div style={{
              position: "absolute", left: 0, top: 11, height: 11, width: springs[i].w.to((w) => `${w * 100}%`),
              background: `repeating-linear-gradient(90deg, var(--hot-3) 0 1px, transparent 1px ${Math.max((r.tr / max) * width, 2.2)}px)`,
            }} />
          </div>
        </div>
      ))}
      <div className="mono" style={{ fontSize: 11.5, color: "var(--grey-2)", letterSpacing: "0.06em", textTransform: "uppercase" }}>
        <span style={{ color: "var(--cool-3)" }}>upper band: EEG, continuous</span>&nbsp;&nbsp;/&nbsp;&nbsp;<span style={{ color: "var(--hot-3)" }}>lower ticks: one fMRI image each</span>&nbsp;&nbsp;/&nbsp;&nbsp;all bars on one time scale
      </div>
    </div>
  );
}

/* ---------- a section divider with a glass brain behind it ---------- */
export function Divider({ n, title, sub, strand, view = "sagittal", size = 132, brain = 620 }) {
  return (
    <>
      <div className="abs" style={{ right: 60, top: 110, opacity: 0.9 }}>
        <GlassBrain view={view} width={brain} delay={0.3} label={false} />
      </div>
      <div className="abs" style={{ left: 90, top: 300, width: 900 }}>
        <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>Part {n}</motion.div>
        <motion.h1 className={strand === "F" ? "hot-text" : strand === "E" ? "cool-text" : ""} style={{ margin: "14px 0 0", fontFamily: "var(--display)", fontWeight: 600, fontSize: size, lineHeight: 0.92, display: "inline-block" }}
          initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: 0.9, delay: 0.55, ease: [0.3, 0, 0.2, 1] }}>
          {title}
        </motion.h1>
        <motion.p className="p" style={{ marginTop: 24, width: 720 }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: 1 }}>{sub}</motion.p>
      </div>
    </>
  );
}

/* ---------- the reference list, set in columns ---------- */
export function RefList({ keys, groups, part = 0, parts = 1, columns = 3, left = 90, top = 232, width = 1420, height = 590, fontSize }) {
  const all = REFS.filter((r) => (keys ? keys.includes(r.key) : groups.includes(r.group)));
  const rows = all.slice(Math.floor((all.length * part) / parts), Math.floor((all.length * (part + 1)) / parts));
  return (
    <motion.div className="refs" style={{ left, top, width, height, columnCount: columns, columnFill: "auto", fontSize }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 0.7 }}>
      {rows.map((r) => (
        <p key={r.key}>{r.full} <span className="doi">{r.doi.startsWith("arXiv") ? r.doi : `doi:${r.doi}`}</span></p>
      ))}
    </motion.div>
  );
}

export function keysCitedBy(...lists) {
  return [...new Set(lists.flat())];
}

/* ---------- a row of numbered stages joined by a line that draws itself ---------- */
export function Stages({ items, step = 99, left = 90, top = 300, width = 1420, height = 190, gap = 18 }) {
  const w = (width - gap * (items.length - 1)) / items.length;
  return (
    <>
      <svg className="abs" style={{ left, top: top - 18, overflow: "visible", pointerEvents: "none" }} width={width} height="2">
        <motion.line x1="0" x2={width} y1="1" y2="1" stroke="var(--cool-3)" strokeWidth="2"
          initial={{ pathLength: 0 }} animate={{ pathLength: Math.min(1, (Math.min(step, items.length - 1) + 1) / items.length) }} transition={{ duration: 0.8, ease: "easeOut" }} />
      </svg>
      {items.map((it, i) => (
        <motion.div key={it.title} className="stagebox" style={{ left: left + i * (w + gap), top, width: w, height, borderTop: `3px solid ${it.hot ? "var(--hot-3)" : "var(--cool-3)"}` }}
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: (it.at ?? i) <= step ? 1 : 0.14, y: 0 }} transition={{ ...spring, delay: 0.2 + i * 0.07 }}>
          <span className="n">{String(i + 1).padStart(2, "0")}</span>
          <b>{it.title}</b>
          <p>{it.text}</p>
        </motion.div>
      ))}
    </>
  );
}
