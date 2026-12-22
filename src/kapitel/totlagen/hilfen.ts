/** Kleine Bausteine für die Schritte im Kapitel Totlagen (Texte, Maßstab, Werkzeuge). */
import { type Vec, add, sub, scale, dist, angleOf, mid, norm, fmt, wrap180 } from "../../geometry/vec";
import { bisector, circleCircle, type Line } from "../../geometry/primitives";
import { bisectorRadius, pretty } from "../../geometry/recipe";
import type { Label, Shape, Step } from "../types";
import { type Feld, type Werte, zahl, wahl } from "../types";

export const L = (letter: string, sub?: string): Label => ({ letter, sub });
export const P = pretty;
export const grad = (x: number, d = 1) => `${fmt(Math.abs(x), d)}°`;
export const sinn = (a: number) => (a >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn");

// ---------- Maßstab ----------

export type Mass = { m: number; einheit: "mm" | "cm" };
export const massFelder = (stdM = 1, stdE: "mm" | "cm" = "mm"): Feld[] => [
  { key: "massstab", kind: "zahl", label: "Maßstab 1 :", hint: "z. B. 10 für M 1:10, 1 wenn natürliche Größe", standard: stdM },
  { key: "einheit", kind: "wahl", label: "Einheit der Längen in der Aufgabe", optionen: [{ wert: "mm", text: "mm" }, { wert: "cm", text: "cm" }], standard: stdE },
];
export const massAus = (w: Werte): Mass => ({ m: zahl(w, "massstab", 1) || 1, einheit: wahl(w, "einheit", "mm") === "cm" ? "cm" : "mm" });
/** echte Länge (in der Einheit der Aufgabe) → Papier-mm */
export const aufPapier = (M: Mass, x: number) => (x * (M.einheit === "cm" ? 10 : 1)) / M.m;
/** Papier-mm → echte Länge */
export const echt = (M: Mass, mm: number) => (mm * M.m) / (M.einheit === "cm" ? 10 : 1);
export const istNatur = (M: Mass) => M.m === 1 && M.einheit === "mm";
export const echtTxt = (M: Mass, mm: number, d = 1) => `${fmt(echt(M, mm), d)} ${M.einheit}`;
/** „45,0 mm“ bzw. „45,0 mm auf dem Blatt (≙ 45,0 cm)“ */
export const laenge = (M: Mass, mm: number) => (istNatur(M) ? `${fmt(mm)} mm` : `${fmt(mm)} mm auf dem Blatt (≙ ${echtTxt(M, mm)})`);

// ---------- Werkzeug-Schritte ----------

export function bogen(c: Vec, r: number, ziel: Vec, span = 20): Shape {
  const a = angleOf(c, ziel);
  return { t: "arc", c, r, from: a - span, to: a + span, role: "help" };
}
export const kreis = (c: Vec, r: number, role: Shape["role"] = "help"): Shape => ({ t: "arc", c, r, from: 0, to: 360, role });

/** Mittelsenkrechte der Strecke uv in zwei Schritten (Bögen, dann Gerade). */
export function mittelsenkrechte(u: Vec, uL: Label, v: Vec, vL: Label, chip = "Konstruktion"): { steps: Step[]; line: Line; m: Vec } {
  const d = dist(u, v);
  const r = bisectorRadius(d);
  const [s1, s2] = circleCircle(u, r, v, r);
  const U = P(uL), V = P(vL);
  return {
    line: bisector(u, v),
    m: mid(u, v),
    steps: [
      {
        chip,
        title: `Mittelsenkrechte ${U}${V}: Bögen schlagen`,
        text: [
          `Zirkel auf ${fmt(r)} mm öffnen (mehr als die halbe Strecke ${U}${V} = ${fmt(d / 2)} mm).`,
          `In ${U} einstechen und oben und unten je einen Bogen schlagen. Dann mit gleicher Öffnung in ${V} einstechen und die Bögen kreuzen.`,
        ],
        shapes: [
          { t: "seg", a: u, b: v, role: "help", dashed: true },
          bogen(u, r, s1, 14), bogen(u, r, s2, 14), bogen(v, r, s1, 14), bogen(v, r, s2, 14),
        ],
        tools: [{ t: "zirkel", center: u, r, at: angleOf(u, s1) }, { t: "zirkel", center: v, r, at: angleOf(v, s2) }],
        focus: [u, v, s1, s2],
      },
      {
        chip,
        title: `Mittelsenkrechte ${U}${V} zeichnen`,
        text: [
          `Geodreieck an die beiden Kreuzungspunkte anlegen und eine lange Gerade ziehen.`,
          `Sie halbiert ${U}${V} rechtwinklig (Mitte bei ${fmt(d / 2)} mm).`,
        ],
        shapes: [{ t: "line", l: bisector(u, v), role: "bisector" }],
        tools: [{ t: "lineal", a: s1, b: s2 }],
        focus: [u, v, s1, s2],
      },
    ],
  };
}

/**
 * Gerade durch o, die mit der Bezugsrichtung ref (Grad) den Winkel sweep (vorzeichenbehaftet, math. positiv) bildet.
 * Liefert Schritt mit Geodreieck.
 */
export function winkelSchritt(o: Vec, oL: Label, ref: number, refText: string, sweep: number, winkelName: string, title: string, extra: string[] = [], chip = "Konstruktion"): Step {
  const r = 16;
  const dir = ref + sweep;
  const line: Line = { p: o, d: { x: Math.cos((dir * Math.PI) / 180), y: Math.sin((dir * Math.PI) / 180) } };
  return {
    chip,
    title,
    text: [
      `Geodreieck mit dem Nullpunkt auf ${P(oL)} legen, die Null-Linie liegt auf ${refText}.`,
      `${winkelName} = ${grad(sweep)} ${sinn(sweep)} abtragen, markieren und eine lange Gerade durch ${P(oL)} und die Markierung ziehen.`,
      ...extra,
    ],
    shapes: [
      { t: "angle", c: o, from: ref, sweep, r, text: `${winkelName} = ${grad(sweep)}`, role: "help" },
      { t: "line", l: line, role: "help" },
    ],
    tools: [{ t: "geodreieck", origin: o, dir: ref, mark: wrap180(sweep) }],
    focus: [o, add(o, scale(line.d, 40)), add(o, scale(line.d, -20))],
  };
}

export const richtung = (a: Vec, b: Vec) => norm(sub(b, a));
export { fmt };
