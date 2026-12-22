import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { Shape, Solution, Tool } from "../geometry/recipe";
import { pretty } from "../geometry/recipe";
import { type Vec, rad, fmt } from "../geometry/vec";
import { T, TSvg } from "./Tief";

/** Bildschirmkoordinaten: x nach rechts, y nach unten (Papier-mm mit gespiegeltem y). */
const S = (p: Vec): Vec => ({ x: p.x, y: -p.y });

type Box = { x: number; y: number; w: number; h: number };

function bbox(pts: Vec[], pad: number, minSize: number, aspect: number): Box {
  if (!pts.length) return { x: -50, y: -50, w: 100, h: 100 / aspect };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts.map(S)) {
    x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
  }
  let w = Math.max(x1 - x0 + 2 * pad, minSize), h = Math.max(y1 - y0 + 2 * pad, minSize / aspect);
  if (w / h > aspect) h = w / aspect; else w = h * aspect;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

function shapePoints(s: Shape): Vec[] {
  switch (s.t) {
    case "point": return [s.p];
    case "seg": return [s.a, s.b];
    case "arc": return s.to - s.from >= 359 ? [{ x: s.c.x - s.r, y: s.c.y - s.r }, { x: s.c.x + s.r, y: s.c.y + s.r }] : [s.c];
    case "angle": return [s.c];
    case "line": return [s.l.p];
    case "arrow": return [s.a, s.b];
    case "poly": return s.pts;
    case "text": return [s.p];
  }
}

const arcPath = (c: Vec, r: number, from: number, to: number) => {
  const n = Math.max(8, Math.ceil(Math.abs(to - from) / 3));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = rad(from + ((to - from) * i) / n);
    const p = S({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
    d += (i ? "L" : "M") + p.x.toFixed(2) + " " + p.y.toFixed(2);
  }
  return d;
};

const COLORS: Record<string, string> = {
  given: "#1d3557", help: "#8a8f98", transfer: "#2a7f62", bisector: "#e07a1f", result: "#c0392b", link: "#1d3557",
  velocity: "#2563eb", accel: "#9333ea", curve: "#0f766e",
};

function LabelText({ l, x, y, fs, c }: { l: { letter: string; sub?: string; sup?: string }; x: number; y: number; fs: number; c: string }) {
  return (
    <text x={x} y={y} font-size={fs} fill={c} class="lbl">
      {l.letter}
      {l.sub && <tspan font-size={fs * 0.68} dy={fs * 0.25}>{l.sub}</tspan>}
      {l.sup && <tspan font-size={fs * 0.68} dy={-fs * 0.6}>{l.sup}</tspan>}
    </text>
  );
}

function ShapeView({ s, box, fresh, fs }: { s: Shape; box: Box; fresh: boolean; fs: number }) {
  const c = COLORS[s.role];
  const cls = fresh ? "shape fresh" : "shape";
  switch (s.t) {
    case "point": {
      const p = S(s.p);
      const r = fs * 0.32;
      return (
        <g class={cls}>
          <circle cx={p.x} cy={p.y} r={r} fill="white" stroke={c} stroke-width={1.6} vector-effect="non-scaling-stroke" />
          <circle cx={p.x} cy={p.y} r={r * 0.35} fill={c} />
          {s.label && <LabelText l={s.label} x={p.x + r * 1.3} y={p.y - r * 1.3} fs={fs} c={c} />}
        </g>
      );
    }
    case "seg": {
      const a = S(s.a), b = S(s.b);
      return <line class={cls} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} stroke-width={s.role === "link" ? 3 : 1.3}
        stroke-dasharray={s.dashed ? "5 4" : undefined} vector-effect="non-scaling-stroke" stroke-linecap="round" />;
    }
    case "line": {
      const L = (box.w + box.h) * 3;
      const a = S({ x: s.l.p.x - s.l.d.x * L, y: s.l.p.y - s.l.d.y * L });
      const b = S({ x: s.l.p.x + s.l.d.x * L, y: s.l.p.y + s.l.d.y * L });
      return <line class={cls} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c} stroke-width={1.6} vector-effect="non-scaling-stroke" />;
    }
    case "arc":
      return <path class={cls} d={arcPath(s.c, s.r, s.from, s.to)} fill="none" stroke={c} stroke-width={1.3} vector-effect="non-scaling-stroke" />;
    case "angle": {
      const mid = rad(s.from + s.sweep / 2);
      const t = S({ x: s.c.x + s.r * 1.35 * Math.cos(mid), y: s.c.y + s.r * 1.35 * Math.sin(mid) });
      return (
        <g class={cls}>
          <path d={arcPath(s.c, s.r, s.from, s.from + s.sweep)} fill="none" stroke={c} stroke-width={1.3} vector-effect="non-scaling-stroke" />
          <text x={t.x} y={t.y} font-size={fs * 0.8} fill={c} text-anchor="middle" dominant-baseline="middle" class="lbl"><TSvg s={s.text} fs={fs * 0.8} /></text>
        </g>
      );
    }
    case "arrow": {
      const a = S(s.a), b = S(s.b);
      const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
      const h = Math.min(fs * 0.55, L * 0.45), w = h * 0.45;
      const head = `M${b.x} ${b.y} L${b.x - ux * h - uy * w} ${b.y - uy * h + ux * w} L${b.x - ux * h + uy * w} ${b.y - uy * h - ux * w} Z`;
      return (
        <g class={cls}>
          <line x1={a.x} y1={a.y} x2={b.x - ux * h * 0.8} y2={b.y - uy * h * 0.8} stroke={c} stroke-width={2} stroke-dasharray={s.dashed ? "5 4" : undefined} vector-effect="non-scaling-stroke" stroke-linecap="round" />
          <path d={head} fill={c} />
          {s.label && <LabelText l={s.label} x={(a.x + b.x) / 2 + uy * fs * 0.6} y={(a.y + b.y) / 2 - ux * fs * 0.6} fs={fs * 0.85} c={c} />}
        </g>
      );
    }
    case "poly": {
      if (s.pts.length < 2) return null;
      const d = s.pts.map((p, i) => { const q = S(p); return (i ? "L" : "M") + q.x.toFixed(2) + " " + q.y.toFixed(2); }).join("") + (s.closed ? "Z" : "");
      return <path class={cls} d={d} fill="none" stroke={c} stroke-width={1.6} stroke-dasharray={s.dashed ? "5 4" : undefined} vector-effect="non-scaling-stroke" stroke-linejoin="round" />;
    }
    case "text": {
      const p = S(s.p);
      return <text class={cls + " lbl"} x={p.x} y={p.y} font-size={fs * (s.size ?? 0.8)} fill={c} text-anchor="middle" dominant-baseline="middle"><TSvg s={s.text} fs={fs * (s.size ?? 0.8)} /></text>;
    }
  }
}

/** Geodreieck: lange Kante 160 mm, Nullpunkt in der Mitte, Körper auf der Seite des Winkels. */
function Geodreieck({ t, fs }: { t: Extract<Tool, { t: "geodreieck" }>; fs: number }) {
  const o = S(t.origin);
  const flip = (t.mark ?? 1) < 0 ? -1 : 1; // Körper links (math. positiv) oder rechts
  const rot = -t.dir; // Bildschirm: y nach unten
  const c = Math.cos(rad(rot)), s = Math.sin(rad(rot));
  /** lokale Geodreieck-Koordinaten → Bildschirm (Texte werden nicht mitgedreht, damit sie lesbar bleiben). */
  const W = (lx: number, ly: number) => ({ x: o.x + c * lx - s * ly, y: o.y + s * lx + c * ly });
  const lines = [];
  const texts = [];
  for (let i = -75; i <= 75; i += 5) {
    const h = i % 10 === 0 ? 3.5 : 2;
    lines.push(<line x1={i} y1={0} x2={i} y2={-h * flip} stroke="#1d3557" stroke-width={0.25} />);
    if (i % 20 === 0 && i !== 0) { const p = W(i, -6 * flip); texts.push(<text x={p.x} y={p.y} font-size={2.6} text-anchor="middle" dominant-baseline="middle" fill="#1d3557">{Math.abs(i / 10)}</text>); }
  }
  for (let a = 0; a <= 180; a += 10) {
    const r1 = 52, r2 = a % 30 === 0 ? 47 : 49.5;
    const x = Math.cos(rad(a)), y = Math.sin(rad(a));
    lines.push(<line x1={r1 * x} y1={-r1 * y * flip} x2={r2 * x} y2={-r2 * y * flip} stroke="#1d3557" stroke-width={0.3} />);
    if (a % 30 === 0) { const p = W(44 * x, -44 * y * flip); texts.push(<text x={p.x} y={p.y} font-size={2.8} text-anchor="middle" dominant-baseline="middle" fill="#1d3557">{a}</text>); }
  }
  const m = t.mark;
  const ma = m === undefined ? 0 : rad(Math.abs(m));
  const lp = W(62 * Math.cos(ma), -62 * Math.sin(ma) * flip);
  return (
    <g class="tool">
      <g transform={`translate(${o.x} ${o.y}) rotate(${rot})`}>
        <path d={`M-80 0 L80 0 L0 ${-80 * flip} Z`} fill="rgba(140,190,230,0.32)" stroke="#1d3557" stroke-width={0.5} />
        <path d={`M-52 0 A52 52 0 0 ${flip > 0 ? 1 : 0} 52 0`} fill="none" stroke="#1d3557" stroke-width={0.3} />
        <line x1={0} y1={0} x2={0} y2={-30 * flip} stroke="#1d3557" stroke-width={0.35} />
        {lines}
        <circle cx={0} cy={0} r={1.4} fill="#c0392b" />
        {m !== undefined && (
          <>
            <line x1={0} y1={0} x2={60 * Math.cos(ma)} y2={-60 * Math.sin(ma) * flip} stroke="#c0392b" stroke-width={0.6} stroke-dasharray="2 1.5" />
            <circle cx={52 * Math.cos(ma)} cy={-52 * Math.sin(ma) * flip} r={1.8} fill="#c0392b" />
          </>
        )}
      </g>
      {texts}
      {m !== undefined && <text x={lp.x} y={lp.y} font-size={fs * 0.9} fill="#c0392b" text-anchor="middle" dominant-baseline="middle" class="lbl">{fmt(Math.abs(m))}°</text>}
    </g>
  );
}

/** Punkte, die ein Werkzeug belegt (damit es in den Ausschnitt passt). */
function toolPoints(t: Tool): Vec[] {
  if (t.t === "geodreieck") {
    const f = (t.mark ?? 1) < 0 ? -1 : 1;
    const d = rad(t.dir), n = rad(t.dir + 90 * f);
    return [
      { x: t.origin.x + 80 * Math.cos(d), y: t.origin.y + 80 * Math.sin(d) },
      { x: t.origin.x - 80 * Math.cos(d), y: t.origin.y - 80 * Math.sin(d) },
      { x: t.origin.x + 80 * Math.cos(n), y: t.origin.y + 80 * Math.sin(n) },
    ];
  }
  if (t.t === "zirkel") return [t.center, { x: t.center.x + t.r * Math.cos(rad(t.at)), y: t.center.y + t.r * Math.sin(rad(t.at)) }];
  return [t.a, t.b];
}

function Zirkel({ t }: { t: Extract<Tool, { t: "zirkel" }> }) {
  const n = S(t.center);
  const pen = S({ x: t.center.x + t.r * Math.cos(rad(t.at)), y: t.center.y + t.r * Math.sin(rad(t.at)) });
  const L = Math.max(t.r * 0.62, 55);
  const mx = (n.x + pen.x) / 2, my = (n.y + pen.y) / 2;
  const dx = pen.x - n.x, dy = pen.y - n.y;
  const d = Math.hypot(dx, dy) || 1;
  const h = Math.sqrt(Math.max(L * L - (d / 2) ** 2, 100));
  // Scharnier auf die "obere" Seite (Bildschirm) legen
  let px = -dy / d, py = dx / d;
  if (py > 0) { px = -px; py = -py; }
  const top = { x: mx + px * h, y: my + py * h };
  return (
    <g class="tool">
      <line x1={top.x} y1={top.y} x2={n.x} y2={n.y} stroke="#555" stroke-width={2.2} stroke-linecap="round" />
      <line x1={top.x} y1={top.y} x2={pen.x} y2={pen.y} stroke="#555" stroke-width={2.2} stroke-linecap="round" />
      <circle cx={n.x} cy={n.y} r={1.6} fill="#c0392b" />
      <circle cx={pen.x} cy={pen.y} r={1.6} fill="#2a7f62" />
      <rect x={top.x - 2.5} y={top.y - 9} width={5} height={9} rx={1.5} fill="#333" />
      <circle cx={top.x} cy={top.y} r={2.6} fill="#777" />
      <line x1={n.x} y1={n.y} x2={pen.x} y2={pen.y} stroke="#c0392b" stroke-width={0.4} stroke-dasharray="1.5 1.5" />
      <text x={(n.x + pen.x) / 2} y={(n.y + pen.y) / 2 - 2} font-size={4} fill="#c0392b" text-anchor="middle" class="lbl">r = {fmt(t.r)} mm</text>
    </g>
  );
}

function Lineal({ t }: { t: Extract<Tool, { t: "lineal" }> }) {
  const a = S(t.a), b = S(t.b);
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  return (
    <g class="tool" transform={`translate(${a.x} ${a.y}) rotate(${ang})`}>
      <rect x={-25} y={0.3} width={len + 50} height={9} fill="rgba(140,190,230,0.32)" stroke="#1d3557" stroke-width={0.4} />
      <circle cx={0} cy={0} r={1.4} fill="#c0392b" />
      <circle cx={len} cy={0} r={1.4} fill="#c0392b" />
    </g>
  );
}

export function Viewer({ sol, step, onStep }: { sol: Solution; step: number; onStep: (i: number) => void }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [aspect, setAspect] = useState(0.8);
  const [ganz, setGanz] = useState(false);
  const cur = sol.steps[step];
  const all = useMemo(() => sol.steps.flatMap((s) => s.shapes.flatMap(shapePoints)), [sol]);
  const target = useMemo(() => {
    const eigen = cur ? [...cur.focus, ...cur.tools.flatMap(toolPoints)] : [];
    const pts = ganz || !eigen.length ? all : eigen;
    return bbox(pts, 14, 70, aspect);
  }, [ganz, cur, all, aspect]);
  const [box, setBox] = useState<Box>(target);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAspect(el.clientWidth / Math.max(1, el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Ausschnitt folgt einer kritisch gedämpften Feder (Apple: damping 1.0, response 0.4 s).
  // Sie startet immer vom aktuellen Wert und behält ihre Geschwindigkeit, wenn das Ziel
  // mitten in der Bewegung wechselt – schnelles Weitertippen ruckelt nicht.
  const spring = useRef({ pos: box, vel: { x: 0, y: 0, w: 0, h: 0 }, raf: 0, last: 0 });
  useEffect(() => {
    const sp = spring.current;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { sp.pos = target; setBox(target); return; }
    const omega = (2 * Math.PI) / 0.4;
    const keys = ["x", "y", "w", "h"] as const;
    cancelAnimationFrame(sp.raf);
    sp.last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.032, (t - sp.last) / 1000);
      sp.last = t;
      const pos = { ...sp.pos }, vel = { ...sp.vel };
      let ruhig = true;
      for (const k of keys) {
        const a = -omega * omega * (pos[k] - target[k]) - 2 * omega * vel[k];
        vel[k] += a * dt;
        pos[k] += vel[k] * dt;
        if (Math.abs(pos[k] - target[k]) > 0.02 * Math.max(1, target.w / 100) || Math.abs(vel[k]) > 0.05) ruhig = false;
      }
      sp.pos = ruhig ? target : pos;
      sp.vel = ruhig ? { x: 0, y: 0, w: 0, h: 0 } : vel;
      setBox(sp.pos);
      if (!ruhig) sp.raf = requestAnimationFrame(tick);
    };
    sp.raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(sp.raf);
  }, [target.x, target.y, target.w, target.h]);

  // Schrittkarte seitlich wischen: folgt dem Finger 1:1, entscheidet am Ende über die
  // projizierte Endlage (Momentum), an den Enden federt sie nur nach (Gummiband).
  const bodyRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; dx: number; hist: { x: number; t: number }[]; aktiv: boolean } | null>(null);
  const setX = (x: number, anim: boolean) => {
    const el = bodyRef.current;
    if (!el) return;
    el.style.transition = anim ? "transform 300ms cubic-bezier(.2,0,0,1), opacity 300ms" : "none";
    el.style.transform = x ? `translateX(${x}px)` : "";
    el.style.opacity = x ? String(Math.max(0.4, 1 - Math.abs(x) / 600)) : "";
  };
  const gummi = (o: number, d: number) => (o * d * 0.55) / (d + 0.55 * Math.abs(o));
  const onDown = (e: PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, hist: [{ x: e.clientX, t: e.timeStamp }], aktiv: false };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.aktiv) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; } // senkrecht = scrollen
      if (Math.abs(dx) < 10) return;
      d.aktiv = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    d.dx = dx;
    d.hist.push({ x: e.clientX, t: e.timeStamp });
    if (d.hist.length > 5) d.hist.shift();
    const amEnde = (dx > 0 && step === 0) || (dx < 0 && step === sol.steps.length - 1);
    setX(amEnde ? gummi(dx, 300) : dx, false);
  };
  const onUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.aktiv) return;
    const h = d.hist, a = h[0], b = h[h.length - 1];
    const v = b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0; // px/s
    const proj = d.dx + ((v / 1000) * 0.99) / (1 - 0.99);
    const w = (e.currentTarget as HTMLElement).clientWidth || 360;
    if (proj < -w / 3 && step < sol.steps.length - 1) { setX(0, false); onStep(step + 1); }
    else if (proj > w / 3 && step > 0) { setX(0, false); onStep(step - 1); }
    else setX(0, true);
  };

  const fs = box.w / 22;
  const visible = sol.steps.slice(0, step + 1);

  return (
    <div class="viewer">
      <svg ref={svgRef} class="board" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} onClick={() => setGanz(!ganz)}>
        <defs>
          <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0 L0 0 0 10" fill="none" stroke="#e6e0cf" stroke-width="0.3" />
          </pattern>
        </defs>
        <rect x={box.x - box.w} y={box.y - box.h} width={box.w * 3} height={box.h * 3} fill="url(#grid)" />
        {visible.map((st, i) => st.shapes.map((s) => <ShapeView s={s} box={box} fresh={i === step} fs={fs} />))}
        {cur?.tools.map((t) =>
          t.t === "geodreieck" ? <Geodreieck t={t} fs={fs} /> : t.t === "zirkel" ? <Zirkel t={t} /> : <Lineal t={t} />,
        )}
      </svg>
      <div class="zoomhint">{ganz ? "Tippen: Ausschnitt zum Schritt" : "Tippen: ganze Zeichnung"}</div>
      {cur && (
        <div class="stepcard" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div class="stepbody" ref={bodyRef}>
          <div class="stepmeta">
            <span class={`chip r${cur.rezept ?? 0}`}>{cur.chip ?? (cur.rezept ? REZEPT[cur.rezept] : "")}</span>
            <span>Schritt {step + 1} / {sol.steps.length}</span>
          </div>
          <h3><T s={cur.title} /></h3>
          <ul>{cur.text.map((t) => <li><T s={t} /></li>)}</ul>
          {cur.rechnung && cur.rechnung.length > 0 && <div class="rechnung">{cur.rechnung.map((z) => <div><T s={z} /></div>)}</div>}
          {step === sol.steps.length - 1 && (
            <div class="results">
              {sol.results.map((r) => <div><b>{pretty(r.label)}</b> <T s={r.text.replace(pretty(r.label) + " = ", "= ")} /></div>)}
              {sol.lengths.map((l) => <div><T s={l.name} />: <b>{fmt(l.mm)} mm</b></div>)}
              {sol.werte?.map((l) => <div><T s={l.name} />: <b><T s={l.wert} /></b></div>)}
            </div>
          )}
          </div>
          {sol.steps.length <= 24 && <div class="dots" aria-hidden="true">{sol.steps.map((_, i) => <i class={i === step ? "on" : ""} />)}</div>}
          <div class="stepnav">
            <button class="secondary" disabled={step === 0} onClick={() => onStep(step - 1)}>Zurück</button>
            <button disabled={step === sol.steps.length - 1} onClick={() => onStep(step + 1)}>Weiter</button>
          </div>
        </div>
      )}
    </div>
  );
}

const REZEPT: Record<number, string> = {
  1: "Schritt 1–3: Aufgabe verstehen",
  2: "Ebenen",
  3: "Bezugsebene",
  4: "Schritt 4: Übertragen",
  5: "Schritt 5: Kreismittelpunkt",
  6: "Getriebe einzeichnen",
};
