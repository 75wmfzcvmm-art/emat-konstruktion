/**
 * Satz der Relativbeschleunigungen (10. Übung):
 *   a_P30 = a_P20 + a_P32 + a_P32C,   a_P32C = 2 · ω20 × v_P32  (Coriolis)
 * Führungsbeschleunigung + Relativbeschleunigung + Coriolisbeschleunigung.
 */
import { type Vec, sub, scale, len, norm, perp, dist, fmt, angleOf, add, rad, cross } from "../../geometry/vec";
import type { Step } from "../types";
import { plan, vDreh, aNorm, aTang, omegaAus, sinn, mm, f2 } from "./plan";
import { type Pkt, nm } from "./euler";

const kz = (k: number) => fmt(k, k < 1 ? 2 : 1);

export type RelErg = {
  steps: Step[];
  werte: { name: string; wert: string }[];
  tabelle: string[];
  aRes: Vec; vRes: Vec; vRel: Vec; aCor: Vec;
  w3: number; a3: number; w21: number;
  error?: string;
};

function vStep(chip: string, A0: Pkt, A: Pkt, w1: number, v: Vec, kv: number, name: string, sub_: string, m: number): Step {
  const l = dist(A0.p, A.p) * m;
  const tip = add(A.p, scale(v, 1 / kv));
  const W = "ω₁₀";
  return {
    chip,
    title: `${name} im Punkt ${nm(A)} zeichnen`,
    text: [
      `Geschwindigkeiten zuerst – Normal- und Coriolisanteile brauchen sie.`,
      `${name} = ${W} × ${nm(A0)}${nm(A)}: senkrecht zu ${nm(A0)}${nm(A)}, in Drehrichtung von ${W} (${sinn(w1)}).`,
      `Geodreieck mit der Mittellinie auf ${nm(A0)}${nm(A)} legen, Nullpunkt in ${nm(A)}, ${mm(len(v) / kv)} abtragen.`,
    ],
    rechnung: [
      `${name} = |${W}| · ${nm(A0)}${nm(A)} = ${f2(Math.abs(w1))} s⁻¹ · ${mm(l)} = ${fmt(len(v))} mm/s`,
      `Pfeillänge = ${fmt(len(v))} / ${kz(kv)} = ${mm(len(v) / kv)}  (Mv: 1 mm ≙ ${kz(kv)} mm/s)`,
    ],
    shapes: [{ t: "arrow", a: A.p, b: tip, role: "velocity", label: { letter: "v", sub: sub_ } }],
    tools: [{ t: "geodreieck", origin: A.p, dir: angleOf(A.p, tip) }],
    focus: [A0.p, A.p, tip],
  };
}

/** Kurbelschleife A 6.11: Kurbel 1 (A₀A), Kulissenstein 2 in A, Kulisse 3 dreht um B₀, Schleife durch A und S. */
export function kurbelschleife(c: { A0: Pkt; A: Pkt; S: Pkt; B0: Pkt; w1: number; a1: number; m: number; kv: number; ka: number }): RelErg {
  const { A0, A, S, B0, w1, a1, m, kv, ka } = c;
  const steps: Step[] = [];
  const leer: RelErg = { steps, werte: [], tabelle: [], aRes: { x: 0, y: 0 }, vRes: { x: 0, y: 0 }, vRel: { x: 0, y: 0 }, aCor: { x: 0, y: 0 }, w3: 0, a3: 0, w21: 0 };
  const An = nm(A), A0n = nm(A0), B0n = nm(B0), Sn = nm(S);
  if (dist(A0.p, A.p) < 1e-6 || dist(A.p, S.p) < 1e-6 || dist(A.p, B0.p) < 1e-6) return { ...leer, error: "Zwei Punkte liegen aufeinander – bitte die Eingabe prüfen." };
  const u = norm(sub(S.p, A.p));
  const lAB0 = dist(A.p, B0.p) * m, lA = dist(A0.p, A.p) * m;
  const vA10 = vDreh(w1, A0.p, A.p, m);
  steps.push(vStep("Geschwindigkeiten", A0, A, w1, vA10, kv, "v_A10", "A10", m));
  const vp = plan({
    o: A.p, oName: An, k: kv, art: "v", chip: "Geschwindigkeiten",
    gleichung: "v_A30 = v_A20 + v_A32 = v_A10 + v_A32",
    ergebnis: { name: "v_A30", lab: { letter: "v", sub: "A30" } },
    links: [
      { name: "v_A10", lab: { letter: "v", sub: "A10" }, vec: vA10, formel: `ω₁₀·${A0n}${An}`, richtung: `⊥ ${A0n}${An}`, kopie: An },
      { name: "v_A32", lab: { letter: "v", sub: "A32" }, dir: u, formel: "?", richtung: "entlang der Schleife", ref: { art: "par", a: A.p, b: S.p, an: An, bn: Sn } },
    ],
    rechts: [{ name: "v_A30", lab: { letter: "v", sub: "A30" }, dir: norm(perp(sub(A.p, B0.p))), formel: `ω₃₀·${An}${B0n}`, richtung: `⊥ ${An}${B0n}`, ref: { art: "senk", a: A.p, b: B0.p, an: An, bn: B0n } }],
  });
  if ("error" in vp) return { ...leer, error: vp.error };
  // v_A10 wird direkt in A gezeichnet: der erste Plan-Schritt (Kopie) entfällt
  steps.push(...vp.steps.slice(len(vA10) > 1e-9 ? 1 : 0));
  const vA32 = vp.uL, vA30 = vp.erg;
  const w3 = omegaAus(B0.p, A.p, vA30, m);
  const w2 = w3, w21 = w2 - w1;
  steps.push({
    chip: "Geschwindigkeiten",
    title: "ω₃₀ = ω₂₀ und ω₂₁",
    text: [
      `Kulissenstein 2 und Kulisse 3 sind durch ein Schubgelenk verbunden – sie drehen gleich schnell: ω₂₀ = ω₃₀.`,
      `Drehsinn: v_A30 an ${An} gedacht dreht um ${B0n}.`,
      `Teil c: Relativwinkelgeschwindigkeit ω₂₁ = ω₂₀ − ω₁₀ (vorzeichenrichtig, gegen den Uhrzeigersinn positiv).`,
    ],
    rechnung: [
      `|ω₃₀| = v_A30 / ${An}${B0n} = ${fmt(len(vA30))} mm/s / ${mm(lAB0)} = ${f2(Math.abs(w3))} s⁻¹ (${sinn(w3)})`,
      `v_A32 = ${fmt(len(vA32))} mm/s`,
      `ω₂₁ = ω₂₀ − ω₁₀ = ${f2(w2)} s⁻¹ − (${f2(w1)} s⁻¹) = ${f2(w21)} s⁻¹ (${sinn(w21)})`,
    ],
    shapes: [],
    tools: [],
    focus: [A.p, B0.p],
  });

  const aA10n = aNorm(w1, A0.p, A.p, m), aA10t = aTang(a1, A0.p, A.p, m);
  const aCor = scale(perp(vA32), 2 * w2);
  const aA30n = aNorm(w3, B0.p, A.p, m);
  steps.push({
    chip: "Beschleunigungen",
    title: "Bekannte Beträge ausrechnen",
    text: [
      `Grundgleichung: a_A30 = a_A20 + a_A32 + a_A32C, mit a_A20 = a_A10 (A ist auch Punkt der Kurbel).`,
      `a_A30n + a_A30t = a_A10n + a_A10t + a_A32n + a_A32t + a_A32C.`,
      `a_A32n = v_A32²/ρ = 0, weil die Schleife gerade ist (ρ = ∞).`,
      `Coriolis: Betrag 2 · ω₂₀ · v_A32. Richtung: v_A32 um 90° in Drehrichtung von ω₂₀ (${sinn(w2)}) drehen – bei Relativbeschleunigung nie vergessen!`,
    ],
    rechnung: [
      `a_A10n = v_A10² / ${A0n}${An} = (${fmt(len(vA10))} mm/s)² / ${mm(lA)} = ${fmt(len(aA10n))} mm/s² → ${mm(len(aA10n) / ka)}`,
      `a_A10t = α₁₀ · ${A0n}${An} = ${fmt(len(aA10t))} mm/s²`,
      `a_A32C = 2 · ${f2(Math.abs(w2))} s⁻¹ · ${fmt(len(vA32))} mm/s = ${fmt(len(aCor))} mm/s² → ${mm(len(aCor) / ka)}`,
      `a_A30n = v_A30² / ${An}${B0n} = (${fmt(len(vA30))} mm/s)² / ${mm(lAB0)} = ${fmt(len(aA30n))} mm/s² → ${mm(len(aA30n) / ka)}`,
      `(Ma: 1 mm ≙ ${kz(ka)} mm/s²)`,
    ],
    shapes: [],
    tools: [],
    focus: [A0.p, A.p, B0.p],
  });
  const ap = plan({
    o: A.p, oName: An, k: ka, art: "a", chip: "Beschleunigungen",
    gleichung: "a_A30 = a_A10 + a_A32 + a_A32C",
    ergebnis: { name: "a_A30", lab: { letter: "a", sub: "A30" } },
    links: [
      { name: "a_A10n", lab: { letter: "a", sub: "A10n" }, vec: aA10n, formel: `v_A10²/${A0n}${An}`, richtung: `${An} → ${A0n}`, ref: { art: "par", a: A.p, b: A0.p, an: An, bn: A0n } },
      { name: "a_A10t", lab: { letter: "a", sub: "A10t" }, vec: aA10t, formel: `α₁₀·${A0n}${An}`, richtung: `⊥ ${An}${A0n}`, ref: { art: "senk", a: A.p, b: A0.p, an: An, bn: A0n } },
      { name: "a_A32n", lab: { letter: "a", sub: "A32n" }, vec: { x: 0, y: 0 }, formel: "0", richtung: "–" },
      { name: "a_A32C", lab: { letter: "a", sub: "A32C" }, vec: aCor, formel: "2·ω₂₀·v_A32", richtung: `ω₂₀ × v_A32 (⊥ Schleife)`, ref: { art: "senk", a: A.p, b: S.p, an: An, bn: Sn }, sinnText: `Sinn: v_A32 um 90° ${sinn(w2)} gedreht.` },
      { name: "a_A32t", lab: { letter: "a", sub: "A32t" }, dir: u, formel: "dv_A32/dt", richtung: "entlang der Schleife", ref: { art: "par", a: A.p, b: S.p, an: An, bn: Sn } },
    ],
    rechts: [
      { name: "a_A30n", lab: { letter: "a", sub: "A30n" }, vec: aA30n, formel: `v_A30²/${An}${B0n}`, richtung: `${An} → ${B0n}`, ref: { art: "par", a: A.p, b: B0.p, an: An, bn: B0n } },
      { name: "a_A30t", lab: { letter: "a", sub: "A30t" }, dir: norm(perp(sub(A.p, B0.p))), formel: `α₃₀·${An}${B0n}`, richtung: `⊥ ${An}${B0n}`, ref: { art: "senk", a: A.p, b: B0.p, an: An, bn: B0n } },
    ],
  });
  if ("error" in ap) return { ...leer, steps, error: ap.error };
  steps.push(...ap.steps);
  const a3 = omegaAus(B0.p, A.p, ap.uR, m);
  steps.push({
    chip: "Beschleunigungen",
    title: "α₃₀ ablesen (Teil b)",
    text: [`a_A30t durch den Abstand ${An}${B0n} teilen. Drehsinn: a_A30t an ${An} gedacht dreht um ${B0n}.`],
    rechnung: [
      `|α₃₀| = a_A30t / ${An}${B0n} = ${fmt(len(ap.uR))} mm/s² / ${mm(lAB0)} = ${f2(Math.abs(a3))} s⁻² (${sinn(a3)})`,
      `|a_A30| = ${fmt(len(ap.erg))} mm/s²`,
    ],
    shapes: [],
    tools: [],
    focus: [A.p, B0.p, ap.X],
  });
  const z = (n: string, f: string, r: string, v: Vec) => `${n} | ${f} | ${r} | ${fmt(len(v))} mm/s² | ${mm(len(v) / ka)}`;
  const tabelle = [
    "Komponente | Betrag (Formel) | Richtung | Wert | Länge in Zeichnung",
    z("a_A30n", `v_A30²/${An}${B0n}`, `${An} → ${B0n}`, aA30n),
    z("a_A30t", `α₃₀·${An}${B0n}`, `⊥ ${An}${B0n}`, ap.uR),
    z("a_A10n", `v_A10²/${An}${A0n}`, `${An} → ${A0n}`, aA10n),
    z("a_A10t", `α₁₀·${An}${A0n}`, `⊥ ${An}${A0n}`, aA10t),
    z("a_A32n", "v_A32²/ρ", "–", { x: 0, y: 0 }),
    z("a_A32t", "dv_A32/dt", "entlang Schleife", ap.uL),
    z("a_A32C", "2·ω₂₀·v_A32", "ω₂₀ × v_A32", aCor),
  ];
  const werte = [
    { name: "v_A10", wert: `${fmt(len(vA10))} mm/s` },
    { name: "v_A30", wert: `${fmt(len(vA30))} mm/s` },
    { name: "v_A32", wert: `${fmt(len(vA32))} mm/s` },
    { name: "ω₃₀ = ω₂₀", wert: `${f2(w3)} s⁻¹` },
    { name: "ω₂₁", wert: `${f2(w21)} s⁻¹` },
    { name: "a_A32C", wert: `${fmt(len(aCor))} mm/s²` },
    { name: "α₃₀", wert: `${f2(a3)} s⁻²` },
    { name: "a_A30", wert: `${fmt(len(ap.erg))} mm/s²` },
  ];
  return { steps, werte, tabelle, aRes: ap.erg, vRes: vA30, vRel: vA32, aCor, w3, a3, w21 };
}

/**
 * Schubkurbel nach Übung 10 (A 6.1): B als Punkt des Schiebers 3, Führung = Kurbel 1 (gedanklich bis B erweitert).
 * a_B30 = a_B10 + a_B31 + a_B31C; Relativbahn von B in Glied 1 ist ein Kreis um A.
 */
export function schubkurbelRelativ(c: { A0: Pkt; A: Pkt; B: Pkt; winkel: number; w1: number; a1: number; m: number; kv: number; ka: number }): RelErg {
  const { A0, A, B, w1, a1, m, kv, ka } = c;
  const steps: Step[] = [];
  const leer: RelErg = { steps, werte: [], tabelle: [], aRes: { x: 0, y: 0 }, vRes: { x: 0, y: 0 }, vRel: { x: 0, y: 0 }, aCor: { x: 0, y: 0 }, w3: 0, a3: 0, w21: 0 };
  const A0n = nm(A0), An = nm(A), Bn = nm(B);
  if (dist(A0.p, A.p) < 1e-6 || dist(A.p, B.p) < 1e-6 || dist(A0.p, B.p) < 1e-6) return { ...leer, error: "Zwei Punkte liegen aufeinander – bitte die Eingabe prüfen." };
  const g = { x: Math.cos(rad(c.winkel)), y: Math.sin(rad(c.winkel)) };
  const lA0B = dist(A0.p, B.p) * m, lAB = dist(A.p, B.p) * m;
  const vB10 = vDreh(w1, A0.p, B.p, m);
  steps.push({
    ...vStep("Geschwindigkeiten", A0, B, w1, vB10, kv, "v_B10", "B10", m),
    title: "v_B10: B als Punkt der Kurbel 1",
    text: [
      `Führungsbewegung: Denk dir die Kurbel 1 bis ${Bn} vergrößert. Der Punkt ${Bn} dieser Ebene hat v_B10 = ω₁₀ × ${A0n}${Bn}.`,
      `Senkrecht zu ${A0n}${Bn}, in Drehrichtung von ω₁₀ (${sinn(w1)}). Geodreieck mit der Mittellinie auf ${A0n}${Bn}, Nullpunkt in ${Bn}, ${mm(len(vB10) / kv)} abtragen.`,
      `Hilfslinie ${A0n}${Bn} dünn einzeichnen.`,
    ],
    shapes: [{ t: "seg", a: A0.p, b: B.p, role: "help", dashed: true }, { t: "arrow", a: B.p, b: add(B.p, scale(vB10, 1 / kv)), role: "velocity", label: { letter: "v", sub: "B10" } }],
  });
  const vp = plan({
    o: B.p, oName: Bn, k: kv, art: "v", chip: "Geschwindigkeiten",
    gleichung: "v_B30 = v_B10 + v_B31",
    ergebnis: { name: "v_B30", lab: { letter: "v", sub: "B30" } },
    links: [
      { name: "v_B10", lab: { letter: "v", sub: "B10" }, vec: vB10, formel: "", richtung: "", kopie: Bn },
      { name: "v_B31", lab: { letter: "v", sub: "B31" }, dir: norm(perp(sub(B.p, A.p))), formel: "?", richtung: `⊥ ${Bn}${An} (Relativbahn: Kreis um ${An})`, ref: { art: "senk", a: B.p, b: A.p, an: Bn, bn: An } },
    ],
    rechts: [{ name: "v_B30", lab: { letter: "v", sub: "B30" }, dir: g, formel: "?", richtung: "entlang der Führung" }],
  });
  if ("error" in vp) return { ...leer, error: vp.error };
  steps.push(...vp.steps.slice(len(vB10) > 1e-9 ? 1 : 0));
  const vB31 = vp.uL, vB30 = vp.erg;
  const w21 = omegaAus(A.p, B.p, vB31, m);
  const aB10n = aNorm(w1, A0.p, B.p, m), aB10t = aTang(a1, A0.p, B.p, m);
  const aCor = scale(perp(vB31), 2 * w1);
  const aB31n = aNorm(w21, A.p, B.p, m);
  steps.push({
    chip: "Beschleunigungen",
    title: "Bekannte Beträge ausrechnen",
    text: [
      `Grundgleichung: a_B30 = a_B10 + a_B31 + a_B31C → a_B30n + a_B30t = a_B10n + a_B10t + a_B31n + a_B31t + a_B31C.`,
      `a_B30n = 0 (gerade Führung). a_B31n zeigt von ${Bn} nach ${An} (Mitte der Relativbahn), Betrag v_B31² / ${Bn}${An}.`,
      `Coriolis: 2 · ω₁₀ · v_B31, Richtung: v_B31 um 90° in Drehrichtung von ω₁₀ (${sinn(w1)}) drehen.`,
      `Vorteil: a_A wird nicht gebraucht.`,
    ],
    rechnung: [
      `a_B10n = ω₁₀² · ${A0n}${Bn} = (${f2(w1)} s⁻¹)² · ${mm(lA0B)} = ${fmt(len(aB10n))} mm/s² → ${mm(len(aB10n) / ka)}`,
      `a_B10t = α₁₀ · ${A0n}${Bn} = ${fmt(len(aB10t))} mm/s²`,
      `a_B31n = v_B31² / ${Bn}${An} = (${fmt(len(vB31))} mm/s)² / ${mm(lAB)} = ${fmt(len(aB31n))} mm/s² → ${mm(len(aB31n) / ka)}`,
      `a_B31C = 2 · ${f2(Math.abs(w1))} s⁻¹ · ${fmt(len(vB31))} mm/s = ${fmt(len(aCor))} mm/s² → ${mm(len(aCor) / ka)}`,
      `(Ma: 1 mm ≙ ${kz(ka)} mm/s²)`,
    ],
    shapes: [],
    tools: [],
    focus: [A0.p, A.p, B.p],
  });
  const ap = plan({
    o: B.p, oName: Bn, k: ka, art: "a", chip: "Beschleunigungen",
    gleichung: "a_B30 = a_B10 + a_B31 + a_B31C",
    ergebnis: { name: "a_B30", lab: { letter: "a", sub: "B30" } },
    links: [
      { name: "a_B10n", lab: { letter: "a", sub: "B10n" }, vec: aB10n, formel: `ω₁₀²·${A0n}${Bn}`, richtung: `${Bn} → ${A0n}`, ref: { art: "par", a: B.p, b: A0.p, an: Bn, bn: A0n } },
      { name: "a_B10t", lab: { letter: "a", sub: "B10t" }, vec: aB10t, formel: `α₁₀·${A0n}${Bn}`, richtung: `⊥ ${Bn}${A0n}`, ref: { art: "senk", a: B.p, b: A0.p, an: Bn, bn: A0n } },
      { name: "a_B31C", lab: { letter: "a", sub: "B31C" }, vec: aCor, formel: "2·ω₁₀·v_B31", richtung: "ω₁₀ × v_B31", sinnText: `Sinn: v_B31 um 90° ${sinn(w1)} gedreht.` },
      { name: "a_B31n", lab: { letter: "a", sub: "B31n" }, vec: aB31n, formel: `v_B31²/${Bn}${An}`, richtung: `${Bn} → ${An}`, ref: { art: "par", a: B.p, b: A.p, an: Bn, bn: An } },
      { name: "a_B31t", lab: { letter: "a", sub: "B31t" }, dir: norm(perp(sub(B.p, A.p))), formel: "?", richtung: `⊥ ${Bn}${An}`, ref: { art: "senk", a: B.p, b: A.p, an: Bn, bn: An } },
    ],
    rechts: [
      { name: "a_B30n", lab: { letter: "a", sub: "B30n" }, vec: { x: 0, y: 0 }, formel: "0", richtung: "–" },
      { name: "a_B30t", lab: { letter: "a", sub: "B30t" }, dir: g, formel: "dv_B/dt", richtung: "entlang der Führung" },
    ],
  });
  if ("error" in ap) return { ...leer, steps, error: ap.error };
  steps.push(...ap.steps);
  const z = (n: string, f: string, r: string, v: Vec) => `${n} | ${f} | ${r} | ${fmt(len(v))} mm/s² | ${mm(len(v) / ka)}`;
  const tabelle = [
    "Komponente | Betrag (Formel) | Richtung | Wert | Länge in Zeichnung",
    z("a_B30n", "v_B30²/ρ", "–", { x: 0, y: 0 }),
    z("a_B30t", "dv_B/dt", "entlang Führung", ap.uR),
    z("a_B10n", `v_B10²/${A0n}${Bn}`, `${Bn} → ${A0n}`, aB10n),
    z("a_B10t", `α₁₀·${A0n}${Bn}`, `⊥ ${Bn}${A0n}`, aB10t),
    z("a_B31n", `v_B31²/${Bn}${An}`, `${Bn} → ${An}`, aB31n),
    z("a_B31t", "?", `⊥ ${Bn}${An}`, ap.uL),
    z("a_B31C", "2·ω₁₀·v_B31", "ω₁₀ × v_B31", aCor),
  ];
  const werte = [
    { name: "v_B10", wert: `${fmt(len(vB10))} mm/s` },
    { name: "v_B31", wert: `${fmt(len(vB31))} mm/s` },
    { name: "v_B30", wert: `${fmt(len(vB30))} mm/s` },
    { name: "a_B31C", wert: `${fmt(len(aCor))} mm/s²` },
    { name: "a_B30", wert: `${fmt(len(ap.erg))} mm/s²` },
  ];
  return { steps, werte, tabelle, aRes: ap.erg, vRes: vB30, vRel: vB31, aCor, w3: 0, a3: 0, w21 };
}

/**
 * Viergelenk mit Satz der Relativbeschleunigungen (Übungsklausur 6, Aufgabe 5):
 * X als Punkt der Ebene n (dreht um X₀ bzw. hat dort ihren Krümmungsmittelpunkt), Führung = Kurbel 1 (A₀A),
 * Relativbewegung von n gegen 1 = Drehung um A.
 *   a_Xn0 = a_X10 + a_Xn1 + a_Xn1C,  a_Xn1C = 2 · ω₁₀ × v_Xn1
 */
export function relativDreh(c: { A0: Pkt; A: Pkt; X: Pkt; X0: Pkt; n: string; w1: number; a1: number; m: number; kv: number; ka: number }): RelErg {
  const { A0, A, X, X0, w1, a1, m, kv, ka } = c;
  const steps: Step[] = [];
  const leer: RelErg = { steps, werte: [], tabelle: [], aRes: { x: 0, y: 0 }, vRes: { x: 0, y: 0 }, vRel: { x: 0, y: 0 }, aCor: { x: 0, y: 0 }, w3: 0, a3: 0, w21: 0 };
  const A0n = nm(A0), An = nm(A), Xn = nm(X), X0n = nm(X0), x = X.lab.letter + (X.lab.sub ?? "");
  const n = c.n;
  const s10 = `${x}10`, sN1 = `${x}${n}1`, sN0 = `${x}${n}0`;
  const v10n = `v_${s10}`, vN1 = `v_${sN1}`, vN0 = `v_${sN0}`;
  if ([dist(A0.p, A.p), dist(A.p, X.p), dist(A0.p, X.p), dist(X.p, X0.p)].some((d) => d < 1e-6)) return { ...leer, error: "Zwei Punkte liegen aufeinander – bitte die Eingabe prüfen." };
  const lA0X = dist(A0.p, X.p) * m, lAX = dist(A.p, X.p) * m, lXX0 = dist(X.p, X0.p) * m;
  const vX10 = vDreh(w1, A0.p, X.p, m);
  steps.push({
    ...vStep("Geschwindigkeiten", A0, X, w1, vX10, kv, v10n, s10, m),
    title: `${v10n}: ${Xn} als Punkt der Kurbel 1`,
    text: [
      `Führungsbewegung: Denk dir die Kurbel 1 bis ${Xn} vergrößert. Der Punkt ${Xn} dieser Ebene hat ${v10n} = ω₁₀ × ${A0n}${Xn}.`,
      `Senkrecht zu ${A0n}${Xn}, in Drehrichtung von ω₁₀ (${sinn(w1)}). Geodreieck mit der Mittellinie auf ${A0n}${Xn}, Nullpunkt in ${Xn}, ${mm(len(vX10) / kv)} abtragen.`,
    ],
    shapes: [{ t: "seg", a: A0.p, b: X.p, role: "help", dashed: true }, { t: "arrow", a: X.p, b: add(X.p, scale(vX10, 1 / kv)), role: "velocity", label: { letter: "v", sub: s10 } }],
  });
  const vp = plan({
    o: X.p, oName: Xn, k: kv, art: "v", chip: "Geschwindigkeiten",
    gleichung: `${vN0} = ${v10n} + ${vN1}`,
    ergebnis: { name: vN0, lab: { letter: "v", sub: sN0 } },
    links: [
      { name: v10n, lab: { letter: "v", sub: s10 }, vec: vX10, formel: "", richtung: "", kopie: Xn },
      { name: vN1, lab: { letter: "v", sub: sN1 }, dir: norm(perp(sub(X.p, A.p))), formel: "?", richtung: `⊥ ${Xn}${An} (Relativdrehung um ${An})`, ref: { art: "senk", a: X.p, b: A.p, an: Xn, bn: An } },
    ],
    rechts: [{ name: vN0, lab: { letter: "v", sub: sN0 }, dir: norm(perp(sub(X.p, X0.p))), formel: "?", richtung: `⊥ ${Xn}${X0n}`, ref: { art: "senk", a: X.p, b: X0.p, an: Xn, bn: X0n } }],
  });
  if ("error" in vp) return { ...leer, error: vp.error };
  steps.push(...vp.steps.slice(len(vX10) > 1e-9 ? 1 : 0));
  const vXN1 = vp.uL, vXN0 = vp.erg;
  const wN1 = omegaAus(A.p, X.p, vXN1, m), wN0 = omegaAus(X0.p, X.p, vXN0, m);
  const a10n = aNorm(w1, A0.p, X.p, m), a10t = aTang(a1, A0.p, X.p, m);
  const aCor = scale(perp(vXN1), 2 * w1);
  const aN1n = aNorm(wN1, A.p, X.p, m), aN0n = aNorm(wN0, X0.p, X.p, m);
  const an = (s: string) => `a_${s}`;
  steps.push({
    chip: "Beschleunigungen",
    title: "Bekannte Beträge ausrechnen",
    text: [
      `Grundgleichung: ${an(sN0)} = ${an(s10)} + ${an(sN1)} + ${an(sN1)}c → ${an(sN0)}n + ${an(sN0)}t = ${an(s10)}n + ${an(s10)}t + ${an(sN1)}n + ${an(sN1)}t + ${an(sN1)}c.`,
      `Normalanteile zeigen zur jeweiligen Drehmitte: ${an(sN0)}n nach ${X0n}, ${an(s10)}n nach ${A0n}, ${an(sN1)}n nach ${An}.`,
      `Coriolis: 2 · ω₁₀ · ${vN1}, Richtung: ${vN1} um 90° in Drehrichtung von ω₁₀ (${sinn(w1)}) drehen.`,
      `Unbekannt sind nur die Beträge von ${an(sN0)}t (⊥ ${Xn}${X0n}) und ${an(sN1)}t (⊥ ${Xn}${An}).`,
    ],
    rechnung: [
      `${an(sN0)}n = ${vN0}² / ${Xn}${X0n} = (${fmt(len(vXN0))} mm/s)² / ${mm(lXX0)} = ${fmt(len(aN0n))} mm/s² → ${mm(len(aN0n) / ka)}`,
      `${an(s10)}n = ω₁₀² · ${A0n}${Xn} = (${f2(w1)} s⁻¹)² · ${mm(lA0X)} = ${fmt(len(a10n))} mm/s² → ${mm(len(a10n) / ka)}`,
      `${an(s10)}t = α₁₀ · ${A0n}${Xn} = ${fmt(len(a10t))} mm/s²`,
      `${an(sN1)}n = ${vN1}² / ${Xn}${An} = (${fmt(len(vXN1))} mm/s)² / ${mm(lAX)} = ${fmt(len(aN1n))} mm/s² → ${mm(len(aN1n) / ka)}`,
      `${an(sN1)}c = 2 · ${f2(Math.abs(w1))} s⁻¹ · ${fmt(len(vXN1))} mm/s = ${fmt(len(aCor))} mm/s² → ${mm(len(aCor) / ka)}`,
      `(Ma: 1 mm ≙ ${kz(ka)} mm/s²)`,
    ],
    shapes: [],
    tools: [],
    focus: [A0.p, A.p, X.p, X0.p],
  });
  const L = (s: string) => ({ letter: "a", sub: s });
  const ap = plan({
    o: X.p, oName: Xn, k: ka, art: "a", chip: "Beschleunigungen",
    gleichung: `${an(sN0)} = ${an(s10)} + ${an(sN1)} + ${an(sN1)}c`,
    ergebnis: { name: an(sN0), lab: L(sN0) },
    links: [
      { name: `${an(s10)}n`, lab: L(`${s10}n`), vec: a10n, formel: `ω₁₀²·${A0n}${Xn}`, richtung: `${Xn} → ${A0n}`, ref: { art: "par", a: X.p, b: A0.p, an: Xn, bn: A0n } },
      { name: `${an(s10)}t`, lab: L(`${s10}t`), vec: a10t, formel: `α₁₀·${A0n}${Xn}`, richtung: `⊥ ${Xn}${A0n}`, ref: { art: "senk", a: X.p, b: A0.p, an: Xn, bn: A0n } },
      { name: `${an(sN1)}c`, lab: L(`${sN1}c`), vec: aCor, formel: `2·ω₁₀·${vN1}`, richtung: `ω₁₀ × ${vN1}`, sinnText: `Sinn: ${vN1} um 90° ${sinn(w1)} gedreht.` },
      { name: `${an(sN1)}n`, lab: L(`${sN1}n`), vec: aN1n, formel: `${vN1}²/${Xn}${An}`, richtung: `${Xn} → ${An}`, ref: { art: "par", a: X.p, b: A.p, an: Xn, bn: An } },
      { name: `${an(sN1)}t`, lab: L(`${sN1}t`), dir: norm(perp(sub(X.p, A.p))), formel: "?", richtung: `⊥ ${Xn}${An}`, ref: { art: "senk", a: X.p, b: A.p, an: Xn, bn: An } },
    ],
    rechts: [
      { name: `${an(sN0)}n`, lab: L(`${sN0}n`), vec: aN0n, formel: `${vN0}²/${Xn}${X0n}`, richtung: `${Xn} → ${X0n}`, ref: { art: "par", a: X.p, b: X0.p, an: Xn, bn: X0n } },
      { name: `${an(sN0)}t`, lab: L(`${sN0}t`), dir: norm(perp(sub(X.p, X0.p))), formel: "?", richtung: `⊥ ${Xn}${X0n}`, ref: { art: "senk", a: X.p, b: X0.p, an: Xn, bn: X0n } },
    ],
  });
  if ("error" in ap) return { ...leer, steps, error: ap.error };
  steps.push(...ap.steps);
  const aN0t = ap.uR, aN1t = ap.uL;
  const alN0 = cross(sub(X.p, X0.p), aN0t) / (len(sub(X.p, X0.p)) ** 2 * m);
  const z = (nn: string, f: string, r: string, v: Vec) => `${nn} | ${f} | ${r} | ${fmt(len(v))} mm/s² | ${mm(len(v) / ka)}`;
  const tabelle = [
    "Komponente | Betrag (Formel) | Richtung | Wert | Länge in Zeichnung",
    z(`${an(sN0)}n`, `${vN0}²/${Xn}${X0n}`, `${Xn} → ${X0n}`, aN0n),
    z(`${an(sN0)}t`, `α${n}0·${Xn}${X0n}`, `⊥ ${Xn}${X0n}`, aN0t),
    z(`${an(s10)}n`, `${v10n}²/${Xn}${A0n}`, `${Xn} → ${A0n}`, a10n),
    z(`${an(s10)}t`, `α₁₀·${Xn}${A0n}`, `⊥ ${Xn}${A0n}`, a10t),
    z(`${an(sN1)}n`, `${vN1}²/${Xn}${An}`, `${Xn} → ${An}`, aN1n),
    z(`${an(sN1)}t`, `α${n}1·${Xn}${An}`, `⊥ ${Xn}${An}`, aN1t),
    z(`${an(sN1)}c`, `2·ω₁₀·${vN1}`, `ω₁₀ × ${vN1}`, aCor),
  ];
  const werte = [
    { name: vN0, wert: `${fmt(len(vXN0), 2)} mm/s` },
    { name: v10n, wert: `${fmt(len(vX10), 2)} mm/s` },
    { name: vN1, wert: `${fmt(len(vXN1), 2)} mm/s` },
    { name: `${an(sN0)}n`, wert: `${fmt(len(aN0n))} mm/s²` },
    { name: `${an(sN0)}t`, wert: `${fmt(len(aN0t))} mm/s²` },
    { name: `${an(s10)}n`, wert: `${fmt(len(a10n))} mm/s²` },
    { name: `${an(sN1)}n`, wert: `${fmt(len(aN1n))} mm/s²` },
    { name: `${an(sN1)}t`, wert: `${fmt(len(aN1t))} mm/s²` },
    { name: `${an(sN1)}c`, wert: `${fmt(len(aCor))} mm/s²` },
    { name: an(x), wert: `${fmt(len(ap.erg))} mm/s²` },
    { name: `α${n}0`, wert: `${f2(alN0)} s⁻²` },
  ];
  return { steps, werte, tabelle, aRes: ap.erg, vRes: vXN0, vRel: vXN1, aCor, w3: wN0, a3: alN0, w21: wN1 };
}
