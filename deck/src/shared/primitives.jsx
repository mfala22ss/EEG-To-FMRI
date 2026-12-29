import { motion } from "motion/react";
import { animated, to, useSpring } from "@react-spring/web";
import CITES from "./cites.json";

export const spring = { type: "spring", stiffness: 120, damping: 16 };
export const stagger = (i, base = 0.15, gap = 0.08) => ({ ...spring, delay: base + i * gap });

export function cite(key) {
  if (!(key in CITES)) throw new Error(`Unverified citation key: ${key}`);
  return CITES[key];
}
export function Cites({ keys }) {
  return <p className="cite">{keys.map((k) => <span key={k}>{cite(k)}</span>)}</p>;
}

/* Headings are acquired, not faded: a clip reveals them top to bottom like lines of an image
   being read out, while the eyebrow ticks in as scanner text. */
export function Head({ eyebrow, title, strand, size = 70, width = 1300 }) {
  const cls = strand === "F" ? "hot" : strand === "E" ? "cool" : "";
  return (
    <div className="head" style={{ width }}>
      <motion.div className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3, delay: 0.35 }}>
        <span className={cls}>{eyebrow[0]}</span>{eyebrow[1] ? <> / {eyebrow[1]}</> : null}
      </motion.div>
      <motion.h2 style={{ fontSize: size }} initial={{ clipPath: "inset(0 0 100% 0)", y: 12 }} animate={{ clipPath: "inset(0 0 0% 0)", y: 0 }}
        transition={{ clipPath: { duration: 0.7, delay: 0.45, ease: [0.3, 0, 0.2, 1] }, y: { ...spring, delay: 0.45 } }}>
        {title}
      </motion.h2>
    </div>
  );
}

/* An annotation with a leader line to the thing it labels. */
export function Anno({ x, y, lx, ly, children, cool = false, delay = 0.9, width = 300, align = "left" }) {
  const col = cool ? "var(--cool-3)" : "var(--hot-3)";
  return (
    <>
      {lx !== undefined && (
        <svg className="abs" style={{ left: 0, top: 0, overflow: "visible", pointerEvents: "none", zIndex: 6 }} width="1" height="1">
          <motion.path d={`M ${lx} ${ly} L ${x + (align === "left" ? -8 : width + 8)} ${y + 10}`} stroke={col} strokeWidth="1" fill="none"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, delay }} />
          <motion.circle cx={lx} cy={ly} r="3" fill={col} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay }} />
        </svg>
      )}
      <motion.div className={`anno${cool ? " cool" : ""}`} style={{ left: x, top: y, width, textAlign: align, zIndex: 6 }}
        initial={{ opacity: 0, x: align === "left" ? -10 : 10 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: delay + 0.2 }}>
        {children}
      </motion.div>
    </>
  );
}

export function Counter({ value, style, className }) {
  const { n } = useSpring({ n: value, config: { tension: 60, friction: 22 } });
  return <animated.span className={className} style={style}>{n.to((v) => Math.round(v).toLocaleString("en-GB"))}</animated.span>;
}

/* ---------- spring-camera timeline ---------- */
const TL_LEFT = 90;
const TL_W = 1420;
const LANES = [1, -1, 2, -2, 3, -3];
const LAB_W = 214;

function packLanes(events, a, b) {
  const used = {};
  LANES.forEach((l) => { used[l] = []; });
  const out = {};
  events.map((e, i) => ({ e, i })).filter(({ e }) => e.y >= a - 0.01 && e.y <= b + 0.01).sort((p, q) => p.e.y - q.e.y)
    .forEach(({ e, i }) => {
      const x = ((e.y - a) / (b - a)) * TL_W;
      const flip = x > TL_W - LAB_W - 10;
      const lo = flip ? x - LAB_W : x - 4, hi = flip ? x + 4 : x + LAB_W;
      const lane = LANES.find((l) => used[l].every(([p, q]) => hi < p - 6 || lo > q + 6));
      if (lane !== undefined) { used[lane].push([lo, hi]); out[i] = { lane, flip }; }
    });
  return out;
}

export function Timeline({ events, view, axisY = 520, laneGap = 76, tickStep = 1, color = "var(--cool-3)" }) {
  const [a, b] = view;
  const cam = useSpring({ a, b, config: { mass: 1.4, tension: 90, friction: 26 } });
  const lanes = packLanes(events, a, b);
  const X = (y) => to([cam.a, cam.b], (aa, bb) => `translateX(${TL_LEFT + ((y - aa) / (bb - aa)) * TL_W}px)`);
  const ticks = [];
  for (let t = Math.floor(events[0].y / 5) * 5 - 20; t <= 2030; t += 1) ticks.push(t);
  return (
    <div className="abs" style={{ inset: 0, "--dot": color }}>
      <div className="tl-axis" style={{ top: axisY }} />
      {ticks.map((t) => {
        const show = t >= a && t <= b && t % tickStep === 0;
        return (
          <animated.div key={t} className="tl-tick" style={{ left: 0, top: axisY + 12, transform: X(t), opacity: show ? 1 : 0, transition: "opacity .4s" }}>
            <span style={{ display: "inline-block", transform: "translateX(-50%)" }}>{t}</span>
          </animated.div>
        );
      })}
      {events.map((e, i) => {
        const inView = e.y >= a - 0.01 && e.y <= b + 0.01;
        const lane = lanes[i]?.lane;
        const flip = Boolean(lanes[i]?.flip);
        const hasLab = inView && lane !== undefined;
        const ly = hasLab ? axisY - lane * laneGap : axisY;
        const up = lane > 0;
        return (
          <animated.div key={i} className="abs" style={{ left: 0, top: 0, transform: X(e.y) }}>
            <motion.div className={`tl-dot${e.big ? " big" : ""}`} style={{ left: 0, top: axisY }}
              animate={{ opacity: inView ? 1 : 0, scale: inView ? 1 : 0.2 }} transition={{ type: "spring", stiffness: 220, damping: 16, delay: inView ? 0.05 * (i % 6) : 0 }} />
            <motion.div className="tl-stem" style={{ left: 0 }} animate={{ top: up ? ly : axisY, height: Math.abs(axisY - ly), opacity: hasLab ? 1 : 0 }} transition={{ type: "spring", stiffness: 140, damping: 18 }} />
            <motion.div className="tl-lab" style={{ left: flip ? -212 : 8, textAlign: flip ? "right" : "left" }}
              animate={{ top: up ? ly - 4 : ly + 6, opacity: hasLab ? 1 : 0, y: up ? "-100%" : "0%" }}
              transition={{ type: "spring", stiffness: 140, damping: 18, delay: hasLab ? 0.04 * (i % 5) : 0 }}>
              <b>{e.d}</b>{e.t}
            </motion.div>
          </animated.div>
        );
      })}
    </div>
  );
}

export function keysOf(events, view) {
  const [a, b] = view;
  const out = [];
  events.filter((e) => e.y >= a && e.y <= b).forEach((e) => e.k.forEach((k) => { if (!out.includes(k)) out.push(k); }));
  return out;
}
