import { useMemo, useState } from "preact/hooks";
import { type Draft, type Art, neuerEntwurf, beispiele, loese } from "./model";
import { Editor } from "./Editor";
import { Viewer } from "./Viewer";

const KEY = "emat.aufgaben.v1";
const laden = (): Draft[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};
const speichern = (l: Draft[]) => localStorage.setItem(KEY, JSON.stringify(l));

type View = { t: "start" } | { t: "edit"; id: string } | { t: "show"; id: string; step: number };

const ARTEN: { art: Art; titel: string; text: string }[] = [
  { art: "kreis", titel: "Gelenk aus drei Lagen", text: "Kreismittelpunkt über zwei Mittelsenkrechten, z. B. A₀ aus A₁, A₂, A₃ oder B₁ über eine Schwinge (A 3.1, 3.3, 3.9, Klausur 3a/3c)" },
  { art: "gerade", titel: "Gelenk aus zwei Lagen + Gerade", text: "Eine Mittelsenkrechte, geschnitten mit einer vorgegebenen Geraden (A 3.2)" },
  { art: "zweischlag", titel: "Punkt aus zwei Längen", text: "Zwei Kreise schneiden, z. B. G aus l_FG und l_H0G (Klausur 3b)" },
];

export function App() {
  const [liste, setListe] = useState<Draft[]>(laden);
  const [view, setView] = useState<View>({ t: "start" });
  const bsp = useMemo(beispiele, []);

  const find = (id: string) => liste.find((d) => d.id === id) ?? bsp.find((d) => d.id === id);
  const update = (id: string, p: Partial<Draft>) => {
    const cur = find(id);
    if (!cur) return;
    const next = { ...cur, ...p, geaendert: Date.now() };
    const l = [next, ...liste.filter((d) => d.id !== id)];
    setListe(l);
    speichern(l);
  };
  const neu = (art: Art) => {
    const d = neuerEntwurf(art);
    const l = [d, ...liste];
    setListe(l); speichern(l);
    setView({ t: "edit", id: d.id });
  };
  const loeschen = (id: string) => {
    if (!confirm("Diese Aufgabe löschen?")) return;
    const l = liste.filter((d) => d.id !== id);
    setListe(l); speichern(l);
  };

  if (view.t === "edit") {
    const d = find(view.id)!;
    return (
      <div class="app">
        <header><button class="back" onClick={() => setView({ t: "start" })}>‹ Übersicht</button><h1>Aufgabe eingeben</h1></header>
        <Editor d={d} set={(p) => update(d.id, p)} onSolve={() => setView({ t: "show", id: d.id, step: 0 })} />
      </div>
    );
  }
  if (view.t === "show") {
    const d = find(view.id)!;
    const sol = loese(d);
    return (
      <div class="app show">
        <header><button class="back" onClick={() => setView({ t: "edit", id: d.id })}>‹ Eingabe</button><h1>{d.titel}</h1></header>
        {sol.error && <div class="error">{sol.error}</div>}
        {sol.steps.length > 0 && <Viewer sol={sol} step={Math.min(view.step, sol.steps.length - 1)} onStep={(i) => setView({ ...view, step: i })} />}
      </div>
    );
  }
  const eigene = liste.filter((d) => !d.id.startsWith("bsp-"));
  return (
    <div class="app">
      <header><h1>EMAT Konstruktion</h1></header>
      <main class="start">
        <p class="lead">Aufgabe abfotografieren, Punkte antippen, dann zeigt dir die App Schritt für Schritt, wo Geodreieck und Zirkel hinkommen.</p>
        <h2>Neue Aufgabe</h2>
        {ARTEN.map((a) => (
          <button class="card" onClick={() => neu(a.art)}>
            <b>{a.titel}</b>
            <span>{a.text}</span>
          </button>
        ))}
        {eigene.length > 0 && <h2>Deine Aufgaben</h2>}
        {eigene.map((d) => (
          <div class="card row">
            <button class="plain" onClick={() => setView({ t: "edit", id: d.id })}><b>{d.titel}</b><span>{new Date(d.geaendert).toLocaleString("de-DE")}</span></button>
            <button class="plain danger" onClick={() => loeschen(d.id)} aria-label="löschen">✕</button>
          </div>
        ))}
        <h2>Zum Ausprobieren</h2>
        {bsp.map((d) => (
          <button class="card" onClick={() => setView({ t: "show", id: d.id, step: 0 })}>
            <b>{d.titel}</b>
            <span>{d.id === "bsp-a32" ? "Werte der Übungsfolie (φ₃ = 140°, auf dem Aufgabenblatt steht 135°). Musterlösung: B₀B = 97 mm, AB = 64 mm" : d.id.startsWith("bsp-kl") ? "Punkte vom echten Lösungsblatt der Probeklausur" : "Zahlen ausgedacht, Vorgehen wie in der Übung"}</span>
          </button>
        ))}
        <p class="foot">Die Rechnung läuft komplett auf deinem Gerät. Fotos verlassen das iPhone nicht.</p>
      </main>
    </div>
  );
}
