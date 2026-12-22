/**
 * Rollenmittelpunktsbahn kB und Arbeitskurve beim versetzten Rollenstößel (A 7.10 b, 12. Übung Folie 32–35).
 * Kinematische Umkehrung: Die Kurvenscheibe steht still, Stößelführung dreht sich um A0 entgegen ω.
 * Lage des Rollenmittelpunkts: B^φ = Fußpunkt (Abstand e von A0) + (sG + s(φ)) entlang der gedrehten Stößelachse.
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { zahl, wahl, punkt } from "../types";
import { type Vec, add, sub, scale, norm, perp, dist, cross, angleOf, rotate } from "../../geometry/vec";
import { FUNKTION_OPTIONEN, type FunktionId } from "./funktionen";
import { bewegung, periode, phiAbar, tabelle, yVon, zeileText } from "./bewegung";
import { f, g, mm } from "./hilfen";

const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

export type Scheibe = { kB: Vec[]; arbeit: Vec[]; rKrMin: number };

export const kurvenscheibe: Aufgabentyp = {
  id: "kurvenscheibe",
  titel: "Rollenmittelpunktsbahn kB und Arbeitskurve (Rollenstößel)",
  text: "Wertetabelle s(φ) in Schritten Δz, Punkte der Rollenmittelpunktsbahn kB durch kinematische Umkehrung, Arbeitskurve als Hüllkurve der Rollenkreise beim versetzten Rollenstößel (A 7.10).",
  felder: (): Feld[] => [
    { key: "A0", kind: "punkt", label: "A0 (Kurvenscheibendrehpunkt)", hint: "Mitte des freien Platzes auf dem Blatt" },
    { key: "sH", kind: "zahl", label: "Hub sH", einheit: "mm", standard: 40 },
    { key: "pP", kind: "zahl", label: "Hubanstieg φP1", einheit: "°", standard: 90 },
    { key: "pR2", kind: "zahl", label: "Rast oben φR2", einheit: "°", standard: 120 },
    { key: "pN", kind: "zahl", label: "Hubabstieg φN3", einheit: "°", standard: 60 },
    { key: "pR4", kind: "zahl", label: "Rast unten φR4", einheit: "°", standard: 90 },
    { key: "fan", kind: "wahl", label: "Übergangsfunktion Hubanstieg", standard: "p345", optionen: FUNKTION_OPTIONEN },
    { key: "fab", kind: "wahl", label: "Übergangsfunktion Hubabstieg", standard: "p23", optionen: FUNKTION_OPTIONEN },
    { key: "rG", kind: "zahl", label: "Grundkreisradius rG", einheit: "mm", standard: 61.5 },
    { key: "e", kind: "zahl", label: "Versetzung e", einheit: "mm", hint: "negativ: Stößelachse links von A0 (wie A 7.10)", standard: -5.5 },
    { key: "rR", kind: "zahl", label: "Rollenradius rR", einheit: "mm", standard: 20 },
    { key: "dz", kind: "zahl", label: "Schrittweite Δz", standard: 0.2 },
    { key: "sinnOm", kind: "wahl", label: "Drehsinn der Kurvenscheibe", standard: "guz", optionen: [{ wert: "guz", text: "gegen den Uhrzeigersinn (Umkehrung: Stößel dreht im Uhrzeigersinn)" }, { wert: "uz", text: "im Uhrzeigersinn" }] },
    { key: "k", kind: "zahl", label: "Maßstab 1 : k", standard: 1 },
  ],
  loese: (w) => loeseKurvenscheibe(w),
  beispiele: [
    {
      id: "a710",
      titel: "A 7.10 – versetzter Rollenstößel",
      text: "Übung 12, A 7.10: sH = 40 mm, φP1 = 90°, φR2 = 120°, φN3 = 60°, φR4 = 90°, Anstieg 3-4-5-, Abstieg 2-3-Polynom, rG = 61,5 mm, e = −5,5 mm, rR = 20 mm, Δz = 0,2. Drehsinn nicht angegeben; die Musterlösung trägt φ in der Umkehrung im Uhrzeigersinn ab (φW = 45° nach rechts oben, Folie 33). Musterlösung: Tabelle Folie 30 (z. B. s(18°) = 2,32 mm, s(222°) = 35,84 mm), kB und Arbeitskurve Folie 34/35 (nur als Zeichnung).",
      werte: { A0: { x: 105, y: 140 }, sH: 40, pP: 90, pR2: 120, pN: 60, pR4: 90, fan: "p345", fab: "p23", rG: 61.5, e: -5.5, rR: 20, dz: 0.2, sinnOm: "guz", k: 1 },
    },
  ],
};

/** Rollenmittelpunkt in der Umkehrung (Papier-mm). */
export function bPunkt(A0: Vec, e: number, sG: number, s: number, phi: number, sOm: number, k: number): Vec {
  const lokal = { x: e / k, y: (sG + s) / k };
  return add(A0, rotate(lokal, { x: 0, y: 0 }, -sOm * phi));
}

/** Arbeitskurve als innere Parallelkurve zu kB im Abstand rR (Papier-mm). */
export function arbeitskurve(kB: Vec[], rR: number): Scheibe {
  const n = kB.length;
  let area = 0;
  for (let i = 0; i < n; i++) area += cross(kB[i], kB[(i + 1) % n]);
  const ccw = area > 0;
  const arbeit: Vec[] = [];
  let rKrMin = Infinity;
  for (let i = 0; i < n; i++) {
    const a = kB[(i - 1 + n) % n], b = kB[i], c = kB[(i + 1) % n];
    const t = norm(sub(c, a));
    const nIn = ccw ? perp(t) : scale(perp(t), -1);
    arbeit.push(add(b, scale(nIn, rR)));
    // Krümmungsradius aus drei Punkten (nur konvexe Stellen)
    const ab = dist(a, b), bc = dist(b, c), ca = dist(c, a);
    const cr = cross(sub(b, a), sub(c, b));
    if (Math.abs(cr) > 1e-12 && (cr > 0) === ccw) rKrMin = Math.min(rKrMin, (ab * bc * ca) / (2 * Math.abs(cr)));
  }
  return { kB, arbeit, rKrMin };
}

export function loeseKurvenscheibe(w: Werte): Solution {
  const A0 = punkt(w, "A0");
  if (!A0) return leer("Bitte A0 eingeben.");
  const sH = zahl(w, "sH", 40), pP = zahl(w, "pP", 90), pR2 = zahl(w, "pR2", 120), pN = zahl(w, "pN", 60), pR4 = zahl(w, "pR4", 90);
  const fan = wahl(w, "fan", "p345") as FunktionId, fab = wahl(w, "fab", "p23") as FunktionId;
  const rG = zahl(w, "rG", 61.5), e = zahl(w, "e", -5.5), rR = zahl(w, "rR", 20), dz = zahl(w, "dz", 0.2), k = zahl(w, "k", 1);
  const sOm = wahl(w, "sinnOm", "guz") === "guz" ? 1 : -1;
  if (!(sH > 0 && pP > 0 && pN > 0 && rG > 0 && rR >= 0 && k > 0)) return leer("sH, φP1, φN3, rG und k müssen größer als 0 sein.");
  if (pR2 < 0 || pR4 < 0) return leer("Die Rasten dürfen nicht negativ sein.");
  if (Math.abs(e) >= rG) return leer("|e| muss kleiner als rG sein.");
  if (!(dz > 0 && dz <= 0.5)) return leer("Δz muss zwischen 0 und 0,5 liegen.");
  const b = bewegung(sH, pP, pR2, pN, pR4, fan, fab);
  const T = periode(b);
  if (Math.abs(T - 360) > 1e-6) return leer(`Die Bereiche ergeben ${g(T)} statt 360°.`);
  const sG = Math.sqrt(rG * rG - e * e);
  const rOben = Math.hypot(e, sG + sH);
  const RH = Math.ceil((rOben / k + 12) / 5) * 5;
  const sinnU = sOm > 0 ? "im Uhrzeigersinn" : "gegen den Uhrzeigersinn";
  const B = (s: number, phi: number) => bPunkt(A0, e, sG, s, phi, sOm, k);
  const E = (phi: number) => add(A0, rotate({ x: 0, y: RH }, { x: 0, y: 0 }, -sOm * phi));
  const F = (phi: number) => add(A0, rotate({ x: e / k, y: 0 }, { x: 0, y: 0 }, -sOm * phi));
  const ks = (x: number) => (k === 1 ? mm(x, 2) : `${mm(x, 2)} (gezeichnet ${mm(x / k, 1)})`);
  const steps: Step[] = [];

  // 1. Tabelle
  const tAn = tabelle(b, dz, false), tAb = tabelle(b, dz, true);
  steps.push({
    chip: "Tabelle",
    title: "Übertragungsfunktion s(φ) in Schritten Δz",
    text: [
      `Hubanstieg: s = sH·f(z) mit z = φ/φP1 und f(z) = ${b.an.formel.replace("f(z) = ", "")}.`,
      `Hubabstieg: s = sH·(1 − f(z̄)) mit z̄ = (φ − ${g(phiAbar(b))})/φN3 und f(z̄) = ${b.ab.formel.replace("f(z) = ", "")}. Achtung: Für den Abstieg 1 − f nehmen!`,
    ],
    rechnung: [...tAn.map((r) => zeileText(r, "mm", false, false)), ...tAb.map((r) => zeileText(r, "mm", false, true))],
    shapes: [],
    tools: [],
    focus: [],
  });

  // 2. A0, Grundkreis, Versetzungskreis, Hilfskreis
  const B0 = B(0, 0), E0 = E(0), F0 = F(0);
  steps.push({
    chip: "Konstruktion",
    title: "A0, Grundkreis, Hilfskreis und Stößelachse",
    text: [
      `Grundkreis: Zirkel auf rG = ${mm(rG / k)} öffnen, in A0 einstechen, Kreis schlagen.`,
      `Hilfskreis: Zirkel auf ${mm(RH)} öffnen (beliebig, größer als die Bahn), Kreis um A0. Oben auf der Senkrechten durch A0 liegt E⁰.`,
      `Stößelachse: Parallele zu A0E⁰ im Abstand |e| = ${mm(Math.abs(e) / k)} ${e < 0 ? "links" : "rechts"} von A0 (Geodreieck-Parallelenlinien). Wo sie den Grundkreis schneidet, liegt B⁰.`,
    ],
    rechnung: [`sG = √(rG² − e²) = √(${f(rG, 1)}² − ${f(e, 1)}²) mm = ${f(sG, 2)} mm`],
    shapes: [
      { t: "point", p: A0, label: { letter: "A", sub: "0" }, role: "given" },
      { t: "arc", c: A0, r: rG / k, from: 0, to: 360, role: "help" },
      { t: "arc", c: A0, r: RH, from: 0, to: 360, role: "help" },
      { t: "seg", a: A0, b: E0, role: "help", dashed: true },
      { t: "point", p: E0, label: { letter: "E", sup: "0" }, role: "help" },
      { t: "seg", a: add(F0, { x: 0, y: -8 }), b: add(B0, { x: 0, y: 8 }), role: "link" },
      { t: "point", p: B0, label: { letter: "B", sup: "0" }, role: "result" },
    ],
    tools: [{ t: "zirkel", center: A0, r: rG / k, at: 135 }],
    focus: [A0, E0, add(A0, { x: -RH, y: -RH }), add(A0, { x: RH, y: 0 })],
  });

  // 3. Punkte von kB
  const pts = [...tAn, ...tAb].filter((r) => r.phi > 1e-9 && r.phi < 360 - 1e-9);
  const kbPunkte: { phi: number; p: Vec }[] = [{ phi: 0, p: B0 }];
  for (const r of pts) {
    const p = B(r.y, r.phi), Ep = E(r.phi), Fp = F(r.phi);
    const rho = -sOm * r.phi;
    const mark = ((rho % 360) + 540) % 360 - 180;
    const lab = f(r.phi, 0);
    kbPunkte.push({ phi: r.phi, p });
    const markText = Math.abs(mark + sOm * r.phi) < 1e-6 ? `${g(r.phi)} ${sinnU}` : `${g(Math.abs(mark))} ${mark > 0 ? "gegen den" : "im"} Uhrzeigersinn (= ${g(r.phi)} ${sinnU})`;
    steps.push({
      chip: "kB",
      title: `φ = ${g(r.phi)}: Punkt B^${lab}`,
      text: [
        `Geodreieck mit dem Nullpunkt in A0 und der Mittellinie auf A0E⁰ legen, ${markText} ablesen → Strahl bis zum Hilfskreis: E^${lab}.`,
        `Parallele zu A0E^${lab} im Abstand |e| = ${mm(Math.abs(e) / k)} auf der Seite der Stößelachse zeichnen.`,
        `Auf ihr vom Fußpunkt aus sG + s = ${f(sG, 2)} + ${f(r.y, 2)} = ${f(sG + r.y, 2)} mm${k !== 1 ? ` (gezeichnet ${mm((sG + r.y) / k)})` : ""} abtragen → B^${lab}.`,
      ],
      rechnung: [`s(${g(r.phi)}) = ${f(r.y, 2)} mm`, `Kontrolle mit dem Zirkel: A0B^${lab} = √(e² + (sG + s)²) = ${ks(Math.hypot(e, sG + r.y))}`],
      shapes: [
        { t: "seg", a: A0, b: Ep, role: "help", dashed: true },
        { t: "point", p: Ep, label: { letter: "E", sup: lab }, role: "help" },
        { t: "seg", a: Fp, b: p, role: "help" },
        { t: "point", p, label: { letter: "B", sup: lab }, role: "result" },
      ],
      tools: [
        { t: "geodreieck", origin: A0, dir: 90, mark },
        { t: "zirkel", center: A0, r: dist(A0, p), at: angleOf(A0, p) },
      ],
      focus: [A0, Ep, p],
    });
  }

  // 4. Rasten
  const thTop = angleOf({ x: 0, y: 0 }, { x: e, y: sG + sH });
  const thBot = angleOf({ x: 0, y: 0 }, { x: e, y: sG });
  const bogen = (th0: number, p1: number, p2: number) => {
    const a = th0 - sOm * p1, c = th0 - sOm * p2;
    return { from: Math.min(a, c), to: Math.max(a, c) };
  };
  steps.push({
    chip: "kB",
    title: "Rasten: Kreisbögen um A0",
    text: [
      `Obere Rast (φ = ${g(pP)} … ${g(phiAbar(b))}): Zirkel auf A0B^${f(pP, 0)} = ${ks(rOben)} öffnen, Bogen von B^${f(pP, 0)} bis B^${f(phiAbar(b), 0)}.`,
      `Untere Rast (φ = ${g(phiAbar(b) + pN)} … 360°): Bogen auf dem Grundkreis von B^${f(phiAbar(b) + pN, 0)} bis B⁰.`,
    ],
    shapes: [
      { t: "arc", c: A0, r: rOben / k, ...bogen(thTop, pP, phiAbar(b)), role: "curve" },
      { t: "arc", c: A0, r: rG / k, ...bogen(thBot, phiAbar(b) + pN, 360), role: "curve" },
    ],
    tools: [{ t: "zirkel", center: A0, r: rOben / k, at: thTop - sOm * (pP + pR2 / 2) }],
    focus: [A0, ...kbPunkte.map((q) => q.p)],
  });

  // 5. kB
  const kB: Vec[] = [];
  for (let i = 0; i < 720; i++) { const phi = i / 2; kB.push(B(yVon(b, phi), phi)); }
  steps.push({
    chip: "kB",
    title: "Rollenmittelpunktsbahn kB zeichnen",
    text: [`Alle Punkte B^φ mit dem Kurvenlineal zu einer glatten, geschlossenen Kurve verbinden: das ist die Rollenmittelpunktsbahn (Führungskurve) kB.`],
    shapes: [{ t: "poly", pts: kB, role: "curve", closed: true, dashed: true }],
    tools: [],
    focus: kB,
  });

  // 6. Rollenkreise + Arbeitskurve
  const sch = arbeitskurve(kB, rR / k);
  const kreise: Shape[] = kbPunkte.map((q) => ({ t: "arc", c: q.p, r: rR / k, from: 0, to: 360, role: "help" }));
  steps.push({
    chip: "Arbeitskurve",
    title: "Rollenkreise schlagen",
    text: [`Zirkel auf rR = ${mm(rR / k)} öffnen und um jeden Punkt von kB einen Kreis schlagen (an steilen Stellen ruhig zusätzliche Punkte nehmen).`],
    shapes: kreise,
    tools: [{ t: "zirkel", center: kbPunkte[1].p, r: rR / k, at: angleOf(kbPunkte[1].p, A0) }],
    focus: [...kB, A0],
  });
  const unterschnitt = sch.rKrMin * k < rR;
  steps.push({
    chip: "Arbeitskurve",
    title: "Arbeitskurve als innere Hüllkurve",
    text: [
      `Kraftschlüssig: Die Rolle liegt außen auf der Kurvenscheibe. Die Arbeitskurve ist die innere Hüllkurve aller Rollenkreise. Glatt mit dem Kurvenlineal einzeichnen.`,
      unterschnitt
        ? `Achtung: kB ist an einer Stelle enger gekrümmt (ρ ≈ ${mm(sch.rKrMin * k)}) als der Rollenradius. Dort entsteht eine Spitze (Unterschnitt), die Bewegung wird nicht genau erzeugt.`
        : `Der kleinste Krümmungsradius von kB (konvexe Stellen) ist ${mm(sch.rKrMin * k)} > rR: keine Spitze, kein Unterschnitt.`,
    ],
    shapes: [{ t: "poly", pts: sch.arbeit, role: "result", closed: true }],
    tools: [],
    focus: [...sch.arbeit, ...kB],
  });

  return {
    steps,
    results: [{ label: { letter: "A", sub: "0" }, p: A0, text: "Kurvenscheibendrehpunkt" }, ...kbPunkte.map((q) => ({ label: { letter: "B", sup: f(q.phi, 0) }, p: q.p, text: `Rollenmittelpunkt bei φ = ${g(q.phi)}` }))],
    lengths: [{ name: "sG", mm: sG }, { name: "Radius obere Rast A0B", mm: rOben }],
    werte: [
      { name: "sG", wert: `${f(sG, 2)} mm` },
      { name: "rmax (obere Rast)", wert: `${f(rOben, 2)} mm` },
      { name: "kleinster Krümmungsradius kB", wert: `${f(sch.rKrMin * k, 1)} mm` },
    ],
  };
}
