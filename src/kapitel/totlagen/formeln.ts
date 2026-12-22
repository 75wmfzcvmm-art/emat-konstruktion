/**
 * Aufgabentyp: rechnerische Totlagensynthese mit Versetzung e (Übungsklausur 6, Aufgabe 3 a).
 * Formeln I–IV aus der Aufgabe (Hilfsblatt):
 *   IV  cos(2β_a + φ̄_H) = cos φ̄_H − 2 e sin φ̄_H / s_H
 *   I   l₁ = (s_H/2) / cos(φ̄_H/2) · cos(β_a + φ̄_H/2)
 *   II  l₂ = (s_H/2) / sin(φ̄_H/2) · sin(β_a + φ̄_H/2)
 *   III e = (l₁ + l₂) · sin β_a   (Kontrolle)
 */
import { fmt, v } from "../../geometry/vec";
import type { Aufgabentyp, Feld, Shape, Step, Solution, Werte } from "../types";
import { zahl, wahl } from "../types";
import { phiFelder, phiSchritt } from "./klassisch";
import { L } from "./hilfen";

const r = (g: number) => (g * Math.PI) / 180;
const d = (x: number) => (x * 180) / Math.PI;

/** Reiner Rechenkern (alle Längen in derselben Einheit). */
export function formelnRechnen(sH: number, e: number, phiH: number): { A: number; betaA: number; l1: number; l2: number } | null {
  // φ_H < 180° ist das Spiegelbild (A₀ auf der anderen Seite von B_aB_i): mit |φ̄_H| rechnen
  const pb = Math.abs(phiH - 180);
  if (pb < 1e-9) return null;
  const A = Math.cos(r(pb)) - (2 * e * Math.sin(r(pb))) / sH;
  if (Math.abs(A) > 1) return null;
  const betaA = (d(Math.acos(A)) - pb) / 2;
  const l1 = (sH / 2 / Math.cos(r(pb / 2))) * Math.cos(r(betaA + pb / 2));
  const l2 = (sH / 2 / Math.sin(r(pb / 2))) * Math.sin(r(betaA + pb / 2));
  return { A, betaA, l1, l2 };
}

export function loeseFormeln(w: Werte): Solution {
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  const hub = wahl(w, "hub", "schwinge");
  const e = zahl(w, "e", NaN);
  if (!(e >= 0)) return fail("Versetzung e eingeben.");
  let sH: number;
  if (hub === "schwinge") {
    const l3 = zahl(w, "l3"), psi = zahl(w, "psiH");
    if (!(l3 > 0 && psi > 0 && psi < 180)) return fail("l₃ > 0 und 0° < ψ_H < 180° eingeben.");
    sH = 2 * Math.sin(r(psi / 2)) * l3;
    // Skizze: gleichschenkliges Dreieck B₀B_aB_i
    const B0 = v(0, 0), Ba = v(l3 * Math.sin(r(psi / 2)), l3 * Math.cos(r(psi / 2))), Bi = v(-Ba.x, Ba.y);
    const sk: Shape[] = [
      { t: "seg", a: B0, b: Ba, role: "link" }, { t: "seg", a: B0, b: Bi, role: "link" }, { t: "seg", a: Bi, b: Ba, role: "help", dashed: true },
      { t: "point", p: B0, label: L("B", "0"), role: "given" }, { t: "point", p: Ba, label: L("B", "a"), role: "given" }, { t: "point", p: Bi, label: L("B", "i"), role: "given" },
      { t: "angle", c: B0, from: 90 - psi / 2, sweep: psi, r: 12, text: `ψ_H = ${fmt(psi)}°`, role: "help" },
    ];
    steps.push({
      chip: "Rechnung",
      title: "Hublänge s_H aus Schwinge und Schwingwinkel",
      text: [`B₀B_aB_i ist gleichschenklig mit den Schenkeln l₃; die Winkelhalbierende teilt s_H in zwei Hälften.`],
      rechnung: [`s_H = 2 · sin(ψ_H / 2) · l₃ = 2 · sin(${fmt(psi / 2)}°) · ${fmt(l3)} mm = ${fmt(sH, 2)} mm`],
      shapes: sk, tools: [], focus: [B0, Ba, Bi],
    });
  } else {
    sH = zahl(w, "sH");
    if (!(sH > 0)) return fail("Hub s_H eingeben.");
    steps.push({ chip: "Gegeben", title: "Hub s_H", text: [`Die Hublänge ist gegeben: s_H = ${fmt(sH, 2)} mm.`], shapes: [], tools: [], focus: [] });
  }
  const ph = phiSchritt(w);
  if ("error" in ph) return fail(ph.error);
  steps.push(ph.step);
  const phiH = ph.phiH, pbS = phiH - 180, pb = Math.abs(pbS);
  const R = formelnRechnen(sH, e, phiH);
  if (!R) return fail(pb < 1e-9 ? "Bei φ_H = 180° sind die Formeln nicht anwendbar (e = 0, l₁ = s_H/2)." : "cos(2β_a + φ̄_H) liegt außerhalb von [−1; 1] – e ist zu groß für s_H und φ_H.");
  steps.push({
    chip: "Rechnung",
    title: "Winkel β_a (Formel IV)",
    text: [
      `β_a ist der Winkel bei B_a zwischen der Hubgeraden B_aB_i und der gestreckten Lage A₀B_a.`,
      ...(pbS < 0 ? [`φ̄_H = ${fmt(pbS)}° ist negativ: A₀ liegt nur auf der anderen Seite der Hubgeraden (Spiegelbild) – rechne mit |φ̄_H| = ${fmt(pb)}°.`] : []),
    ],
    rechnung: [
      `cos(2β_a + φ̄_H) = cos φ̄_H − 2 · e · sin φ̄_H / s_H = cos(${fmt(pb)}°) − 2 · ${fmt(e)} · sin(${fmt(pb)}°) / ${fmt(sH, 2)} = ${fmt(R.A, 3)} = A`,
      `β_a = (arccos A − φ̄_H) / 2 = (${fmt(d(Math.acos(R.A)), 2)}° − ${fmt(pb)}°) / 2 = ${fmt(R.betaA, 2)}°`,
    ],
    shapes: [], tools: [], focus: [],
  });
  steps.push({
    chip: "Rechnung",
    title: "Kurbel- und Koppellänge (Formeln I und II)",
    text: [`Einsetzen; zur Kontrolle muss Formel III wieder e liefern.`],
    rechnung: [
      `l₁ = (s_H/2) / cos(φ̄_H/2) · cos(β_a + φ̄_H/2) = ${fmt(sH / 2, 2)} / cos(${fmt(pb / 2)}°) · cos(${fmt(R.betaA + pb / 2, 2)}°) = ${fmt(R.l1, 2)} mm`,
      `l₂ = (s_H/2) / sin(φ̄_H/2) · sin(β_a + φ̄_H/2) = ${fmt(sH / 2, 2)} / sin(${fmt(pb / 2)}°) · sin(${fmt(R.betaA + pb / 2, 2)}°) = ${fmt(R.l2, 2)} mm`,
      `Kontrolle III: e = (l₁ + l₂) · sin β_a = ${fmt(R.l1 + R.l2, 2)} · sin(${fmt(R.betaA, 2)}°) = ${fmt((R.l1 + R.l2) * Math.sin(r(R.betaA)), 2)} mm`,
    ],
    shapes: [], tools: [], focus: [],
  });
  return {
    steps,
    results: [],
    lengths: [{ name: "l₁", mm: R.l1 }, { name: "l₂", mm: R.l2 }, { name: "s_H", mm: sH }],
    werte: [
      { name: "s_H", wert: `${fmt(sH, 2)} mm` },
      { name: "φ_H", wert: `${fmt(phiH, 2)}°` },
      { name: "A", wert: fmt(R.A, 3) },
      { name: "β_a", wert: `${fmt(R.betaA, 2)}°` },
      { name: "l₁", wert: `${fmt(R.l1, 2)} mm` },
      { name: "l₂", wert: `${fmt(R.l2, 2)} mm` },
    ],
  };
}

export const formelnTyp: Aufgabentyp = {
  id: "formeln",
  titel: "Rechnerische Totlagensynthese mit e (Formeln I–IV)",
  text: "Kurbel und Koppel aus s_H (bzw. l₃ und ψ_H), e und φ_H ohne Zeichnung: cos(2β_a + φ̄_H) = cos φ̄_H − 2e·sin φ̄_H/s_H – Übungsklausur 6, Aufgabe 3 a.",
  felder: (w) => {
    const f: Feld[] = [{ key: "hub", kind: "wahl", label: "Hub gegeben als …", optionen: [{ wert: "schwinge", text: "Schwingenlänge l₃ und ψ_H" }, { wert: "direkt", text: "Hublänge s_H (Schubkurbel)" }], standard: "schwinge" }];
    if (wahl(w, "hub", "schwinge") === "schwinge") f.push({ key: "l3", kind: "zahl", label: "Schwingenlänge l₃", einheit: "mm" }, { key: "psiH", kind: "zahl", label: "Schwingwinkel ψ_H", einheit: "°" });
    else f.push({ key: "sH", kind: "zahl", label: "Hublänge s_H", einheit: "mm" });
    f.push({ key: "e", kind: "zahl", label: "Versetzung e", einheit: "mm" }, ...phiFelder(w));
    return f;
  },
  loese: loeseFormeln,
  beispiele: [
    {
      id: "uk6-3a",
      titel: "Übungsklausur 6, Aufgabe 3 a",
      text: "Kurbelschwinge: l₃ = 60 mm, ψ_H = 40°, e = 20 mm, t(B_a→B_i)/t(B_i→B_a) = 11/7, Kurbel positiv. Musterlösung: s_H = 41,04 mm, φ_H = 220°, φ̄_H = 40°, A = 0,14, β_a = 21°, l₁ = 16,5 mm, l₂ = 39,35 mm.",
      werte: { hub: "schwinge", l3: 60, psiH: 40, e: 20, phiVorgabe: "zeit", zeit: 11 / 7, dreh: "pos" },
    },
  ],
};
