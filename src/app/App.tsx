import { useEffect, useMemo, useState } from "preact/hooks";
import { type Draft, type Art, neuerEntwurf, beispiele, loese, BEISPIEL_HINWEIS } from "./model";
import { Editor } from "./Editor";
import { Viewer } from "./Viewer";
import { KapitelEditor } from "./KapitelEditor";
import { T } from "./Tief";
import { Karten, KARTEN } from "./Karten";
import { KAPITEL, findeTyp } from "../kapitel";
import { startWerte, type Werte } from "../kapitel/types";

const KEY = "emat.aufgaben.v1";
const KEY2 = "emat.kapitel.v1";
const laden = <T,>(k: string): T[] => {
  try { return JSON.parse(localStorage.getItem(k) ?? "[]"); } catch { return []; }
};
const speichern = (k: string, l: unknown[]) => localStorage.setItem(k, JSON.stringify(l));

/** Aufgabe eines der weiteren Kapitel. */
type Gen = { id: string; kap: string; typ: string; titel: string; werte: Werte; geaendert: number };

type View =
  | { t: "start" }
  | { t: "karten" }
  | { t: "kap"; kap: string }
  | { t: "edit"; id: string }
  | { t: "show"; id: string; step: number }
  | { t: "gedit"; id: string }
  | { t: "gshow"; id: string; step: number; zurueck: "kap" | "edit" };

const LAGEN = "lagensynthese";

const ARTEN: { art: Art; titel: string; text: string }[] = [
  { art: "kreis", titel: "Gelenk aus drei Lagen", text: "Kreismittelpunkt über zwei Mittelsenkrechten, z. B. A₀ aus A₁, A₂, A₃ oder B₁ über eine Schwinge (A 3.1, 3.3, 3.9, Klausur 3a/3c)" },
  { art: "gerade", titel: "Gelenk aus zwei Lagen + Gerade", text: "Eine Mittelsenkrechte, geschnitten mit einer vorgegebenen Geraden (A 3.2)" },
  { art: "zweischlag", titel: "Punkt aus zwei Längen", text: "Zwei Kreise schneiden, z. B. G aus l_FG und l_H0G (Klausur 3b)" },
];

function Row({ title, sub, onClick, nr, danger }: { title: string; sub?: string; onClick: () => void; nr?: number | string; danger?: () => void }) {
  return (
    <div class="listrow">
      <button class="rowmain" onClick={onClick}>
        {nr !== undefined && <span class="badge">{nr}</span>}
        <span class="rowtext"><b><T s={title} /></b>{sub && <span><T s={sub} /></span>}</span>
        <span class="chev" aria-hidden="true">›</span>
      </button>
      {danger && <button class="rowdel" onClick={danger} aria-label="löschen">Löschen</button>}
    </div>
  );
}

function Header({ back, title, onBack, action }: { back?: string; title: string; onBack?: () => void; action?: { text: string; onClick: () => void } }) {
  return (
    <header class="bar">
      {back && <button class="back" onClick={onBack}>‹ {back}</button>}
      <h1>{title}</h1>
      {action && <button class="action" onClick={action.onClick}>{action.text}</button>}
    </header>
  );
}

export function App() {
  const [liste, setListe] = useState<Draft[]>(() => laden<Draft>(KEY));
  const [gen, setGen] = useState<Gen[]>(() => laden<Gen>(KEY2));
  const [view, setView] = useState<View>({ t: "start" });
  // neue Seite beginnt oben (ein Schrittwechsel in der Lösung bleibt, wo er ist)
  const seite = view.t + ("id" in view ? view.id : "") + ("kap" in view ? view.kap : "");
  useEffect(() => { window.scrollTo(0, 0); }, [seite]);
  const bsp = useMemo(beispiele, []);
  const genBsp = useMemo<Gen[]>(() => KAPITEL.flatMap((k) => k.typen.flatMap((t) =>
    t.beispiele.map((b) => ({ id: `bsp-${k.id}-${t.id}-${b.id}`, kap: k.id, typ: t.id, titel: b.titel, werte: b.werte, geaendert: 0 })))), []);

  // ---- Lagensynthese (eigener Assistent) ----
  const find = (id: string) => liste.find((d) => d.id === id) ?? bsp.find((d) => d.id === id);
  const update = (id: string, p: Partial<Draft>) => {
    const cur = find(id);
    if (!cur) return;
    const l = [{ ...cur, ...p, geaendert: Date.now() }, ...liste.filter((d) => d.id !== id)];
    setListe(l); speichern(KEY, l);
  };
  const neu = (art: Art) => {
    const d = neuerEntwurf(art);
    const l = [d, ...liste];
    setListe(l); speichern(KEY, l);
    setView({ t: "edit", id: d.id });
  };
  const loeschen = (id: string) => {
    if (!confirm("Diese Aufgabe löschen?")) return;
    const l = liste.filter((d) => d.id !== id);
    setListe(l); speichern(KEY, l);
  };

  // ---- weitere Kapitel ----
  const gfind = (id: string) => gen.find((g) => g.id === id) ?? genBsp.find((g) => g.id === id);
  const gupdate = (id: string, werte: Werte) => {
    const cur = gfind(id);
    if (!cur) return;
    const l = [{ ...cur, werte, geaendert: Date.now() }, ...gen.filter((g) => g.id !== id)];
    setGen(l); speichern(KEY2, l);
  };
  const gneu = (kap: string, typ: string, werte?: Werte) => {
    const { t } = findeTyp(kap, typ);
    if (!t) return;
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const g: Gen = { id, kap, typ, titel: t.titel, werte: werte ?? startWerte(t), geaendert: Date.now() };
    const l = [g, ...gen];
    setGen(l); speichern(KEY2, l);
    setView({ t: "gedit", id: g.id });
  };
  const gloeschen = (id: string) => {
    if (!confirm("Diese Aufgabe löschen?")) return;
    const l = gen.filter((g) => g.id !== id);
    setGen(l); speichern(KEY2, l);
  };

  if (view.t === "karten") {
    return (
      <div class="app">
        <Header back="Kapitel" title="Wissensfragen" onBack={() => setView({ t: "start" })} />
        <Karten />
      </div>
    );
  }
  if (view.t === "edit") {
    const d = find(view.id)!;
    return (
      <div class="app">
        <Header back="Lagensynthese" title="Aufgabe eingeben" onBack={() => setView({ t: "kap", kap: LAGEN })} />
        <Editor d={d} set={(p) => update(d.id, p)} onSolve={() => setView({ t: "show", id: d.id, step: 0 })} />
      </div>
    );
  }
  if (view.t === "show") {
    const d = find(view.id)!;
    const sol = loese(d);
    const istBsp = d.id.startsWith("bsp-");
    return (
      <div class="app show">
        <Header back={istBsp ? "Lagensynthese" : "Eingabe"} title={d.titel}
          onBack={() => setView(istBsp ? { t: "kap", kap: LAGEN } : { t: "edit", id: d.id })} />
        {sol.error && <div class="error">{sol.error}</div>}
        {sol.steps.length > 0 && <Viewer sol={sol} step={Math.min(view.step, sol.steps.length - 1)} onStep={(i) => setView({ ...view, step: i })} />}
      </div>
    );
  }
  if (view.t === "gedit") {
    const g = gfind(view.id)!;
    const { k, t } = findeTyp(g.kap, g.typ);
    if (!k || !t) return <div class="error">Aufgabentyp nicht gefunden.</div>;
    return (
      <div class="app">
        <Header back={k.titel} title={t.titel} onBack={() => setView({ t: "kap", kap: k.id })} />
        <KapitelEditor typ={t} werte={g.werte} set={(w) => gupdate(g.id, w)} onSolve={() => setView({ t: "gshow", id: g.id, step: 0, zurueck: "edit" })} />
      </div>
    );
  }
  if (view.t === "gshow") {
    const g = gfind(view.id)!;
    const { k, t } = findeTyp(g.kap, g.typ);
    if (!k || !t) return <div class="error">Aufgabentyp nicht gefunden.</div>;
    let sol;
    try { sol = t.loese(g.werte); } catch (e) { sol = { steps: [], results: [], lengths: [], error: "Die Eingabe passt nicht zusammen: " + String(e) }; }
    const istBsp = g.id.startsWith("bsp-");
    return (
      <div class="app show">
        <Header back={view.zurueck === "kap" ? k.titel : "Eingabe"} title={g.titel}
          onBack={() => setView(view.zurueck === "kap" ? { t: "kap", kap: k.id } : { t: "gedit", id: g.id })}
          action={istBsp ? { text: "Bearbeiten", onClick: () => gneu(g.kap, g.typ, { ...g.werte }) } : undefined} />
        {sol.error && <div class="error">{sol.error}</div>}
        {sol.steps.length > 0 && <Viewer sol={sol} step={Math.min(view.step, sol.steps.length - 1)} onStep={(i) => setView({ ...view, step: i })} />}
      </div>
    );
  }
  if (view.t === "kap") {
    if (view.kap === LAGEN) {
      const eigene = liste.filter((d) => !d.id.startsWith("bsp-"));
      return (
        <div class="app">
          <Header back="Kapitel" title="Lagensynthese" onBack={() => setView({ t: "start" })} />
          <main class="start">
            <h2>Neue Aufgabe</h2>
            <div class="list">{ARTEN.map((a) => <Row title={a.titel} sub={a.text} onClick={() => neu(a.art)} />)}</div>
            {eigene.length > 0 && <><h2>Deine Aufgaben</h2>
              <div class="list">{eigene.map((d) => <Row title={d.titel} sub={new Date(d.geaendert).toLocaleString("de-DE")} onClick={() => setView({ t: "edit", id: d.id })} danger={() => loeschen(d.id)} />)}</div></>}
            <h2>Beispiele aus Übung und Klausur</h2>
            <div class="list">{bsp.map((d) => (
              <Row title={d.titel} onClick={() => setView({ t: "show", id: d.id, step: 0 })}
                sub={BEISPIEL_HINWEIS[d.id] ?? (d.id === "bsp-a32" ? "Werte der Übungsfolie (φ₃ = 140°, auf dem Aufgabenblatt steht 135°). Musterlösung: B₀B = 97 mm, AB = 64 mm" : d.id.startsWith("bsp-kl") ? "Punkte vom echten Lösungsblatt der Probeklausur" : d.id.startsWith("bsp-uk") ? "Punkte vom Lösungsblatt der Übungsklausur (Musterlösung)" : "Zahlen ausgedacht, Vorgehen wie in der Übung")} />
            ))}</div>
          </main>
        </div>
      );
    }
    const k = KAPITEL.find((x) => x.id === view.kap)!;
    const eigene = gen.filter((g) => g.kap === k.id);
    return (
      <div class="app">
        <Header back="Kapitel" title={k.titel} onBack={() => setView({ t: "start" })} />
        <main class="start">
          <p class="lead"><T s={k.text} /></p>
          <h2>Neue Aufgabe</h2>
          <div class="list">{k.typen.map((t) => <Row title={t.titel} sub={t.text} onClick={() => gneu(k.id, t.id)} />)}</div>
          {eigene.length > 0 && <><h2>Deine Aufgaben</h2>
            <div class="list">{eigene.map((g) => <Row title={g.titel} sub={new Date(g.geaendert).toLocaleString("de-DE")} onClick={() => setView({ t: "gedit", id: g.id })} danger={() => gloeschen(g.id)} />)}</div></>}
          <h2>Beispiele aus Übung und Klausur</h2>
          <div class="list">{k.typen.flatMap((t) => t.beispiele.map((b) => (
            <Row title={b.titel} sub={b.text} onClick={() => setView({ t: "gshow", id: `bsp-${k.id}-${t.id}-${b.id}`, step: 0, zurueck: "kap" })} />
          )))}</div>
        </main>
      </div>
    );
  }

  const alle = [
    ...KAPITEL.filter((k) => k.nr < 1).map((k) => ({ id: k.id, nr: k.nr, titel: k.titel, text: k.text })),
    { id: LAGEN, nr: 1, titel: "Lagensynthese", text: "Zwei- und Dreilagensynthese: Gelenke über Mittelsenkrechten finden, mit Gestellwechsel und Transparentpapier." },
    ...KAPITEL.filter((k) => k.nr >= 1).map((k) => ({ id: k.id, nr: k.nr, titel: k.titel, text: k.text })),
  ];
  return (
    <div class="app">
      <main class="start">
        <h1 class="large">EMAT</h1>
        <p class="lead">Aufgabe abfotografieren, Punkte antippen – die App zeigt dir Schritt für Schritt, wo Geodreieck und Zirkel hinkommen und welche Formel du rechnest.</p>
        <h2>Kapitel</h2>
        <div class="list">{alle.map((k) => <Row nr={k.nr} title={k.titel} sub={k.text} onClick={() => setView({ t: "kap", kap: k.id })} />)}</div>
        {KARTEN.length > 0 && <>
          <h2>Lernen</h2>
          <div class="list"><Row nr="?" title="Wissensfragen" sub={`${KARTEN.length} Karteikarten aus den Übungsklausuren: Gliederung, Begriffe, Begründungen`} onClick={() => setView({ t: "karten" })} /></div>
        </>}
        <p class="foot">Alles läuft auf deinem Gerät. Fotos verlassen das iPhone nicht.</p>
      </main>
    </div>
  );
}
