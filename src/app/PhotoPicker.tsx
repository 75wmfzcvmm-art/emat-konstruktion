import { useMemo, useRef, useState } from "preact/hooks";
import type { Vec } from "../geometry/vec";
import { homography } from "../geometry/primitives";
import { fmt } from "../geometry/vec";
import type { PointSlot } from "./model";

type Format = { name: string; w: number; h: number };
const FORMATE: Format[] = [
  { name: "A4 hochkant", w: 210, h: 297 },
  { name: "A4 quer", w: 297, h: 210 },
  { name: "A5 hochkant", w: 148, h: 210 },
];
const ECKEN = ["oben links", "oben rechts", "unten rechts", "unten links"];

/**
 * Foto eines Blattes: erst 4 Blattecken antippen (entzerrt Perspektive → echte mm), dann die Punkte.
 * Ergebnis in Blatt-mm, Ursprung unten links, y nach oben.
 */
export function PhotoPicker({ slots, onDone, onCancel }: {
  slots: PointSlot[];
  onDone: (pts: Record<string, Vec>) => void;
  onCancel: () => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [fmtIdx, setFmtIdx] = useState(0);
  const [ecken, setEcken] = useState<Vec[]>([]);
  const [pkt, setPkt] = useState<Record<string, Vec>>({}); // Bildpixel
  const [lupe, setLupe] = useState<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [natural, setNatural] = useState({ w: 1, h: 1 });

  const fmtSel = FORMATE[fmtIdx];
  const H = useMemo(() => {
    if (ecken.length !== 4) return null;
    const dst = [{ x: 0, y: fmtSel.h }, { x: fmtSel.w, y: fmtSel.h }, { x: fmtSel.w, y: 0 }, { x: 0, y: 0 }];
    try { return homography(ecken, dst); } catch { return null; }
  }, [ecken, fmtSel]);

  const offen = slots.filter((s) => !pkt[s.key]);
  const aktuell = ecken.length < 4 ? `Blattecke ${ECKEN[ecken.length]}` : offen[0] ? `${offen[0].label} (${offen[0].hint})` : null;

  /** Fingerposition → Bildpixel. Die Lupe sitzt über dem Finger, damit man sieht, was man trifft. */
  const OFFSET = 70;
  function toImg(e: PointerEvent): { px: Vec; cx: number; cy: number } | null {
    const img = imgRef.current;
    if (!img) return null;
    const r = img.getBoundingClientRect();
    const cx = e.clientX - r.left, cy = e.clientY - r.top - (e.pointerType === "touch" ? OFFSET : 0);
    return { px: { x: (cx / r.width) * natural.w, y: (cy / r.height) * natural.h }, cx, cy };
  }
  const move = (e: PointerEvent) => {
    const q = toImg(e);
    if (q) setLupe({ x: q.px.x, y: q.px.y, cx: q.cx, cy: q.cy });
  };
  const up = (e: PointerEvent) => {
    const q = toImg(e);
    setLupe(null);
    if (!q || q.px.x < 0 || q.px.y < 0 || q.px.x > natural.w || q.px.y > natural.h) return;
    if (ecken.length < 4) setEcken([...ecken, q.px]);
    else if (offen[0]) setPkt({ ...pkt, [offen[0].key]: q.px });
  };
  const undo = () => {
    const keys = slots.map((s) => s.key).filter((k) => pkt[k]);
    if (keys.length) {
      const last = keys[keys.length - 1];
      const { [last]: _, ...rest } = pkt;
      setPkt(rest);
    } else setEcken(ecken.slice(0, -1));
  };
  const fertig = () => {
    if (!H) return;
    const out: Record<string, Vec> = {};
    for (const [k, p] of Object.entries(pkt)) {
      const m = H(p);
      out[k] = { x: Math.round(m.x * 10) / 10, y: Math.round(m.y * 10) / 10 };
    }
    onDone(out);
  };

  const marker = (p: Vec, text: string, color: string) => {
    const img = imgRef.current;
    if (!img) return null;
    const r = img.getBoundingClientRect();
    return (
      <div class="marker" style={{ left: `${(p.x / natural.w) * r.width}px`, top: `${(p.y / natural.h) * r.height}px`, borderColor: color }}>
        <span style={{ color }}>{text}</span>
      </div>
    );
  };

  if (!url)
    return (
      <div class="panel">
        <h2>Foto der Aufgabe</h2>
        <p>Fotografiere das ganze Lösungsblatt möglichst von oben. Alle vier Blattecken müssen zu sehen sein. Damit rechnet die App die Schräglage heraus und kennt die echten Millimeter.</p>
        <label class="bigbutton">
          Foto aufnehmen oder wählen
          <input type="file" accept="image/*" capture="environment" hidden
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) setUrl(URL.createObjectURL(f));
            }} />
        </label>
        <button class="secondary" onClick={onCancel}>Abbrechen</button>
      </div>
    );

  return (
    <div class="photo">
      <div class="photobar">
        {/* immer da (nur gesperrt), damit das Foto beim Antippen nicht verrutscht */}
        <select value={fmtIdx} disabled={ecken.length === 4} onChange={(e) => setFmtIdx(Number((e.target as HTMLSelectElement).value))}>
          {FORMATE.map((f, i) => <option value={i}>Blatt: {f.name} ({f.w}×{f.h} mm)</option>)}
        </select>
        <div class="prompt">{aktuell ? <>Tippe: <b>{aktuell}</b></> : "Alle Punkte gesetzt."}</div>
        <div class="row">
          <button class="secondary" onClick={undo} disabled={!ecken.length}>Rückgängig</button>
          <button class="secondary" onClick={onCancel}>Abbrechen</button>
          <button onClick={fertig} disabled={!H || !Object.keys(pkt).length}>Übernehmen</button>
        </div>
      </div>
      <div class="imgwrap" onPointerDown={move} onPointerMove={(e) => lupe && move(e)} onPointerUp={up}
        onPointerCancel={() => setLupe(null)} style={{ touchAction: "none" }}>
        <img ref={imgRef} src={url} onLoad={(e) => { const i = e.currentTarget; setNatural({ w: i.naturalWidth, h: i.naturalHeight }); }} draggable={false} />
        {ecken.map((p, i) => marker(p, String(i + 1), "#e07a1f"))}
        {slots.filter((s) => pkt[s.key]).map((s) => marker(pkt[s.key], s.label, "#c0392b"))}
        {lupe && imgRef.current && (
          <div class="lupe" style={{
            left: `${lupe.cx - 60}px`, top: `${lupe.cy - 150}px`,
            backgroundImage: `url(${url})`,
            backgroundSize: `${imgRef.current.getBoundingClientRect().width * 3}px auto`,
            backgroundPosition: `${-lupe.cx * 3 + 60}px ${-lupe.cy * 3 + 60}px`,
          }}><div class="cross" /></div>
        )}
        {lupe && <div class="fingerdot" style={{ left: `${lupe.cx}px`, top: `${lupe.cy}px` }} />}
      </div>
      {H && Object.keys(pkt).length > 0 && (
        <div class="coords">
          {slots.filter((s) => pkt[s.key]).map((s) => {
            const m = H(pkt[s.key]);
            return <span>{s.label}: ({fmt(m.x)} | {fmt(m.y)})</span>;
          })}
        </div>
      )}
    </div>
  );
}
