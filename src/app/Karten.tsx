/**
 * Karteikarten für die Wissensfragen (Aufgabe 1 jeder Klausur u. a.).
 * Einfaches Leitner-System: Fach 0–4, „Gewusst“ schiebt eine Karte ein Fach weiter, „Nochmal“ zurück auf 0.
 * Es kommt immer eine Karte aus dem niedrigsten Fach. Stand liegt im localStorage.
 * Karte antippen dreht sie um; seitlich wischen = bewerten (rechts gewusst, links nochmal).
 */
import { useMemo, useRef, useState } from "preact/hooks";
import { T } from "./Tief";

export type Karte = { id: string; thema: string; frage: string; antwort: string; quelle: string };

const mods = import.meta.glob<{ KARTEN: Karte[] }>("../kapitel/wissen/fragen.ts", { eager: true });
export const KARTEN: Karte[] = Object.values(mods)[0]?.KARTEN ?? [];

const KEY = "emat.karten.v1";
type Stand = Record<string, { fach: number; zuletzt: number }>;
const laden = (): Stand => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };

function naechste(karten: Karte[], stand: Stand, ausser?: string): Karte | undefined {
  const fach = (k: Karte) => stand[k.id]?.fach ?? 0;
  const zul = (k: Karte) => stand[k.id]?.zuletzt ?? 0;
  const kandidaten = karten.filter((k) => k.id !== ausser);
  if (!kandidaten.length) return karten[0];
  const min = Math.min(...kandidaten.map(fach));
  const pool = kandidaten.filter((k) => fach(k) === min).sort((a, b) => zul(a) - zul(b));
  // unter den am längsten nicht gesehenen zufällig wählen, damit die Reihenfolge nicht starr ist
  const top = pool.slice(0, Math.max(1, Math.ceil(pool.length / 3)));
  return top[Math.floor(Math.random() * top.length)];
}

export function Karten() {
  const themen = useMemo(() => [...new Set(KARTEN.map((k) => k.thema))], []);
  const [thema, setThema] = useState<string>("alle");
  const [stand, setStand] = useState<Stand>(laden);
  const auswahl = useMemo(() => (thema === "alle" ? KARTEN : KARTEN.filter((k) => k.thema === thema)), [thema]);
  const [karte, setKarte] = useState<Karte | undefined>(() => naechste(KARTEN, laden()));
  const [offen, setOffen] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; dx: number; hist: { x: number; t: number }[]; aktiv: boolean } | null>(null);

  const gewusst = auswahl.filter((k) => (stand[k.id]?.fach ?? 0) >= 2).length;

  const waehle = (t: string) => {
    setThema(t);
    const l = t === "alle" ? KARTEN : KARTEN.filter((k) => k.thema === t);
    setKarte(naechste(l, stand));
    setOffen(false);
  };

  const bewerte = (ok: boolean) => {
    if (!karte) return;
    const alt = stand[karte.id]?.fach ?? 0;
    const neu: Stand = { ...stand, [karte.id]: { fach: ok ? Math.min(4, alt + 1) : 0, zuletzt: Date.now() } };
    setStand(neu);
    localStorage.setItem(KEY, JSON.stringify(neu));
    setKarte(naechste(auswahl, neu, karte.id));
    setOffen(false);
  };

  // Wischen: 1:1 mit dem Finger, Entscheidung über die projizierte Endlage
  const setX = (x: number, anim: boolean) => {
    const el = cardRef.current;
    if (!el) return;
    el.style.transition = anim ? "transform 320ms cubic-bezier(.2,0,0,1)" : "none";
    el.style.transform = x ? `translateX(${x}px) rotate(${x / 30}deg)` : "";
    el.dataset.richtung = x > 40 ? "ja" : x < -40 ? "nein" : "";
  };
  const onDown = (e: PointerEvent) => {
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, hist: [{ x: e.clientX, t: e.timeStamp }], aktiv: false };
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !offen) return;
    const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
    if (!d.aktiv) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag.current = null; return; }
      if (Math.abs(dx) < 10) return;
      d.aktiv = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    d.dx = dx;
    d.hist.push({ x: e.clientX, t: e.timeStamp });
    if (d.hist.length > 5) d.hist.shift();
    setX(dx, false);
  };
  const onUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.aktiv) { setOffen(!offen); return; } // Tippen dreht um
    const a = d.hist[0], b = d.hist[d.hist.length - 1];
    const v = b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0;
    const proj = d.dx + ((v / 1000) * 0.99) / (1 - 0.99);
    const w = (e.currentTarget as HTMLElement).clientWidth || 340;
    if (Math.abs(proj) > w / 2) {
      setX(Math.sign(proj) * w * 1.6, true);
      setTimeout(() => { setX(0, false); bewerte(proj > 0); }, 220);
    } else setX(0, true);
  };

  if (!KARTEN.length) return <main class="start"><p class="lead">Noch keine Karten vorhanden.</p></main>;

  return (
    <main class="karten">
      <div class="chips" role="tablist">
        {["alle", ...themen].map((t) => (
          <button role="tab" aria-selected={t === thema} class={t === thema ? "on" : ""} onClick={() => waehle(t)}>{t === "alle" ? "Alle" : t}</button>
        ))}
      </div>
      <div class="kfortschritt">
        <span>{gewusst} von {auswahl.length} sicher</span>
        <div class="kbar"><i style={{ width: `${(100 * gewusst) / Math.max(1, auswahl.length)}%` }} /></div>
      </div>
      {karte && (
        <div class={"karte" + (offen ? " offen" : "")} ref={cardRef}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { drag.current = null; setX(0, true); }}>
          <div class="kthema">{karte.thema}</div>
          <div class="kfrage">{karte.frage.split("\n").map((z, i) => <>{i > 0 && <br />}<T s={z} /></>)}</div>
          {offen ? (
            <div class="kantwort">{karte.antwort.split("\n").map((z) => <p><T s={z} /></p>)}</div>
          ) : (
            <div class="khint">Antippen, um die Antwort zu sehen</div>
          )}
          <div class="kquelle">{karte.quelle}</div>
        </div>
      )}
      <div class="kknoepfe">
        {offen ? (
          <>
            <button class="secondary" onClick={() => bewerte(false)}>Nochmal</button>
            <button onClick={() => bewerte(true)}>Gewusst</button>
          </>
        ) : (
          <button onClick={() => setOffen(true)}>Antwort zeigen</button>
        )}
      </div>
      <p class="hint ktipp">Nach dem Umdrehen: nach rechts wischen = gewusst, nach links = nochmal.</p>
    </main>
  );
}
