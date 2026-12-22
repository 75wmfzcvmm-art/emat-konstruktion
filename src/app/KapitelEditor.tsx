import { useState } from "preact/hooks";
import type { Aufgabentyp, Feld, Werte } from "../kapitel/types";
import { istPunkt, fehlend } from "../kapitel/types";
import { fmt } from "../geometry/vec";
import { PhotoPicker } from "./PhotoPicker";
import { T } from "./Tief";

const zahlText = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? String(n).replace(".", ",") : "");
const parse = (s: string) => {
  const n = Number(s.trim().replace(",", "."));
  return s.trim() === "" || !Number.isFinite(n) ? undefined : n;
};

function FeldView({ f, w, set }: { f: Feld; w: Werte; set: (k: string, v: Werte[string]) => void }) {
  if (f.kind === "wahl") {
    return (
      <div class="formrow">
        <div class="formlabel"><T s={f.label} /></div>
        {f.optionen.length <= 3 ? (
          <div class="seg">
            {f.optionen.map((o) => (
              <button class={(w[f.key] ?? f.standard) === o.wert ? "on" : ""} onClick={() => set(f.key, o.wert)}><T s={o.text} /></button>
            ))}
          </div>
        ) : (
          <select value={String(w[f.key] ?? f.standard)} onChange={(e) => set(f.key, (e.target as HTMLSelectElement).value)}>
            {f.optionen.map((o) => <option value={o.wert}>{o.text.replace(/_/g, "")}</option>)}
          </select>
        )}
        {f.hint && <div class="hint"><T s={f.hint} /></div>}
      </div>
    );
  }
  if (f.kind === "zahl") {
    return (
      <label class="formrow inline">
        <span class="formlabel"><T s={f.label} />{f.hint && <small><T s={f.hint} /></small>}</span>
        <span class="unit">
          <input inputMode="decimal" value={zahlText(w[f.key])} placeholder="–"
            onChange={(e) => set(f.key, parse((e.target as HTMLInputElement).value))} />
          {f.einheit && <em>{f.einheit}</em>}
        </span>
      </label>
    );
  }
  const p = istPunkt(w[f.key]) ? w[f.key] as { x: number; y: number } : undefined;
  const setAx = (ax: "x" | "y", s: string) => {
    const n = parse(s);
    if (n === undefined) return;
    set(f.key, { x: p?.x ?? 0, y: p?.y ?? 0, [ax]: n });
  };
  return (
    <div class={"formrow inline" + (p ? "" : " missing")}>
      <span class="formlabel"><T s={f.label} />{f.hint && <small><T s={f.hint} /></small>}</span>
      <span class="xy">
        <input inputMode="decimal" aria-label={f.label + " x"} placeholder="x" value={p ? fmt(p.x) : ""} onChange={(e) => setAx("x", (e.target as HTMLInputElement).value)} />
        <input inputMode="decimal" aria-label={f.label + " y"} placeholder="y" value={p ? fmt(p.y) : ""} onChange={(e) => setAx("y", (e.target as HTMLInputElement).value)} />
      </span>
    </div>
  );
}

export function KapitelEditor({ typ, werte, set, onSolve }: {
  typ: Aufgabentyp; werte: Werte; set: (w: Werte) => void; onSolve: () => void;
}) {
  const [foto, setFoto] = useState(false);
  const felder = typ.felder(werte);
  const punkte = felder.filter((f) => f.kind === "punkt");
  const rest = felder.filter((f) => f.kind !== "punkt");
  const miss = fehlend(typ, werte);
  const setOne = (k: string, v: Werte[string]) => set({ ...werte, [k]: v });

  if (foto)
    return <PhotoPicker slots={punkte.map((f) => ({ key: f.key, label: f.label, hint: f.hint ?? "" }))}
      onCancel={() => setFoto(false)}
      onDone={(pts) => { set({ ...werte, ...pts }); setFoto(false); }} />;

  return (
    <main class="editor">
      <p class="hint lead2"><T s={typ.text} /></p>
      {rest.length > 0 && (
        <>
          <h2>Werte aus der Aufgabe</h2>
          <section class="group">{rest.map((f) => <FeldView f={f} w={werte} set={setOne} />)}</section>
        </>
      )}
      {punkte.length > 0 && (
        <>
          <h2>Punkte auf dem Blatt (mm)</h2>
          <section class="group">
            <button class="rowbutton" onClick={() => setFoto(true)}>
              <span>📷</span><span>Aus Foto antippen</span><span class="chev">›</span>
            </button>
            {punkte.map((f) => <FeldView f={f} w={werte} set={setOne} />)}
          </section>
          <p class="hint">Ursprung unten links am Blatt, y nach oben. Mit dem Foto werden die Ecken des Blatts entzerrt.</p>
        </>
      )}
      <div class="sticky">
        <button class="bigbutton" disabled={miss.length > 0} onClick={onSolve}>
          {miss.length ? `Noch ${miss.length} ${miss.length === 1 ? "Angabe" : "Angaben"} fehlen` : "Lösung zeigen"}
        </button>
      </div>
    </main>
  );
}
