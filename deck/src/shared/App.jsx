import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { AnimatePresence, MotionConfig, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Globals, animated, useSpring } from "@react-spring/web";
import slicesPng from "./brain/slices_axial.png";
import { GlassBrain } from "./brain.jsx";
import { eegSample } from "./signals.jsx";

const W = 1600;
const H = 900;
const FRAMES = 29;
const FRAME_W = 364;
const SHOW_ALL = new URLSearchParams(window.location.search).has("all");
/* global __THEME__ */
const THEME = typeof __THEME__ === "string" ? __THEME__ : "console";
const COUNTER = { console: "IMG", recorder: "SHEET", atlas: "PLATE" };
const TRANSITION_MS = 520;

function useFit() {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  return scale;
}

/* Between slides: page through real axial slices of the template brain, inferior to superior
   when moving forward and the other way when moving back. */
function SliceScroll({ dir }) {
  const f = useMotionValue(dir > 0 ? 0 : FRAMES - 1);
  const pos = useTransform(f, (v) => `${-Math.round(v) * FRAME_W}px 0px`);
  const z = useTransform(f, (v) => `AXIAL z = ${-40 + Math.round(v) * 4} MM`);
  useEffect(() => {
    const c = animate(f, dir > 0 ? FRAMES - 1 : 0, { duration: 0.5, ease: "linear" });
    return () => c.stop();
  }, [dir, f]);
  return (
    <motion.div className="scroll-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} transition={{ duration: 0.08 }}>
      <motion.div className="scroll-frames" style={{ backgroundImage: `url(${slicesPng})`, backgroundSize: `${FRAMES * FRAME_W}px 436px`, backgroundPosition: pos }} />
      <motion.div className="scroll-meta">{z}</motion.div>
    </motion.div>
  );
}

/* Recorder: a fresh length of chart paper feeds up while the pen writes across it. */
const PEN_POINTS = 600;
const penPath = (() => {
  let d = "";
  for (let k = 0; k <= PEN_POINTS; k += 1) {
    const t = (k / PEN_POINTS) * 3;
    d += `${k === 0 ? "M" : "L"}${((k / PEN_POINTS) * W).toFixed(1)} ${(H / 2 - eegSample(t + 11) * 34).toFixed(1)}`;
  }
  return d;
})();
function PaperFeed({ dir }) {
  return (
    <motion.div className="scroll-overlay" style={{ display: "block" }} initial={{ y: dir > 0 ? H : -H }} animate={{ y: 0 }} exit={{ y: dir > 0 ? -H : H, transition: { duration: 0.3, ease: [0.5, 0, 0.7, 1] } }} transition={{ duration: 0.22, ease: [0.2, 0, 0.3, 1] }}>
      <svg width={W} height={H} style={{ display: "block" }}>
        <motion.path d={penPath} fill="none" stroke="var(--cool-3)" strokeWidth="2" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, ease: "linear" }} />
      </svg>
    </motion.div>
  );
}

/* Atlas: the page turns to a blank plate on which a brain is engraved, then the next plate prints. */
function PlateTurn() {
  return (
    <motion.div className="scroll-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }} transition={{ duration: 0.12 }}>
      <motion.div initial={{ scale: 0.96, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.45 }}>
        <GlassBrain view="sagittal" width={420} label={false} />
      </motion.div>
    </motion.div>
  );
}
const TRANSITIONS = { console: SliceScroll, recorder: PaperFeed, atlas: PlateTurn };

function Progress({ i, total }) {
  const { p } = useSpring({ p: (i + 1) / total, config: { tension: 120, friction: 20 } });
  return (
    <div className="nav">
      <div style={{ width: 150, height: 3, background: "var(--grey-3)", position: "relative", overflow: "hidden" }}>
        <animated.div style={{ position: "absolute", inset: 0, background: "var(--hot)", transformOrigin: "left", transform: p.to((v) => `scaleX(${v})`) }} />
      </div>
    </div>
  );
}

function NotesDrawer({ note, i, step, steps }) {
  return (
    <motion.aside className="notes" initial={{ y: 420 }} animate={{ y: 0 }} exit={{ y: 420 }} transition={{ type: "spring", stiffness: 160, damping: 22 }}>
      <div className="notes-say">
        <span className="eyebrow">Script / slide {i + 1}, step {step + 1} of {steps}</span>
        <p>{note.steps[step].say}</p>
      </div>
      <dl className="notes-terms">
        {note.terms.map(([t, pr, m, v]) => (
          <div key={t}><dt>{t}{pr ? <em> {pr}</em> : null}</dt><dd>{m}{v ? <span> {v}</span> : null}</dd></div>
        ))}
      </dl>
    </motion.aside>
  );
}

export default function App({ slides, notes, title, sub }) {
  // The notes file and the deck must describe the same slides, step for step.
  slides.forEach((s, k) => {
    const n = notes[k];
    if (!n || n.id !== s.id || n.steps.length !== s.steps) throw new Error(`notes.json out of sync at slide ${k + 1} (${s.id})`);
  });

  const readHash = useCallback(() => {
    const m = window.location.hash.match(/^#\/(\d+)(?:\/(\d+))?/);
    if (!m) return { i: 0, s: 0 };
    const i = Math.min(Math.max(Number(m[1]), 0), slides.length - 1);
    return { i, s: Math.min(Number(m[2] ?? 0), slides[i].steps - 1) };
  }, [slides]);

  const reduce = useReducedMotion();
  const scale = useFit();
  const [{ i, s }, setPos] = useState(readHash);
  const [dir, setDir] = useState(1);
  const [scrolling, setScrolling] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => { Globals.assign({ skipAnimation: Boolean(reduce) }); }, [reduce]);
  useEffect(() => { window.history.replaceState(null, "", `${window.location.search}#/${i}/${s}`); }, [i, s]);
  useEffect(() => {
    if (reduce || SHOW_ALL) return undefined;
    setScrolling(true);
    const t = setTimeout(() => setScrolling(false), TRANSITION_MS);
    return () => clearTimeout(t);
  }, [i, reduce]);

  const go = useCallback((delta) => {
    setPos(({ i: ci, s: cs }) => {
      const steps = SHOW_ALL ? 1 : slides[ci].steps;
      if (delta > 0) {
        if (cs < steps - 1) return { i: ci, s: cs + 1 };
        if (ci < slides.length - 1) { setDir(1); return { i: ci + 1, s: 0 }; }
        return { i: ci, s: cs };
      }
      if (cs > 0) return { i: ci, s: cs - 1 };
      if (ci > 0) { setDir(-1); return { i: ci - 1, s: SHOW_ALL ? 0 : slides[ci - 1].steps - 1 }; }
      return { i: ci, s: cs };
    });
  }, [slides]);

  useEffect(() => {
    const onKey = (e) => {
      if (["ArrowRight", "ArrowDown", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); go(1); }
      if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); go(-1); }
      if (e.key === "f" || e.key === "F") document.documentElement.requestFullscreen?.();
      if (e.key === "n" || e.key === "N") setShowNotes((v) => !v);
      if (e.key === "Home") { setDir(-1); setPos({ i: 0, s: 0 }); }
    };
    const onHash = () => setPos(readHash());
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", onHash);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("hashchange", onHash); };
  }, [go, readHash]);

  const onClick = (e) => {
    if (e.target.closest(".cortex, .drag, .notes, button")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    go(e.clientX - rect.left > rect.width * 0.3 ? 1 : -1);
  };

  const slide = slides[i];
  const { C, steps } = slide;
  const step = SHOW_ALL ? steps - 1 : s;
  const delay = reduce || SHOW_ALL ? 0 : 0.5;

  return (
    <MotionConfig reducedMotion="user">
      <div className="viewport" data-theme={THEME}>
        <div className="stage" style={{ transform: `scale(${scale})` }} onClick={onClick}>
          <AnimatePresence initial={false}>
            <motion.section key={i} className="sheet"
              initial={{ opacity: 0, clipPath: "inset(0 0 100% 0)" }}
              animate={{ opacity: 1, clipPath: "inset(0 0 0% 0)", transition: { opacity: { duration: 0.01, delay }, clipPath: { duration: 0.75, delay, ease: [0.4, 0, 0.2, 1] } } }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}>
              <C step={step} />
            </motion.section>
          </AnimatePresence>
          {!reduce && !SHOW_ALL && (
            <motion.div key={`sweep${i}`} className="sweep" initial={{ top: -4, opacity: 0 }} animate={{ top: [0, H], opacity: [1, 1, 0] }}
              transition={{ duration: 0.75, delay, ease: [0.4, 0, 0.2, 1], opacity: { times: [0, 0.9, 1], duration: 0.8, delay } }} />
          )}
          <AnimatePresence>{scrolling && (() => { const T = TRANSITIONS[THEME]; return <T key={`scroll${i}`} dir={dir} />; })()}</AnimatePresence>
          <div className="ov tl"><b>{title}</b><br />{sub}</div>
          <div className="ov tr">{COUNTER[THEME]} <b>{String(i + 1).padStart(2, "0")}</b> / {slides.length}<br />{slide.series ?? ""}</div>
          <div className="ov bl">N: notes</div>
          <div className="ov br">{slide.tag ? <b>{slide.tag}</b> : <>&nbsp;</>}</div>
          <div className="ruler" />
          <AnimatePresence>{showNotes && <NotesDrawer note={notes[i]} i={i} step={step} steps={steps} />}</AnimatePresence>
          <Progress i={i} total={slides.length} />
        </div>
      </div>
    </MotionConfig>
  );
}
