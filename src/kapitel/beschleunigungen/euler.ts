/**
 * Satz von Euler für eine Zweischlag-Gruppe (9. Übung):
 *   v_B = v_A + v_BA,           v_BA ⊥ AB
 *   a_B = a_A + a_BA  →  a_Bn + a_Bt = a_An + a_At + a_BAn + a_BAt
 * A ist ein Punkt des Antriebsglieds (dreht um A₀ mit ω, α), B das Gelenk zwischen Koppel
 * und Abtrieb (Schwinge um B₀ oder Schieber auf gerader Führung).
 */
import { type Vec, sub, scale, len, norm, perp, dist, fmt, angleOf, add, rad } from "../../geometry/vec";
import { pretty } from "../../geometry/recipe";
import type { Label, Shape, Step } from "../types";
import { plan, kette, type Komp, vDreh, aNorm, aTang, omegaAus, sinn, mm, f2, fz } from "./plan";

export type Pkt = { p: Vec; lab: Label };
export const P = (p: Vec, letter: string, sub?: string): Pkt => ({ p, lab: { letter, sub } });
export const nm = (k: Pkt) => pretty(k.lab);
/** Kurzname für Indizes: A₀ → "A0" */
const ix = (k: Pkt) => k.lab.letter + (k.lab.sub ?? "");
export const om = (n: string) => pretty({ letter: "ω", sub: `${n}0` });
export const al = (n: string) => pretty({ letter: "α", sub: `${n}0` });

export type Fuehrung = { art: "dreh"; Q0: Pkt } | { art: "schub"; winkel: number };

export type DyadeCfg = {
  P0: Pkt; P: Pkt; Q: Pkt;
  fuehr: Fuehrung;
  /** Gliednummern: Antrieb, Koppel, Abtrieb */
  n1: string; n2: string; n3: string;
  w1: number; a1: number;
  m: number; kv: number; ka: number;
  /** Etikett-Präfix, z. B. "a) " */
  teil?: string;
};

export type DyadeErg = {
  steps: Step[];
  vP: Vec; aP: Vec; vQ: Vec; aQ: Vec; vQP: Vec; aQPt: Vec; aQt: Vec;
  w2: number; a2: number; w3: number; a3: number;
  tabelle: string[];
  werte: { name: string; wert: string }[];
  error?: string;
};

const kz = (k: number) => fmt(k, k < 1 ? 2 : 1);

export function eulerDyade(c: DyadeCfg): DyadeErg {
  const { P0, P: A, Q: B, m, kv, ka, w1, a1 } = c;
  const steps: Step[] = [];
  const t = c.teil ?? "";
  const A0n = nm(P0), An = nm(A), Bn = nm(B);
  const a_ = ix(A), b_ = ix(B);
  const lA = dist(P0.p, A.p) * m, lAB = dist(A.p, B.p) * m;
  const dreh = c.fuehr.art === "dreh";
  const Q0 = c.fuehr.art === "dreh" ? c.fuehr.Q0 : undefined;
  const B0n = Q0 ? nm(Q0) : "";
  const lB = Q0 ? dist(Q0.p, B.p) * m : 0;
  const gDir: Vec = c.fuehr.art === "schub" ? { x: Math.cos(rad(c.fuehr.winkel)), y: Math.sin(rad(c.fuehr.winkel)) } : { x: 0, y: 0 };
  const leer = { steps, vP: { x: 0, y: 0 }, aP: { x: 0, y: 0 }, vQ: { x: 0, y: 0 }, aQ: { x: 0, y: 0 }, vQP: { x: 0, y: 0 }, aQPt: { x: 0, y: 0 }, aQt: { x: 0, y: 0 }, w2: 0, a2: 0, w3: 0, a3: 0, tabelle: [], werte: [] };
  if (lA < 1e-6 || lAB < 1e-6 || (dreh && lB < 1e-6)) return { ...leer, error: "Zwei Punkte liegen aufeinander – bitte die Eingabe prüfen." };

  const W1 = om(c.n1), W2 = om(c.n2), W3 = om(c.n3), AL1 = al(c.n1), AL2 = al(c.n2), AL3 = al(c.n3);
  const vA = vDreh(w1, P0.p, A.p, m);
  const aAn = aNorm(w1, P0.p, A.p, m);
  const aAt = aTang(a1, P0.p, A.p, m);

  // ---------- Geschwindigkeit des Antriebspunkts ----------
  const tipA = add(A.p, scale(vA, 1 / kv));
  steps.push({
    chip: `${t}Geschwindigkeiten`,
    title: `v_${a_} im Punkt ${An} zeichnen`,
    text: [
      `Geschwindigkeiten zuerst – die Normalbeschleunigungen brauchen sie.`,
      `v_${a_} = ${W1} × ${A0n}${An}: Betrag ${W1} · ${A0n}${An}, Richtung senkrecht zu ${A0n}${An}, in Drehrichtung von ${W1} (${sinn(w1)}).`,
      `Geodreieck mit der Mittellinie auf ${A0n}${An} legen, Nullpunkt in ${An}, an der langen Kante ${mm(len(vA) / kv)} abtragen.`,
    ],
    rechnung: [
      `v_${a_} = |${W1}| · ${A0n}${An} = ${f2(Math.abs(w1))} s⁻¹ · ${mm(lA)} = ${fmt(len(vA))} mm/s`,
      `Pfeillänge = ${fmt(len(vA))} / ${kz(kv)} = ${mm(len(vA) / kv)}  (Mv: 1 mm ≙ ${kz(kv)} mm/s)`,
    ],
    shapes: [{ t: "arrow", a: A.p, b: tipA, role: "velocity", label: { letter: "v", sub: a_ } }],
    tools: [{ t: "geodreieck", origin: A.p, dir: angleOf(A.p, tipA) }],
    focus: [P0.p, A.p, tipA],
  });

  const refAB = { art: "senk" as const, a: A.p, b: B.p, an: An, bn: Bn };
  const refBB0 = Q0 ? { art: "senk" as const, a: B.p, b: Q0.p, an: Bn, bn: B0n } : undefined;
  const vRechts: Komp = dreh
    ? { name: `v_${b_}`, lab: { letter: "v", sub: b_ }, dir: norm(perp(sub(B.p, Q0!.p))), formel: `${W3} · ${B0n}${Bn}`, richtung: `⊥ ${Bn}${B0n}`, ref: refBB0 }
    : { name: `v_${b_}`, lab: { letter: "v", sub: b_ }, dir: gDir, formel: `?`, richtung: `entlang der Führung, ${fmt(c.fuehr.art === "schub" ? c.fuehr.winkel : 0)}° gegen die x-Achse` };
  const vp = plan({
    o: B.p, oName: Bn, k: kv, art: "v", chip: `${t}Geschwindigkeiten`,
    gleichung: `v_${b_} = v_${a_} + v_${b_}${a_}`,
    ergebnis: { name: `v_${b_}`, lab: { letter: "v", sub: b_ } },
    links: [
      { name: `v_${a_}`, lab: { letter: "v", sub: a_ }, vec: vA, formel: `${W1} · ${A0n}${An}`, richtung: `⊥ ${A0n}${An}`, kopie: An },
      { name: `v_${b_}${a_}`, lab: { letter: "v", sub: b_ + a_ }, dir: norm(perp(sub(B.p, A.p))), formel: `${W2} · ${An}${Bn}`, richtung: `⊥ ${An}${Bn}`, ref: refAB },
    ],
    rechts: [vRechts],
  });
  if ("error" in vp) return { ...leer, error: vp.error };
  steps.push(...vp.steps);
  const vBA = vp.uL, vB = vp.erg;
  const w2 = omegaAus(A.p, B.p, vBA, m);
  const w3 = dreh ? omegaAus(Q0!.p, B.p, vB, m) : 0;
  steps.push({
    chip: `${t}Geschwindigkeiten`,
    title: `Winkelgeschwindigkeiten ${W2}${dreh ? ` und ${W3}` : ""}`,
    text: [
      `Betrag: Relativgeschwindigkeit durch Abstand. Drehsinn: Pfeil v_${b_}${a_} an ${Bn} gedacht – in welche Richtung dreht er ${Bn} um ${An}?`,
      ...(dreh ? [`Genauso v_${b_} an ${Bn}: Drehsinn um ${B0n}.`] : [`Der Schieber (Glied ${c.n3}) dreht nicht: ${W3} = 0.`]),
      `Bei Euler immer absolute Winkelgeschwindigkeiten verwenden.`,
    ],
    rechnung: [
      `|${W2}| = v_${b_}${a_} / ${An}${Bn} = ${fmt(len(vBA))} mm/s / ${mm(lAB)} = ${f2(Math.abs(w2))} s⁻¹ (${sinn(w2)})`,
      ...(dreh ? [`|${W3}| = v_${b_} / ${B0n}${Bn} = ${fmt(len(vB))} mm/s / ${mm(lB)} = ${f2(Math.abs(w3))} s⁻¹ (${sinn(w3)})`] : [`v_${b_} = ${fmt(len(vB))} mm/s`]),
    ],
    shapes: [],
    tools: [],
    focus: [A.p, B.p, ...(Q0 ? [Q0.p] : [])],
  });

  // ---------- Normalbeschleunigungen ----------
  const aBAn = aNorm(w2, A.p, B.p, m);
  const aBn = dreh ? aNorm(w3, Q0!.p, B.p, m) : { x: 0, y: 0 };
  const zeilen = [
    `a_${a_}n = v_${a_}² / ${A0n}${An} = (${fmt(len(vA))} mm/s)² / ${mm(lA)} = ${fmt(len(aAn))} mm/s² → ${mm(len(aAn) / ka)}`,
    `a_${a_}t = ${AL1} · ${A0n}${An} = ${f2(a1)} s⁻² · ${mm(lA)} = ${fmt(len(aAt))} mm/s²${len(aAt) > 1e-9 ? ` → ${mm(len(aAt) / ka)}` : ""}`,
    `a_${b_}${a_}n = v_${b_}${a_}² / ${An}${Bn} = (${fmt(len(vBA))} mm/s)² / ${mm(lAB)} = ${fmt(len(aBAn))} mm/s² → ${mm(len(aBAn) / ka)}`,
    dreh
      ? `a_${b_}n = v_${b_}² / ${B0n}${Bn} = (${fmt(len(vB))} mm/s)² / ${mm(lB)} = ${fmt(len(aBn))} mm/s² → ${mm(len(aBn) / ka)}`
      : `a_${b_}n = v_${b_}² / ρ = 0 (gerade Führung, ρ = ∞)`,
  ];
  steps.push({
    chip: `${t}Beschleunigungen`,
    title: "Bekannte Beträge ausrechnen",
    text: [
      `Grundgleichung: a_${b_} = a_${a_} + a_${b_}${a_} → a_${b_}n + a_${b_}t = a_${a_}n + a_${a_}t + a_${b_}${a_}n + a_${b_}${a_}t.`,
      `Normalanteile zeigen immer zur Drehmitte (Betrag ω² · l = v² / l), Tangentialanteile stehen senkrecht dazu (Betrag α · l).`,
      `Bekannt: a_${a_}n, a_${a_}t, a_${b_}${a_}n${dreh ? `, a_${b_}n` : ""}. Unbekannt (nur Richtung): a_${b_}${a_}t ⊥ ${An}${Bn} und a_${b_}t ${dreh ? `⊥ ${Bn}${B0n}` : "entlang der Führung"}.`,
      `Pfeillängen mit Ma: 1 mm ≙ ${kz(ka)} mm/s².`,
    ],
    rechnung: zeilen,
    shapes: [],
    tools: [],
    focus: [A.p, B.p, ...(Q0 ? [Q0.p] : [])],
  });

  const ap = plan({
    o: B.p, oName: Bn, k: ka, art: "a", chip: `${t}Beschleunigungen`,
    gleichung: `a_${b_} = a_${a_} + a_${b_}${a_}`,
    ergebnis: { name: `a_${b_}`, lab: { letter: "a", sub: b_ } },
    links: [
      { name: `a_${a_}n`, lab: { letter: "a", sub: `${a_}n` }, vec: aAn, formel: `v_${a_}²/${A0n}${An}`, richtung: `${An} → ${A0n}`, ref: { art: "par", a: A.p, b: P0.p, an: An, bn: A0n } },
      { name: `a_${a_}t`, lab: { letter: "a", sub: `${a_}t` }, vec: aAt, formel: `${AL1}·${A0n}${An}`, richtung: `⊥ ${An}${A0n}`, ref: { art: "senk", a: A.p, b: P0.p, an: An, bn: A0n } },
      { name: `a_${b_}${a_}n`, lab: { letter: "a", sub: `${b_}${a_}n` }, vec: aBAn, formel: `v_${b_}${a_}²/${An}${Bn}`, richtung: `${Bn} → ${An}`, ref: { art: "par", a: B.p, b: A.p, an: Bn, bn: An } },
      { name: `a_${b_}${a_}t`, lab: { letter: "a", sub: `${b_}${a_}t` }, dir: norm(perp(sub(B.p, A.p))), formel: `${AL2}·${An}${Bn}`, richtung: `⊥ ${An}${Bn}`, ref: refAB },
    ],
    rechts: dreh
      ? [
        { name: `a_${b_}n`, lab: { letter: "a", sub: `${b_}n` }, vec: aBn, formel: `v_${b_}²/${B0n}${Bn}`, richtung: `${Bn} → ${B0n}`, ref: { art: "par", a: B.p, b: Q0!.p, an: Bn, bn: B0n } },
        { name: `a_${b_}t`, lab: { letter: "a", sub: `${b_}t` }, dir: norm(perp(sub(B.p, Q0!.p))), formel: `${AL3}·${B0n}${Bn}`, richtung: `⊥ ${Bn}${B0n}`, ref: refBB0 },
      ]
      : [
        { name: `a_${b_}n`, lab: { letter: "a", sub: `${b_}n` }, vec: { x: 0, y: 0 }, formel: "0", richtung: "–" },
        { name: `a_${b_}t`, lab: { letter: "a", sub: `${b_}t` }, dir: gDir, formel: `dv_${b_}/dt`, richtung: "entlang der Führung" },
      ],
  });
  if ("error" in ap) return { ...leer, steps, error: ap.error };
  steps.push(...ap.steps);
  const aBAt = ap.uL, aBt = ap.uR, aB = ap.erg;
  const a2 = omegaAus(A.p, B.p, aBAt, m);
  const a3 = dreh ? omegaAus(Q0!.p, B.p, aBt, m) : 0;
  steps.push({
    chip: `${t}Beschleunigungen`,
    title: `Winkelbeschleunigungen ${AL2}${dreh ? ` und ${AL3}` : ""}`,
    text: [
      `Tangentialanteil durch den Abstand teilen. Drehsinn: a_${b_}${a_}t an ${Bn} gedacht dreht um ${An}${dreh ? `, a_${b_}t an ${Bn} dreht um ${B0n}` : ""}.`,
    ],
    rechnung: [
      `|${AL2}| = a_${b_}${a_}t / ${An}${Bn} = ${fmt(len(aBAt))} mm/s² / ${mm(lAB)} = ${f2(Math.abs(a2))} s⁻² (${sinn(a2)})`,
      ...(dreh ? [`|${AL3}| = a_${b_}t / ${B0n}${Bn} = ${fmt(len(aBt))} mm/s² / ${mm(lB)} = ${f2(Math.abs(a3))} s⁻² (${sinn(a3)})`] : []),
      `|a_${b_}| = ${fmt(len(aB))} mm/s²`,
    ],
    shapes: [],
    tools: [],
    focus: [A.p, B.p, ap.X],
  });

  const z = (n: string, f: string, r: string, v: Vec | number, k = ka) => {
    const val = typeof v === "number" ? v : len(v);
    return `${n} | ${f} | ${r} | ${fmt(val)} mm/s² | ${mm(val / k)}`;
  };
  const tabelle = [
    `Komponente | Betrag (Formel) | Richtung | Wert | Länge in Zeichnung`,
    dreh ? z(`a_${b_}n`, `v_${b_}²/${B0n}${Bn}`, `${Bn} → ${B0n}`, aBn) : z(`a_${b_}n`, `v_${b_}²/ρ`, `–`, 0),
    z(`a_${b_}t`, dreh ? `${AL3}·${B0n}${Bn}` : `dv_${b_}/dt`, dreh ? `⊥ ${Bn}${B0n}` : `entlang Führung`, aBt),
    z(`a_${a_}n`, `v_${a_}²/${A0n}${An}`, `${An} → ${A0n}`, aAn),
    z(`a_${a_}t`, `${AL1}·${A0n}${An}`, `⊥ ${An}${A0n}`, aAt),
    z(`a_${b_}${a_}n`, `v_${b_}${a_}²/${An}${Bn}`, `${Bn} → ${An}`, aBAn),
    z(`a_${b_}${a_}t`, `${AL2}·${An}${Bn}`, `⊥ ${An}${Bn}`, aBAt),
  ];
  const werte = [
    { name: `v_${a_}`, wert: `${fz(len(vA))} mm/s` },
    { name: `v_${b_}`, wert: `${fz(len(vB))} mm/s` },
    { name: `v_${b_}${a_}`, wert: `${fz(len(vBA))} mm/s` },
    { name: W2, wert: `${f2(w2)} s⁻¹` },
    ...(dreh ? [{ name: W3, wert: `${f2(w3)} s⁻¹` }] : []),
    { name: AL2, wert: `${f2(a2)} s⁻²` },
    ...(dreh ? [{ name: AL3, wert: `${f2(a3)} s⁻²` }] : []),
    { name: `a_${a_}n`, wert: `${fz(len(aAn))} mm/s²` },
    { name: `a_${b_}${a_}n`, wert: `${fz(len(aBAn))} mm/s²` },
    { name: `a_${b_}${a_}t`, wert: `${fz(len(aBAt))} mm/s²` },
    ...(dreh ? [{ name: `a_${b_}n`, wert: `${fz(len(aBn))} mm/s²` }] : []),
    { name: `a_${b_}t`, wert: `${fz(len(aBt))} mm/s²` },
    { name: `a_${b_}`, wert: `${fz(len(aB))} mm/s²` },
  ];
  return { steps, vP: vA, aP: add(aAn, aAt), vQ: vB, aQ: aB, vQP: vBA, aQPt: aBAt, aQt: aBt, w2, a2, w3, a3, tabelle, werte };
}

/** Tabellen-Schritt (in der Klausur wird die Tabelle bewertet). */
export function tabellenSchritt(zeilen: string[], titel: string, chip: string, focus: Vec[]): Step {
  return {
    chip,
    title: titel,
    text: [
      "Diese Tabelle steht so im Klausurbogen und wird bewertet: Spalten Grundgleichung-Anteil, Betragsermittlung (Formel), Richtung, Wert [mm/s²], Länge in Zeichnung [mm].",
      "Die unbekannten Beträge (Tangentialanteile) erst nach dem Plan eintragen – abgemessen.",
    ],
    // schmal genug fürs iPhone: je Anteil zwei Zeilen statt einer breiten Tabellenzeile
    rechnung: zeilen
      .filter((z) => !z.startsWith("Komponente"))
      .flatMap((z) => {
        const [n, f, r, w, l] = z.split(" | ");
        return [`${n}: ${f}, ${r}`, `   = ${w} ≙ ${l}`];
      }),
    shapes: [],
    tools: [],
    focus,
  };
}

/**
 * Punkt C eines Glieds mit bekanntem ω, α: a_C = a_X + a_CXn + a_CXt (X bekannter Punkt desselben Glieds;
 * bei einem Gestellpunkt ist a_X = 0).
 */
export function punktAufGlied(c: {
  X: Pkt; aX: Vec; xFest: boolean; C: Pkt; aXOrt?: string; w: number; a: number; n: string; m: number; ka: number; chip: string;
}): { steps: Step[]; aC: Vec; tabelle: string[] } {
  const Xn = nm(c.X), Cn = nm(c.C), x_ = ix(c.X), c_ = ix(c.C);
  const l = dist(c.X.p, c.C.p) * c.m;
  const aCn = aNorm(c.w, c.X.p, c.C.p, c.m), aCt = aTang(c.a, c.X.p, c.C.p, c.m);
  const W = om(c.n), AL = al(c.n);
  const nn = c.xFest ? `a_${c_}n` : `a_${c_}${x_}n`, tn = c.xFest ? `a_${c_}t` : `a_${c_}${x_}t`;
  const teile: Komp[] = [
    ...(c.xFest ? [] : [{ name: `a_${x_}`, lab: { letter: "a", sub: x_ }, vec: c.aX, formel: "", richtung: "", kopie: c.aXOrt ?? Xn } as Komp]),
    { name: nn, lab: { letter: "a", sub: nn.slice(2) }, vec: aCn, formel: `${W}²·${Xn}${Cn}`, richtung: `${Cn} → ${Xn}`, ref: { art: "par", a: c.C.p, b: c.X.p, an: Cn, bn: Xn } },
    { name: tn, lab: { letter: "a", sub: tn.slice(2) }, vec: aCt, formel: `${AL}·${Xn}${Cn}`, richtung: `⊥ ${Cn}${Xn}`, ref: { art: "senk", a: c.C.p, b: c.X.p, an: Cn, bn: Xn }, sinnText: `Sinn: in Drehrichtung von ${AL} (${sinn(c.a)}).` },
  ];
  const gl = c.xFest ? `a_${c_} = a_${c_}n + a_${c_}t` : `a_${c_} = a_${x_} + a_${c_}${x_}n + a_${c_}${x_}t`;
  const pre: Step = {
    chip: c.chip,
    title: `Beschleunigung von ${Cn}`,
    text: [
      c.xFest
        ? `${Cn} gehört zu Glied ${c.n}, das um ${Xn} dreht. ${W} und ${AL} sind bekannt, also direkt: ${gl}.`
        : `${Cn} und ${Xn} gehören zu Glied ${c.n}. ${W} und ${AL} sind bekannt, also Euler ohne Unbekannte: ${gl}.`,
      `Plan im Punkt ${Cn} beginnen.`,
    ],
    rechnung: [
      `${nn} = ${W}² · ${Xn}${Cn} = (${f2(Math.abs(c.w))} s⁻¹)² · ${mm(l)} = ${fmt(len(aCn))} mm/s² → ${mm(len(aCn) / c.ka)}`,
      `${tn} = ${AL} · ${Xn}${Cn} = ${f2(Math.abs(c.a))} s⁻² · ${mm(l)} = ${fmt(len(aCt))} mm/s² → ${mm(len(aCt) / c.ka)}`,
    ],
    shapes: [{ t: "seg", a: c.X.p, b: c.C.p, role: "help", dashed: true }],
    tools: [],
    focus: [c.X.p, c.C.p],
  };
  const k = kette({ o: c.C.p, oName: Cn, teile, k: c.ka, art: "a", chip: c.chip, gleichung: gl, ergebnis: { name: `a_${c_}`, lab: { letter: "a", sub: c_ } } });
  const z = (n: string, f: string, r: string, v: Vec) => `${n} | ${f} | ${r} | ${fmt(len(v))} mm/s² | ${mm(len(v) / c.ka)}`;
  const tabelle = [
    ...(c.xFest ? [] : [z(`a_${x_}`, "siehe oben", "siehe oben", c.aX)]),
    z(nn, `${W}²·${Xn}${Cn}`, `${Cn} → ${Xn}`, aCn),
    z(tn, `${AL}·${Xn}${Cn}`, `⊥ ${Cn}${Xn}`, aCt),
  ];
  return { steps: [pre, ...k.steps], aC: k.erg, tabelle };
}

export type { Shape };
