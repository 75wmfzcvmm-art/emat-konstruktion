/** Aufgabentyp: Totlagen einer gegebenen Kurbelschwinge grafisch bestimmen. */
import { type Vec, add, scale, dist, angleOf, v, fmt } from "../../geometry/vec";
import type { Aufgabentyp, Shape, Step, Solution } from "../types";
import { punkt, zahl, wahl } from "../types";
import { totlagen, kurbelLaeuftUm, uebertragung, gestelllage } from "./geo";
import { L, grad, sinn, massFelder, massAus, aufPapier, laenge, echtTxt, bogen, kreis } from "./hilfen";

export function loeseAnalyse(w: Parameters<Aufgabentyp["loese"]>[0]): Solution {
  const A0 = punkt(w, "A0"), B0 = punkt(w, "B0");
  const M = massAus(w);
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  if (!A0 || !B0) return fail("A₀ und B₀ fehlen.");
  const l1 = aufPapier(M, zahl(w, "l1")), l2 = aufPapier(M, zahl(w, "l2")), l3 = aufPapier(M, zahl(w, "l3"));
  const l4 = dist(A0, B0);
  const seite = wahl(w, "seite", "links") === "links" ? 1 : -1;
  const positiv = wahl(w, "dreh", "pos") === "pos";
  if (!(l1 > 0 && l2 > 0 && l3 > 0)) return fail("Bitte l₁, l₂ und l₃ eingeben.");
  if (!kurbelLaeuftUm(l1, l2, l3, l4))
    return fail(`Mit l₁ = ${laenge(M, l1)}, l₂ = ${laenge(M, l2)}, l₃ = ${laenge(M, l3)} und l₄ = ${laenge(M, l4)} ist das keine Kurbelschwinge (Grashof: l_min + l_max ≤ Summe der anderen beiden, l₁ am kürzesten).`);
  const T = totlagen(A0, B0, l1, l2, l3, seite as 1 | -1);
  if (!T) return fail("Die Kreise schneiden sich nicht – die Längen passen nicht zusammen.");
  const { Aa, Ba, Ai, Bi, phiH, psiH } = T;

  const given: Shape[] = [
    { t: "point", p: A0, label: L("A", "0"), role: "given" },
    { t: "point", p: B0, label: L("B", "0"), role: "given" },
    { t: "seg", a: A0, b: B0, role: "link" },
  ];
  steps.push({
    chip: "Gegeben",
    title: "Gestell einzeichnen",
    text: [
      `Gegeben: Kurbel l₁ = ${laenge(M, l1)}, Koppel l₂ = ${laenge(M, l2)}, Schwinge l₃ = ${laenge(M, l3)}.`,
      `Gestell A₀B₀ = l₄ = ${laenge(M, l4)} – kontrolliere den Abstand mit dem Geodreieck.`,
      `Totlagen: Kurbel und Koppel liegen auf einer Geraden. Gestreckt (äußere Totlage B_a): A₀B = l₂ + l₁. Überdeckt (innere Totlage B_i): A₀B = l₂ − l₁.`,
    ],
    shapes: given,
    tools: [],
    focus: [A0, B0],
  });

  steps.push({
    chip: "Totlagen",
    title: "Kreis um B₀ mit l₃",
    text: [`Zirkel auf l₃ = ${laenge(M, l3)} öffnen, in B₀ einstechen und den Bogen schlagen, auf dem sich B bewegt.`],
    shapes: [{ t: "arc", c: B0, r: l3, from: Math.min(angleOf(B0, Ba), angleOf(B0, Bi)) - 25, to: Math.max(angleOf(B0, Ba), angleOf(B0, Bi)) + 25, role: "help" }],
    tools: [{ t: "zirkel", center: B0, r: l3, at: angleOf(B0, Ba) }],
    focus: [B0, Ba, Bi],
  });
  steps.push({
    chip: "Totlagen",
    title: "Äußere Totlage: Kreis um A₀ mit l₂ + l₁",
    text: [
      `Zirkel auf l₂ + l₁ = ${laenge(M, l2 + l1)} öffnen, in A₀ einstechen und den Bogen um B₀ schneiden.`,
      `Schnittpunkt ${seite > 0 ? "links" : "rechts"} der Richtung A₀→B₀ (so wie in der Skizze) ist B_a.`,
    ],
    shapes: [bogen(A0, l1 + l2, Ba, 15), { t: "point", p: Ba, label: L("B", "a"), role: "result" }],
    tools: [{ t: "zirkel", center: A0, r: l1 + l2, at: angleOf(A0, Ba) }],
    focus: [A0, B0, Ba],
  });
  steps.push({
    chip: "Totlagen",
    title: "Innere Totlage: Kreis um A₀ mit l₂ − l₁",
    text: [
      `Zirkel auf l₂ − l₁ = ${laenge(M, l2 - l1)} öffnen, in A₀ einstechen und den Bogen um B₀ schneiden: B_i.`,
    ],
    shapes: [bogen(A0, l2 - l1, Bi, 15), { t: "point", p: Bi, label: L("B", "i"), role: "result" }],
    tools: [{ t: "zirkel", center: A0, r: l2 - l1, at: angleOf(A0, Bi) }],
    focus: [A0, B0, Bi],
  });
  steps.push({
    chip: "Totlagen",
    title: "Kurbel in den Totlagen: A_a und A_i",
    text: [
      `Gerade A₀B_a ziehen. Zirkel auf l₁ = ${laenge(M, l1)}: von A₀ aus auf A₀B_a abtragen → A_a (gestreckt, A_a liegt zwischen A₀ und B_a).`,
      `Gerade B_iA₀ über A₀ hinaus verlängern und l₁ von A₀ aus abtragen → A_i (überdeckt, A₀ liegt zwischen B_i und A_i).`,
    ],
    shapes: [
      { t: "seg", a: A0, b: Ba, role: "link" },
      { t: "seg", a: Bi, b: Ai, role: "link", dashed: true },
      { t: "seg", a: B0, b: Ba, role: "link" },
      { t: "seg", a: B0, b: Bi, role: "link", dashed: true },
      kreis(A0, l1),
      { t: "point", p: Aa, label: L("A", "a"), role: "result" },
      { t: "point", p: Ai, label: L("A", "i"), role: "result" },
    ],
    tools: [{ t: "zirkel", center: A0, r: l1, at: angleOf(A0, Aa) }],
    focus: [A0, Aa, Ai, Ba, Bi, B0],
  });

  const r = positiv ? phiH / (360 - phiH) : (360 - phiH) / phiH;
  steps.push({
    chip: "Totlagen",
    title: "Hubwinkel φ_H und Schwingwinkel ψ_H ablesen",
    text: [
      `φ_H wird an der Kurbel immer mathematisch positiv (gegen den Uhrzeigersinn) von A_a nach A_i gemessen – unabhängig von der Antriebsrichtung.`,
      `Geodreieck mit dem Nullpunkt auf A₀, Null-Linie auf A₀A_a. Ablesen: φ_H = ${grad(phiH)}${phiH > 180 ? " (über 180°: über die Gegenrichtung messen, 180° + Rest)" : ""}.`,
      `ψ_H: Geodreieck in B₀, Null-Linie auf B₀B_a, bis B₀B_i ablesen: ψ_H = ${grad(psiH)} (${sinn(psiH)} von B_a nach B_i).`,
    ],
    rechnung: [
      `φ̄_H = φ_H − 180° = ${fmt(phiH - 180)}°`,
      positiv
        ? `Kurbel dreht positiv: t(B_a→B_i) / t(B_i→B_a) = φ_H / (360° − φ_H) = ${fmt(phiH)}° / ${fmt(360 - phiH)}° = ${fmt(r, 3)}`
        : `Kurbel dreht negativ: t(B_a→B_i) / t(B_i→B_a) = (360° − φ_H) / φ_H = ${fmt(360 - phiH)}° / ${fmt(phiH)}° = ${fmt(r, 3)}`,
    ],
    shapes: [
      { t: "angle", c: A0, from: angleOf(A0, Aa), sweep: phiH, r: Math.min(14, l1 * 0.7), text: `φ_H = ${grad(phiH)}`, role: "help" },
      { t: "angle", c: B0, from: angleOf(B0, Ba), sweep: psiH, r: Math.min(18, l3 * 0.5), text: `ψ_H = ${grad(psiH)}`, role: "help" },
    ],
    tools: [{ t: "geodreieck", origin: A0, dir: angleOf(A0, Aa), mark: phiH > 180 ? phiH - 360 : phiH }],
    focus: [A0, Aa, Ai, B0, Ba, Bi],
  });

  // Übertragungswinkel
  const mu = uebertragung(l1, l2, l3, l4);
  const werte = [
    { name: "φ_H", wert: `${fmt(phiH)}°` },
    { name: "ψ_H", wert: `${fmt(Math.abs(psiH))}°` },
    { name: "t(B_a→B_i) : t(B_i→B_a)", wert: fmt(r, 3) },
    { name: "Hubstrecke s_H = B_aB_i", wert: echtTxt(M, dist(Ba, Bi)) },
    { name: "Versetzung e", wert: echtTxt(M, Math.abs(((Bi.x - Ba.x) * (A0.y - Ba.y) - (Bi.y - Ba.y) * (A0.x - Ba.x)) / dist(Ba, Bi))) },
  ];
  if (mu) {
    const gi = gestelllage(A0, B0, l1, l2, l3, seite as 1 | -1, true);
    const ga = gestelllage(A0, B0, l1, l2, l3, seite as 1 | -1, false);
    const sh: Shape[] = [];
    if (gi) sh.push({ t: "seg", a: A0, b: gi.A, role: "link", dashed: true }, { t: "seg", a: gi.A, b: gi.B, role: "link", dashed: true }, { t: "seg", a: B0, b: gi.B, role: "link", dashed: true });
    if (ga) sh.push({ t: "seg", a: A0, b: ga.A, role: "link", dashed: true }, { t: "seg", a: ga.A, b: ga.B, role: "link", dashed: true }, { t: "seg", a: B0, b: ga.B, role: "link", dashed: true });
    steps.push({
      chip: "Übertragungswinkel",
      title: "Minimaler Übertragungswinkel μ_min",
      text: [
        `μ ist der spitze Winkel zwischen Koppel und Schwinge. Am kleinsten wird er, wenn die Kurbel auf der Gestellgeraden liegt (innere oder äußere Gestelllage).`,
        `Zum Zeichnen: A auf der Gestellgeraden im Abstand l₁ von A₀ markieren (einmal Richtung B₀, einmal weg), B mit Kreisen l₂ um A und l₃ um B₀ finden, μ an B ablesen.`,
      ],
      rechnung: [
        `cos μ_innen = (l₂² + l₃² − (l₄ − l₁)²) / (2 · l₂ · l₃) → μ_innen = ${fmt(mu.innen)}°`,
        `cos μ_außen = (l₂² + l₃² − (l₄ + l₁)²) / (2 · l₂ · l₃) → μ_außen = ${fmt(mu.aussen)}° (spitzen Winkel nehmen)`,
        `μ_min = ${fmt(mu.min)}°`,
      ],
      shapes: sh,
      tools: [],
      focus: [A0, B0, ...(gi ? [gi.B] : []), ...(ga ? [ga.B] : [])],
    });
    werte.push({ name: "μ_min", wert: `${fmt(mu.min)}°` });
  }

  return {
    steps,
    results: [
      { label: L("B", "a"), p: Ba, text: "äußere Totlage (gestreckt)" },
      { label: L("B", "i"), p: Bi, text: "innere Totlage (überdeckt)" },
      { label: L("A", "a"), p: Aa, text: "Kurbel in der äußeren Totlage" },
      { label: L("A", "i"), p: Ai, text: "Kurbel in der inneren Totlage" },
    ],
    lengths: [
      { name: "s_H = B_aB_i", mm: dist(Ba, Bi) },
      { name: "A₀B_a = l₂ + l₁", mm: dist(A0, Ba) },
      { name: "A₀B_i = l₂ − l₁", mm: dist(A0, Bi) },
    ],
    werte,
  };
}

// Beispiel: Getriebe der Musterlösung A 4.4 (l₁ = 21,6 cm, l₂ = 49 cm, l₃ = 45 cm, l₄ = 69,4 cm), M 1:10.
const B0_44: Vec = v(60, 150);
const A0_44: Vec = add(B0_44, scale(v(Math.cos((-6.1 * Math.PI) / 180), Math.sin((-6.1 * Math.PI) / 180)), 69.4));

export const analyse: Aufgabentyp = {
  id: "analyse",
  titel: "Totlagen einer Kurbelschwinge bestimmen",
  text: "Gegeben sind A₀, B₀ und l₁, l₂, l₃: Totlagen B_a/B_i mit Kreisen l₂ ± l₁ um A₀, dazu φ_H, ψ_H, Zeitverhältnis und μ_min (Totlagenanalyse, 5. Übung).",
  felder: () => [
    { key: "A0", kind: "punkt", label: "Kurbeldrehpunkt A₀" },
    { key: "B0", kind: "punkt", label: "Schwingendrehpunkt B₀" },
    { key: "l1", kind: "zahl", label: "Kurbellänge l₁", einheit: "wie Aufgabe" },
    { key: "l2", kind: "zahl", label: "Koppellänge l₂", einheit: "wie Aufgabe" },
    { key: "l3", kind: "zahl", label: "Schwingenlänge l₃", einheit: "wie Aufgabe" },
    { key: "seite", kind: "wahl", label: "B liegt in der Skizze …", optionen: [{ wert: "links", text: "links von A₀→B₀ (Blick von A₀ nach B₀)" }, { wert: "rechts", text: "rechts von A₀→B₀" }], standard: "links" },
    { key: "dreh", kind: "wahl", label: "Antrieb der Kurbel", optionen: [{ wert: "pos", text: "mathematisch positiv (gegen Uhrzeiger)" }, { wert: "neg", text: "mathematisch negativ (im Uhrzeigersinn)" }], standard: "pos" },
    ...massFelder(1, "mm"),
  ],
  loese: loeseAnalyse,
  beispiele: [
    {
      id: "a44-kontrolle",
      titel: "Kontrolle A 4.4 (Fahrwerk)",
      text: "Getriebe aus der Musterlösung A 4.4 (5. Übung, Folie 18): l₁ = 21,6 cm, l₂ = 49 cm, l₃ = 45 cm, l₄ = 69,4 cm, M 1:10. Die Analyse muss die Vorgaben der Aufgabe zurückliefern: φ_H ≈ 164°, ψ_H ≈ 60°. Lage von A₀ zu B₀ nachgebaut (nicht vom Blatt abgenommen).",
      werte: { A0: A0_44, B0: B0_44, l1: 21.6, l2: 49, l3: 45, seite: "links", dreh: "pos", massstab: 10, einheit: "cm" },
    },
  ],
};

