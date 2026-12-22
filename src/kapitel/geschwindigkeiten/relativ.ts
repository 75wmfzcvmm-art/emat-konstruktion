/**
 * Aufgabentyp „Satz der Relativgeschwindigkeiten“ (Übungsklausuren 1 A4, 3 A4c, 7 A5a):
 *   v_X,i0 = v_X,j0 + v_X,ij
 * X ist ein Punkt der Ebene i. Die Führungsebene j dreht mit ω_j0 um ihren Pol P_j0 (denk sie dir bis X
 * vergrößert), die Relativbewegung von i gegenüber j ist eine Drehung um den Relativpol P_ij.
 * Richtungen: v_X,j0 ⊥ P_j0X (Betrag bekannt), v_X,ij ⊥ P_ijX, v_X,i0 ⊥ P_i0X → Schnitt der Wirkungslinien.
 */
import type { Aufgabentyp, Feld, Werte, Solution, Step, Shape, Vec, Label } from "../types";
import { punkt, zahl, wahl } from "../types";
import { add, sub, scale, len, dist, norm, perp, angleOf, cross, fmt } from "../../geometry/vec";
import { intersect, lineThrough } from "../../geometry/primitives";
import { pretty } from "../../geometry/recipe";

const K_MM = 25.4 / 72;
/** PDF-Punkt (pt, y nach unten) → Papier-mm (y nach oben). */
const pt = (x: number, y: number, h = 841.92): Vec => ({ x: x * K_MM, y: (h - y) * K_MM });
const L = (letter: string, sub?: string): Label => ({ letter, sub });
const nm = (l: Label) => pretty(l);
const mm = (x: number) => `${fmt(x)} mm`;
const mms = (x: number) => `${fmt(x, Math.abs(x) < 10 ? 2 : 1)} mm/s`;
const sinn = (w: number) => (w >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn");
const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

type Pol = { p: Vec; l: Label };

export type RelVErg = {
  vj: Vec; vij: Vec; vi: Vec;
  wi: number; wij: number;
  /** Pfeilspitzen in Papier-mm */
  tipJ: Vec; tipI: Vec;
};

/** Reiner Rechenkern (für Tests): physikalische Vektoren in mm/s, Lagen in Papier-mm, m = Maßstabszahl. */
export function relativV(X: Vec, Pj0: Vec, wj: number, Pij: Vec, Pi0: Vec, m: number): RelVErg | string {
  const rj = sub(X, Pj0), rij = sub(X, Pij), ri = sub(X, Pi0);
  if (len(rj) < 1e-6) return "X liegt im Pol der Führungsebene – dann ist v_X,j0 = 0; wähle einen anderen Punkt.";
  if (len(rij) < 1e-6 || len(ri) < 1e-6) return "X liegt in einem Pol – die Richtung der Geschwindigkeit ist dort nicht bestimmt.";
  const vj = scale(perp(rj), wj * m);
  const dij = norm(perp(rij)), di = norm(perp(ri));
  const c = cross(dij, di);
  if (Math.abs(c) < 1e-9) return "Die Wirkungslinien von v_X,ij und v_X,i0 sind parallel (X, P_ij und P_i0 liegen auf einer Geraden) – kein Schnittpunkt.";
  // vj + s·dij = t·di  →  löse 2×2
  const s = cross(sub({ x: 0, y: 0 }, vj), di) / cross(dij, di);
  const vij = scale(dij, s);
  const vi = add(vj, vij);
  const wi = cross(ri, vi) / (len(ri) ** 2 * m);
  const wij = cross(rij, vij) / (len(rij) ** 2 * m);
  return { vj, vij, vi, wi, wij, tipJ: X, tipI: X };
}

function felder(w: Werte): Feld[] {
  const vg = wahl(w, "form", "viergelenk") === "viergelenk";
  const f: Feld[] = [
    {
      key: "form", kind: "wahl", label: "Getriebe", standard: "viergelenk",
      optionen: [
        { wert: "viergelenk", text: "Viergelenk A₀ABB₀ – Pole konstruiert die App" },
        { wert: "pole", text: "Beliebig – Pole selbst antippen (z. B. vom Lösungsblatt)" },
      ],
    },
  ];
  if (vg) {
    f.push(
      { key: "A0", kind: "punkt", label: "A₀ (Drehpunkt Kurbel 1)" },
      { key: "A", kind: "punkt", label: "A (Kurbel 1 – Koppel 2)" },
      { key: "B", kind: "punkt", label: "B (Koppel 2 – Schwinge 3)" },
      { key: "B0", kind: "punkt", label: "B₀ (Drehpunkt Schwinge 3)" },
      {
        key: "ebene", kind: "wahl", label: "Gesuchter Punkt", standard: "B",
        optionen: [
          { wert: "B", text: "B als Punkt der Schwinge 3: v_B30 = v_B10 + v_B31" },
          { wert: "K", text: "Koppelpunkt K: v_K20 = v_K10 + v_K21" },
        ],
      },
    );
    if (wahl(w, "ebene", "B") === "K") f.push({ key: "K", kind: "punkt", label: "K (Punkt der Koppel 2)" });
    f.push({ key: "w", kind: "zahl", label: "ω₁₀ der Kurbel", einheit: "1/s", standard: 1, hint: "+ gegen den Uhrzeigersinn" });
  } else {
    f.push(
      { key: "xbuch", kind: "wahl", label: "Name des gesuchten Punkts", standard: "K", optionen: ["K", "B", "C", "D", "E", "F", "X"].map((b) => ({ wert: b, text: b })) },
      { key: "X", kind: "punkt", label: "gesuchter Punkt (z. B. Koppelpunkt K)" },
      { key: "Pj0", kind: "punkt", label: "Pⱼ₀ (Drehpol der Führungsebene j, z. B. E₀ = P₅₀)" },
      { key: "Pij", kind: "punkt", label: "Pᵢⱼ (Relativpol, z. B. P₃₅)" },
      { key: "Pi0", kind: "punkt", label: "Pᵢ₀ (Momentanpol der Ebene i, z. B. P₃₀)" },
      { key: "i", kind: "zahl", label: "Nummer der Ebene i von X", standard: 3 },
      { key: "j", kind: "zahl", label: "Nummer der Führungsebene j", standard: 1 },
      { key: "w", kind: "zahl", label: "ωⱼ₀ der Führungsebene", einheit: "1/s", standard: 1, hint: "+ gegen den Uhrzeigersinn" },
    );
  }
  f.push(
    { key: "kv", kind: "zahl", label: "Mv", einheit: "mm je mm/s", standard: 1, hint: "„Mv 1:4“ → 0,25; „Mv 2:1“ → 2" },
    { key: "m", kind: "zahl", label: "Zeichenmaßstab M = 1 :", standard: 1 },
    { key: "uebers", kind: "zahl", label: "nachgeschaltete Übersetzung i (optional)", standard: 0, hint: "z. B. 7 für i₆₀/₃₀ = 7 in Übungsklausur 1; 0 = keine" },
  );
  return f;
}

function loese(w: Werte): Solution {
  const vg = wahl(w, "form", "viergelenk") === "viergelenk";
  const m = zahl(w, "m", 1), kv = zahl(w, "kv", 1), wj = zahl(w, "w", NaN), ue = zahl(w, "uebers", 0);
  if (!(m > 0) || !(kv > 0)) return leer("Maßstäbe M und Mv müssen größer als 0 sein.");
  if (!Number.isFinite(wj) || wj === 0) return leer("Bitte ω der Führungsebene eingeben (≠ 0).");
  const steps: Step[] = [];
  let X: Pol, Pj: Pol, Pij: Pol, Pi: Pol, i: string, j: string;
  const shapes0: Shape[] = [];
  if (vg) {
    const a0 = punkt(w, "A0"), a = punkt(w, "A"), b = punkt(w, "B"), b0 = punkt(w, "B0");
    if (!a0 || !a || !b || !b0) return leer("Bitte A₀, A, B und B₀ eingeben.");
    const ebK = wahl(w, "ebene", "B") === "K";
    const k = punkt(w, "K");
    if (ebK && !k) return leer("Bitte den Koppelpunkt K eingeben.");
    shapes0.push(
      { t: "seg", a: a0, b: a, role: "link" }, { t: "seg", a, b, role: "link" }, { t: "seg", a: b0, b, role: "link" },
      ...(k && ebK ? [{ t: "seg", a, b: k, role: "link" } as Shape, { t: "seg", a: b, b: k, role: "link" } as Shape] : []),
      { t: "point", p: a0, label: L("A", "0"), role: "given" }, { t: "point", p: a, label: L("A"), role: "given" },
      { t: "point", p: b, label: L("B"), role: "given" }, { t: "point", p: b0, label: L("B", "0"), role: "given" },
      ...(k && ebK ? [{ t: "point", p: k, label: L("K"), role: "given" } as Shape] : []),
    );
    j = "1";
    Pj = { p: a0, l: L("P", "10") };
    if (ebK) {
      i = "2";
      const p20 = intersect(lineThrough(a0, a), lineThrough(b0, b));
      if (!p20) return leer("A₀A und B₀B sind parallel – P₂₀ liegt im Unendlichen; dann bewegt sich die Koppel momentan rein translatorisch.");
      X = { p: k!, l: L("K") };
      Pij = { p: a, l: L("P", "21") };
      Pi = { p: p20, l: L("P", "20") };
      steps.push({
        chip: "Pole", title: "Pole P₂₀ und P₂₁ bestimmen",
        text: [
          "P₂₁ = A (Gelenk zwischen Kurbel 1 und Koppel 2). P₁₀ = A₀, P₃₀ = B₀, P₂₃ = B.",
          "P₂₀ liegt auf P₂₁P₁₀ (Gerade AA₀) und auf P₂₃P₃₀ (Gerade BB₀): Lineal an A₀A und an B₀B anlegen, beide Geraden verlängern, Schnittpunkt ist P₂₀.",
        ],
        shapes: [...shapes0, { t: "line", l: lineThrough(a0, a), role: "help" }, { t: "line", l: lineThrough(b0, b), role: "help" }, { t: "point", p: p20, label: L("P", "20"), role: "result" }],
        tools: [{ t: "lineal", a: a0, b: p20 }],
        focus: [a0, a, b, b0, p20, k!],
      });
    } else {
      i = "3";
      const p31 = intersect(lineThrough(a0, b0), lineThrough(a, b));
      if (!p31) return leer("A₀B₀ und AB sind parallel – P₃₁ liegt im Unendlichen.");
      X = { p: b, l: L("B") };
      Pij = { p: p31, l: L("P", "31") };
      Pi = { p: b0, l: L("P", "30") };
      steps.push({
        chip: "Pole", title: "Relativpol P₃₁ bestimmen",
        text: [
          "Bekannt: P₁₀ = A₀, P₃₀ = B₀, P₁₂ = A, P₂₃ = B.",
          "P₃₁ liegt auf P₃₀P₁₀ (Gerade B₀A₀) und auf P₃₂P₂₁ (Gerade BA): beide Geraden mit dem Lineal verlängern, Schnittpunkt ist P₃₁.",
        ],
        shapes: [...shapes0, { t: "line", l: lineThrough(a0, b0), role: "help" }, { t: "line", l: lineThrough(a, b), role: "help" }, { t: "point", p: p31, label: L("P", "31"), role: "result" }],
        tools: [{ t: "lineal", a: b, b: p31 }],
        focus: [a0, a, b, b0, p31],
      });
    }
  } else {
    const x = punkt(w, "X"), pj = punkt(w, "Pj0"), pij = punkt(w, "Pij"), pi = punkt(w, "Pi0");
    if (!x || !pj || !pij || !pi) return leer("Bitte X, Pⱼ₀, Pᵢⱼ und Pᵢ₀ eingeben.");
    i = String(Math.round(zahl(w, "i", 3)));
    j = String(Math.round(zahl(w, "j", 1)));
    X = { p: x, l: L(wahl(w, "xbuch", "K")) };
    Pj = { p: pj, l: L("P", `${j}0`) };
    Pij = { p: pij, l: L("P", `${i}${j}`) };
    Pi = { p: pi, l: L("P", `${i}0`) };
    shapes0.push(...[X, Pj, Pij, Pi].map((q) => ({ t: "point", p: q.p, label: q.l, role: "given" }) as Shape));
    steps.push({
      chip: "Pole", title: "Pole eintragen",
      text: [
        `Die Pole ${nm(Pj.l)}, ${nm(Pij.l)} und ${nm(Pi.l)} hast du vorher mit Aronhold-Kennedy bestimmt (Polplan).`,
        `Verbinde ${nm(X.l)} mit jedem der drei Pole durch eine dünne Hilfslinie – die Geschwindigkeiten stehen jeweils senkrecht darauf.`,
      ],
      shapes: [...shapes0, ...[Pj, Pij, Pi].map((q) => ({ t: "seg", a: X.p, b: q.p, role: "help", dashed: true }) as Shape)],
      tools: [],
      focus: [X.p, Pj.p, Pij.p, Pi.p],
    });
  }
  const r = relativV(X.p, Pj.p, wj, Pij.p, Pi.p, m);
  if (typeof r === "string") return { steps, results: [], lengths: [], error: r };
  const x = nm(X.l), xs = X.l.letter;
  const nJ = `v_${xs}${j}0`, nIJ = `v_${xs}${i}${j}`, nI = `v_${xs}${i}0`;
  const lJ = L("v", `${xs}${j}0`), lIJ = L("v", `${xs}${i}${j}`), lI = L("v", `${xs}${i}0`);
  const tipJ = add(X.p, scale(r.vj, kv)), tipI = add(X.p, scale(r.vi, kv));
  const lXPj = dist(X.p, Pj.p) * m, lXPij = dist(X.p, Pij.p) * m, lXPi = dist(X.p, Pi.p) * m;
  const wN = `ω${j === "1" ? "₁₀" : pretty(L("", `${j}0`))}`;
  steps.push({
    chip: "Führung", title: `${nJ}: ${x} als Punkt der Führungsebene ${j}`,
    text: [
      `Denk dir die Ebene ${j} bis ${x} vergrößert. Sie dreht mit ${wN} = ${fmt(wj, 2)} s⁻¹ (${sinn(wj)}) um ${nm(Pj.l)}.`,
      `${nJ} steht senkrecht auf ${nm(Pj.l)}${x}: Geodreieck mit der Mittellinie auf ${nm(Pj.l)}${x}, Nullpunkt in ${x}, in Drehrichtung ${mm(len(r.vj) * kv)} abtragen.`,
    ],
    rechnung: [
      `${nJ} = |${wN}| · ${nm(Pj.l)}${x} = ${fmt(Math.abs(wj), 2)} s⁻¹ · ${mm(lXPj)} = ${mms(len(r.vj))}`,
      `Pfeillänge = ${mms(len(r.vj))} · Mv = ${mm(len(r.vj) * kv)}`,
    ],
    shapes: [...shapes0, { t: "seg", a: X.p, b: Pj.p, role: "help", dashed: true }, { t: "arrow", a: X.p, b: tipJ, role: "velocity", label: lJ }],
    tools: [{ t: "geodreieck", origin: X.p, dir: angleOf(X.p, tipJ) }],
    focus: [X.p, Pj.p, tipJ],
  });
  const dIJ = norm(perp(sub(X.p, Pij.p))), dI = norm(perp(sub(X.p, Pi.p)));
  steps.push({
    chip: "Plan", title: `${nI} = ${nJ} + ${nIJ} – Wirkungslinien schneiden`,
    text: [
      `Durch die Spitze von ${nJ}: Wirkungslinie von ${nIJ}, senkrecht zu ${nm(Pij.l)}${x} (Relativdrehung um ${nm(Pij.l)}).`,
      `Durch ${x} selbst: Wirkungslinie von ${nI}, senkrecht zu ${nm(Pi.l)}${x} (Absolutdrehung um ${nm(Pi.l)}).`,
      `Der Schnittpunkt ist die Spitze von ${nI}. ${nIJ} reicht von der Spitze von ${nJ} bis dorthin.`,
      "Beide Lote mit dem Geodreieck: Mittellinie auf die Verbindungsgerade zum Pol legen, an der langen Kante zeichnen.",
    ],
    rechnung: [
      `${nIJ} = ${mm(len(r.vij) * kv)} abgemessen → ${mms(len(r.vij))}`,
      `${nI} = ${mm(len(r.vi) * kv)} abgemessen → ${mms(len(r.vi))}`,
    ],
    shapes: [
      ...shapes0,
      { t: "arrow", a: X.p, b: tipJ, role: "velocity", label: lJ },
      { t: "line", l: { p: tipJ, d: dIJ }, role: "help" },
      { t: "line", l: { p: X.p, d: dI }, role: "help" },
      { t: "seg", a: X.p, b: Pij.p, role: "help", dashed: true },
      { t: "seg", a: X.p, b: Pi.p, role: "help", dashed: true },
      { t: "arrow", a: tipJ, b: tipI, role: "velocity", label: lIJ },
      { t: "arrow", a: X.p, b: tipI, role: "result", label: lI },
    ],
    tools: [{ t: "geodreieck", origin: tipJ, dir: angleOf({ x: 0, y: 0 }, dIJ) }],
    focus: [X.p, tipJ, tipI, Pij.p, Pi.p],
  });
  const iN = pretty(L("ω", `${i}0`)), ijN = pretty(L("ω", `${i}${j}`));
  const rech = [
    `|${iN}| = ${nI} / ${nm(Pi.l)}${x} = ${mms(len(r.vi))} / ${mm(lXPi)} = ${fmt(Math.abs(r.wi), 3)} s⁻¹ (${sinn(r.wi)})`,
    `|${ijN}| = ${nIJ} / ${nm(Pij.l)}${x} = ${mms(len(r.vij))} / ${mm(lXPij)} = ${fmt(Math.abs(r.wij), 3)} s⁻¹`,
    `Kontrolle: ${ijN} = ${iN} − ${wN} = ${fmt(r.wi - wj, 3)} s⁻¹`,
  ];
  const werte = [
    { name: nJ, wert: mms(len(r.vj)) },
    { name: nIJ, wert: mms(len(r.vij)) },
    { name: nI, wert: mms(len(r.vi)) },
    { name: iN, wert: `${fmt(r.wi, 3)} s⁻¹` },
    { name: ijN, wert: `${fmt(r.wij, 3)} s⁻¹` },
  ];
  if (ue) {
    rech.push(`nachgeschaltete Übersetzung: ω_ab = i · |${iN}| = ${fmt(ue)} · ${fmt(Math.abs(r.wi), 3)} s⁻¹ = ${fmt(ue * Math.abs(r.wi), 2)} s⁻¹`);
    werte.push({ name: "i · ω", wert: `${fmt(ue * Math.abs(r.wi), 2)} s⁻¹` });
  }
  steps.push({
    chip: "Rechnung", title: "Winkelgeschwindigkeiten ausrechnen",
    text: ["Absolut- und Relativwinkelgeschwindigkeit: Geschwindigkeit durch den Abstand zum zugehörigen Pol teilen."],
    rechnung: rech,
    shapes: [...shapes0, { t: "arrow", a: X.p, b: tipI, role: "result", label: lI }],
    tools: [],
    focus: [X.p, tipI, Pi.p],
  });
  return {
    steps,
    results: [{ label: X.l, p: X.p, text: `${nI} = ${mms(len(r.vi))}` }],
    lengths: [
      { name: `Pfeil ${nJ}`, mm: len(r.vj) * kv },
      { name: `Pfeil ${nIJ}`, mm: len(r.vij) * kv },
      { name: `Pfeil ${nI}`, mm: len(r.vi) * kv },
    ],
    werte,
  };
}

// Übungsklausur 1, Aufgabe 4 (ML S. 7, Vektorpfade): A₀, B₀, B_W und die beiden Kurbellagen A_W / A_W̄
const K1 = { A0: pt(332.52, 246.3), B0: pt(374.42, 452.2), B: pt(191.97, 394.6), AW: pt(376.02, 307.6), AWq: pt(269.07, 206.05) };
// Übungsklausur 7, Aufgabe 5a (ML S. 13, Rasterbild ≈ 150 dpi, ±0,3 mm)
const K7 = { A0: pt(108.26, 455.6), A: pt(170.9, 380.34), B: pt(299.12, 432.52), B0: pt(306.38, 456.84), K: pt(433.0, 515.92) };
// Übungsklausur 3, Aufgabe 4c (ML S. 17, Rasterbild ≈ 150 dpi, ±0,3 mm)
const K3 = { K: pt(147.2, 645.0), E0: pt(419.34, 389.46), P35: pt(383.5, 617.0), P30: pt(399.6, 515.3) };

export const BSP_RELATIV = { K1, K7, K3, pt };

export const relativ: Aufgabentyp = {
  id: "relativ",
  titel: "Satz der Relativgeschwindigkeiten",
  text: "v_X,i0 = v_X,j0 + v_X,ij mit Führungsebene j und Relativpol P_ij – Viergelenk (Pole konstruiert) oder beliebiges Getriebe mit angetippten Polen (Übungsklausur 1 A4, 3 A4c, 7 A5a).",
  felder,
  loese,
  beispiele: [
    {
      id: "uk1a4w",
      titel: "Übungsklausur 1, Aufgabe 4 a (Lage W)",
      text: "ML S. 7 (Vektorpfade), M 1:1, ω = 2 rad/s, i₆₀/₃₀ = 7, Kurbellage A_W (rechts). Musterlösung: v_B_W = 78 mm/s, γ̇₆''₀ = 7 · 78/67,5 = 8,08 s⁻¹. Mv frei gewählt (1:1).",
      werte: { form: "viergelenk", A0: K1.A0, A: K1.AW, B: K1.B, B0: K1.B0, ebene: "B", w: 2, kv: 1, m: 1, uebers: 7 },
    },
    {
      id: "uk1a4wq",
      titel: "Übungsklausur 1, Aufgabe 4 a (Lage W̄)",
      text: "Wie Lage W, aber Kurbellage A_W̄ (links oben). Musterlösung: v_B_W̄ = 52 mm/s, γ̇₆''₀ = 7 · 52/67,5 = 5,39 s⁻¹.",
      werte: { form: "viergelenk", A0: K1.A0, A: K1.AWq, B: K1.B, B0: K1.B0, ebene: "B", w: 2, kv: 1, m: 1, uebers: 7 },
    },
    {
      id: "uk7a5",
      titel: "Übungsklausur 7, Aufgabe 5 a (Koppelpunkt K₁)",
      text: "ML S. 13 (Rasterbild, Punkte ±0,3 mm), M 1:1, Mv 1:1, ω₁₀ = 1 rad/s gegen den Uhrzeigersinn. Nur das Viergelenk A₀ABB₀ mit K₁ auf der Koppel 2 wird gebraucht. Musterlösung: |v_K1| = 84,00 mm/s, i₂₀/₁₀ = −0,75.",
      werte: { form: "viergelenk", A0: K7.A0, A: K7.A, B: K7.B, B0: K7.B0, ebene: "K", K: K7.K, w: 1, kv: 1, m: 1, uebers: 0 },
    },
    {
      id: "uk3a4c",
      titel: "Übungsklausur 3, Aufgabe 4 c (v_K30)",
      text: "ML S. 17 (Rasterbild, ±0,3 mm), Pole P₅₀ = E₀, P₃₅, P₃₀ vom Lösungsblatt, n₅₀ = −20 min⁻¹ → ω₅₀ = −2,09 s⁻¹, M 1:1, Mv 1:4. Musterlösung: v_K50 = 274,8 mm/s (68,7 mm), v_K35 = 223 mm/s, v_K30 = 473 mm/s (118,2 mm).",
      werte: { form: "pole", xbuch: "K", X: K3.K, Pj0: K3.E0, Pij: K3.P35, Pi0: K3.P30, i: 3, j: 5, w: -2.094, kv: 0.25, m: 1, uebers: 0 },
    },
  ],
};
