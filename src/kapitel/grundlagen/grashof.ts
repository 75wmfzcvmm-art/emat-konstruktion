/**
 * Umlauffähigkeit nach GRASHOF (V02 Folie 17, U2 Folie 5–15, A 2.1).
 * Bezeichnungen wie in der Übung: l1 = A0A, l2 = AB (Koppel), l3 = B0B, l4 = A0B0 (Gestell „4;0“).
 *   umlauffähig       l_min + l_max <  l' + l''
 *   durchschlagfähig  l_min + l_max =  l' + l''
 *   totalschwingfähig l_min + l_max >  l' + l''
 */
import type { Aufgabentyp, Werte, Solution, Step, Shape, Tool, Vec } from "../types";
import { zahl } from "../types";
import { v, add, angleOf, rad, fmt } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";

export type Lauf = "umlauffähig" | "durchschlagfähig" | "totalschwingfähig";
const EPS = 1e-6;

export function laufeigenschaft(summeKurzLang: number, summeRest: number): Lauf {
  const d = summeKurzLang - summeRest;
  if (Math.abs(d) <= EPS * Math.max(1, Math.abs(summeRest))) return "durchschlagfähig";
  return d < 0 ? "umlauffähig" : "totalschwingfähig";
}
export const zeichen = (l: Lauf) => (l === "umlauffähig" ? "<" : l === "durchschlagfähig" ? "=" : ">");

/** Zeichenmaßstab k (Papier-mm je Längeneinheit), so dass das längste Glied höchstens ca. 80 mm lang wird. */
export function skizzenFaktor(lmax: number): number {
  const ks = [10, 5, 4, 2.5, 2, 1, 0.5, 0.4, 0.25, 0.2, 0.1, 0.05, 0.04, 0.025, 0.02, 0.01];
  for (const k of ks) if (k * lmax <= 80) return k;
  return ks[ks.length - 1];
}
export const massstabText = (k: number) => (k >= 1 ? `${fmt(k, k % 1 ? 1 : 0)}:1` : `1:${fmt(1 / k, (1 / k) % 1 ? 1 : 0)}`);
const mm = (x: number) => `${fmt(x)} mm`;

const NAMEN = ["l1 (A₀A)", "l2 (AB, Koppel)", "l3 (B₀B)", "l4 (A₀B₀, Gestell)"];
const KURZ = ["l1", "l2", "l3", "l4"];

export type GrashofErgebnis = {
  lauf: Lauf;
  iMin: number;
  iMax: number;
  bezeichnung: string;
  erklaerung: string[];
  /** true, wenn mehrere Glieder gleich kurz sind – Einordnung nicht eindeutig. */
  gleichKurz: boolean;
  /** l1 = l3 und l2 = l4 */
  parallel: boolean;
};

/** Schwingt die Schwinge um `fest` mit Länge a in Richtung des anderen Gestellpunkts (innen) oder davon weg (außen)? */
function innen(a: number, koppel: number, gegen: number, gestell: number): boolean {
  // Stellung a zeigt zum anderen Gestellpunkt: Abstand zum Gegengelenk = |gestell − a|
  const d = Math.abs(gestell - a);
  return d >= Math.abs(koppel - gegen) - EPS && d <= koppel + gegen + EPS;
}

export function grashof(l: [number, number, number, number]): GrashofErgebnis {
  const idx = [0, 1, 2, 3];
  const minV = Math.min(...l), maxV = Math.max(...l);
  // Bei Gleichstand: Gestell bzw. Koppel bevorzugt als "kürzestes" melden, aber Hinweis setzen.
  const iMin = [3, 0, 2, 1].find((i) => Math.abs(l[i] - minV) < EPS)!;
  const iMax = idx.find((i) => i !== iMin && Math.abs(l[i] - maxV) < EPS) ?? idx.find((i) => Math.abs(l[i] - maxV) < EPS)!;
  const rest = idx.filter((i) => i !== iMin && i !== iMax);
  const lauf = laufeigenschaft(l[iMin] + l[iMax], l[rest[0]] + l[rest[1]]);
  const gleichKurz = idx.filter((i) => Math.abs(l[i] - minV) < EPS).length > 1;
  const [l1, l2, l3, l4] = l;
  let bezeichnung: string;
  const erklaerung: string[] = [];
  const parallel = Math.abs(l1 - l3) < EPS && Math.abs(l2 - l4) < EPS;
  if (parallel) {
    bezeichnung = "Parallel-/Antiparallelkurbel (durchschlagfähig)";
    erklaerung.push("Sonderfall l1 = l3 und l2 = l4: Parallelkurbel bzw. Antiparallelkurbel (V02 Folie 20). A₀A und B₀B laufen beide um; es gibt zwei Verzweigungslagen (alle Gelenke auf einer Geraden), dort kann das Getriebe durchschlagen.");
  } else if (lauf !== "totalschwingfähig") {
    if (iMin === 3) {
      bezeichnung = "Doppelkurbel";
      erklaerung.push("Das kürzeste Glied ist das Gestell l4 → beide gestellnahen Glieder A₀A und B₀B laufen um: Doppelkurbel.");
    } else if (iMin === 1) {
      bezeichnung = "Doppelschwinge (umlaufende Koppel)";
      erklaerung.push("Das kürzeste Glied ist die Koppel l2 → die Koppel läuft relativ zu den Nachbargliedern um, A₀A und B₀B schwingen nur: Doppelschwinge.");
    } else {
      bezeichnung = "Kurbelschwinge";
      erklaerung.push(iMin === 0
        ? "Das kürzeste Glied ist l1 = A₀A und liegt am Gestell → A₀A ist die Kurbel (läuft um), B₀B ist die Schwinge: Kurbelschwinge."
        : "Das kürzeste Glied ist l3 = B₀B und liegt am Gestell → B₀B ist die Kurbel (läuft um), A₀A ist die Schwinge: Kurbelschwinge.");
    }
    if (lauf === "durchschlagfähig") {
      bezeichnung += " (durchschlagfähig)";
      erklaerung.push("Gleichheit: Es gibt eine Verzweigungslage, in der alle vier Gelenke auf einer Geraden liegen – dort kann das Getriebe „durchschlagen“.");
    }
    if (gleichKurz) {
      erklaerung.push("Achtung: Mehrere Glieder sind gleich kurz – die Einordnung ist dann nicht eindeutig (Sonderfall, vgl. V02 Folie 19/20).");
    }
  } else {
    const iA = innen(l1, l2, l3, l4);
    const iB = innen(l3, l2, l1, l4);
    if (iA && iB) {
      bezeichnung = "Doppelinnenschwinge";
      erklaerung.push("Totalschwingfähig: kein Glied läuft um. Beide Schwingen schwingen zur Gestellseite hin (innen) – so liegt es, wenn das Gestell das längste Glied ist: Doppelinnenschwinge.");
    } else if (!iA && !iB) {
      bezeichnung = "Doppelaußenschwinge";
      erklaerung.push("Totalschwingfähig: kein Glied läuft um. Beide Schwingen schwingen nach außen (vom anderen Gestellpunkt weg) – so liegt es, wenn die Koppel das längste Glied ist: Doppelaußenschwinge.");
    } else {
      bezeichnung = "Doppelschwinge (totalschwingfähig)";
      erklaerung.push(`Totalschwingfähig: kein Glied läuft um. Die Schwinge ${iA ? "A₀A" : "B₀B"} schwingt innen, die andere außen.`);
    }
  }
  return { lauf, iMin, iMax, bezeichnung, erklaerung, gleichKurz, parallel };
}

/** Stellung des Viergelenks (Papier-mm, Faktor k). Sucht den nächsten möglichen Kurbelwinkel. */
export function stellung(l: [number, number, number, number], k: number, phiWunsch: number) {
  const A0 = v(0, 0), B0 = v(k * l[3], 0);
  for (let d = 0; d <= 180; d++) {
    for (const s of d === 0 ? [1] : [1, -1]) {
      const phi = phiWunsch + s * d;
      const A = add(A0, v(k * l[0] * Math.cos(rad(phi)), k * l[0] * Math.sin(rad(phi))));
      const S = circleCircle(A, k * l[1], B0, k * l[2]);
      if (S.length) {
        const B = S.reduce((p, q) => (q.y > p.y ? q : p));
        return { A0, B0, A, B, phi };
      }
    }
  }
  return null;
}

function arcUm(c: Vec, _r: number, ziel: Vec, span = 25) {
  const a = angleOf(c, ziel);
  return { from: a - span, to: a + span };
}

export function loeseGrashof(w: Werte): Solution {
  const l: [number, number, number, number] = [zahl(w, "l1"), zahl(w, "l2"), zahl(w, "l3"), zahl(w, "l4")];
  const leer: Solution = { steps: [], results: [], lengths: [] };
  if (l.some((x) => !(x > 0))) return { ...leer, error: "Alle vier Längen müssen größer als 0 sein." };
  const sum = l[0] + l[1] + l[2] + l[3];
  if (l.some((x) => x >= sum - x)) return { ...leer, error: "Ein Glied ist länger als die drei anderen zusammen – so ein Viergelenk lässt sich nicht schließen." };
  const g = grashof(l);
  const rest = [0, 1, 2, 3].filter((i) => i !== g.iMin && i !== g.iMax);
  const sKL = l[g.iMin] + l[g.iMax], sR = l[rest[0]] + l[rest[1]];
  const steps: Step[] = [];

  steps.push({
    chip: "Rechnung",
    title: "Kürzestes und längstes Glied suchen",
    text: [
      "Bezeichnungen wie in der Übung: l1 = A₀A, l2 = AB (Koppel), l3 = B₀B, l4 = A₀B₀ (Gestell 4;0).",
      "Suche das kürzeste Glied l_min und das längste l_max, die beiden übrigen heißen l′ und l″.",
    ],
    rechnung: [
      `l_min = ${NAMEN[g.iMin]} = ${mm(l[g.iMin])}`,
      `l_max = ${NAMEN[g.iMax]} = ${mm(l[g.iMax])}`,
      `l′, l″ = ${KURZ[rest[0]]} = ${mm(l[rest[0]])}, ${KURZ[rest[1]]} = ${mm(l[rest[1]])}`,
    ],
    shapes: [], tools: [], focus: [],
  });

  steps.push({
    chip: "Rechnung",
    title: `Satz von GRASHOF: ${g.lauf}`,
    text: [
      "umlauffähig, wenn l_min + l_max < l′ + l″; durchschlagfähig bei „=“; totalschwingfähig bei „>“.",
      `Hier: ${g.lauf}.`,
    ],
    rechnung: [
      `${KURZ[g.iMin]} + ${KURZ[g.iMax]} ${zeichen(g.lauf)} ${KURZ[rest[0]]} + ${KURZ[rest[1]]}`,
      `${fmt(l[g.iMin])} mm + ${fmt(l[g.iMax])} mm ${zeichen(g.lauf)} ${fmt(l[rest[0]])} mm + ${fmt(l[rest[1]])} mm`,
      `${fmt(sKL)} mm ${zeichen(g.lauf)} ${fmt(sR)} mm`,
    ],
    shapes: [], tools: [], focus: [],
  });

  steps.push({
    chip: "Einordnung",
    title: `Bezeichnung: ${g.bezeichnung}`,
    text: [
      ...g.erklaerung,
      "Regel: kürzestes Glied am Gestell → Kurbelschwinge; kürzestes Glied ist das Gestell → Doppelkurbel; kürzestes Glied ist die Koppel → Doppelschwinge.",
    ],
    shapes: [], tools: [], focus: [],
  });

  // ---------- Skizze ----------
  const k = skizzenFaktor(Math.max(...l));
  const phiW = zahl(w, "phi", 60);
  const st = stellung(l, k, phiW);
  if (!st) return { ...leer, steps, error: "Für keine Kurbelstellung schneiden sich die Kreise – Längen prüfen." };
  const { A0, B0, A, B, phi } = st;
  const L = (x: number) => k * x;
  const P = {
    A0: { t: "point" as const, p: A0, label: { letter: "A", sub: "0" }, role: "given" as const },
    B0: { t: "point" as const, p: B0, label: { letter: "B", sub: "0" }, role: "given" as const },
    A: { t: "point" as const, p: A, label: { letter: "A" }, role: "given" as const },
    B: { t: "point" as const, p: B, label: { letter: "B" }, role: "result" as const },
  };
  const ms = massstabText(k);
  const umr = (x: number) => (k === 1 ? mm(x) : `${mm(L(x))} (${fmt(x)} mm im Maßstab ${ms})`);

  steps.push({
    chip: "Skizze",
    title: "Gestell A₀B₀ zeichnen",
    text: [
      `Skizze im Maßstab ${ms}. Für die Umlauffähigkeit reicht die Rechnung – die Skizze zeigt eine Stellung zur Kontrolle.`,
      `Mit dem Lineal eine waagerechte Strecke A₀B₀ = ${umr(l[3])} zeichnen.`,
    ],
    shapes: [P.A0, P.B0, { t: "seg", a: A0, b: B0, role: "given" }],
    tools: [{ t: "lineal", a: A0, b: B0 }],
    focus: [A0, B0],
  });

  const hinweisPhi = Math.abs(phi - phiW) > 0.5
    ? [`Bei φ = ${fmt(phiW, 0)}° kann das Getriebe nicht montiert werden (die Kreise schneiden sich nicht) – nimm φ = ${fmt(phi, 0)}°.`]
    : [];
  steps.push({
    chip: "Skizze",
    title: `Glied A₀A unter φ = ${fmt(phi, 0)}° antragen`,
    text: [
      ...hinweisPhi,
      `Geodreieck mit dem Nullpunkt auf A₀, Null-Linie auf A₀B₀. ${fmt(Math.abs(phi), 0)}° ${phi >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn"} markieren und eine Linie ziehen.`,
      `Zirkel auf l1 = ${umr(l[0])} öffnen, in A₀ einstechen und die Linie schneiden: das ist A.`,
    ],
    shapes: [
      { t: "angle", c: A0, from: 0, sweep: phi, r: Math.min(15, L(l[0]) * 0.5), text: `${fmt(Math.abs(phi), 0)}°`, role: "help" },
      { t: "arc", c: A0, r: L(l[0]), ...arcUm(A0, L(l[0]), A, 12), role: "help" },
      P.A, { t: "seg", a: A0, b: A, role: "link" },
    ],
    tools: [{ t: "geodreieck", origin: A0, dir: 0, mark: phi }, { t: "zirkel", center: A0, r: L(l[0]), at: angleOf(A0, A) }],
    focus: [A0, B0, A],
  });

  steps.push({
    chip: "Zweischlag",
    title: "Zirkel um A mit der Koppellänge",
    text: [
      `Zweischlag A–B–B₀: Zirkel auf l2 = ${umr(l[1])} öffnen, in A einstechen und einen Bogen dort schlagen, wo B ungefähr liegen muss.`,
    ],
    shapes: [{ t: "arc", c: A, r: L(l[1]), ...arcUm(A, L(l[1]), B), role: "help" }],
    tools: [{ t: "zirkel", center: A, r: L(l[1]), at: angleOf(A, B) }],
    focus: [A0, B0, A, B],
  });

  const zweites = circleCircle(A, L(l[1]), B0, L(l[2])).length > 1;
  steps.push({
    chip: "Zweischlag",
    title: "Zirkel um B₀ mit der Schwingenlänge – Schnitt ist B",
    text: [
      `Zirkel auf l3 = ${umr(l[2])} öffnen, in B₀ einstechen und den ersten Bogen kreuzen. Der Schnittpunkt ist B.`,
      ...(zweites ? ["Die Kreise schneiden sich zweimal: nimm den oberen Schnittpunkt (offene Bauform); der untere wäre die gekreuzte Bauform."] : []),
    ],
    shapes: [{ t: "arc", c: B0, r: L(l[2]), ...arcUm(B0, L(l[2]), B), role: "help" }, P.B],
    tools: [{ t: "zirkel", center: B0, r: L(l[2]), at: angleOf(B0, B) }],
    focus: [A0, B0, A, B],
  });

  // Umlaufkreise der umlaufenden Glieder (wie strichpunktiert in U2 Folie 11–15)
  const umlauf: Shape[] = [];
  if (g.parallel) {
    umlauf.push({ t: "arc", c: A0, r: L(l[0]), from: 0, to: 360, role: "curve" }, { t: "arc", c: B0, r: L(l[2]), from: 0, to: 360, role: "curve" });
  } else if (g.lauf !== "totalschwingfähig") {
    if (g.iMin === 0 || g.iMin === 3) umlauf.push({ t: "arc", c: A0, r: L(l[0]), from: 0, to: 360, role: "curve" });
    if (g.iMin === 2 || g.iMin === 3) umlauf.push({ t: "arc", c: B0, r: L(l[2]), from: 0, to: 360, role: "curve" });
  }
  steps.push({
    chip: "Skizze",
    title: "Glieder verbinden",
    text: [
      "Mit dem Lineal A mit B und B mit B₀ verbinden, Glieder nummerieren (1 = A₀A, 2 = AB, 3 = B₀B, 4;0 = Gestell).",
      ...(umlauf.length ? ["Strichpunktiert: Kreisbahn des umlaufenden Glieds (Kurbel)."] : []),
    ],
    shapes: [{ t: "seg", a: A, b: B, role: "link" }, { t: "seg", a: B0, b: B, role: "link" }, ...umlauf],
    tools: [{ t: "lineal", a: A, b: B }],
    focus: [A0, B0, A, B],
  });

  // Kontrolle: Ring um B0, in dem A liegen kann
  const rI = L(Math.abs(l[1] - l[2])), rA = L(l[1] + l[2]);
  const aMin = Math.abs(L(l[3]) - L(l[0])), aMax = L(l[3]) + L(l[0]);
  const ganz = aMin >= rI - 1e-9 && aMax <= rA + 1e-9;
  const kTools: Tool[] = [{ t: "zirkel", center: B0, r: rA, at: 150 }];
  if (rI > 0.5) kTools.push({ t: "zirkel", center: B0, r: rI, at: 150 });
  steps.push({
    chip: "Kontrolle",
    title: `Kontrolle mit dem Zirkel: läuft A₀A um?`,
    text: [
      `A muss von B₀ zwischen |l2 − l3| = ${mm(rI)} und l2 + l3 = ${mm(rA)} (Papiermaß) entfernt sein (Zweischlag gestreckt bzw. überdeckt).`,
      `Zeichne beide Kreise um B₀ und den Kreis um A₀ mit l1. ${ganz
        ? "Der Kreis um A₀ liegt ganz im Ring → A₀A kann voll umlaufen."
        : "Der Kreis um A₀ verlässt den Ring → A₀A kann nicht voll umlaufen, sie schwingt zwischen den Schnittpunkten (Totlagen)."}`,
    ],
    shapes: [
      { t: "arc", c: B0, r: rA, from: 0, to: 360, role: "help" },
      ...(rI > 0.5 ? [{ t: "arc" as const, c: B0, r: rI, from: 0, to: 360, role: "help" as const }] : []),
      { t: "arc", c: A0, r: L(l[0]), from: 0, to: 360, role: "curve" },
    ],
    tools: kTools,
    focus: [A0, B0, A, B, add(B0, v(rA, 0)), add(B0, v(-rA, 0)), add(B0, v(0, rA))],
  });

  return {
    steps,
    results: [
      { label: { letter: "A" }, p: A, text: `Stellung bei φ = ${fmt(phi, 0)}°` },
      { label: { letter: "B" }, p: B, text: "Schnitt der Kreise um A (l2) und B₀ (l3)" },
    ],
    lengths: [
      { name: "A₀A (Papier)", mm: L(l[0]) },
      { name: "AB (Papier)", mm: L(l[1]) },
      { name: "B₀B (Papier)", mm: L(l[2]) },
      { name: "A₀B₀ (Papier)", mm: L(l[3]) },
    ],
    werte: [
      { name: "Laufeigenschaft", wert: g.lauf },
      { name: "Bezeichnung", wert: g.bezeichnung },
      { name: "l_min + l_max", wert: `${fmt(sKL)} mm` },
      { name: "l′ + l″", wert: `${fmt(sR)} mm` },
      { name: "Skizzenmaßstab", wert: ms },
    ],
  };
}

const bsp = (id: string, titel: string, text: string, l1: number, l2: number, l3: number, l4: number) =>
  ({ id, titel, text, werte: { l1, l2, l3, l4, phi: 60 } });

export const grashofTyp: Aufgabentyp = {
  id: "grashof",
  titel: "Umlauffähigkeit Viergelenk (GRASHOF)",
  text: "Viergelenk mit 4 Drehgelenken einordnen und eine Stellung skizzieren – A 2.1 (Übung 2).",
  felder: () => [
    { key: "l1", kind: "zahl", label: "l1 = A₀A", einheit: "mm" },
    { key: "l2", kind: "zahl", label: "l2 = AB (Koppel)", einheit: "mm" },
    { key: "l3", kind: "zahl", label: "l3 = B₀B", einheit: "mm" },
    { key: "l4", kind: "zahl", label: "l4 = A₀B₀ (Gestell)", einheit: "mm" },
    { key: "phi", kind: "zahl", label: "Winkel φ für die Skizze", einheit: "°", standard: 60, hint: "nur für die Skizze" },
  ],
  loese: loeseGrashof,
  beispiele: [
    bsp("ks", "A 2.1: Kurbelschwinge", "U2 Folie 11. Musterlösung: 12 + 38 < 30 + 25 → umlauffähig, Kurbelschwinge.", 12, 38, 30, 25),
    bsp("dk", "A 2.1: Doppelkurbel", "U2 Folie 14. Musterlösung: 10 + 25 = 15 + 20 → durchschlagfähig, Doppelkurbel.", 15, 20, 25, 10),
    bsp("dis", "A 2.1: Doppelinnenschwinge", "U2 Folie 12. Musterlösung: 21 + 31 > 25 + 25 → totalschwingfähig, Doppelinnenschwinge.", 21, 25, 25, 31),
    bsp("das", "A 2.1: Doppelaußenschwinge", "U2 Folie 15. Musterlösung: 30 + 15 > 19 + 21 → totalschwingfähig, Doppelaußenschwinge.", 19, 30, 15, 21),
    bsp("ds", "A 2.1: kürzestes Glied ist die Koppel", "Aufgabenblatt A 2.1, Zeile 3 (in den Folien nicht gelöst): 10 + 30 < 30 + 25 → umlauffähig, kürzestes Glied = Koppel.", 30, 10, 30, 25),
  ],
};
