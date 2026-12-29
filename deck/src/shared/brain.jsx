import { useMemo, useRef } from "react";
import { motion } from "motion/react";
import { Canvas, useFrame } from "@react-three/fiber";
import { QuadraticBezierLine } from "@react-three/drei";
import * as THREE from "three";
import GLASS from "./brain/glass.json";
import CORTEX from "./brain/cortex.json";
import axialPng from "./brain/axial.png";
import sagittalPng from "./brain/sagittal.png";
import coronalPng from "./brain/coronal.png";

/* ---------- coordinate helpers (MNI mm) ---------- */
const VIEW_AXES = { sagittal: [1, 2], axial: [0, 1], coronal: [0, 2] };
export const project = (view, p) => { const [i, j] = VIEW_AXES[view]; return [p[i], p[j]]; };

export const HOT = ["#2a0000", "#b3001b", "#ff4d00", "#ffb000", "#fff4c2"];
export const COOL = ["#08204a", "#1450d8", "#1f9cf0", "#39e0c8", "#d6fff5"];

/* ---------- glass brain: SPM-style maximum-intensity projection outline ---------- */
export function GlassBrain({ view = "sagittal", width = 520, nodes = [], edges = [], blobs = [], step = 0, label = true, delay = 0 }) {
  const g = GLASS[view];
  const [u0, u1, v0, v1] = g.extent;
  const w = u1 - u0, h = v1 - v0;
  const height = (width * h) / w;
  const pos = Object.fromEntries(nodes.map((n) => [n.id, project(view, n.p)]));
  return (
    <svg width={width} height={height} viewBox={`${u0} ${-v1} ${w} ${h}`} style={{ overflow: "visible", display: "block" }}>
      <defs>
        <radialGradient id={`blob-${view}`}><stop offset="0%" stopColor={HOT[4]} /><stop offset="35%" stopColor={HOT[3]} /><stop offset="70%" stopColor={HOT[2]} stopOpacity="0.8" /><stop offset="100%" stopColor={HOT[1]} stopOpacity="0" /></radialGradient>
        <marker id={`ec-${view}`} markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="7" refY="4.5" orient="auto"><path d="M0 0 L9 4.5 L0 9 z" fill={COOL[3]} /></marker>
        <marker id={`ecb-${view}`} markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" refX="8" refY="5.5" orient="auto"><path d="M0 0 L11 5.5 L0 11 z" fill={HOT[3]} /></marker>
      </defs>
      <g transform="scale(1,-1)">
        {g.inner.map((d, i) => (
          <motion.path key={`i${i}`} d={d} fill="none" stroke="var(--grey-3)" strokeWidth="0.45"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.55 }} transition={{ duration: 1.4, delay: delay + 0.2 + i * 0.03 }} />
        ))}
        {g.outline.map((d, i) => (
          <motion.path key={`o${i}`} d={d} fill="rgba(210,220,226,0.035)" stroke="var(--grey-1)" strokeWidth="0.9"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay, ease: [0.5, 0, 0.2, 1] }} />
        ))}
        {blobs.map((b, i) => {
          const [u, v] = project(view, b.p);
          return (
            <motion.circle key={`b${i}`} cx={u} cy={v} r={b.r ?? 10} fill={`url(#blob-${view})`} style={{ mixBlendMode: "screen" }}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.25, 1], opacity: 1 }} transition={{ duration: 0.9, delay: delay + 0.8 + i * 0.18 }} />
          );
        })}
      </g>
      {edges.map((e, i) => {
        const a = pos[e.from], b = pos[e.to];
        if (!a || !b) return null;
        const [ax, ay] = [a[0], -a[1]], [bx, by] = [b[0], -b[1]];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const ux = (bx - ax) / len, uy = (by - ay) / len;
        const bend = e.bend ?? 14;
        const sx = ax + ux * 8, sy = ay + uy * 8, ex = bx - ux * 10, ey = by - uy * 10;
        const cx = (sx + ex) / 2 - uy * bend, cy = (sy + ey) / 2 + ux * bend;
        const on = step >= (e.at ?? 0);
        const d = e.wavy
          ? `M ${sx} ${sy} C ${sx + (ex - sx) * 0.3 - uy * 22} ${sy + (ey - sy) * 0.3 + ux * 22}, ${sx + (ex - sx) * 0.7 + uy * 22} ${sy + (ey - sy) * 0.7 - ux * 22}, ${ex} ${ey}`
          : `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
        return (
          <motion.path key={`e${i}`} fill="none" stroke={e.hot ? HOT[3] : COOL[3]} strokeLinecap="round"
            markerEnd={e.wavy ? undefined : `url(#${e.hot ? "ecb" : "ec"}-${view})`}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ d, pathLength: on ? 1 : 0, opacity: on ? 1 : 0, strokeWidth: e.w ?? 2.4 }}
            transition={{ pathLength: { duration: 0.9, delay: delay + 0.9 + i * 0.15 }, d: { type: "spring", stiffness: 70, damping: 12 }, strokeWidth: { type: "spring", stiffness: 140, damping: 9 } }} />
        );
      })}
      {view !== "sagittal" && <>
        <text x={u0 + 2} y={-v1 + 10} fill="var(--grey-2)" fontFamily="var(--mono)" fontSize="9">L</text>
        <text x={u1 - 8} y={-v1 + 10} fill="var(--grey-2)" fontFamily="var(--mono)" fontSize="9">R</text>
      </>}
      {nodes.map((n, i) => {
        const [u, v] = pos[n.id];
        return (
          <motion.g key={n.id} initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 200, damping: 13, delay: delay + 0.6 + i * 0.1 }} style={{ transformOrigin: `${u}px ${-v}px` }}>
            <circle cx={u} cy={-v} r={n.r ?? 6} fill={n.hot ? HOT[3] : COOL[3]} />
            <circle cx={u} cy={-v} r={(n.r ?? 6) + 4} fill="none" stroke={n.hot ? HOT[3] : COOL[3]} strokeOpacity="0.45" strokeWidth="1.2" />
            {label && <text x={u + (n.dx ?? 10)} y={-v + (n.dy ?? -9)} fill="var(--fg)" fontFamily="var(--mono)" fontSize={n.fs ?? 9} letterSpacing="0.5">{n.label ?? n.id}</text>}
          </motion.g>
        );
      })}
    </svg>
  );
}

/* ---------- tri-planar viewer: real T1 slices, crosshair on a spring ---------- */
export function TriPlanar({ x = 0, y = -18, z = 18, scale = 1, blobs = [] }) {
  // crosshair positions in the hero slices, from the known extents of the 2 mm template
  const AX = { w: 436, h: 520, x0: -90, x1: 90, y0: -126, y1: 90 };
  const px = ((AX.x1 - x) / (AX.x1 - AX.x0)) * AX.w; // radiological: +x (right) drawn on the left
  const py = AX.h - ((y - AX.y0) / (AX.y1 - AX.y0)) * AX.h;
  const SA = { w: 520, h: 436 }; const sy = ((y + 126) / 216) * SA.w; const sz = SA.h - ((z + 72) / 180) * SA.h;
  const spring = { type: "spring", stiffness: 60, damping: 14 };
  return (
    <div style={{ position: "relative", width: 980 * scale, height: 560 * scale, transform: `scale(${scale})`, transformOrigin: "top left" }}>
      <div className="viewer" style={{ left: 0, top: 20, width: AX.w, height: AX.h }}>
        <motion.img src={axialPng} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} />
        {blobs.map((b, i) => (
          <motion.div key={i} className="hotblob" style={{ left: ((90 - b.p[0]) / 180) * AX.w, top: AX.h - ((b.p[1] + 126) / 216) * AX.h, width: b.r * 5, height: b.r * 5 }}
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.3, 1], opacity: 0.95 }} transition={{ delay: 1.2 + i * 0.25, duration: 0.9 }} />
        ))}
        <motion.div className="xh-v" initial={{ left: 0 }} animate={{ left: px }} transition={spring} />
        <motion.div className="xh-h" initial={{ top: 0 }} animate={{ top: py }} transition={spring} />
        <span className="orient" style={{ left: 8, top: "50%" }}>R</span><span className="orient" style={{ right: 8, top: "50%" }}>L</span>
        <span className="vlabel">AXIAL z = {z} mm</span>
      </div>
      <div className="viewer" style={{ left: 470, top: 20, width: SA.w * 0.9, height: SA.h * 0.9 }}>
        <motion.img src={sagittalPng} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, delay: 0.2 }} />
        <motion.div className="xh-v" initial={{ left: 0 }} animate={{ left: sy * 0.9 }} transition={spring} />
        <motion.div className="xh-h" initial={{ top: 0 }} animate={{ top: sz * 0.9 }} transition={spring} />
        <span className="vlabel">SAGITTAL x = {x} mm</span>
      </div>
    </div>
  );
}

/* ---------- 3D cortex: SPM's canonical mesh, regions at MNI coordinates ---------- */
// MNI (x right, y anterior, z superior) -> three (x, y up, z toward viewer): X = x, Y = z, Z = -y
const toThree = ([x, y, z]) => new THREE.Vector3(x, z + 10, -(y + 18));

function useCortexGeometry() {
  return useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v = new Float32Array(CORTEX.v.length);
    for (let i = 0; i < CORTEX.v.length; i += 3) {
      const p = toThree([CORTEX.v[i], CORTEX.v[i + 1], CORTEX.v[i + 2]]);
      v[i] = p.x; v[i + 1] = p.y; v[i + 2] = p.z;
    }
    g.setAttribute("position", new THREE.BufferAttribute(v, 3));
    g.setIndex(CORTEX.f);
    g.computeVertexNormals();
    return g;
  }, []);
}

export const CORTEX_POINTS = (() => {
  const pts = [];
  for (let i = 0; i < CORTEX.v.length; i += 3 * 37) pts.push([CORTEX.v[i], CORTEX.v[i + 1], CORTEX.v[i + 2]]);
  return pts;
})();

function Rig({ azimuth, elevation = 0.18, distance = 330, drag }) {
  const cur = useRef({ az: azimuth + 0.9, el: elevation });
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-dt * 2.4);
    const targetAz = azimuth + drag.current.az;
    const targetEl = Math.max(-1.2, Math.min(1.2, elevation + drag.current.el));
    cur.current.az += (targetAz - cur.current.az) * k;
    cur.current.el += (targetEl - cur.current.el) * k;
    const { az, el } = cur.current;
    state.camera.position.set(distance * Math.cos(el) * Math.cos(az), distance * Math.sin(el), distance * Math.cos(el) * Math.sin(az));
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

/* Labels live in the page, not in a portal: each frame, project node positions to the canvas
   and move plain DOM labels there. Avoids portal teardown errors when a slide exits. */
function LabelProjector({ nodes, refs }) {
  const v = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, size }) => {
    nodes.forEach((n, i) => {
      const el = refs.current[i];
      if (!el) return;
      v.copy(toThree(n.p)); v.y += 15; v.project(camera);
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * size.width}px, ${(-v.y * 0.5 + 0.5) * size.height}px) translate(-50%, -100%)`;
      el.style.opacity = v.z < 1 ? "1" : "0";
    });
  });
  return null;
}

function Edge3D({ from, to, width, hot }) {
  const ref = useRef();
  const a = toThree(from), b = toThree(to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const out = mid.clone().normalize().multiplyScalar(22);
  // reciprocal pairs get opposite sideways offsets, so A to B and B to A never overlap
  const side = b.clone().sub(a).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(12);
  const ctrl = mid.add(out).add(side);
  const dir = b.clone().sub(ctrl).normalize();
  const tip = b.clone().sub(dir.clone().multiplyScalar(9));
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  useFrame((_, dt) => {
    if (!ref.current) return;
    const m = ref.current.material;
    m.linewidth += (width - m.linewidth) * (1 - Math.exp(-dt * 6));
  });
  const color = hot ? HOT[3] : COOL[3];
  return (
    <group>
      <QuadraticBezierLine ref={ref} start={a} end={tip} mid={ctrl} color={color} lineWidth={2} transparent opacity={0.95} />
      <mesh position={tip} quaternion={quat}><coneGeometry args={[2.8, 8, 16]} /><meshBasicMaterial color={color} /></mesh>
    </group>
  );
}

export function Cortex3D({ nodes = [], edges = [], points = [], azimuth = 0, elevation = 0.18, height = 620, width = 900, interactive = true, opacity = 0.2, labels = true }) {
  const geo = useCortexGeometry();
  const drag = useRef({ az: 0, el: 0, down: null });
  const labelRefs = useRef([]);
  const onDown = (e) => { e.stopPropagation(); drag.current.down = [e.clientX, e.clientY, drag.current.az, drag.current.el]; };
  const onMove = (e) => {
    const d = drag.current.down; if (!d) return;
    drag.current.az = d[2] + (e.clientX - d[0]) * 0.008;
    drag.current.el = d[3] + (e.clientY - d[1]) * 0.006;
  };
  const onUp = () => { drag.current.down = null; };
  return (
    <div className="cortex" style={{ width, height, position: "relative", cursor: interactive ? "grab" : "default" }}
      onPointerDown={interactive ? onDown : undefined} onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onClick={(e) => interactive && e.stopPropagation()}>
      <Canvas resize={{ offsetSize: true }} dpr={[1, 2]} camera={{ fov: 32, near: 1, far: 2000, position: [330, 60, 0] }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.55} />
        <directionalLight position={[200, 300, 250]} intensity={1.1} />
        <directionalLight position={[-250, -100, -200]} intensity={0.35} color="#8fb6ff" />
        <Rig azimuth={azimuth} elevation={elevation} drag={drag} />
        <mesh geometry={geo}>
          <meshStandardMaterial color="#b9c2c7" roughness={0.55} metalness={0.05} transparent opacity={opacity} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo}>
          <meshBasicMaterial color="#dfe6ea" wireframe transparent opacity={0.045} />
        </mesh>
        {points.map((p, i) => (
          <mesh key={`p${i}`} position={toThree(p)}><sphereGeometry args={[2.1, 10, 10]} /><meshBasicMaterial color={i % 7 === 0 ? HOT[3] : COOL[3]} /></mesh>
        ))}
        {edges.map((e, i) => <Edge3D key={`e${i}`} from={e.from} to={e.to} width={e.w ?? 2} hot={e.hot} />)}
        {nodes.map((n) => (
          <group key={n.id} position={toThree(n.p)}>
            <mesh><sphereGeometry args={[6.5, 24, 24]} /><meshBasicMaterial color={n.hot ? HOT[3] : COOL[3]} /></mesh>
            <mesh><sphereGeometry args={[10, 24, 24]} /><meshBasicMaterial color={n.hot ? HOT[3] : COOL[3]} transparent opacity={0.22} /></mesh>
          </group>
        ))}
        {labels && <LabelProjector nodes={nodes} refs={labelRefs} />}
      </Canvas>
      {labels && nodes.map((n, i) => (
        <div key={n.id} ref={(el) => { labelRefs.current[i] = el; }} className="node3d" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", opacity: 0 }}>
          {n.id}<em>{n.p.join(", ")}</em>
        </div>
      ))}
    </div>
  );
}
