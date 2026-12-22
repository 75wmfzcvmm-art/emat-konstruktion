/**
 * Übertragungsfunktion einer Rast-in-Rast-Bewegung (A 7.1, A 7.4, A 7.10 a):
 * ψ(φ) = ψH·f(z), z = φ/φP1 (Anstieg) bzw. ψ(φ) = ψH·f̄(z̄), f̄ = 1 − f(z̄) (Abstieg),
 * Werte- und Ableitungstabellen, Kennwerte Cv, Ca, Cr, Maximalwerte bei gegebener Drehzahl.
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { zahl, wahl } from "../types";
import type { Vec } from "../../geometry/vec";
import { FUNKTION_OPTIONEN, kennwerte, type FunktionId, type Kennwerte, type Uebergang } from "./funktionen";
import { achsen, bewegung, kurve, P, periode, phiAbar, tabelle, zeileText } from "./bewegung";
import { f, g, rad, sci, hoch } from "./hilfen";

const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

/** Polynom-Koeffizienten (Faktor, Exponent) der normierten Funktion für den Koeffizientenvergleich. */
const POLY: Partial<Record<FunktionId, [number, number][]>> = {
  p23: [[-2, 3], [3, 2]],
  p345: [[6, 5], [-15, 4], [10, 3]],
  p4567: [[-20, 7], [70, 6], [-84, 5], [35, 4]],
};
const BUCH = ["A", "B", "C", "D"];

function koeffizienten(id: FunktionId, lam: number, hub: number, pP: number, yn: string, pn: string, einheit: string): string[] {
  if (Math.abs(lam - 0.5) > 1e-9) return [];
  const he = einheit === "°" ? "°" : " mm";
  const poly = POLY[id];
  if (poly) {
    const ansatz = poly.map(([, e], i) => `${BUCH[i]}·φ${hoch(e)}`).join(" + ");
    const zeilen = [`Ansatz (Polynom): ${yn}(φ) = ${ansatz}  (übrige Koeffizienten = 0 aus den Randbedingungen)`];
    poly.forEach(([c, e], i) => {
      const wert = (c * hub) / pP ** e;
      const unit = einheit === "°" ? `1/°${hoch(e - 1)}` : `mm/°${hoch(e)}`;
      zeilen.push(`${BUCH[i]} = ${f(c, 0)}·${yn}H/${pn}${hoch(e)} = ${f(c, 0)}·${f(hub, 0)}${he}/(${g(pP)})${hoch(e)} = ${sci(wert)} ${unit}`);
    });
    return zeilen;
  }
  if (id === "gsinus") {
    return [
      `Ansatz: ${yn}(φ) = A·φ + B + C·sin(D·φ + E)`,
      `A = ${yn}H/${pn} = ${f(hub, 0)}${he}/${g(pP)} = ${sci(hub / pP)}${einheit === "°" ? "" : " mm/°"}`,
      `C = −${yn}H/(2π) = −${f(hub / (2 * Math.PI), 3)}${he}`,
      `D = 2π/${pn} = 360°/${g(pP)} = ${f(360 / pP, 3)}  (Winkel im Gradmaß)`,
      `B = E = 0`,
    ];
  }
  return [];
}

export const uebertragung: Aufgabentyp = {
  id: "uebertragung",
  titel: "Übertragungsfunktion Rast in Rast",
  text: "Hubanstieg/-abstieg mit normierten Übergangsfunktionen: Werte- und Ableitungstabelle, Kennwerte Cv, Ca, Cr und größte Geschwindigkeit, Beschleunigung, Ruck (A 7.1, A 7.4, A 7.10 a).",
  felder: (w: Werte): Feld[] => {
    const heb = wahl(w, "abtrieb", "hebel") === "hebel";
    return [
      { key: "abtrieb", kind: "wahl", label: "Abtriebsglied", standard: "hebel", optionen: [{ wert: "hebel", text: "Hebel (Winkel ψ)" }, { wert: "stoessel", text: "Stößel (Hub s)" }] },
      { key: "hub", kind: "zahl", label: heb ? "Hub ψH" : "Hub sH", einheit: heb ? "°" : "mm", standard: heb ? 60 : 40 },
      { key: "pP", kind: "zahl", label: "Hubanstieg φP1", einheit: "°", standard: 120 },
      { key: "pR2", kind: "zahl", label: "Rast oben φR2", einheit: "°", standard: 60 },
      { key: "pN", kind: "zahl", label: "Hubabstieg φN3", einheit: "°", standard: 60 },
      { key: "pR4", kind: "zahl", label: "Rast unten φR4", einheit: "°", standard: 120 },
      { key: "fan", kind: "wahl", label: "Übergangsfunktion Hubanstieg", standard: "p345", optionen: FUNKTION_OPTIONEN },
      { key: "fab", kind: "wahl", label: "Übergangsfunktion Hubabstieg", standard: "p345", optionen: FUNKTION_OPTIONEN },
      { key: "n", kind: "zahl", label: "Drehzahl der Kurvenscheibe n", einheit: "1/min", standard: 100 },
      { key: "dz", kind: "zahl", label: "Schrittweite Δz der Tabelle", standard: 0.2 },
      { key: "lan", kind: "zahl", label: "Wendepunkt λ Hubanstieg", hint: "0,5 = symmetrisch (ohne Wendepunktverschiebung)", standard: 0.5 },
      { key: "lab", kind: "zahl", label: "Wendepunkt λ Hubabstieg", hint: "0,5 = symmetrisch", standard: 0.5 },
    ];
  },
  loese: (w: Werte) => loeseUebertragung(w),
  beispiele: [
    {
      id: "a71",
      titel: "A 7.1 – Rollenhebel, Polynom 5. Grades",
      text: "Übung 11, A 7.1: φP1 = 120°, φR2 = 60°, φN3 = 60°, φR4 = 120°, ψH = 60°, n = 100 1/min. Musterlösung (U11 Folie 23, 30–32): A = 1,4468·10⁻⁸ 1/°⁴, B = −4,3403·10⁻⁶ 1/°³, C = 3,4722·10⁻⁴ 1/°²; Cv = 1,875, Ca = 5,77, Cr = 60; max ψ̇ = 9,82 / 19,635 rad/s, max ψ̈ = 151,06 / 604,24 rad/s², max Ruck = 7853,98 / 62831,85 rad/s³ (Anstieg/Abstieg).",
      werte: { abtrieb: "hebel", hub: 60, pP: 120, pR2: 60, pN: 60, pR4: 120, fan: "p345", fab: "p345", n: 100, dz: 0.2, lan: 0.5, lab: 0.5 },
    },
    {
      id: "a710a",
      titel: "A 7.10 a – Stößel, 3-4-5 / 2-3-Polynom",
      text: "Übung 12, A 7.10 a: sH = 40 mm, φP1 = 90°, φR2 = 120°, φN3 = 60°, φR4 = 90°, Anstieg 3-4-5-, Abstieg 2-3-Polynom. Musterlösung (U12 Folie 30): s = 2,32 / 12,68 / 20 / 27,32 / 37,68 mm bei 18° / 36° / 45° / 54° / 72°; Abstieg 35,84 / 25,92 / 20 / 14,08 / 4,16 mm bei 222° / 234° / 240° / 246° / 258°. Die Drehzahl ist in A 7.10 nicht gegeben (hier 100 1/min angenommen, nur für die Maximalwerte).",
      werte: { abtrieb: "stoessel", hub: 40, pP: 90, pR2: 120, pN: 60, pR4: 90, fan: "p345", fab: "p23", n: 100, dz: 0.2, lan: 0.5, lab: 0.5 },
    },
    {
      id: "a74",
      titel: "A 7.4 – geneigte Sinuslinie gegen 3-4-5-Polynom",
      text: "Übung 11, A 7.4 ist allgemein gestellt (ohne Zahlen). Zahlen hier ausgedacht (wie A 7.10: sH = 40 mm, 90°/120°/60°/90°, n = 100 1/min). Anstieg geneigte Sinuslinie, Abstieg 3-4-5-Polynom. Musterlösung (U11 Folie 37): Koeffizientenvergleich A = sH/φP1, C = −sH/(2π), D = 2π/φP1 bzw. A = 6·sH/φP1⁵, B = −15·sH/φP1⁴, C = 10·sH/φP1³. Teil b (niedriges Antriebsmoment): Vergleich über die Kennwerte Cv = CM,stat (1,875 < 2) bzw. CM,dyn.",
      werte: { abtrieb: "stoessel", hub: 40, pP: 90, pR2: 120, pN: 60, pR4: 90, fan: "gsinus", fab: "p345", n: 100, dz: 0.2, lan: 0.5, lab: 0.5 },
    },
  ],
};

export function loeseUebertragung(w: Werte): Solution {
  const heb = wahl(w, "abtrieb", "hebel") === "hebel";
  const einheit = heb ? "°" : "mm";
  const yn = heb ? "ψ" : "s";
  const hub = zahl(w, "hub", heb ? 60 : 40);
  const pP = zahl(w, "pP", 120), pR2 = zahl(w, "pR2", 60), pN = zahl(w, "pN", 60), pR4 = zahl(w, "pR4", 120);
  const fan = wahl(w, "fan", "p345") as FunktionId, fab = wahl(w, "fab", "p345") as FunktionId;
  const n = zahl(w, "n", 100), dz = zahl(w, "dz", 0.2);
  const lan = zahl(w, "lan", 0.5), lab = zahl(w, "lab", 0.5);
  if (!(hub > 0)) return leer("Der Hub muss größer als 0 sein.");
  if (!(pP > 0) || !(pN > 0)) return leer("φP1 und φN3 müssen größer als 0° sein.");
  if (pR2 < 0 || pR4 < 0) return leer("Die Rasten dürfen nicht negativ sein.");
  if (!(dz > 0 && dz <= 0.5)) return leer("Δz muss zwischen 0 und 0,5 liegen (z. B. 0,2).");
  if (!(lan > 0 && lan < 1 && lab > 0 && lab < 1)) return leer("λ muss zwischen 0 und 1 liegen (0,5 = symmetrisch).");
  if (!(n > 0)) return leer("Die Drehzahl muss größer als 0 sein.");

  const b = bewegung(hub, pP, pR2, pN, pR4, fan, fab, lan, lab);
  const T = periode(b);
  const om = (2 * Math.PI * n) / 60;
  const hubT = heb ? g(hub) : `${f(hub, 0)} mm`;
  const steps: Step[] = [];
  const ax = achsen(b, einheit);
  const kv = kurve(b);
  const focusD: Vec[] = [{ x: -10, y: -6 }, { x: T * 0.4 + 18, y: 66 }];

  // 1. Bewegungsaufgabe
  const A = P(b, 0, 0), B = P(b, pP, hub), Ab = P(b, phiAbar(b), hub), Bb = P(b, phiAbar(b) + pN, 0);
  steps.push({
    chip: "Bewegungsaufgabe",
    title: "Bewegungsbereiche festlegen",
    text: [
      `Bereiche wie im Übertragungsdiagramm: P1 = Hubanstieg (A → B), R2 = Rast oben (B → Ā), N3 = Hubabstieg (Ā → B̄), R4 = Rast unten.`,
      `Antrieb x = φ (Kurvenscheibe), Abtrieb y = ${yn} (${heb ? "Hebelwinkel" : "Stößelhub"}), Hub ${yn}H = ${hubT}.`,
      Math.abs(T - 360) > 1e-6 ? `Achtung: Die Bereiche ergeben ${g(T)} statt 360°. Prüfe die Eingabe.` : `Die vier Bereiche ergeben zusammen 360° (eine Umdrehung).`,
    ],
    rechnung: [
      `φP1 + φR2 + φN3 + φR4 = ${g(pP)} + ${g(pR2)} + ${g(pN)} + ${g(pR4)} = ${g(T)}`,
      `ω = 2π·n/60 = 2π·${f(n, 0)}/60 s⁻¹ = ${f(om, 3)} s⁻¹`,
    ],
    shapes: [
      ...ax,
      { t: "seg", a: A, b: B, role: "help", dashed: true },
      { t: "seg", a: B, b: Ab, role: "result" },
      { t: "seg", a: Ab, b: Bb, role: "help", dashed: true },
      { t: "seg", a: Bb, b: P(b, T, 0), role: "result" },
      { t: "point", p: A, label: { letter: "A" }, role: "given" },
      { t: "point", p: B, label: { letter: "B" }, role: "given" },
      { t: "point", p: Ab, label: { letter: "Ā" }, role: "given" },
      { t: "point", p: Bb, label: { letter: "B̄" }, role: "given" },
    ],
    tools: [],
    focus: focusD,
  });

  // 2. Ansatz Hubanstieg
  const kAn = kennwerte(b.an), kAb = kennwerte(b.ab);
  const pPr = rad(pP), pNr = rad(pN);
  steps.push({
    chip: "Hubanstieg",
    title: `Hubanstieg: ${b.an.name}`,
    text: [
      `Normierte Übergangsfunktion vom Hilfsblatt ablesen: ${b.an.formel}.`,
      `Skalieren mit z = φ/φP1: ${yn}(φ) = ${yn}H·f(z). Ableitungen nach φ: jede Ableitung bringt einen Faktor 1/φP1.`,
      lan !== 0.5 ? `Wendepunktverschiebung (λ = ${f(lan, 2)}): Bereich I 0 ≤ z ≤ λ mit z̄ = z/(2λ), f = 2λ·f(z̄); Bereich II mit z̄ = 0,5 + (z − λ)/(2(1 − λ)), f = λ + 2(1 − λ)·(f(z̄) − 0,5).` : `Die Randbedingungen ${yn}(0) = 0, ${yn}'(0) = ${yn}''(0) = 0, ${yn}(φP1) = ${yn}H, ${yn}'(φP1) = ${yn}''(φP1) = 0 sind damit erfüllt${fan === "p345" || fan === "p4567" || fan === "gsinus" || fan === "mbt" ? "" : " (bis auf die Beschleunigung am Rand)"}.`,
    ],
    rechnung: [
      ...b.an.ableitungen,
      `${yn}(φ) = ${yn}H·f(z),  z = φ/φP1 = φ/${g(pP)}`,
      `${yn}'(φ) = ${yn}H/φP1·f'(z),  ${yn}''(φ) = ${yn}H/φP1²·f''(z),  ${yn}'''(φ) = ${yn}H/φP1³·f'''(z)`,
      ...koeffizienten(fan, lan, hub, pP, yn, "φP1", einheit),
    ],
    shapes: [{ t: "poly", pts: kv.filter((p) => p.x <= pP * 0.4 + 1e-6), role: "curve" }],
    tools: [],
    focus: focusD,
  });

  // 3. Tabelle Hubanstieg
  const tAn = tabelle(b, dz, false);
  steps.push({
    chip: "Hubanstieg",
    title: "Wertetabelle Hubanstieg",
    text: [
      `Für jedes z: f(z) ausrechnen, φ = z·φP1 und ${yn} = ${yn}H·f(z). Die Ableitungen f', f'', f''' brauchst du für Geschwindigkeit, Beschleunigung und Ruck.`,
      `Trage die Punkte (φ | ${yn}) ins Diagramm ein und verbinde sie zu einer glatten Kurve.`,
    ],
    rechnung: tAn.map((r) => zeileText(r, einheit, true, false)),
    shapes: tAn.map((r): Shape => ({ t: "point", p: P(b, r.phi, r.y), role: "result" })),
    tools: [],
    focus: focusD,
  });

  // 4. Symmetrie
  const sym = lan === 0.5 && [0.1, 0.2, 0.3, 0.4].every((z) => Math.abs(b.an.f(1 - z) - (1 - b.an.f(z))) < 1e-9);
  steps.push({
    chip: "Symmetrie",
    title: "Ist die Hubanstiegsfunktion symmetrisch?",
    text: [
      `Symmetriebedingung (punktsymmetrisch zum Wendepunkt W bei z = 0,5): f(1 − z) = 1 − f(z).`,
      sym
        ? `Erfüllt: Die Übergangsfunktion ist zentralsymmetrisch zum Wendepunkt W. Zum Beweis f(1 − z) einsetzen, ausmultiplizieren (Pascalsches Dreieck), nach Potenzen sortieren und mit 1 − f(z) vergleichen.`
        : `Nicht erfüllt: ${lan !== 0.5 ? "durch die Wendepunktverschiebung liegt W nicht bei z = 0,5." : "die Funktion ist nicht zentralsymmetrisch."}`,
    ],
    rechnung: [0.2, 0.4].map((z) => `z = ${f(z, 1)}: f(${f(1 - z, 1)}) = ${f(b.an.f(1 - z), 4)},  1 − f(${f(z, 1)}) = ${f(1 - b.an.f(z), 4)}`),
    shapes: [{ t: "point", p: P(b, pP * lan, hub * lan), label: { letter: "W" }, role: "result" }],
    tools: [],
    focus: focusD,
  });

  // 5. Hubabstieg
  const tAb = tabelle(b, dz, true);
  steps.push({
    chip: "Hubabstieg",
    title: `Hubabstieg: ${b.ab.name}`,
    text: [
      `Einfachster Weg: dieselbe normierte Funktion spiegeln, f̄(z̄) = 1 − f(z̄) mit z̄ = (φ − φĀ)/φN3, φĀ = φP1 + φR2 = ${g(phiAbar(b))}.`,
      fab === fan && lan === lab && pN === pP
        ? `Gleiche Funktion und gleich langer Bereich: die Werte des Anstiegs einfach rückwärts lesen, ${yn}(φĀ + z̄·φN3) = ${yn}H − ${yn}(z̄·φP1).`
        : lab !== 0.5
          ? `Achtung: Mit Wendepunktverschiebung ist die Funktion nicht zentralsymmetrisch. Hilfsblatt 2: dann gilt nur f̄(z̄) = f(1 − z̄) (gespiegelte Anstiegskurve). Die App nimmt 1 − f(z̄) mit λ = ${f(lab, 2)} vom Beginn des Abstiegs aus gezählt (W̄ nach ${f(lab * 100, 0)} % von φN3, wie Musterlösung Übungsklausur 3, A 6 c).`
          : `Achtung: Auf dem Aufgabenblatt steht die normierte (steigende) Funktion. Für den Abstieg 1 − f(z̄) nehmen (alle Funktionen des Hilfsblatts sind zentralsymmetrisch zum Wendepunkt).`,
      `Ableitungen: ${yn}'(φ) = −${yn}H/φN3·f'(z̄), ${yn}''(φ) = −${yn}H/φN3²·f''(z̄).`,
    ],
    rechnung: tAb.map((r) => zeileText(r, einheit, true, true)),
    shapes: [
      { t: "poly", pts: kv.filter((p) => p.x >= phiAbar(b) * 0.4 - 1e-6 && p.x <= (phiAbar(b) + pN) * 0.4 + 1e-6), role: "curve" },
      { t: "point", p: P(b, phiAbar(b) + pN * lab, hub * (1 - lab)), label: { letter: "W̄" }, role: "result" },
      ...tAb.map((r): Shape => ({ t: "point", p: P(b, r.phi, r.y), role: "result" })),
    ],
    tools: [],
    focus: focusD,
  });

  // 6. Kennwerte
  const kz = (k: Kennwerte, u: Uebergang) => [
    `Cv = max|f'(z)| = ${f(k.cv, 3)}  (bei z = ${f(k.zv, 2)}; Hilfsblatt ${f(u.hilfsblatt.cv, 2)})`,
    `Ca = max|f''(z)| = ${f(k.ca, 3)}  (bei z = ${f(k.za, 3)}; Hilfsblatt ${f(u.hilfsblatt.ca, 2)})`,
    `Cr = max|f'''(z)| = ${Number.isFinite(k.cr) ? `${f(k.cr, 2)}  (bei z = ${f(k.zr, 2)}, Randwerte geprüft)` : "∞  (Beschleunigungssprung → Ruck unendlich)"}`,
    `CM,stat = Cv = ${f(k.cv, 3)},  CM,dyn = max|f'·f''| = ${f(k.cmdyn, 2)}`,
  ];
  steps.push({
    chip: "Kennwerte",
    title: "Kinematische Kennwerte",
    text: [
      `Kennwerte der normierten Übergangsfunktion: Cv = max|f'|, Ca = max|f''|, Cr = max|f'''|. Beim Ruck die Ränder z = 0 und z = 1 prüfen.`,
      `Cv (= CM,stat) klein: kleines Antriebsmoment bei statischer Last. Ca klein: kleine Massenkräfte. Cr klein: wenig Schwingungsanregung. CM,dyn klein: kleines Antriebsmoment durch Trägheitskräfte.`,
    ],
    rechnung: [`Hubanstieg (${b.an.name}):`, ...kz(kAn, b.an), `Hubabstieg (${b.ab.name}):`, ...kz(kAb, b.ab)],
    shapes: normierteDiagramme(b.an, kAn),
    tools: [],
    focus: [{ x: -8, y: -175 }, { x: 95, y: 5 }],
  });

  // 7. Maximalwerte
  const hubR = heb ? rad(hub) : hub;
  const hubS = heb ? `${f(hubR, 4)} rad` : `${f(hub, 0)} mm`;
  const ue = heb ? ["rad/s", "rad/s²", "rad/s³"] : ["mm/s", "mm/s²", "mm/s³"];
  const max = (k: Kennwerte, pr: number) => ({ v: k.cv * (hubR / pr) * om, a: k.ca * (hubR / pr ** 2) * om ** 2, r: k.cr * (hubR / pr ** 3) * om ** 3 });
  const mAn = max(kAn, pPr), mAb = max(kAb, pNr);
  const zeilenMax = (k: Kennwerte, m: ReturnType<typeof max>, pn: string, pr: number) => [
    `max ${yn}̇ = Cv·${yn}H/${pn}·ω = ${f(k.cv, 3)} · ${hubS}/${f(pr, 4)}${heb ? " rad" : ""} · ${f(om, 3)} s⁻¹ = ${f(m.v, 2)} ${ue[0]}`,
    `max ${yn}̈ = Ca·${yn}H/${pn}²·ω² = ${f(k.ca, 3)} · ${hubS}/(${f(pr, 4)}${heb ? " rad" : ""})² · (${f(om, 3)} s⁻¹)² = ${f(m.a, 2)} ${ue[1]}`,
    Number.isFinite(m.r)
      ? `max Ruck = Cr·${yn}H/${pn}³·ω³ = ${f(k.cr, 2)} · ${hubS}/(${f(pr, 4)}${heb ? " rad" : ""})³ · (${f(om, 3)} s⁻¹)³ = ${f(m.r, 2)} ${ue[2]}`
      : `max Ruck = ∞ (Cr = ∞)`,
  ];
  steps.push({
    chip: "Rechnung",
    title: "Größte Geschwindigkeit, Beschleunigung und Ruck",
    text: [
      `Bei konstanter Antriebsgeschwindigkeit: ${yn}̇ = ${yn}H/φP·f'(z)·ω, ${yn}̈ = ${yn}H/φP²·f''(z)·ω², Ruck = ${yn}H/φP³·f'''(z)·ω³.`,
      heb ? `Winkel ins Bogenmaß umrechnen: ${yn}H = ${f(hubR, 4)} rad, φP1 = ${f(pPr, 4)} rad, φN3 = ${f(pNr, 4)} rad. Sonst stimmen die Einheiten ab der Beschleunigung nicht.` : `Winkel ins Bogenmaß umrechnen: φP1 = ${f(pPr, 4)} rad, φN3 = ${f(pNr, 4)} rad.`,
    ],
    rechnung: [`Hubanstieg:`, ...zeilenMax(kAn, mAn, "φP1", pPr), `Hubabstieg:`, ...zeilenMax(kAb, mAb, "φN3", pNr)],
    shapes: [],
    tools: [],
    focus: [],
  });

  // 8. Vergleich (A 7.4 b)
  if (fan !== fab) {
    const better = (x: number, y: number) => (x < y - 1e-9 ? b.an.name : y < x - 1e-9 ? b.ab.name : "beide gleich");
    steps.push({
      chip: "Vergleich",
      title: "Welche Funktion braucht das kleinere Antriebsmoment?",
      text: [
        `Statische Last (Feder, Gewicht, Nutzkraft): kleineres CM,stat = Cv ist besser → ${better(kAn.cv, kAb.cv)}.`,
        `Trägheitskräfte am Abtrieb: kleineres CM,dyn = max|f'·f''| ist besser → ${better(kAn.cmdyn, kAb.cmdyn)}.`,
      ],
      rechnung: [
        `${b.an.name}: Cv = ${f(kAn.cv, 3)}, CM,dyn = ${f(kAn.cmdyn, 2)}`,
        `${b.ab.name}: Cv = ${f(kAb.cv, 3)}, CM,dyn = ${f(kAb.cmdyn, 2)}`,
      ],
      shapes: [],
      tools: [],
      focus: [],
    });
  }

  const wu = (x: number, i: number) => (Number.isFinite(x) ? `${f(x, 2)} ${ue[i]}` : "∞");
  return {
    steps,
    results: [],
    lengths: [],
    werte: [
      { name: "Cv Anstieg / Abstieg", wert: `${f(kAn.cv, 3)} / ${f(kAb.cv, 3)}` },
      { name: "Ca Anstieg / Abstieg", wert: `${f(kAn.ca, 3)} / ${f(kAb.ca, 3)}` },
      { name: "Cr Anstieg / Abstieg", wert: `${f(kAn.cr, 2)} / ${f(kAb.cr, 2)}` },
      { name: `max ${yn}̇ Anstieg`, wert: wu(mAn.v, 0) },
      { name: `max ${yn}̇ Abstieg`, wert: wu(mAb.v, 0) },
      { name: `max ${yn}̈ Anstieg`, wert: wu(mAn.a, 1) },
      { name: `max ${yn}̈ Abstieg`, wert: wu(mAb.a, 1) },
      { name: "max Ruck Anstieg", wert: wu(mAn.r, 2) },
      { name: "max Ruck Abstieg", wert: wu(mAb.r, 2) },
    ],
  };
}

/** f, f', f'' der normierten Funktion übereinander wie auf dem Hilfsblatt (z: 0…1 → 0…80 mm). */
function normierteDiagramme(u: Uebergang, k: Kennwerte): Shape[] {
  const W = 80;
  const out: Shape[] = [];
  const rows: { y0: number; h: number; fn: (z: number) => number; max: number; name: string; sym: boolean; c: number }[] = [
    { y0: -45, h: 30, fn: u.f, max: 1, name: "f(z)", sym: false, c: 1 },
    { y0: -95, h: 30, fn: u.f1, max: Math.max(k.cv, 1e-9), name: "f'(z)", sym: false, c: k.cv },
    { y0: -150, h: 22, fn: u.f2, max: Math.max(k.ca, 1e-9), name: "f''(z)", sym: true, c: k.ca },
  ];
  for (const r of rows) {
    const yb = r.sym ? r.y0 : r.y0 - r.h / 2;
    const sy = r.sym ? r.h / r.max : r.h / r.max;
    out.push({ t: "arrow", a: { x: 0, y: yb }, b: { x: W + 8, y: yb }, role: "given" });
    out.push({ t: "arrow", a: { x: 0, y: r.sym ? yb - r.h - 4 : yb }, b: { x: 0, y: yb + r.h + 6 }, role: "given" });
    out.push({ t: "text", p: { x: -8, y: yb + r.h + 4 }, text: r.name, role: "given", size: 0.6 });
    out.push({ t: "text", p: { x: W + 12, y: yb }, text: "z", role: "given", size: 0.6 });
    out.push({ t: "text", p: { x: W, y: yb - 3.5 }, text: "1", role: "given", size: 0.5 });
    out.push({ t: "text", p: { x: W / 2, y: yb - 3.5 }, text: "0,5", role: "given", size: 0.5 });
    const pts: Vec[] = [];
    for (let i = 0; i <= 200; i++) { const z = i / 200; pts.push({ x: z * W, y: yb + r.fn(z) * sy }); }
    out.push({ t: "poly", pts, role: "curve" });
    if (r.name !== "f(z)") out.push({ t: "text", p: { x: W * 0.78, y: yb + r.h * 0.9 }, text: `${r.name === "f'(z)" ? "Cv" : "Ca"} = ${f(r.c, 2)}`, role: "result", size: 0.6 });
  }
  return out;
}
