/**
 * Getriebefreiheitsgrad (Laufgrad) nach der Formel der 1. Übung (U01, Folie 39–42):
 *   F = 3·(n−1) − 3·g + Σf_i + p + Σs_j − Σf_id      (ebene und sphärische Getriebe)
 *   F = 6·(n−1) − 6·g + Σf_i + p + Σs_j − Σf_id      (räumliche Getriebe, V01 Folie 42)
 */
import type { Aufgabentyp, Werte, Solution, Step } from "../types";
import { zahl, wahl } from "../types";

export type FgEingabe = {
  raeumlich: boolean;
  n: number;
  /** einfache Gelenke mit f = 1 (Dreh-, Schub-, Wälzgelenk), je zwei Glieder */
  g1: number;
  /** Doppelgelenke: Gelenkpunkte, an denen 3 Glieder hängen (zählen als 2 Gelenke mit f = 1) */
  gd: number;
  /** Gelenke mit f = 2 (Roll-Gleit-/Kurvengelenk, Kardan, Drehschub) */
  g2: number;
  /** Gelenke mit f = 3 (Kugelgelenk, nur räumlich) */
  g3: number;
  p: number;
  s: number;
  fid: number;
};

export type FgErgebnis = { g: number; sumF: number; b: number; F: number };

export function freiheitsgrad(e: FgEingabe): FgErgebnis {
  const b = e.raeumlich ? 6 : 3;
  const g = e.g1 + 2 * e.gd + e.g2 + e.g3;
  const sumF = e.g1 + 2 * e.gd + 2 * e.g2 + 3 * e.g3;
  const F = b * (e.n - 1) - b * g + sumF + e.p + e.s - e.fid;
  return { g, sumF, b, F };
}

const ganz = (x: number) => Number.isInteger(x) && x >= 0;

function eingabe(w: Werte): FgEingabe {
  const raeumlich = wahl(w, "bauform", "eben") === "raeumlich";
  return {
    raeumlich,
    n: zahl(w, "n", 0),
    g1: zahl(w, "g1", 0),
    gd: zahl(w, "gd", 0),
    g2: zahl(w, "g2", 0),
    g3: raeumlich ? zahl(w, "g3", 0) : 0,
    p: zahl(w, "p", 0),
    s: zahl(w, "s", 0),
    fid: zahl(w, "fid", 0),
  };
}

const rechenStep = (title: string, chip: string, text: string[], rechnung: string[]): Step => ({
  chip, title, text, rechnung, shapes: [], tools: [], focus: [],
});

export function loeseFreiheitsgrad(w: Werte): Solution {
  const e = eingabe(w);
  const leer: Solution = { steps: [], results: [], lengths: [] };
  for (const [k, x] of Object.entries(e)) {
    if (typeof x === "number" && !ganz(x)) return { ...leer, error: `„${k}“ muss eine ganze Zahl ≥ 0 sein.` };
  }
  if (e.n < 2) return { ...leer, error: "Ein Getriebe hat mindestens 2 Glieder (mit Gestell), meist 4 oder mehr." };
  const r = freiheitsgrad(e);
  const b = r.b;

  const steps: Step[] = [];
  steps.push(rechenStep("Glieder zählen", "Zählen", [
    "Nummeriere im kinematischen Schema jedes Glied – das Gestell zählt mit (Bezeichnung „n;0“).",
    "Ein Dreieck oder eine Platte mit drei Gelenken (ternäres Glied) ist EIN Glied, auch wenn es aus mehreren Strichen gezeichnet ist.",
    "Rollen, Räder, Schieber und Kolben sind eigene Glieder.",
  ], [`n = ${e.n}`]));

  const gTeile: string[] = [];
  if (e.g1) gTeile.push(`${e.g1}`);
  if (e.gd) gTeile.push(`2·${e.gd}`);
  if (e.g2) gTeile.push(`${e.g2}`);
  if (e.g3) gTeile.push(`${e.g3}`);
  steps.push(rechenStep("Gelenke zählen", "Zählen", [
    "Markiere jeden Gelenkpunkt und zähle, wie viele Glieder dort zusammenkommen.",
    "Falle Doppelgelenk: Hängen k Glieder an einem Punkt, sind das k − 1 Gelenke. Drei Glieder an einem Punkt = 2 Gelenke (Klausurhinweis: „Doppelte Gelenke beachten“).",
    "Wälzgelenke (Zahnradpaar im Eingriff) zählen als Gelenk mit f = 1 – zusätzlich kommt unten p dazu.",
    "Gestellgelenke (A₀, B₀ …) nicht vergessen.",
  ], [
    `einfache Gelenke mit f = 1: ${e.g1}`,
    `Doppelgelenke (3 Glieder an einem Punkt): ${e.gd} → ${2 * e.gd} Gelenke`,
    ...(e.g2 ? [`Gelenke mit f = 2: ${e.g2}`] : []),
    ...(e.g3 ? [`Gelenke mit f = 3: ${e.g3}`] : []),
    `g = ${gTeile.join(" + ") || "0"} = ${r.g}`,
  ]));

  const fTeile: string[] = [];
  if (e.g1 + 2 * e.gd) fTeile.push(`${e.g1 + 2 * e.gd}·1`);
  if (e.g2) fTeile.push(`${e.g2}·2`);
  if (e.g3) fTeile.push(`${e.g3}·3`);
  steps.push(rechenStep("Gelenkfreiheiten addieren", "Zählen", [
    "Drehgelenk, Schubgelenk, Wälzgelenk: f = 1. Roll-Gleit-Gelenk (Kurvengelenk): f = 2.",
    ...(e.raeumlich ? ["Räumlich: Kardangelenk und Drehschubgelenk f = 2, Kugelgelenk f = 3."] : []),
  ], [`Σfᵢ = ${fTeile.join(" + ") || "0"} = ${r.sumF}`]));

  steps.push(rechenStep("Sonderfälle prüfen", "Prüfen", [
    "p = Anzahl Räderpaare im Eingriff (passive Bindung, wird addiert).",
    "Σs = weitere passive Bindungen (besondere Abmessungen, z. B. parallele Glieder), werden addiert.",
    "Σf_id = identische Freiheitsgrade, z. B. eine Rolle, die sich drehen kann, ohne dass sich sonst etwas bewegt – wird abgezogen.",
  ], [`p = ${e.p}`, `Σs = ${e.s}`, `Σf_id = ${e.fid}`]));

  const formel = `F = ${b}·(n − 1) − ${b}·g + Σfᵢ` + (e.p ? " + p" : "") + (e.s ? " + Σs" : "") + (e.fid ? " − Σf_id" : "");
  const zahlen = `F = ${b}·(${e.n} − 1) − ${b}·${r.g} + ${r.sumF}` + (e.p ? ` + ${e.p}` : "") + (e.s ? ` + ${e.s}` : "") + (e.fid ? ` − ${e.fid}` : "");
  const zwischen = `F = ${b * (e.n - 1)} − ${b * r.g} + ${r.sumF}` + (e.p ? ` + ${e.p}` : "") + (e.s ? ` + ${e.s}` : "") + (e.fid ? ` − ${e.fid}` : "") + ` = ${r.F}`;
  let deutung: string;
  if (r.F === 1) deutung = "F = 1: zwangläufig – ein Antrieb legt die Bewegung aller Glieder fest.";
  else if (r.F > 1) deutung = `F = ${r.F}: Es werden ${r.F} unabhängige Antriebe gebraucht (oder es fehlt eine Bindung / ein identischer FG).`;
  else if (r.F === 0) deutung = "F = 0: starres Gebilde (Fachwerk) – nichts bewegt sich. Zählung noch einmal prüfen (Doppelgelenke doppelt gezählt?).";
  else deutung = `F = ${r.F}: statisch überbestimmt. Meist ist das ein Zählfehler – Glieder und Gelenke noch einmal prüfen, ggf. passive Bindungen.`;
  steps.push(rechenStep("Freiheitsgrad ausrechnen", "Rechnung", [
    "Schreibe in der Klausur die Formel hin und gib n und g ausdrücklich an.",
    deutung,
  ], [formel, zahlen, zwischen]));

  return {
    steps,
    results: [],
    lengths: [],
    werte: [
      { name: "n", wert: `${e.n}` },
      { name: "g", wert: `${r.g}` },
      { name: "Σfᵢ", wert: `${r.sumF}` },
      { name: "F", wert: `${r.F}` },
    ],
  };
}

export const freiheitsgradTyp: Aufgabentyp = {
  id: "freiheitsgrad",
  titel: "Getriebefreiheitsgrad (Laufgrad)",
  text: "Laufgrad F aus Gliedern und Gelenken – A 1.3 (Übung 1), Klausur F16 A 1 d, Übungsklausuren 1, 2, 3, 5, 7, 8 (Aufgabe 1).",
  felder: (w) => [
    { key: "bauform", kind: "wahl", label: "Bauform", standard: "eben", optionen: [
      { wert: "eben", text: "eben / sphärisch (3)" },
      { wert: "raeumlich", text: "räumlich (6)" },
    ] },
    { key: "n", kind: "zahl", label: "Glieder n (mit Gestell)", hint: "Ternäres Glied (Dreieck) = 1 Glied" },
    { key: "g1", kind: "zahl", label: "Einfache Gelenke, f = 1", hint: "Dreh-, Schub-, Wälzgelenke mit genau 2 Gliedern" },
    { key: "gd", kind: "zahl", label: "Doppelgelenke (3 Glieder an einem Punkt)", hint: "Zählen je als 2 Gelenke. 4 Glieder an einem Punkt = 1 Doppelgelenk + 1 einfaches Gelenk", standard: 0 },
    { key: "g2", kind: "zahl", label: "Gelenke mit f = 2", hint: "Roll-Gleit-/Kurvengelenk" + (wahl(w, "bauform", "eben") === "raeumlich" ? ", Kardan, Drehschub" : ""), standard: 0 },
    ...(wahl(w, "bauform", "eben") === "raeumlich"
      ? [{ key: "g3", kind: "zahl" as const, label: "Gelenke mit f = 3 (Kugelgelenk)", standard: 0 }]
      : []),
    { key: "p", kind: "zahl", label: "Räderpaare im Eingriff p", standard: 0 },
    { key: "s", kind: "zahl", label: "weitere passive Bindungen Σs", standard: 0 },
    { key: "fid", kind: "zahl", label: "identische Freiheitsgrade Σf_id", standard: 0 },
  ],
  loese: loeseFreiheitsgrad,
  beispiele: [
    {
      id: "strandbeest",
      titel: "Klausur F16, Aufgabe 1 d: Strandbeest",
      text: "Probeklausur KL_EMAT_F16 / Klausurhinweise Folie 7. 7 einfache Gelenke (A₀, B, C, D, G, H, I) und 6 Doppelgelenke (A, F, B₀, E, H₀, J). Zweite Falle: Die Kurbel A–A₀–F ist EIN (ternäres) Glied. Musterlösung: n = 14, g = 19, F = 1.",
      werte: { bauform: "eben", n: 14, g1: 7, gd: 6, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "uk1-1d",
      titel: "Übungsklausur 1, Aufgabe 1 d",
      text: "Kurbelschwinge + Planetengetriebe + Kurvengetriebe: n = 9, g = 13 (darunter 3 Wälzgelenke W, 1 Kurvengelenk K mit f = 2, 1 Schubgelenk). Musterlösung: F = 3·(9 − 1) − 3·13 + Σ13 + 3 = 1. Hier ausführlich: Kurvengelenk f = 2 (Σfᵢ = 14), Rolle dreht frei (f_id = 1) und p = 3 Räderpaare – das gibt dasselbe F = 1.",
      werte: { bauform: "eben", n: 9, g1: 12, gd: 0, g2: 1, p: 3, s: 0, fid: 1 },
    },
    {
      id: "uk2-1d",
      titel: "Übungsklausur 2, Aufgabe 1 d",
      text: "Dachfenster mit Gasdruckfeder. Musterlösung: F = 3·(10 − 1) − 3·13 + Σ13 = 1 (Doppelgelenke sind in g = 13 schon doppelt gezählt).",
      werte: { bauform: "eben", n: 10, g1: 13, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "uk3-1d",
      titel: "Übungsklausur 3, Aufgabe 1 d",
      text: "Musterlösung: n = 16, g = 22, Σfᵢ = 22 (jedes Gelenk f = 1) → F = 45 − 66 + 22 = 1.",
      werte: { bauform: "eben", n: 16, g1: 22, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "uk5-1",
      titel: "Übungsklausur 5, Aufgabe 1",
      text: "Musterlösung: n = 6, g = 7, Σfᵢ = 7 → F = 15 − 21 + 7 = 1.",
      werte: { bauform: "eben", n: 6, g1: 7, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "uk7-1d",
      titel: "Übungsklausur 7, Aufgabe 1 d: Baggerarm",
      text: "Mobilbagger mit Hydraulikzylindern (Zylinder = 2 Glieder mit Schubgelenk). Musterlösung: F = 3·(15 − 1) − 3·19 + 19 = 4 – vier Antriebe (Zylinder bzw. Drehantrieb).",
      werte: { bauform: "eben", n: 15, g1: 19, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "uk8-1",
      titel: "Übungsklausur 8, Aufgabe 1: Strandbeest",
      text: "Gleiches Bein wie in der Probeklausur F16. Musterlösung: n = 14, g = 19, F = 3·(n − 1) − 3·g + Σf = 1.",
      werte: { bauform: "eben", n: 14, g1: 7, gd: 6, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "a13a",
      titel: "A 1.3 a: Scheibenwischer (Kreuzlenker)",
      text: "U01 Folie 45. Musterlösung: n = 6, g = 7, Σfᵢ = 7, F = 1.",
      werte: { bauform: "eben", n: 6, g1: 7, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "a13b",
      titel: "A 1.3 b: Kurbel-Rädergetriebe",
      text: "U01 Folie 46. B und B₀ sind Doppelgelenke, dazu 2 Wälzgelenke. Musterlösung: n = 6, g = 8, Σfᵢ = 8, p = 2, F = 1.",
      werte: { bauform: "eben", n: 6, g1: 4, gd: 2, g2: 0, p: 2, s: 0, fid: 0 },
    },
    {
      id: "a13d",
      titel: "A 1.3 d: Verpackungsmaschine",
      text: "U01 Folie 49. Musterlösung nennt nur die Summe: n = 10, g = 13, Σfᵢ = 13, F = 1 (hier alle Gelenke als einfache eingetragen).",
      werte: { bauform: "eben", n: 10, g1: 13, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "a13g",
      titel: "A 1.3 g: Klappsessel",
      text: "U01 Folie 52. Musterlösung nennt nur die Summe: n = 12, g = 16, Σfᵢ = 16, F = 1.",
      werte: { bauform: "eben", n: 12, g1: 16, gd: 0, g2: 0, p: 0, s: 0, fid: 0 },
    },
    {
      id: "rolle",
      titel: "Rolle mit identischem Freiheitsgrad",
      text: "U01 Folie 40: 3 Drehgelenke + 1 Roll-Gleit-Gelenk (f = 2), Rolle dreht sich frei. Musterlösung: F = 3·3 − 12 + 5 − 1 = 1 (ohne f_id fälschlich 2).",
      werte: { bauform: "eben", n: 4, g1: 3, gd: 0, g2: 1, p: 0, s: 0, fid: 1 },
    },
    {
      id: "delta",
      titel: "Delta-Roboter (räumlich)",
      text: "V01 Folie 43: n = 11, 3 Drehgelenke, 12 Kugelgelenke, Σf_id = 6. Musterlösung: F = 60 − 90 + 39 − 6 = 3.",
      werte: { bauform: "raeumlich", n: 11, g1: 3, gd: 0, g2: 0, g3: 12, p: 0, s: 0, fid: 6 },
    },
  ],
};
