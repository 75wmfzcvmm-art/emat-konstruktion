/** Aufgabentyp: Totlagen der (versetzten) Schubkurbel rechnerisch (A 4.2 Dosierpumpe, 5. Übung Folien 26–30). */
import { type Vec, add, scale, v, fmt } from "../../geometry/vec";
import type { Aufgabentyp, Shape, Solution, Werte } from "../types";
import { zahl } from "../types";
import { schubkurbel } from "./geo";
import { L } from "./hilfen";

export function loeseSchub(w: Werte): Solution {
  const l1 = zahl(w, "l1"), l2 = zahl(w, "l2"), e = Math.abs(zahl(w, "e")), n = zahl(w, "n");
  const S = schubkurbel(l1, l2, e);
  if (!S) return { steps: [], results: [], lengths: [], error: "Es muss l₁ > 0 und l₂ − l₁ > e gelten, sonst gibt es keine umlaufende Schubkurbel." };
  const omega = (2 * Math.PI * n) / 60;
  const T = n > 0 ? 60 / n : NaN;
  const tAI = (S.phiH / 360) * T; // Ba→Bi bei positiver Drehung
  const tIA = T - tAI;

  // Skizze: Schubgerade senkrecht (x = 0), A0 bei (e, 0), alles auf ~120 mm Höhe skaliert
  const k = 120 / (l1 + l2);
  const A0 = v(e * k, 0);
  const Ba = v(0, S.sa * k), Bi = v(0, S.si * k);
  const dirA = (B: Vec) => scale(add(B, scale(A0, -1)), 1 / Math.hypot(B.x - A0.x, B.y - A0.y));
  const Aa = add(A0, scale(dirA(Ba), l1 * k));
  const Ai = add(A0, scale(dirA(Bi), -l1 * k));
  const sketch: Shape[] = [
    { t: "line", l: { p: v(0, 0), d: v(0, 1) }, role: "help" },
    { t: "arc", c: A0, r: l1 * k, from: 0, to: 360, role: "help" },
    { t: "seg", a: A0, b: Aa, role: "link" }, { t: "seg", a: Aa, b: Ba, role: "link" },
    { t: "seg", a: A0, b: Ai, role: "link", dashed: true }, { t: "seg", a: Ai, b: Bi, role: "link", dashed: true },
    { t: "point", p: A0, label: L("A", "0"), role: "given" },
    { t: "point", p: Ba, label: L("B", "a"), role: "result" }, { t: "point", p: Bi, label: L("B", "i"), role: "result" },
    { t: "point", p: Aa, label: L("A", "a"), role: "result" }, { t: "point", p: Ai, label: L("A", "i"), role: "result" },
  ];
  if (e > 0) sketch.push({ t: "seg", a: v(0, 0), b: A0, role: "help" }, { t: "text", p: v((e * k) / 2, -5), text: `e = ${fmt(e)} mm`, role: "help", size: 0.7 });
  const focus = [A0, Ba, Bi, Ai, v(0, 0)];

  const steps = [
    {
      chip: "Skizze",
      title: "Totlagen skizzieren",
      text: [
        `Obere Kolbenstellung B_a: Kurbel und Koppel gestreckt, A₀B_a = l₂ + l₁ = ${fmt(l1 + l2)} mm.`,
        `Untere Kolbenstellung B_i: überdeckt, A₀B_i = l₂ − l₁ = ${fmt(l2 - l1)} mm.`,
        e > 0 ? `Die Versetzung e = ${fmt(e)} mm ist das Lot von A₀ auf die Schubgerade.` : `e = 0: nicht versetzte Schubkurbel, A₀ liegt auf der Schubgeraden.`,
      ],
      shapes: sketch,
      tools: [],
      focus,
    },
    {
      chip: "Rechnung",
      title: "Winkel β_a, β_i und Hubwinkel φ_H",
      text: [`β ist der Winkel zwischen Koppel bzw. Kurbelgerade und Schubgerade in der jeweiligen Totlage.`],
      rechnung: [
        `sin β_a = e / (l₂ + l₁) = ${fmt(e)} / ${fmt(l1 + l2)} → β_a = ${fmt(S.betaA, 2)}°`,
        `sin β_i = e / (l₂ − l₁) = ${fmt(e)} / ${fmt(l2 - l1)} → β_i = ${fmt(S.betaI, 2)}°`,
        `φ_H = 180° + β_i − β_a = 180° + ${fmt(S.betaI, 2)}° − ${fmt(S.betaA, 2)}° = ${fmt(S.phiH, 2)}°`,
      ],
      shapes: sketch,
      tools: [],
      focus,
    },
    {
      chip: "Rechnung",
      title: "Hub s_H und obere Kolbenstellung s_A",
      text: [`s wird von A₀ aus parallel zur Schubgeraden gemessen (Lotfußpunkt von A₀).`],
      rechnung: [
        `s_a = √((l₁ + l₂)² − e²) = √(${fmt(l1 + l2)}² − ${fmt(e)}²) = ${fmt(S.sa, 2)} mm`,
        `s_i = √((l₂ − l₁)² − e²) = √(${fmt(l2 - l1)}² − ${fmt(e)}²) = ${fmt(S.si, 2)} mm`,
        `s_H = s_a − s_i = ${fmt(S.sH, 2)} mm`,
      ],
      shapes: sketch,
      tools: [],
      focus,
    },
    {
      chip: "Rechnung",
      title: "Zeiten für Ansaugen und Ausstoßen",
      text: [
        `Ansaugen = Kolben von oben (B_a) nach unten (B_i), Ausstoßen = zurück.`,
        `Positive Drehrichtung: von A_a nach A_i dreht die Kurbel um φ_H; negative Drehrichtung: um 360° − φ_H.`,
      ],
      rechnung: n > 0
        ? [
          `ω₁₀ = 2π · n / 60 = 2π · ${fmt(n, 0)} / 60 s = ${fmt(omega, 2)} 1/s, eine Umdrehung T = ${fmt(T, 2)} s`,
          `positiv: t_e = φ_H / ω₁₀ = ${fmt(S.phiH, 2)}° · π/180° / ${fmt(omega, 2)} = ${fmt(tAI, 2)} s, t_a = (360° − φ_H) / ω₁₀ = ${fmt(tIA, 2)} s`,
          `negativ: t_e = ${fmt(tIA, 2)} s, t_a = ${fmt(tAI, 2)} s`,
        ]
        : [`Drehzahl n eingeben, um die Zeiten zu berechnen.`],
      shapes: sketch,
      tools: [],
      focus,
    },
  ];
  const werte = [
    { name: "β_a", wert: `${fmt(S.betaA, 2)}°` },
    { name: "β_i", wert: `${fmt(S.betaI, 2)}°` },
    { name: "φ_H", wert: `${fmt(S.phiH, 2)}°` },
    { name: "s_A = s_a (obere Stellung)", wert: `${fmt(S.sa, 2)} mm` },
    { name: "s_i", wert: `${fmt(S.si, 2)} mm` },
    { name: "Hub s_H", wert: `${fmt(S.sH, 2)} mm` },
  ];
  if (n > 0) werte.push({ name: "t_e / t_a (positiv)", wert: `${fmt(tAI, 2)} s / ${fmt(tIA, 2)} s` }, { name: "t_e / t_a (negativ)", wert: `${fmt(tIA, 2)} s / ${fmt(tAI, 2)} s` });
  return { steps, results: [], lengths: [], werte };
}

export const schubTyp: Aufgabentyp = {
  id: "schubkurbel",
  titel: "Schubkurbel rechnerisch: Hub, Hubwinkel, Zeiten",
  text: "Versetzte und nicht versetzte Schubkurbel: β_a, β_i, φ_H, s_a, s_i, s_H und die Zeiten bei beiden Drehrichtungen – A 4.2 Dosierpumpe.",
  felder: () => [
    { key: "l1", kind: "zahl", label: "Kurbellänge l₁", einheit: "mm" },
    { key: "l2", kind: "zahl", label: "Koppellänge l₂", einheit: "mm" },
    { key: "e", kind: "zahl", label: "Versetzung e", einheit: "mm", standard: 0 },
    { key: "n", kind: "zahl", label: "Drehzahl n", einheit: "1/min", standard: 0 },
  ],
  loese: loeseSchub,
  beispiele: [
    { id: "a42-e0", titel: "A 4.2 Dosierpumpe, e = 0", text: "5. Übung, Folie 27: l₁ = 75 mm, l₂ = 350 mm, e = 0, n = 30 1/min. Erwartet: s_H = 2 l₁ = 150 mm, φ_H = 180°, s_A = 425 mm, t_e = t_a = 1 s.", werte: { l1: 75, l2: 350, e: 0, n: 30 } },
    { id: "a42-e150", titel: "A 4.2 Dosierpumpe, e = 150 mm", text: "5. Übung, Folien 28/30: l₁ = 75 mm, l₂ = 350 mm, e = 150 mm, n = 30 1/min. Musterlösung: β_a = 20°, β_i = 33°, φ_H = 193° (aus gerundeten β), positiv t_e = 1,07 s, t_a = 0,93 s; negativ umgekehrt.", werte: { l1: 75, l2: 350, e: 150, n: 30 } },
  ],
};
