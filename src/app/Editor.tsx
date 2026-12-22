import { useState } from "preact/hooks";
import type { Name } from "../geometry/recipe";
import { fmt } from "../geometry/vec";
import { type Draft, punktSlots, lagenZahl, nameStr, fehlendePunkte } from "./model";
import { PhotoPicker } from "./PhotoPicker";

export const parseName = (s: string): Name => {
  const m = s.trim().match(/^(\D+?)(\d*)$/);
  return m ? { letter: m[1], idx: m[2] || undefined } : { letter: s.trim() || "?" };
};
const showName = (n: Name) => n.letter + (n.idx ?? "");

function NameIn({ value, onChange, label }: { value: Name; onChange: (n: Name) => void; label: string }) {
  return (
    <label class="field small">
      <span>{label}</span>
      <input value={showName(value)} onChange={(e) => onChange(parseName((e.target as HTMLInputElement).value))} autocapitalize="characters" />
    </label>
  );
}

function Num({ value, onChange, label, unit }: { value: number; onChange: (n: number) => void; label: string; unit?: string }) {
  return (
    <label class="field small">
      <span>{label}</span>
      <div class="unit">
        <input inputMode="decimal" value={String(value).replace(".", ",")}
          onChange={(e) => {
            const n = Number((e.target as HTMLInputElement).value.replace(",", "."));
            if (Number.isFinite(n)) onChange(n);
          }} />
        {unit && <em>{unit}</em>}
      </div>
    </label>
  );
}

function Seg<T extends string | number>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div class="seg">
      {options.map(([v, l]) => <button class={v === value ? "on" : ""} onClick={() => onChange(v)}>{l}</button>)}
    </div>
  );
}

export function Editor({ d, set, onSolve }: { d: Draft; set: (p: Partial<Draft>) => void; onSolve: () => void }) {
  const [foto, setFoto] = useState(false);
  const n = lagenZahl(d);
  const slots = punktSlots(d);
  const miss = fehlendePunkte(d);

  if (foto)
    return <PhotoPicker slots={slots} onCancel={() => setFoto(false)}
      onDone={(pts) => { set({ punkte: { ...d.punkte, ...pts } }); setFoto(false); }} />;

  const setPt = (k: string, axis: "x" | "y", val: string) => {
    const num = Number(val.replace(",", "."));
    const old = d.punkte[k] ?? { x: 0, y: 0 };
    if (val.trim() === "" && !d.punkte[k]) return;
    if (!Number.isFinite(num)) return;
    set({ punkte: { ...d.punkte, [k]: { ...old, [axis]: num } } });
  };

  return (
    <div class="editor">
      <label class="field">
        <span>Titel</span>
        <input value={d.titel} onChange={(e) => set({ titel: (e.target as HTMLInputElement).value })} />
      </label>

      {d.art !== "zweischlag" ? (
        <>
          <section>
            <h3><span class="num">1</span> Gesuchtes Gelenk</h3>
            <div class="row">
              <NameIn label="Gelenk" value={d.gesucht} onChange={(g) => set({ gesucht: g })} />
            </div>
          </section>
          <section>
            <h3><span class="num">2</span> Welche Ebenen verbindet es?</h3>
            <p class="hint">Ein Gelenk verbindet immer genau zwei Glieder, z. B. „Gestell 0“ und „Kurbel 1“.</p>
            <div class="row">
              <label class="field"><span>Ebene 1</span><input value={d.ebenen[0]} onChange={(e) => set({ ebenen: [(e.target as HTMLInputElement).value, d.ebenen[1]] })} /></label>
              <label class="field"><span>Ebene 2</span><input value={d.ebenen[1]} onChange={(e) => set({ ebenen: [d.ebenen[0], (e.target as HTMLInputElement).value] })} /></label>
            </div>
          </section>
          <section>
            <h3><span class="num">3</span> Bezugsebene</h3>
            <p class="hint">Die Ebene, die du festhältst. Von ihr musst du die Lagen kennen.</p>
            <Seg value={d.bezug} onChange={(b) => set({ bezug: b })} options={[["gestell", "Gestell"], ["dreh", "Drehglied"], ["ebene", "Koppel / Ebene"]]} />
            {d.bezug === "gestell" && <p class="hint">Das Gestell steht still. Die Punkte der anderen Ebene sind schon in der Bezugsebene, Schritt 4 entfällt.</p>}
            {d.bezug === "dreh" && (
              <>
                <p class="hint">Das Glied dreht um einen festen Punkt. Bekannt sind nur die Winkel zwischen den Lagen (z. B. φ₁₂, φ₂₃ oder ψ₁₂, ψ₁₃).</p>
                <div class="row">
                  <NameIn label="Drehpunkt" value={d.zentrum} onChange={(z) => set({ zentrum: z })} />
                  <Num label={n === 2 ? `Winkel ${d.lagenNr[0]}→${d.lagenNr[1]}` : "Winkel 1→2"} unit="°" value={d.winkel.w12} onChange={(w) => set({ winkel: { ...d.winkel, w12: w } })} />
                  {n === 3 && <Num label={d.winkel.modus === "folge" ? "Winkel 2→3" : "Winkel 1→3"} unit="°" value={d.winkel.w2x} onChange={(w) => set({ winkel: { ...d.winkel, w2x: w } })} />}
                </div>
                {n === 3 && <Seg value={d.winkel.modus} onChange={(m) => set({ winkel: { ...d.winkel, modus: m } })} options={[["folge", "φ₁₂ und φ₂₃"], ["ab1", "φ₁₂ und φ₁₃"]]} />}
                <Seg value={d.winkel.sinn} onChange={(s) => set({ winkel: { ...d.winkel, sinn: s } })} options={[[1, "mathematisch positiv ↺"], [-1, "mathematisch negativ ↻"]]} />
                <p class="hint">Vorzeichen: Bei „je 100° mathematisch negativ“ trägst du 100 und 100 ein und wählst „negativ“. Gemischte Vorzeichen wie ψ₁₂ = 6°, ψ₁₃ = −27° trägst du mit Vorzeichen ein und wählst „positiv“.</p>
              </>
            )}
            {d.bezug === "ebene" && (
              <>
                <p class="hint">Die Ebene ist in jeder Lage über zwei Merkpunkte gegeben, z. B. zwei Ecken des Bauteils oder zwei schon bekannte Gelenke.</p>
                <div class="row">
                  <NameIn label="Merkpunkt 1" value={d.merk[0]} onChange={(m) => set({ merk: [m, d.merk[1]] })} />
                  <NameIn label="Merkpunkt 2" value={d.merk[1]} onChange={(m) => set({ merk: [d.merk[0], m] })} />
                </div>
              </>
            )}
            {n === 3 ? (
              <div class="row">
                <label class="field small"><span>Bezugslage</span>
                  <select value={d.bezugslage} onChange={(e) => set({ bezugslage: Number((e.target as HTMLSelectElement).value) })}>
                    {[0, 1, 2].map((j) => <option value={j}>Lage {d.lagenNr[j]}</option>)}
                  </select>
                </label>
              </div>
            ) : (
              <div class="row">
                <label class="field small"><span>Lagen</span>
                  <select value={d.lagenNr.join(",")} onChange={(e) => set({ lagenNr: (e.target as HTMLSelectElement).value.split(",").map(Number) })}>
                    {["1,2", "1,3", "2,3"].map((s) => <option value={s}>Lage {s.replace(",", " und ")}</option>)}
                  </select>
                </label>
                <label class="field small"><span>Bezugslage</span>
                  <select value={d.bezugslage} onChange={(e) => set({ bezugslage: Number((e.target as HTMLSelectElement).value) })}>
                    {[0, 1].map((j) => <option value={j}>Lage {d.lagenNr[j]}</option>)}
                  </select>
                </label>
              </div>
            )}
          </section>
          <section>
            <h3><span class="num">4</span> Bekannter Punkt der anderen Ebene</h3>
            <p class="hint">Ein Punkt, der fest auf der anderen Ebene sitzt und dessen Lagen du kennst, z. B. A₁, A₂, A₃ oder ein Gestellpunkt A₀.</p>
            <div class="row">
              <NameIn label="Punkt" value={d.bekannt.name} onChange={(k) => set({ bekannt: { ...d.bekannt, name: k } })} />
              <label class="check"><input type="checkbox" checked={d.bekannt.fest} onChange={(e) => set({ bekannt: { ...d.bekannt, fest: (e.target as HTMLInputElement).checked } })} /> fester Gestellpunkt</label>
            </div>
          </section>
          <section>
            <h3><span class="num">5</span> Abschluss</h3>
            {d.art === "gerade" ? (
              <>
                <p class="hint">Mit nur zwei Lagen gibt es eine Mittelsenkrechte. Das Gelenk liegt zusätzlich auf einer vorgegebenen Geraden.</p>
                <div class="row">
                  <NameIn label="Gerade durch" value={d.gerade.punkt} onChange={(g) => set({ gerade: { ...d.gerade, punkt: g } })} />
                  <Num label="Winkel zur x-Achse" unit="°" value={d.gerade.winkel} onChange={(w) => set({ gerade: { ...d.gerade, winkel: w } })} />
                </div>
              </>
            ) : <p class="hint">Mittelsenkrechten zum Schnitt bringen. Der Schnittpunkt ist der Kreismittelpunkt.</p>}
            {d.bezug !== "gestell" && (
              <label class="check"><input type="checkbox" checked={d.alleLagen} onChange={(e) => set({ alleLagen: (e.target as HTMLInputElement).checked })} /> Gelenk auch in den anderen Lagen konstruieren</label>
            )}
          </section>
        </>
      ) : (
        <section>
          <h3>Punkt aus zwei Längen (Zweischlag)</h3>
          <p class="hint">Der gesuchte Punkt hat zu zwei bekannten Punkten feste Abstände (Gliedlängen). Er liegt im Schnitt zweier Kreise.</p>
          <div class="row">
            <NameIn label="Gesucht" value={d.gesucht} onChange={(g) => set({ gesucht: g })} />
            <label class="field small"><span>Lagen</span>
              <select value={d.zweischlag.lagen} onChange={(e) => set({ zweischlag: { ...d.zweischlag, lagen: Number((e.target as HTMLSelectElement).value) } })}>
                {[1, 2, 3].map((k) => <option value={k}>{k}</option>)}
              </select>
            </label>
          </div>
          {(["a", "b"] as const).map((k) => (
            <div class="row">
              <NameIn label={`Punkt ${k === "a" ? 1 : 2}`} value={d.zweischlag[k].name} onChange={(nn) => set({ zweischlag: { ...d.zweischlag, [k]: { ...d.zweischlag[k], name: nn } } })} />
              <Num label="Länge" unit="mm" value={d.zweischlag[k].len} onChange={(l) => set({ zweischlag: { ...d.zweischlag, [k]: { ...d.zweischlag[k], len: l } } })} />
              <label class="check"><input type="checkbox" checked={d.zweischlag[k].fest} onChange={(e) => set({ zweischlag: { ...d.zweischlag, [k]: { ...d.zweischlag[k], fest: (e.target as HTMLInputElement).checked } } })} /> fest</label>
            </div>
          ))}
          <Seg value={d.zweischlag.seite} onChange={(s) => set({ zweischlag: { ...d.zweischlag, seite: s } })}
            options={[[1, `links von ${nameStr(d.zweischlag.a.name)}→${nameStr(d.zweischlag.b.name)}`], [-1, "rechts davon"]]} />
        </section>
      )}

      <section>
        <h3>Punkte eingeben</h3>
        <p class="hint">Koordinaten in mm auf dem Blatt (x nach rechts, y nach oben). Am schnellsten per Foto. Die Werte kannst du danach hier korrigieren.</p>
        <button class="bigbutton" onClick={() => setFoto(true)}>📷 Punkte im Foto antippen</button>
        <table class="pts">
          <thead><tr><th>Punkt</th><th>x [mm]</th><th>y [mm]</th></tr></thead>
          <tbody>
            {slots.map((s) => (
              <tr class={d.punkte[s.key] ? "" : "missing"}>
                <td><b>{s.label}</b><small>{s.hint}</small></td>
                <td><input inputMode="decimal" value={d.punkte[s.key] ? fmt(d.punkte[s.key]!.x) : ""} onChange={(e) => setPt(s.key, "x", (e.target as HTMLInputElement).value)} /></td>
                <td><input inputMode="decimal" value={d.punkte[s.key] ? fmt(d.punkte[s.key]!.y) : ""} onChange={(e) => setPt(s.key, "y", (e.target as HTMLInputElement).value)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div class="sticky">
        <button class="bigbutton" disabled={miss.length > 0} onClick={onSolve}>
          {miss.length ? `Noch ${miss.length} Punkt${miss.length > 1 ? "e" : ""} fehlen` : "Konstruktion zeigen →"}
        </button>
      </div>
    </div>
  );
}
