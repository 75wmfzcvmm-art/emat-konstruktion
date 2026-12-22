/**
 * Ein einzelner Bewegungsbereich (Hubanstieg oder Hubabstieg) wie in den Übungsklausuren:
 * Randbedingungen aufstellen, Koeffizientenvergleich mit der normierten Übergangsfunktion
 * (Hilfsblatt 1), Kennwerte (Hilfsblatt 2) und größte Geschwindigkeit/Beschleunigung
 * max|ẏ| = Cv·yH/xP·ẋ, max|ÿ| = Ca·yH/xP²·ẋ².
 *
 * Übungsklausur 1 A6 b/c, 2 A6 b/c, 3 A6 a/b, 4 A5 c (lineare Funktion), 6 A6 e, 7 A7 b–d.
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { zahl, wahl } from "../types";
import type { Vec } from "../../geometry/vec";
import { FUNKTIONEN, FUNKTION_OPTIONEN, kennwerte, mitWendepunkt, type FunktionId } from "./funktionen";
import { f, g, rad, sci, hoch } from "./hilfen";

const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

/** Polynome der normierten Funktionen: [Faktor, Exponent], höchster Exponent zuerst. */
const POLY: Partial<Record<FunktionId, [number, number][]>> = {
  p23: [[-2, 3], [3, 2]],
  p345: [[6, 5], [-15, 4], [10, 3]],
  p4567: [[-20, 7], [70, 6], [-84, 5], [35, 4]],
};
const BUCH = "ABCDEFGH";

type Fkt = FunktionId | "gerade";

export type BereichDaten = {
  heb: boolean; ab: boolean; fkt: Fkt; hub: number; y0: number; pB: number; phi0: number; lam: number;
  om: number; l: number; name: string;
};

/** Koeffizienten A, B, … der Ansatzfunktion (lokales φ, ab Bereichsbeginn). bog = Bogenmaß. */
export function koeffizienten(d: BereichDaten, bog: boolean): { ansatz: string; werte: { name: string; wert: number; einheit: string }[] } | null {
  const yn = d.heb ? "ψ" : "s";
  const H = d.heb && bog ? rad(d.hub) : d.hub;
  const y0 = d.heb && bog ? rad(d.y0) : d.y0;
  const xB = bog ? rad(d.pB) : d.pB;
  const sg = d.ab ? -1 : 1;
  const yS = d.ab ? y0 + H : y0;
  const yE = d.heb ? (bog ? "rad" : "°") : "mm";
  const xE = bog ? "rad" : "°";
  const eh = (e: number) => (e === 0 ? yE : d.heb ? (e === 1 ? `${yE}/${xE}` : `1/${xE}${hoch(e - 1)}`) : `mm/${xE}${e > 1 ? hoch(e) : ""}`);
  // Hebel im Bogenmaß: rad/rad^e = 1/rad^(e−1); im Gradmaß °/°^e = 1/°^(e−1)
  if (d.fkt === "gerade") {
    return {
      ansatz: `${yn}(φ) = A·φ + B`,
      werte: [
        { name: "A", wert: (sg * H) / xB, einheit: d.heb ? "–" : `mm/${xE}` },
        { name: "B", wert: yS, einheit: yE },
      ],
    };
  }
  if (Math.abs(d.lam - 0.5) > 1e-9) return null;
  const poly = POLY[d.fkt];
  if (poly) {
    const n = poly[0][1];
    const ansatz = `${yn}(φ) = ` + Array.from({ length: n + 1 }, (_, i) => n - i).map((e, i) => `${BUCH[i]}${e > 0 ? `·φ${e > 1 ? hoch(e) : ""}` : ""}`).join(" + ");
    const werte = Array.from({ length: n + 1 }, (_, i) => n - i).map((e, i) => {
      const c = poly.find((p) => p[1] === e)?.[0] ?? 0;
      const wert = e === 0 ? yS : (sg * c * H) / xB ** e;
      return { name: BUCH[i], wert, einheit: wert === 0 && e > 0 ? "" : eh(e) };
    });
    return { ansatz, werte };
  }
  if (d.fkt === "gsinus") {
    return {
      ansatz: `${yn}(φ) = A·φ + B + C·sin(D·φ + E)`,
      werte: [
        { name: "A", wert: (sg * H) / xB, einheit: d.heb ? "–" : `mm/${xE}` },
        { name: "B", wert: yS, einheit: yE },
        { name: "C", wert: (-sg * H) / (2 * Math.PI), einheit: yE },
        { name: "D", wert: (bog ? 2 * Math.PI : 360) / xB, einheit: bog ? "1/rad" : "(°/°)" },
        { name: "E", wert: 0, einheit: "" },
      ],
    };
  }
  if (d.fkt === "sinus") {
    return {
      ansatz: `${yn}(φ) = A + B·cos(C·φ)`,
      werte: [
        { name: "A", wert: yS + (sg * H) / 2, einheit: yE },
        { name: "B", wert: (-sg * H) / 2, einheit: yE },
        { name: "C", wert: (bog ? Math.PI : 180) / xB, einheit: bog ? "1/rad" : "(°/°)" },
      ],
    };
  }
  return null;
}

const zahlText = (x: number) => (x === 0 ? "0" : Math.abs(x) >= 1e-2 && Math.abs(x) < 1e4 ? f(x, 4) : sci(x));

export const bereichTyp: Aufgabentyp = {
  id: "bereich",
  titel: "Ein Bereich: Koeffizientenvergleich und größte Geschwindigkeit",
  text: "Hubanstieg oder Hubabstieg mit normierter Übergangsfunktion: Randbedingungen, Parameter A, B, C … der Ansatzfunktion (Grad- und Bogenmaß), Kennwerte Cv, Ca und max. Geschwindigkeit des Abtriebs bzw. Rollenmittelpunkts (Übungsklausuren 1–4, 6, 7).",
  felder: (w: Werte): Feld[] => {
    const heb = wahl(w, "abtrieb", "stoessel") === "hebel";
    const om = wahl(w, "antrieb", "omega") === "omega";
    const frei = wahl(w, "fkt", "p345") === "frei";
    return [
      { key: "abtrieb", kind: "wahl", label: "Abtriebsglied", standard: "stoessel", optionen: [{ wert: "stoessel", text: "Stößel (Hub s in mm)" }, { wert: "hebel", text: "Rollenhebel (Winkel ψ in °)" }] },
      ...(frei ? [] : ([{ key: "richtung", kind: "wahl", label: "Bereich", standard: "an", optionen: [{ wert: "an", text: "Hubanstieg (y steigt)" }, { wert: "ab", text: "Hubabstieg (y fällt)" }] }] as Feld[])),
      { key: "fkt", kind: "wahl", label: "Übergangsfunktion", standard: "p345", optionen: [...FUNKTION_OPTIONEN, { wert: "gerade", text: "Lineare Funktion (konstante Geschwindigkeit)" }, { wert: "frei", text: "Polynom 5. Grades mit beliebigen Randbedingungen" }] },
      ...(frei
        ? freiFelder(heb)
        : ([
            { key: "hub", kind: "zahl", label: heb ? "Hub ψH des Bereichs" : "Hub sH des Bereichs", einheit: heb ? "°" : "mm", standard: heb ? 60 : 40 },
            { key: "y0", kind: "zahl", label: heb ? "unterer Wert ψ des Bereichs" : "unterer Wert s des Bereichs", einheit: heb ? "°" : "mm", hint: "meist 0 (Rast unten)", standard: 0 },
          ] as Feld[])),
      { key: "pB", kind: "zahl", label: "Bereichswinkel φP bzw. φN", einheit: "°", standard: 90 },
      { key: "phi0", kind: "zahl", label: "Bereichsbeginn φ (für die Randbedingungen)", einheit: "°", standard: 0 },
      ...(frei ? [] : ([{ key: "lam", kind: "zahl", label: "Wendepunkt λ", hint: "0,5 = symmetrisch", standard: 0.5 }] as Feld[])),
      { key: "antrieb", kind: "wahl", label: "Antrieb gegeben als", standard: "omega", optionen: [{ wert: "omega", text: "Winkelgeschwindigkeit ω (1/s)" }, { wert: "n", text: "Drehzahl n (1/min)" }] },
      om ? { key: "omega", kind: "zahl", label: "ω der Kurvenscheibe (im Bereich)", einheit: "1/s", standard: 1 } : { key: "n", kind: "zahl", label: "Drehzahl n der Kurvenscheibe", einheit: "1/min", standard: 60 },
      ...(heb && !frei ? ([{ key: "l", kind: "zahl", label: "Hebellänge B0B (für vB)", einheit: "mm", hint: "0 = nur ψ̇", standard: 0 }] as Feld[]) : []),
    ];
  },
  loese: (w) => loeseBereich(w),
  beispiele: [
    {
      id: "uk1-a6-an",
      titel: "Übungsklausur 1, Aufgabe 6 b/c (Hubanstieg)",
      text: "Pendelnde Kurvenscheibe, Stößel: geneigte Sinuslinie, sH = 75 mm, γP = γB* − γA* = 315° − 70° = 245°, γ̇ im Wendepunkt 8,08 s⁻¹ (Ergebnis aus A4; Ersatzwert −8 s⁻¹). Musterlösung: A = sH/γP1, B = 0, C = −sH/(2π), D = 2π/γP1, E = 0; max|ṡW| = 2·75/245°·8,08 s⁻¹ = 283 mm/s.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "gsinus", hub: 75, y0: 0, pB: 245, phi0: 70, lam: 0.5, antrieb: "omega", omega: 8.08 },
    },
    {
      id: "uk1-a6-ab",
      titel: "Übungsklausur 1, Aufgabe 6 c (Hubabstieg)",
      text: "Beim Einfahren wird dieselbe Kurve rückwärts durchlaufen (γ von 315° zurück bis 70°): Die Kurve s(γ) und ihre Randbedingungen bleiben die des Hubanstiegs, nur γ̇ kehrt um (|γ̇| im Wendepunkt 5,4 s⁻¹). Darum hier „Hubanstieg“ mit ω = 5,4 s⁻¹. Musterlösung: max|ṡW̄| = 189 mm/s. Achtung: In der Musterlösung steht in der Rechenzeile „0,77 s⁻¹“ – mit 0,77 kämen 27 mm/s heraus; die 189 mm/s passen zu 5,4 s⁻¹.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "gsinus", hub: 75, y0: 0, pB: 245, phi0: 70, lam: 0.5, antrieb: "omega", omega: 5.4 },
    },
    {
      id: "uk2-a6",
      titel: "Übungsklausur 2, Aufgabe 6 b/c",
      text: "Polynom 5. Grades, sH = 150 mm, γP1 = 8π/15 = 96°, ω = 0,03 s⁻¹. Musterlösung: A = 6·sH/γP1⁵, B = −15·sH/γP1⁴, C = 10·sH/γP1³, D = E = F = 0; max|v| = 1,875·150 mm/(8π/15)·0,03 s⁻¹ = 5,04 mm/s (mit dem Hilfsblattwert Cv = 1,88: 5,05 mm/s).",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "p345", hub: 150, y0: 0, pB: 96, phi0: 0, lam: 0.5, antrieb: "omega", omega: 0.03 },
    },
    {
      id: "uk3-a6-an",
      titel: "Übungsklausur 3, Aufgabe 6 a/b (Hubanstieg)",
      text: "Rollenhebel, geneigte Sinuslinie, ψH = 60°, φP1 = 90°, B0B = 50 mm. „ω10 = 90 min⁻¹“ rechnet die Musterlösung als ω10 = 90/60 s⁻¹ = 1,5 s⁻¹. Musterlösung: A = ψH/φP1, B = 0, C = −ψH/(2π), D = 2π/φP1, E = 0; ψ̇W = 2·60°/90°·1,5 s⁻¹ = 2 s⁻¹, vB,max,an = 100 mm/s.",
      werte: { abtrieb: "hebel", richtung: "an", fkt: "gsinus", hub: 60, y0: 0, pB: 90, phi0: 0, lam: 0.5, antrieb: "omega", omega: 1.5, l: 50 },
    },
    {
      id: "uk3-a6-ab",
      titel: "Übungsklausur 3, Aufgabe 6 b (Hubabstieg)",
      text: "4-5-6-7-Polynom mit Wendepunkt λ = 0,75, ψH = 60°, φN3 = 260° − 200° = 60°, ω10 = 1,5 s⁻¹, B0B = 50 mm. Musterlösung: f̄'(z̄) = f'(z̄) → Cv = 2,19, ψ̇W̄ = 2,19·60°/60°·1,5 s⁻¹ = 3,285 s⁻¹, vB,max,ab = 164,25 mm/s.",
      werte: { abtrieb: "hebel", richtung: "ab", fkt: "p4567", hub: 60, y0: 0, pB: 60, phi0: 200, lam: 0.75, antrieb: "omega", omega: 1.5, l: 50 },
    },
    {
      id: "uk4-a5",
      titel: "Übungsklausur 4, Aufgabe 5 c (konstante Geschwindigkeit)",
      text: "Tellerstößel der Bindemaschine, konstante Geschwindigkeit über den ganzen Hub: sH = 20 mm − 5 mm = 15 mm, φP1 = 240°, n10 = 0,2 s⁻¹ = 12 min⁻¹. Musterlösung: vkonst = sH/φP1·2π·n10 = 4,5 mm/s.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "gerade", hub: 15, y0: 5, pB: 240, phi0: 0, lam: 0.5, antrieb: "n", n: 12 },
    },
    {
      id: "uk6-a6e",
      titel: "Übungsklausur 6, Aufgabe 6 e (Bereich N4)",
      text: "Hubabstieg N4 mit Polynom 5. Grades, ψH = 30°, φN4 = 95° (lokales φ ab Bereichsbeginn). Musterlösung (Bogenmaß): A = −0,2507, B = 1,0392, C = −1,1487, D = E = 0, F = ψH. Die Drehzahl ist nicht gegeben (hier ω = 1 s⁻¹, nur für die Maximalwerte).",
      werte: { abtrieb: "hebel", richtung: "ab", fkt: "p345", hub: 30, y0: 0, pB: 95, phi0: 425, lam: 0.5, antrieb: "omega", omega: 1, l: 0 },
    },
    {
      id: "uk7-a7c",
      titel: "Übungsklausur 7, Aufgabe 7 c/d (Hubabstieg)",
      text: "Schneidemechanismus, Hubabstieg von φ = 260° bis 300° mit Polynom 5. Grades, sH = 120 mm, ω = 6 rad/s. Musterlösung: max|ṡ| = 1,88·120·6/(40·2π/360) = 1938,9 mm/s; Ca = 5,77. Mit geneigter Sinuslinie wäre die Geschwindigkeit höher (Cv = 2).",
      werte: { abtrieb: "stoessel", richtung: "ab", fkt: "p345", hub: 120, y0: 0, pB: 40, phi0: 260, lam: 0.5, antrieb: "omega", omega: 6 },
    },
    {
      id: "uk7-a7b",
      titel: "Übungsklausur 7, Aufgabe 7 b (Bereich II, linear)",
      text: "Bereich II von φ = 30° bis 220°, s von 20 mm auf 100 mm, lineare Funktion s(φ) = A·φ + B. Musterlösung: Randbedingungen s(30°), s(220°) = 100 mm, Steigung 80/190 mm/° (in der Musterlösung steht s(30°) = 0 mm – laut Tabelle 7-1 sind es 20 mm). Die Bereiche I und III sind keine Rast-in-Rast-Bereiche (s' ≠ 0 am Übergang) und gehen mit diesem Aufgabentyp nicht.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "gerade", hub: 80, y0: 20, pB: 190, phi0: 30, lam: 0.5, antrieb: "omega", omega: 6 },
    },
    {
      id: "uk7-a7b-I",
      titel: "Übungsklausur 7, Aufgabe 7 b (Bereich I)",
      text: "Bereich I von φ = 0° bis 30°, Polynom 5. Grades: s(0°) = 0, s'(0°) = 0, s''(0°) = 0, s(30°) = 20 mm, s'(30°) = 80/190 mm/° (Anschluss an die Gerade), s''(30°) = 0 – so in der Musterlösung. Gefragt sind nur Gleichungen und Randbedingungen; die App löst das Gleichungssystem zusätzlich.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "frei", pB: 30, phi0: 0, ya: 0, va: 0, aa: 0, ye: 20, ve: 80 / 190, ae: 0, antrieb: "omega", omega: 6 },
    },
    {
      id: "uk7-a7b-III",
      titel: "Übungsklausur 7, Aufgabe 7 b (Bereich III)",
      text: "Bereich III von φ = 220° bis 250°: s(220°) = 100 mm, s'(220°) = 80/190 mm/°, s''(220°) = 0, s(250°) = 120 mm, s'(250°) = 0, s''(250°) = 0 (Musterlösung). Lokales φ ab 220°.",
      werte: { abtrieb: "stoessel", richtung: "an", fkt: "frei", pB: 30, phi0: 220, ya: 100, va: 80 / 190, aa: 0, ye: 120, ve: 0, ae: 0, antrieb: "omega", omega: 6 },
    },
  ],
};

export function loeseBereich(w: Werte): Solution {
  if (wahl(w, "fkt", "p345") === "frei") return loeseFrei(w);
  const heb = wahl(w, "abtrieb", "stoessel") === "hebel";
  const ab = wahl(w, "richtung", "an") === "ab";
  const fkt = wahl(w, "fkt", "p345") as Fkt;
  const hub = zahl(w, "hub", heb ? 60 : 40), y0 = zahl(w, "y0", 0), pB = zahl(w, "pB", 90), phi0 = zahl(w, "phi0", 0);
  const lam = zahl(w, "lam", 0.5);
  const omW = wahl(w, "antrieb", "omega") === "omega";
  const om = omW ? zahl(w, "omega", 1) : (2 * Math.PI * zahl(w, "n", 60)) / 60;
  const l = heb ? zahl(w, "l", 0) : 0;
  if (!(hub > 0)) return leer("Der Hub muss größer als 0 sein.");
  if (!(pB > 0)) return leer("Der Bereichswinkel muss größer als 0° sein.");
  if (!(lam > 0 && lam < 1)) return leer("λ muss zwischen 0 und 1 liegen (0,5 = symmetrisch).");
  if (!(om > 0)) return leer("ω bzw. n muss größer als 0 sein.");
  if (fkt !== "gerade" && !FUNKTIONEN[fkt]) return leer("Unbekannte Übergangsfunktion.");

  const yn = heb ? "ψ" : "s";
  const yt = (x: number) => (heb ? g(x) : `${f(x, 2)} mm`);
  const pn = ab ? "φN" : "φP";
  const d: BereichDaten = { heb, ab, fkt, hub, y0, pB, phi0, lam, om, l, name: yn };
  const yS = ab ? y0 + hub : y0, yE = ab ? y0 : y0 + hub;
  const steps: Step[] = [];

  // Skizze des Bereichs
  const W = 100, Hh = 50;
  const pts: Vec[] = [];
  const u = fkt === "gerade" ? null : mitWendepunkt(FUNKTIONEN[fkt], lam);
  for (let i = 0; i <= 100; i++) {
    const z = i / 100;
    const fz = u ? u.f(z) : z;
    pts.push({ x: z * W, y: (ab ? 1 - fz : fz) * Hh });
  }
  const skizze: Shape[] = [
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: W + 12, y: 0 }, role: "given" },
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: 0, y: Hh + 14 }, role: "given" },
    { t: "text", p: { x: W + 16, y: -1 }, text: "φ", role: "given" },
    { t: "text", p: { x: -5, y: Hh + 14 }, text: yn, role: "given" },
    { t: "seg", a: { x: 0, y: Hh }, b: { x: W, y: Hh }, role: "help", dashed: true },
    { t: "seg", a: { x: W, y: 0 }, b: { x: W, y: Hh }, role: "help", dashed: true },
    { t: "text", p: { x: 0, y: -4 }, text: g(phi0), role: "given", size: 0.55 },
    { t: "text", p: { x: W, y: -4 }, text: g(phi0 + pB), role: "given", size: 0.55 },
    { t: "text", p: { x: -10, y: 0 }, text: yt(y0), role: "given", size: 0.55 },
    { t: "text", p: { x: -10, y: Hh }, text: yt(y0 + hub), role: "given", size: 0.55 },
    { t: "poly", pts, role: "curve" },
  ];
  const focus: Vec[] = [{ x: -16, y: -8 }, { x: W + 18, y: Hh + 16 }];

  // 1. Randbedingungen
  const p1 = phi0 + pB;
  const rb = fkt === "gerade"
    ? [`${yn}(${g(phi0)}) = ${yt(yS)}   (1)`, `${yn}(${g(p1)}) = ${yt(yE)}   (2)`]
    : [
        `${yn}(${g(phi0)}) = ${yt(yS)}   (1)`, `${yn}'(${g(phi0)}) = 0   (2)`, `${yn}''(${g(phi0)}) = 0   (3)`,
        `${yn}(${g(p1)}) = ${yt(yE)}   (4)`, `${yn}'(${g(p1)}) = 0   (5)`, `${yn}''(${g(p1)}) = 0   (6)`,
      ];
  steps.push({
    chip: "Bewegungsaufgabe",
    title: `${ab ? "Hubabstieg" : "Hubanstieg"}: Randbedingungen`,
    text: [
      `Bereich von φ = ${g(phi0)} bis ${g(p1)}, also ${pn} = ${g(pB)}; ${yn} ${ab ? "fällt" : "steigt"} von ${yt(yS)} auf ${yt(yE)} (Hub ${yn}H = ${yt(hub)}).`,
      fkt === "gerade"
        ? `Lineare Funktion: nur Anfangs- und Endwert. Die Geschwindigkeit ist konstant; an den Bereichsgrenzen springt sie (Stoß), wenn dort eine Rast anschließt.`
        : `Rast-in-Rast: Am Anfang und Ende sind Geschwindigkeit und Beschleunigung null (stoß- und ruckfreier Übergang in die Rast). Das gibt sechs Randbedingungen.`,
      `Tipp: Rechne mit dem lokalen Winkel φ ab Bereichsbeginn (φ = 0 bei ${g(phi0)}), dann werden viele Koeffizienten null.`,
    ],
    rechnung: rb,
    shapes: skizze,
    tools: [],
    focus,
  });

  // 2. Koeffizientenvergleich
  const kg = koeffizienten(d, false), kb = koeffizienten(d, true);
  if (fkt === "gerade") {
    steps.push({
      chip: "Koeffizienten",
      title: "Parameter der linearen Funktion",
      text: [`Ansatz ${kg!.ansatz} mit lokalem φ. Aus (1) folgt B, aus (2) die Steigung A = ${ab ? "−" : ""}${yn}H/${pn}.`],
      rechnung: [
        kg!.ansatz,
        ...kg!.werte.map((x) => `${x.name} = ${zahlText(x.wert)} ${x.einheit}`),
        `Bogenmaß: A = ${zahlText(kb!.werte[0].wert)} ${kb!.werte[0].einheit}`,
      ],
      shapes: [],
      tools: [],
      focus,
    });
  } else {
    const u0 = FUNKTIONEN[fkt];
    const skal = ab ? `${yn}(φ) = ${yn}H·(1 − f(z)) ${y0 !== 0 ? `+ ${yt(y0)}` : ""}` : `${yn}(φ) = ${yn}H·f(z) ${y0 !== 0 ? `+ ${yt(y0)}` : ""}`;
    steps.push({
      chip: "Koeffizienten",
      title: "Koeffizientenvergleich mit der normierten Funktion",
      text: [
        `Normierte Funktion vom Hilfsblatt 1: ${u0.formel}.`,
        `Skalieren mit z = φ/${pn}: ${skal.trim()}. ${ab ? "Abstieg: f̄(z) = 1 − f(z) (zentralsymmetrische Funktion, Hilfsblatt 2)." : ""}`,
        kg ? `Ausmultiplizieren und mit dem Ansatz vergleichen. Gleiches Ergebnis wie mit dem Gleichungssystem aus den sechs Randbedingungen.` : `Mit Wendepunktverschiebung λ = ${f(lam, 2)} (oder bei stückweise definierter Funktion) gibt es keinen einfachen Koeffizientenvergleich: Bereich I (0 ≤ z ≤ λ) und II (λ ≤ z ≤ 1) nach Hilfsblatt 2 getrennt skalieren.`,
      ],
      rechnung: kg && kb
        ? [
            kg.ansatz,
            `Gradmaß (φ in °, ${yn} in ${heb ? "°" : "mm"}):`,
            ...kg.werte.map((x) => `${x.name} = ${zahlText(x.wert)}${x.einheit ? " " + x.einheit : ""}`),
            `Bogenmaß (φ in rad${heb ? ", ψ in rad" : ""}):`,
            ...kb.werte.map((x) => `${x.name} = ${zahlText(x.wert)}${x.einheit ? " " + x.einheit : ""}`),
          ]
        : [],
      shapes: [],
      tools: [],
      focus,
    });
  }

  // 3. Kennwerte und Maximalwerte
  let cvH: number, caH: number, cvX: number;
  if (fkt === "gerade") { cvH = cvX = 1; caH = 0; }
  else {
    const kw = kennwerte(mitWendepunkt(FUNKTIONEN[fkt], lam));
    cvX = kw.cv;
    cvH = FUNKTIONEN[fkt].hilfsblatt.cv;
    caH = Math.abs(lam - 0.5) < 1e-9 ? FUNKTIONEN[fkt].hilfsblatt.ca : kw.ca;
  }
  const ratio = hub / pB; // °/° bzw. mm/°
  const pBr = rad(pB);
  const vmax = heb ? cvH * ratio * om : (cvH * hub * om) / pBr; // 1/s bzw. mm/s
  const amax = heb ? (caH * rad(hub) * om * om) / (pBr * pBr) : (caH * hub * om * om) / (pBr * pBr);
  const vEinh = heb ? "rad/s" : "mm/s", aEinh = heb ? "rad/s²" : "mm/s²";
  const rech: string[] = [
    `ω = ${omW ? `${f(om, 3)} s⁻¹` : `2π·n/60 = 2π·${f(zahl(w, "n", 60), 2)}/60 s⁻¹ = ${f(om, 4)} s⁻¹`}`,
    fkt === "gerade"
      ? `${yn}̇ = ${yn}H/${pn}·ω = ${heb ? `${g(hub)}/${g(pB)}` : `${f(hub, 1)} mm/${f(pBr, 4)} rad`} · ${f(om, 3)} s⁻¹ = ${f(vmax, 3)} ${vEinh}  (konstant)`
      : `Cv = ${f(cvH, 3)} (Hilfsblatt${Math.abs(cvX - cvH) > 1e-3 ? `, genau ${f(cvX, 4)}` : ""})${Math.abs(lam - 0.5) > 1e-9 ? "; die Wendepunktverschiebung ändert f' nicht: f̄'(z̄) = f'(z̄)" : ""}`,
  ];
  if (fkt !== "gerade") {
    rech.push(
      heb
        ? `max|ψ̇| = Cv·ψH/${pn}·ω = ${f(cvH, 3)} · ${g(hub)}/${g(pB)} · ${f(om, 3)} s⁻¹ = ${f(vmax, 4)} s⁻¹`
        : `max|ṡ| = Cv·sH/${pn}·ω = ${f(cvH, 3)} · ${f(hub, 1)} mm/${f(pBr, 4)} rad · ${f(om, 3)} s⁻¹ = ${f(vmax, 2)} mm/s`,
      `Ca = ${f(caH, 3)}${Math.abs(lam - 0.5) > 1e-9 ? " (mit Wendepunktverschiebung: max(f''/(2λ), f''/(2(1−λ))))" : " (Hilfsblatt)"}`,
      heb
        ? `max|ψ̈| = Ca·ψH/${pn}²·ω² = ${f(caH, 3)} · ${f(rad(hub), 4)} rad/(${f(pBr, 4)} rad)² · (${f(om, 3)} s⁻¹)² = ${f(amax, 3)} rad/s²`
        : `max|s̈| = Ca·sH/${pn}²·ω² = ${f(caH, 3)} · ${f(hub, 1)} mm/(${f(pBr, 4)} rad)² · (${f(om, 3)} s⁻¹)² = ${f(amax, 2)} mm/s²`,
    );
  }
  const vB = heb && l > 0 ? vmax * l : undefined;
  if (vB !== undefined) rech.push(`vB,max = max|ψ̇|·B0B = ${f(vmax, 4)} s⁻¹ · ${f(l, 1)} mm = ${f(vB, 2)} mm/s`);
  steps.push({
    chip: "Rechnung",
    title: fkt === "gerade" ? "Konstante Geschwindigkeit" : "Kennwerte und größte Geschwindigkeit",
    text: [
      fkt === "gerade"
        ? `Bei konstanter Geschwindigkeit ist ${yn}̇ = ${yn}H/t${ab ? "N" : "P"} mit t = ${pn}/ω (Zeit für den Bereich).`
        : `Geschwindigkeitskennwert Cv = ${pn}/${yn}H · 1/φ̇ · max|${yn}̇| (Hilfsblatt 2), also max|${yn}̇| = Cv·${yn}H/${pn}·ω. Das Maximum liegt im Wendepunkt.`,
      heb ? `Beim Hebel kürzt sich die Einheit: ψH/${pn} in °/° (oder beide in rad). ${vB !== undefined ? "Rollenmittelpunkt: vB = ψ̇·B0B." : ""}` : `${pn} ins Bogenmaß umrechnen: ${g(pB)} = ${f(pBr, 4)} rad.`,
    ],
    rechnung: rech,
    shapes: skizze,
    tools: [],
    focus,
  });

  const werte: { name: string; wert: string }[] = [];
  if (kb) for (const x of kb.werte) werte.push({ name: `${x.name} (Bogenmaß)`, wert: `${zahlText(x.wert)}${x.einheit ? " " + x.einheit : ""}` });
  if (kg) for (const x of kg.werte) werte.push({ name: `${x.name} (Gradmaß)`, wert: `${zahlText(x.wert)}${x.einheit ? " " + x.einheit : ""}` });
  werte.push({ name: "Cv", wert: f(cvH, 3) }, { name: "Ca", wert: f(caH, 3) });
  werte.push({ name: `max ${yn}̇`, wert: `${f(vmax, heb ? 4 : 2)} ${heb ? "1/s" : "mm/s"}` });
  werte.push({ name: `max ${yn}̈`, wert: `${f(amax, 3)} ${aEinh}` });
  if (vB !== undefined) werte.push({ name: "vB,max", wert: `${f(vB, 2)} mm/s` });
  return { steps, results: [], lengths: [], werte };
}

// ---------- Polynom 5. Grades mit beliebigen Randbedingungen (ÜK 7, A 7 b) ----------

function freiFelder(heb: boolean): Feld[] {
  const e = heb ? "°" : "mm";
  return [
    { key: "ya", kind: "zahl", label: "Wert am Anfang y(φa)", einheit: e, standard: 0 },
    { key: "va", kind: "zahl", label: "Steigung am Anfang y'(φa)", einheit: `${e}/°`, standard: 0 },
    { key: "aa", kind: "zahl", label: "Krümmung am Anfang y''(φa)", einheit: `${e}/°²`, standard: 0 },
    { key: "ye", kind: "zahl", label: "Wert am Ende y(φe)", einheit: e, standard: 20 },
    { key: "ve", kind: "zahl", label: "Steigung am Ende y'(φe)", einheit: `${e}/°`, standard: 0 },
    { key: "ae", kind: "zahl", label: "Krümmung am Ende y''(φe)", einheit: `${e}/°²`, standard: 0 },
  ];
}

/** Lineares Gleichungssystem (Gauß mit Pivotsuche). */
function gauss(A: number[][], b: number[]): number[] | null {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const q = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= q * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}

function loeseFrei(w: Werte): Solution {
  const heb = wahl(w, "abtrieb", "stoessel") === "hebel";
  const pB = zahl(w, "pB", 30), phi0 = zahl(w, "phi0", 0);
  const ya = zahl(w, "ya"), va = zahl(w, "va"), aa = zahl(w, "aa"), ye = zahl(w, "ye"), ve = zahl(w, "ve"), ae = zahl(w, "ae");
  const omW = wahl(w, "antrieb", "omega") === "omega";
  const om = omW ? zahl(w, "omega", 1) : (2 * Math.PI * zahl(w, "n", 60)) / 60;
  if (!(pB > 0)) return leer("Der Bereichswinkel muss größer als 0° sein.");
  const yn = heb ? "ψ" : "s", e = heb ? "°" : "mm";
  const L = pB;
  // lokales φ: F = ya, E = va, D = aa/2; A, B, C aus den Endbedingungen
  const F = ya, E = va, D = aa / 2;
  const sol = gauss(
    [[L ** 5, L ** 4, L ** 3], [5 * L ** 4, 4 * L ** 3, 3 * L ** 2], [20 * L ** 3, 12 * L ** 2, 6 * L]],
    [ye - (D * L * L + E * L + F), ve - (2 * D * L + E), ae - 2 * D],
  );
  if (!sol) return leer("Das Gleichungssystem ist nicht lösbar.");
  const [A, B, C] = sol;
  const c = [A, B, C, D, E, F];
  const y = (x: number) => c.reduce((s, k, i) => s + k * x ** (5 - i), 0);
  const y1 = (x: number) => 5 * A * x ** 4 + 4 * B * x ** 3 + 3 * C * x * x + 2 * D * x + E;
  let vmax = 0, xv = 0;
  for (let i = 0; i <= 2000; i++) { const x = (i / 2000) * L; if (Math.abs(y1(x)) > vmax) { vmax = Math.abs(y1(x)); xv = x; } }
  const vReal = vmax * (180 / Math.PI) * om; // (mm bzw. °)/rad · 1/s
  const p1 = phi0 + L;
  const gt = (x: number) => g(x);
  const steps: Step[] = [];
  const W = 100, H = 50;
  const ymin = Math.min(ya, ye, ...Array.from({ length: 51 }, (_, i) => y((i / 50) * L)));
  const ymax = Math.max(ya, ye, ...Array.from({ length: 51 }, (_, i) => y((i / 50) * L)));
  const sy = ymax - ymin > 1e-9 ? H / (ymax - ymin) : 1;
  const pts: Vec[] = Array.from({ length: 101 }, (_, i) => ({ x: (i / 100) * W, y: (y((i / 100) * L) - ymin) * sy }));
  const skizze: Shape[] = [
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: W + 12, y: 0 }, role: "given" },
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: 0, y: H + 14 }, role: "given" },
    { t: "text", p: { x: W + 16, y: -1 }, text: "φ", role: "given" },
    { t: "text", p: { x: -5, y: H + 14 }, text: yn, role: "given" },
    { t: "text", p: { x: 0, y: -4 }, text: gt(phi0), role: "given", size: 0.55 },
    { t: "text", p: { x: W, y: -4 }, text: gt(p1), role: "given", size: 0.55 },
    { t: "poly", pts, role: "curve" },
  ];
  const focus: Vec[] = [{ x: -16, y: -8 }, { x: W + 18, y: H + 16 }];
  const z = (x: number) => (Math.abs(x) < 1e-12 ? "0" : zahlText(x));
  steps.push({
    chip: "Bewegungsaufgabe",
    title: "Gleichungen und Randbedingungen aufstellen",
    text: [
      `Ansatz Polynom 5. Grades und seine Ableitungen; je Bereichsgrenze drei Randbedingungen (Wert, Steigung, Krümmung). Schließt eine Gerade an, ist die Steigung dort die der Geraden, nicht 0.`,
      `Mit lokalem φ (φ = 0 bei ${gt(phi0)}) folgen F, E und D direkt aus den Anfangsbedingungen.`,
    ],
    rechnung: [
      `${yn}(φ) = A·φ⁵ + B·φ⁴ + C·φ³ + D·φ² + E·φ + F`,
      `${yn}'(φ) = 5·A·φ⁴ + 4·B·φ³ + 3·C·φ² + 2·D·φ + E`,
      `${yn}''(φ) = 20·A·φ³ + 12·B·φ² + 6·C·φ + 2·D`,
      `${yn}(${gt(phi0)}) = ${f(ya, 2)} ${e},  ${yn}(${gt(p1)}) = ${f(ye, 2)} ${e}`,
      `${yn}'(${gt(phi0)}) = ${f(va, 4)} ${e}/°,  ${yn}'(${gt(p1)}) = ${f(ve, 4)} ${e}/°`,
      `${yn}''(${gt(phi0)}) = ${f(aa, 4)} ${e}/°²,  ${yn}''(${gt(p1)}) = ${f(ae, 4)} ${e}/°²`,
    ],
    shapes: skizze,
    tools: [],
    focus,
  });
  steps.push({
    chip: "Koeffizienten",
    title: "Gleichungssystem lösen",
    text: [`F = ${yn}(0), E = ${yn}'(0), D = ${yn}''(0)/2. Die drei Endbedingungen bei φ = ${gt(L)} geben ein 3×3-System für A, B, C (Cramersche Regel oder Einsetzen).`],
    rechnung: [
      `F = ${z(F)} ${e},  E = ${z(E)} ${e}/°,  D = ${z(D)} ${e}/°²`,
      `A·${gt(L)}⁵ + B·${gt(L)}⁴ + C·${gt(L)}³ = ${z(ye - (D * L * L + E * L + F))}`,
      `5A·${gt(L)}⁴ + 4B·${gt(L)}³ + 3C·${gt(L)}² = ${z(ve - (2 * D * L + E))}`,
      `20A·${gt(L)}³ + 12B·${gt(L)}² + 6C·${gt(L)} = ${z(ae - 2 * D)}`,
      `A = ${z(A)} ${e}/°⁵,  B = ${z(B)} ${e}/°⁴,  C = ${z(C)} ${e}/°³`,
    ],
    shapes: skizze,
    tools: [],
    focus,
  });
  steps.push({
    chip: "Rechnung",
    title: "Größte Geschwindigkeit im Bereich",
    text: [`Größte Steigung |${yn}'| im Bereich suchen und mit ω multiplizieren; ${yn}' von ${e}/° auf ${e}/rad umrechnen (· 180/π).`],
    rechnung: [`max|${yn}'| = ${f(vmax, 4)} ${e}/° bei φ = ${gt(phi0 + xv)}`, `max|${yn}̇| = ${f(vmax, 4)} · 180/π · ${f(om, 3)} s⁻¹ = ${f(vReal, 2)} ${heb ? "°/s" : "mm/s"}`],
    shapes: skizze,
    tools: [],
    focus,
  });
  return {
    steps, results: [], lengths: [],
    werte: [
      ...["A", "B", "C", "D", "E", "F"].map((n, i) => ({ name: `${n} (Gradmaß)`, wert: `${z(c[i])}${i < 5 ? ` ${e}/°${i < 4 ? hoch(5 - i) : ""}` : ` ${e}`}` })),
      { name: `max ${yn}̇`, wert: `${f(vReal, 2)} ${heb ? "°/s" : "mm/s"}` },
    ],
  };
}
