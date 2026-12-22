/**
 * Aufgabentyp: Alt'sche Totlagensynthese (6. Übung, Folien 4–9, 14–15, 27–29; A 4.5 d/e, A 4.7).
 * Grundvorgabe: Gestell A₀B₀ (l₄), ψ_H, φ_H; dazu φ_a, l₁, l₂, l₃ oder „größtes μ_min“.
 */
import { type Vec, add, dist, angleOf, fmt, v, wrap180, norm } from "../../geometry/vec";
import { lineThrough, intersect } from "../../geometry/primitives";
import type { Aufgabentyp, Feld, Shape, Step, Solution, Werte } from "../types";
import { punkt, zahl, wahl } from "../types";
import { altLoesen, altKreise, altBereich, altLage, uebertragung, totlagen, dirVec, type AltBedingung } from "./geo";
import { L, grad, massFelder, massAus, aufPapier, laenge, echtTxt, echt, mittelsenkrechte, winkelSchritt, kreis, bogen } from "./hilfen";
import { phiFelder, phiSchritt } from "./klassisch";

/** Strahl der Geraden durch o mit Richtung d, dessen Winkel zur Bezugsrichtung ref betragsmäßig am nächsten an soll liegt. */
function strahl(d: number, ref: number, soll: number): number {
  const a = wrap180(d - ref), b = wrap180(d + 180 - ref);
  return Math.abs(Math.abs(a) - soll) <= Math.abs(Math.abs(b) - soll) ? a : b;
}

export function loeseAlt(w: Werte): Solution {
  const M = massAus(w);
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  const A0 = punkt(w, "A0"), B0 = punkt(w, "B0");
  if (!A0 || !B0) return fail("A₀ und B₀ fehlen.");
  const psiH = zahl(w, "psiH", NaN);
  if (!(psiH > 0 && psiH < 180)) return fail("0° < ψ_H < 180° eingeben.");
  const s = wahl(w, "psiSinn", "pos") === "pos" ? 1 : -1;
  const l4 = dist(A0, B0);
  const g = angleOf(A0, B0);
  const A0L = L("A", "0"), B0L = L("B", "0");

  steps.push({
    chip: "Gegeben",
    title: "Gestell A₀B₀ und x-Achse",
    text: [
      `Gestellgerade durch A₀ und B₀ ziehen (x-Achse, positiv von A₀ nach B₀). l₄ = A₀B₀ = ${laenge(M, l4)}.`,
      `Alt'sche Totlagensynthese: Grundvorgabe l₄ und ψ_H, dazu φ_H und eine weitere Größe.`,
    ],
    shapes: [{ t: "point", p: A0, label: A0L, role: "given" }, { t: "point", p: B0, label: B0L, role: "given" }, { t: "line", l: lineThrough(A0, B0), role: "help" }],
    tools: [{ t: "lineal", a: A0, b: B0 }],
    focus: [A0, B0],
  });
  const ph = phiSchritt(w);
  if ("error" in ph) return fail(ph.error);
  steps.push(ph.step);
  const phiH = ph.phiH;

  const ber = altBereich(A0, B0, phiH, psiH, s as 1 | -1);
  if (ber.length === 0) return fail("Mit diesen Vorgaben gibt es keine Kurbelschwinge (Drehsinn von ψ_H prüfen).");
  const [lo, hi] = ber.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
  const K = altKreise(A0, B0, phiH, psiH, s as 1 | -1, [lo + (hi - lo) * 0.2, (lo + hi) / 2, lo + (hi - lo) * 0.8]);
  if (!K) return fail("Hilfskreise lassen sich nicht bestimmen.");

  // Schritt 1: R
  const aA = strahl(angleOf(A0, K.R), g, phiH / 2);
  const aB = strahl(angleOf(B0, K.R), g, psiH / 2);
  steps.push(winkelSchritt(A0, A0L, g, "der Gestellgeraden (Richtung B₀)", aA, "φ_H/2", "Schritt 1a: φ_H/2 in A₀ antragen"));
  steps.push(winkelSchritt(B0, B0L, g, "der Gestellgeraden (Richtung von A₀ weg)", aB, "ψ_H/2", "Schritt 1b: ψ_H/2 in B₀ antragen", ["Die beiden Geraden schneiden sich im Punkt R."]));
  steps[steps.length - 1].shapes.push({ t: "point", p: K.R, label: L("R"), role: "help" });
  steps[steps.length - 1].focus.push(K.R, A0);

  // kAa: Thaleskreis über A0R
  const RL = L("R");
  const ms = mittelsenkrechte(A0, A0L, K.R, RL);
  steps.push(...ms.steps);
  steps.push({
    chip: "Konstruktion",
    title: "Schritt 2: Kreis k_Aa (Lagen von A_a)",
    text: [
      `Die Mittelsenkrechte schneidet A₀R in M_Aa (Mitte von A₀R).`,
      `Zirkel in M_Aa einstechen, auf A₀ öffnen (r = ${fmt(K.rAa)} mm) und k_Aa schlagen. Er geht durch A₀ und R (Thaleskreis).`,
    ],
    shapes: [{ t: "point", p: K.MAa, label: L("M", "Aa"), role: "help" }, kreis(K.MAa, K.rAa, "curve")],
    tools: [{ t: "zirkel", center: K.MAa, r: K.rAa, at: angleOf(K.MAa, A0) }],
    focus: [A0, K.R, K.MAa],
  });
  steps.push({
    chip: "Konstruktion",
    title: "Schritt 3: Kreis k_Ba (Lagen von B_a)",
    text: [
      `Die Mittelsenkrechte von A₀R schneidet die Gerade B₀R in M_Ba.`,
      `Zirkel in M_Ba einstechen, auf R öffnen (r = ${fmt(K.rBa)} mm) und k_Ba schlagen – er geht auch durch A₀.`,
    ],
    shapes: [{ t: "line", l: lineThrough(B0, K.R), role: "help" }, { t: "point", p: K.MBa, label: L("M", "Ba"), role: "help" }, kreis(K.MBa, K.rBa, "curve")],
    tools: [{ t: "zirkel", center: K.MBa, r: K.rBa, at: angleOf(K.MBa, K.R) }],
    focus: [A0, B0, K.R, K.MBa],
  });

  // Zusatzbedingung
  const art = wahl(w, "zusatz", "phia") as AltBedingung["art"];
  const roh = zahl(w, "zusatzWert", NaN);
  if (art !== "mu" && !Number.isFinite(roh)) return fail("Wert der Zusatzgröße fehlt.");
  const wert = art === "phia" || art === "mu" ? roh : aufPapier(M, roh);
  const sols = altLoesen(A0, B0, phiH, psiH, s as 1 | -1, { art, wert });
  if (sols.length === 0) return fail(`Keine Kurbelschwinge erfüllt die Zusatzgröße. Gültiger Bereich für φ_a: ${ber.map(([a, b]) => `${fmt(a)}° … ${fmt(b)}°`).join(", ")}.`);
  const idx = Math.min(sols.length - 1, Math.max(0, Math.round(zahl(w, "loesung", 1)) - 1));
  const X = sols[idx];
  const mehr = sols.length > 1 ? ` Es gibt ${sols.length} Lösungen, hier Nr. ${idx + 1}.` : "";
  const ray = { p: A0, d: dirVec(g + X.phia) };
  const AaL = L("A", "a"), BaL = L("B", "a");
  const ptsAB: Shape[] = [
    { t: "line", l: ray, role: "help" },
    { t: "point", p: X.Aa, label: AaL, role: "result" },
    { t: "point", p: X.Ba, label: BaL, role: "result" },
  ];

  if (art === "mu") {
    // Diagramm μmin(φa)
    const pts: Vec[] = [];
    let best = 0;
    for (let p = lo; p <= hi; p += 0.5) {
      const x = altLage(A0, B0, phiH, psiH, s as 1 | -1, p);
      const m = x && uebertragung(x.l1, x.l2, x.l3, l4);
      if (m) { pts.push(v(p, m.min)); best = Math.max(best, m.min); }
    }
    // Diagramm neben das Getriebe legen
    const ox = Math.max(A0.x, B0.x) + 30, oy = Math.min(A0.y, B0.y);
    const kx = 100 / Math.max(1, hi - lo), ky = 60 / 90;
    const D = (p: Vec) => v(ox + (p.x - lo) * kx, oy + p.y * ky);
    const mBest = uebertragung(X.l1, X.l2, X.l3, l4)!;
    steps.push({
      chip: "Übertragungswinkel",
      title: "φ_a für den größten minimalen Übertragungswinkel",
      text: [
        `Für jedes φ_a im gültigen Bereich (${fmt(lo)}° … ${fmt(hi)}°) liefert die Konstruktion ein Getriebe. Dessen μ_min (Kurbel in Gestelllage) ist im Diagramm aufgetragen.`,
        `Größtes μ_min = ${fmt(mBest.min)}° bei φ_a = ${fmt(X.phia)}° (in der Übung aus dem Diagramm abgelesen).`,
      ],
      rechnung: [`max(μ_min) = ${fmt(mBest.min)}° bei φ_a = ${fmt(X.phia)}°`],
      shapes: [
        { t: "poly", pts: pts.map(D), role: "curve" },
        { t: "arrow", a: D(v(lo, 0)), b: D(v(hi + 5 / kx, 0)), role: "help" },
        { t: "arrow", a: D(v(lo, 0)), b: D(v(lo, 95)), role: "help" },
        { t: "text", p: add(D(v(hi, 0)), v(4, -5)), text: "φ_a", role: "help" },
        { t: "text", p: add(D(v(lo, 95)), v(-8, 0)), text: "μ_min", role: "help" },
        { t: "text", p: add(D(v(lo, 0)), v(0, -5)), text: `${fmt(lo, 0)}°`, role: "help", size: 0.6 },
        { t: "text", p: add(D(v(hi, 0)), v(0, -5)), text: `${fmt(hi, 0)}°`, role: "help", size: 0.6 },
        { t: "point", p: D(v(X.phia, mBest.min)), role: "result" },
        { t: "text", p: add(D(v(X.phia, mBest.min)), v(0, 6)), text: `${fmt(mBest.min, 0)}° bei φ_a = ${fmt(X.phia, 0)}°`, role: "result", size: 0.7 },
      ],
      tools: [],
      focus: [D(v(lo, 0)), D(v(hi, 95))],
    });
    void best;
  }

  switch (art) {
    case "phia":
    case "mu":
      steps.push(winkelSchritt(A0, A0L, g, "der Gestellgeraden (Richtung B₀)", X.phia, "φ_a", `Schritt 4: Kurbelwinkel φ_a = ${grad(X.phia)} antragen`, [`Die Gerade schneidet k_Aa in A_a und k_Ba in B_a.`]));
      steps[steps.length - 1].shapes.push(...ptsAB.slice(1));
      steps[steps.length - 1].focus.push(X.Aa, X.Ba);
      break;
    case "l1":
      steps.push({
        chip: "Konstruktion",
        title: `Schritt 4: l₁ = ${echtTxt(M, wert)} → A_a → B_a`,
        text: [`Zirkel auf l₁ = ${laenge(M, wert)}, in A₀ einstechen, k_Aa schneiden: A_a.`, `Gerade A₀A_a verlängern bis k_Ba: B_a.${mehr}`],
        shapes: [bogen(A0, wert, X.Aa, 15), ...ptsAB],
        tools: [{ t: "zirkel", center: A0, r: wert, at: angleOf(A0, X.Aa) }],
        focus: [A0, X.Aa, X.Ba],
      });
      break;
    case "l3":
      steps.push({
        chip: "Konstruktion",
        title: `Schritt 4: l₃ = ${echtTxt(M, wert)} → B_a → A_a`,
        text: [`Zirkel auf l₃ = ${laenge(M, wert)}, in B₀ einstechen, k_Ba schneiden: B_a.`, `Gerade A₀B_a schneidet k_Aa in A_a.${mehr}`],
        shapes: [bogen(B0, wert, X.Ba, 15), ...ptsAB],
        tools: [{ t: "zirkel", center: B0, r: wert, at: angleOf(B0, X.Ba) }],
        focus: [A0, B0, X.Aa, X.Ba],
      });
      break;
    case "l2": {
      // H: Gerade B0R ∩ Senkrechte zu A0R in A0; kB̄ = Thaleskreis über A0H
      const perp = { p: A0, d: norm(v(-(K.R.y - A0.y), K.R.x - A0.x)) };
      const H = intersect(lineThrough(B0, K.R), perp) ?? K.H;
      steps.push({
        chip: "Konstruktion",
        title: "Schritt 4: Punkt H und Kreis k_B̄",
        text: [
          `Geodreieck in A₀ mit der Mittellinie auf A₀R legen und die Senkrechte zu A₀R in A₀ zeichnen. Sie schneidet die Gerade B₀R in H.`,
          `Mitte von A₀H ist M_B̄. Zirkel in M_B̄, auf A₀ öffnen (r = ${fmt(K.rBq)} mm), Kreis k_B̄ schlagen (Thaleskreis über A₀H).`,
          `B̄ ist der Punkt auf der Kurbelgeraden mit A₀B̄ = l₂.`,
        ],
        shapes: [{ t: "line", l: perp, role: "help" }, { t: "point", p: H, label: L("H"), role: "help" }, { t: "point", p: K.MBq, label: L("M", "B̄"), role: "help" }, kreis(K.MBq, K.rBq, "curve")],
        tools: [{ t: "geodreieck", origin: A0, dir: angleOf(A0, K.R), mark: 90 }, { t: "zirkel", center: K.MBq, r: K.rBq, at: angleOf(K.MBq, A0) }],
        focus: [A0, H, K.R],
      });
      steps.push({
        chip: "Konstruktion",
        title: `Schritt 5: l₂ = ${echtTxt(M, wert)} → B̄ → A_a, B_a`,
        text: [`Zirkel auf l₂ = ${laenge(M, wert)}, in A₀ einstechen, k_B̄ schneiden: B̄.`, `Gerade A₀B̄ schneidet k_Aa in A_a und k_Ba in B_a.${mehr}`],
        shapes: [bogen(A0, wert, X.Bq, 15), { t: "point", p: X.Bq, label: L("B̄"), role: "help" }, ...ptsAB],
        tools: [{ t: "zirkel", center: A0, r: wert, at: angleOf(A0, X.Bq) }],
        focus: [A0, X.Bq, X.Aa, X.Ba],
      });
      break;
    }
  }

  // Getriebe
  const sh: Shape[] = [
    { t: "seg", a: A0, b: X.Aa, role: "link" }, { t: "seg", a: X.Aa, b: X.Ba, role: "link" }, { t: "seg", a: B0, b: X.Ba, role: "link" },
    { t: "seg", a: B0, b: X.Bi, role: "help", dashed: true }, { t: "seg", a: X.Bi, b: X.Ai, role: "help", dashed: true },
    { t: "point", p: X.Bi, label: L("B", "i"), role: "result" }, { t: "point", p: X.Ai, label: L("A", "i"), role: "result" },
  ];
  const mu = uebertragung(X.l1, X.l2, X.l3, l4);
  const T = totlagen(A0, B0, X.l1, X.l2, X.l3, Math.sign((B0.x - A0.x) * (X.Ba.y - A0.y) - (B0.y - A0.y) * (X.Ba.x - A0.x)) >= 0 ? 1 : -1);
  steps.push({
    chip: "Ergebnis",
    title: "Getriebe bestimmen",
    text: [
      `Kurbel l₁ = A₀A_a = ${laenge(M, X.l1)}, Koppel l₂ = A_aB_a = ${laenge(M, X.l2)}, Schwinge l₃ = B₀B_a = ${laenge(M, X.l3)}, φ_a = ${grad(X.phia)}.`,
      `Probe: B_a um B₀ um ψ_H = ${grad(psiH)} drehen ergibt B_i; B_i liegt auf der Kurbelgeraden der inneren Totlage (A₀B_i = l₂ − l₁).`,
    ],
    rechnung: [
      ...(T ? [`Kontrolle Totlagenanalyse: φ_H = ${fmt(T.phiH)}°, ψ_H = ${fmt(Math.abs(T.psiH))}°`] : []),
      ...(mu ? [`μ_innen = ${fmt(mu.innen)}°, μ_außen = ${fmt(mu.aussen)}° → μ_min = ${fmt(mu.min)}°`] : []),
    ],
    shapes: sh,
    tools: [],
    focus: [A0, B0, X.Ba, X.Bi],
  });

  const werte = [
    { name: "φ_H", wert: `${fmt(phiH, 2)}°` },
    { name: "φ_a", wert: `${fmt(X.phia)}°` },
    { name: "l₁", wert: echtTxt(M, X.l1) },
    { name: "l₂", wert: echtTxt(M, X.l2) },
    { name: "l₃", wert: echtTxt(M, X.l3) },
    { name: "l₄", wert: echtTxt(M, l4) },
  ];
  if (mu) werte.push({ name: "μ_min", wert: `${fmt(mu.min)}°` });

  // Skalieren (A 4.5 e)
  const l3Ziel = zahl(w, "l3ziel", 0);
  if (l3Ziel > 0) {
    const p = l3Ziel / echt(M, X.l3);
    const e = (mm: number) => echt(M, mm) * p;
    steps.push({
      chip: "Rechnung",
      title: "Getriebe auf die vorgegebene Schwingenlänge skalieren",
      text: [`Gezeichnet wurde mit einem angenommenen l₄* = ${echtTxt(M, l4)}. Alle Längen mit p = l₃ / l₃* umrechnen (Winkel bleiben gleich).`],
      rechnung: [
        `p = l₃ / l₃* = ${fmt(l3Ziel)} / ${fmt(echt(M, X.l3))} = ${fmt(p, 4)}`,
        `l₁ = p · l₁* = ${fmt(e(X.l1), 2)} ${M.einheit}`,
        `l₂ = p · l₂* = ${fmt(e(X.l2), 2)} ${M.einheit}`,
        `l₄ = p · l₄* = ${fmt(e(l4), 2)} ${M.einheit}`,
      ],
      shapes: [], tools: [], focus: [A0, B0],
    });
    werte.push({ name: "skaliert l₁", wert: `${fmt(e(X.l1), 2)} ${M.einheit}` }, { name: "skaliert l₂", wert: `${fmt(e(X.l2), 2)} ${M.einheit}` }, { name: "skaliert l₄", wert: `${fmt(e(l4), 2)} ${M.einheit}` });
  }

  return {
    steps,
    results: [
      { label: L("A", "a"), p: X.Aa, text: "Kurbel in der äußeren Totlage" },
      { label: L("B", "a"), p: X.Ba, text: "äußere Totlage" },
      { label: L("B", "i"), p: X.Bi, text: "innere Totlage" },
      { label: L("R"), p: K.R, text: "Hilfspunkt R" },
    ],
    lengths: [
      { name: "l₁ = A₀A_a", mm: X.l1 },
      { name: "l₂ = A_aB_a", mm: X.l2 },
      { name: "l₃ = B₀B_a", mm: X.l3 },
      { name: "l₄ = A₀B₀", mm: l4 },
    ],
    werte,
  };
}

// A 4.7 Lösungsblätter b) und c), M 1:5: Gestellpunkte vom Blatt abgemessen (300 dpi, Ursprung linke untere Ecke).
export const A47 = { A0: v(159.2, 46.0), B0: v(141.1, 202.0) };
// A 4.5 e Lösungsblatt: A₀*, B₀* (Vektorzeichnung, l₄* = 99,8 mm ≈ 100 mm).
export const A45e = { A0: v(55.77, 103.53), B0: v(155.54, 103.53) };

/** ÜK 7, A 4 (Lösungsblatt Bild 4-3, M 1:10, Ursprung A₀), B₀ abgemessen (l₄ ≈ 53,0 mm ≙ 530 mm; ML-Zeichnung: A_a ≈ (−1,23|16,58), B_a ≈ (−7,50|59,53)). */
export const UK7A4 = { A0: v(0, 0), B0: v(21.7, 48.33) };
const wUK7 = { A0: UK7A4.A0, B0: UK7A4.B0, psiH: 70, psiSinn: "pos", phiVorgabe: "zeit", zeit: 0.915, dreh: "pos", massstab: 10, einheit: "mm" };

export const altTyp: Aufgabentyp = {
  id: "alt",
  titel: "Alt'sche Totlagensynthese: Getriebe aus A₀, B₀, ψ_H, φ_H",
  text: "Kurbelschwinge mit gegebenem Gestell A₀B₀: Hilfspunkt R, Kreise k_Aa, k_Ba, k_B̄; dazu φ_a, l₁, l₂, l₃ oder das φ_a mit größtem μ_min – A 4.5 d/e, A 4.7 b/c.",
  felder: (w) => {
    const z = wahl(w, "zusatz", "phia");
    const f: Feld[] = [
      { key: "A0", kind: "punkt", label: "Kurbeldrehpunkt A₀" },
      { key: "B0", kind: "punkt", label: "Schwingendrehpunkt B₀" },
      { key: "psiH", kind: "zahl", label: "Schwingwinkel ψ_H", einheit: "°" },
      { key: "psiSinn", kind: "wahl", label: "Schwinge dreht von B_a nach B_i …", optionen: [{ wert: "pos", text: "gegen den Uhrzeigersinn um B₀" }, { wert: "neg", text: "im Uhrzeigersinn um B₀" }], standard: "pos" },
      ...phiFelder(w),
      { key: "zusatz", kind: "wahl", label: "Zusätzlich gegeben", optionen: [{ wert: "phia", text: "Kurbelwinkel φ_a (äußere Totlage)" }, { wert: "l1", text: "Kurbellänge l₁" }, { wert: "l2", text: "Koppellänge l₂" }, { wert: "l3", text: "Schwingenlänge l₃" }, { wert: "mu", text: "nichts – φ_a für größtes μ_min" }], standard: "phia" },
    ];
    if (z !== "mu") f.push({ key: "zusatzWert", kind: "zahl", label: z === "phia" ? "φ_a (von A₀→B₀ aus, gegen den Uhrzeigersinn)" : "Wert der Zusatzgröße", einheit: z === "phia" ? "°" : "wie Aufgabe" });
    if (z === "l1" || z === "l2" || z === "l3") f.push({ key: "loesung", kind: "zahl", label: "Lösung Nr.", hint: "falls es zwei Schnittpunkte gibt", standard: 1 });
    f.push({ key: "l3ziel", kind: "zahl", label: "Skalieren auf l₃ = (0 = nicht skalieren)", einheit: "wie Aufgabe", standard: 0 });
    f.push(...massFelder(1, "mm"));
    return f;
  },
  loese: loeseAlt,
  beispiele: [
    { id: "a47b", titel: "A 4.7 b Fenster (l₂ = 880 mm)", text: "6. Übung, Folie 28: t_Öffnen/t_Schließen = 8/7 (Öffnen = B_a→B_i, ω₁₀ > 0) → φ_H ≈ 192°, ψ_H = 64°, l₂ = 880 mm, M 1:5. A₀, B₀ vom Lösungsblatt abgemessen. Die Musterlösung nennt nur φ_H ≈ 192° (keine Zahlen für l₁, l₃, φ_a).", werte: { A0: A47.A0, B0: A47.B0, psiH: 64, psiSinn: "pos", phiVorgabe: "zeit", zeit: 8 / 7, dreh: "pos", zusatz: "l2", zusatzWert: 880, loesung: 1, l3ziel: 0, massstab: 5, einheit: "mm" } },
    { id: "a47c", titel: "A 4.7 c Fenster (φ_a = 30°)", text: "6. Übung, Folie 29: wie b), aber φ_a = 30°. A₀, B₀ vom Lösungsblatt abgemessen. Die Musterlösung zeigt nur die Konstruktion (keine Zahlen).", werte: { A0: A47.A0, B0: A47.B0, psiH: 64, psiSinn: "pos", phiVorgabe: "zeit", zeit: 8 / 7, dreh: "pos", zusatz: "phia", zusatzWert: 30, l3ziel: 0, massstab: 5, einheit: "mm" } },
    { id: "a45d", titel: "A 4.5 d Erdölpumpe (größtes μ_min)", text: "6. Übung, Folie 13: φ_H = 200°, ψ_H = 68°, e und l₁ frei. Musterlösung (Diagramm): max(μ_min) = 36° bei φ_a = 37°.", werte: { A0: A45e.A0, B0: A45e.B0, psiH: 68, psiSinn: "pos", phiVorgabe: "winkel", phiH: 200, zusatz: "mu", l3ziel: 0, massstab: 1, einheit: "mm" } },
    { id: "a45e", titel: "A 4.5 e Erdölpumpe (φ_a = 37°, l₃ = 50 mm)", text: "6. Übung, Folie 15: A₀*, B₀* vom Lösungsblatt (l₄* = 100 mm), φ_H = 200°, ψ_H = 68°, φ_a = 37°, danach auf l₃ = 50 mm skalieren. Musterlösung: l₁* = 46, l₂* = 89, l₃* = 81 mm → l₁ = 28,4 mm, l₂ = 54,94 mm, l₄ = 61,73 mm (die App: l₁* ≈ 44,8, l₂* ≈ 93,8, l₃* ≈ 84,0 mm → l₁ ≈ 26,6, l₂ ≈ 55,8, l₄ ≈ 59,5 mm; Abweichung = Ablesegenauigkeit der Folie).", werte: { A0: A45e.A0, B0: A45e.B0, psiH: 68, psiSinn: "pos", phiVorgabe: "winkel", phiH: 200, zusatz: "phia", zusatzWert: 37, l3ziel: 50, massstab: 1, einheit: "mm" } },
    { id: "uk7-4c", titel: "Übungsklausur 7, Aufgabe 4 b/c", text: "Vereinzelung: Aufnehmen = innere, Ablegen = äußere Totlage; t_Ab→Auf / t_Auf→Ab = t(a→i)/t(i→a) = 0,915, Kurbel positiv → φ_H = 172,01°; ψ_H = 70°. (Zeiten aus b: T = Δs/v_Band = 0,2 m / 0,5 m/s = 0,4 s, t_Auf→Ab = 0,4 s/1,915 = 0,2089 s, t_Ab→Auf = 0,1911 s.) A₀, B₀ vom Lösungsblatt abgemessen, M 1:10. Musterlösung (Diagramm): max μ_min = 36° bei φ_a = 30°.", werte: { ...wUK7, zusatz: "mu", l3ziel: 0 } },
    { id: "uk7-4d", titel: "Übungsklausur 7, Aufgabe 4 d", text: "Wie c), übertragungsgünstigstes Getriebe mit φ_a = 30° (Alt'sche Totlagensynthese), M 1:10. Musterlösung: l_A0A = 170 mm, l_B0B = 320 mm, l_AB = 430 mm (l_A0B0 = 533 mm).", werte: { ...wUK7, zusatz: "phia", zusatzWert: 30, l3ziel: 0 } },
    { id: "uk7-4f", titel: "Übungsklausur 7, Aufgabe 4 f", text: "Wie d), aber auf l_B0B = 440 mm skaliert (A₀ auf der Gestellgeraden verschoben). Musterlösung: Faktor 1,375 → l_A0A = 233,75 mm, l_AB = 591,25 mm, l_A0B0 = 732,88 mm.", werte: { ...wUK7, zusatz: "phia", zusatzWert: 30, l3ziel: 440 } },
  ],
};

