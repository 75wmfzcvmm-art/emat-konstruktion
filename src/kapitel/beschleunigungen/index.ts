/**
 * Kapitel 4: Beschleunigungen (EMAT, 8. Vorlesung, 9. und 10. Übung).
 *  - Satz von Euler: a_B = a_A + a_BA = a_An + a_At + a_BAn + a_BAt (A 6.1, A 6.4, Probeklausur F16 Aufg. 4c)
 *  - Satz der Relativbeschleunigungen mit Coriolis-Anteil (A 6.11, A 6.1 nach Übung 10)
 */
import { type Vec, len, fmt, dist } from "../../geometry/vec";
import type { Aufgabentyp, Feld, Kapitel, Werte, Shape, Step, Solution } from "../types";
import { punkt, zahl, wahl } from "../types";
import { pt, mm, f2, sinn } from "./plan";
import { eulerDyade, punktAufGlied, tabellenSchritt, P, nm, om, al, type Pkt } from "./euler";
import { kurbelschleife, schubkurbelRelativ } from "./relativ";

// ---------- gemeinsame Felder ----------

const omegaFeld = (key: string, label: string, std?: number): Feld => ({
  key, kind: "zahl", label, einheit: "1/s", standard: std,
  hint: "Mit Vorzeichen: gegen den Uhrzeigersinn positiv (ω+ wie im Koordinatenkreuz des Blatts).",
});
const alphaFeld = (key: string, label: string): Feld => ({
  key, kind: "zahl", label, einheit: "1/s²", standard: 0, hint: "0 bei konstanter Antriebswinkelgeschwindigkeit.",
});
const massFelder: Feld[] = [
  { key: "M", kind: "zahl", label: "Längenmaßstab M: 1 mm Zeichnung ≙ … mm", einheit: "mm", standard: 1, hint: "M = 1:1 → 1" },
  { key: "kv", kind: "zahl", label: "Mv: 1 mm Pfeil ≙ … mm/s", einheit: "mm/s", standard: 1, hint: "Mv = 1:2,5 → 2,5 eintragen; Mv = 2:1 → 0,5." },
  { key: "ka", kind: "zahl", label: "Ma: 1 mm Pfeil ≙ … mm/s²", einheit: "mm/s²", standard: 1, hint: "Ma = 1:5 → 5 eintragen; Ma = 4:1 → 0,25." },
];
const fail = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });
const fehlt = (...n: string[]) => fail(`Bitte noch eingeben: ${n.join(", ")}.`);
const skalen = (w: Werte) => ({ m: zahl(w, "M", 1), kv: zahl(w, "kv", 1), ka: zahl(w, "ka", 1) });
const skalaOk = (s: { m: number; kv: number; ka: number }) => s.m > 0 && s.kv > 0 && s.ka > 0;

function gegeben(titel: string, text: string[], pkte: Pkt[], glieder: [Vec, Vec][], extra: Shape[] = [], rechnung?: string[]): Step {
  return {
    chip: "Gegeben",
    title: titel,
    text,
    rechnung,
    shapes: [
      ...glieder.map(([a, b]) => ({ t: "seg", a, b, role: "link" }) as Shape),
      ...extra,
      ...pkte.map((k) => ({ t: "point", p: k.p, label: k.lab, role: "given" }) as Shape),
    ],
    tools: [],
    focus: pkte.map((k) => k.p),
  };
}
const massText = (s: { m: number; kv: number; ka: number }) =>
  `Maßstäbe: 1 mm Zeichnung ≙ ${fmt(s.m)} mm, Mv: 1 mm ≙ ${fmt(s.kv, s.kv < 1 ? 2 : 1)} mm/s, Ma: 1 mm ≙ ${fmt(s.ka, s.ka < 1 ? 2 : 1)} mm/s².`;

// ---------- Typ 1: Satz von Euler (Viergelenk / Schubkurbel) ----------

const BEZ: Record<string, { A: string; B: string; B0: [string, string]; n: [string, string, string] }> = {
  AB: { A: "A", B: "B", B0: ["B", "0"], n: ["1", "2", "3"] },
  FG: { A: "F", B: "G", B0: ["H", "0"], n: ["1", "4", "5"] },
};

const euler: Aufgabentyp = {
  id: "euler",
  titel: "Satz von Euler: Viergelenk oder Schubkurbel",
  text: "Geschwindigkeitsplan, dann Beschleunigungsplan a_B = a_A + a_BA mit Normal- und Tangentialanteilen; liefert ω und α von Koppel und Abtrieb, optional einen Koppelpunkt C (A 6.1, A 6.4a, Probeklausur F16 Aufg. 4c).",
  felder: (w) => {
    const b = BEZ[wahl(w, "bez", "AB")] ?? BEZ.AB;
    const schub = wahl(w, "fuehrung", "dreh") === "schub";
    const f: Feld[] = [
      { key: "bez", kind: "wahl", label: "Bezeichnung", standard: "AB", optionen: [{ wert: "AB", text: "A₀, A, B, B₀ (Glieder 1, 2, 3)" }, { wert: "FG", text: "A₀, F, G, H₀ (Glieder 1, 4, 5 – Probeklausur F16)" }] },
      { key: "fuehrung", kind: "wahl", label: "Abtrieb", standard: "dreh", optionen: [{ wert: "dreh", text: "Schwinge (dreht um festen Punkt)" }, { wert: "schub", text: "Schieber auf gerader Führung" }] },
      { key: "koppel", kind: "wahl", label: "Koppelpunkt C gesucht?", standard: "nein", optionen: [{ wert: "nein", text: "nein" }, { wert: "ja", text: "ja, a_C auf der Koppel" }] },
      { key: "A0", kind: "punkt", label: "A₀ (Gestellpunkt der Kurbel)" },
      { key: "A", kind: "punkt", label: `${b.A} (Kurbel–Koppel)` },
      { key: "B", kind: "punkt", label: `${b.B} (Koppel–Abtrieb)` },
      schub
        ? { key: "winkel", kind: "zahl", label: "Richtung der Führung", einheit: "°", standard: 0, hint: "Winkel der Schubrichtung gegen die x-Achse, z. B. 0° für waagerecht." }
        : { key: "B0", kind: "punkt", label: `${b.B0[0]}${b.B0[1] === "0" ? "₀" : ""} (Gestellpunkt der Schwinge)` },
    ];
    if (wahl(w, "koppel", "nein") === "ja") f.push({ key: "C", kind: "punkt", label: "C (Punkt auf der Koppel)" });
    f.push(omegaFeld("w", "ω₁₀ der Kurbel"), alphaFeld("alpha", "α₁₀ der Kurbel"), ...massFelder);
    return f;
  },
  loese: (w) => {
    const b = BEZ[wahl(w, "bez", "AB")] ?? BEZ.AB;
    const schub = wahl(w, "fuehrung", "dreh") === "schub";
    const mitC = wahl(w, "koppel", "nein") === "ja";
    const a0 = punkt(w, "A0"), a = punkt(w, "A"), bb = punkt(w, "B"), b0 = punkt(w, "B0"), cc = punkt(w, "C");
    if (!a0 || !a || !bb || (!schub && !b0) || (mitC && !cc)) return fehlt("alle Punkte");
    const s = skalen(w);
    if (!skalaOk(s)) return fail("Die Maßstäbe müssen größer als 0 sein.");
    const w1 = zahl(w, "w", NaN), a1 = zahl(w, "alpha", 0);
    if (!Number.isFinite(w1)) return fehlt("ω₁₀");
    const A0 = P(a0, "A", "0"), A = P(a, b.A), B = P(bb, b.B), B0 = b0 ? P(b0, b.B0[0], b.B0[1]) : undefined;
    const [n1, n2, n3] = b.n;
    const pk = [A0, A, B, ...(B0 && !schub ? [B0] : []), ...(cc && mitC ? [P(cc, "C")] : [])];
    const gl: [Vec, Vec][] = [[A0.p, A.p], [A.p, B.p], ...(B0 && !schub ? [[B0.p, B.p] as [Vec, Vec]] : []), ...(cc && mitC ? [[A.p, cc] as [Vec, Vec], [cc, B.p] as [Vec, Vec]] : [])];
    const extra: Shape[] = schub ? [{ t: "line", l: { p: bb, d: { x: Math.cos((zahl(w, "winkel", 0) * Math.PI) / 180), y: Math.sin((zahl(w, "winkel", 0) * Math.PI) / 180) } }, role: "help" }] : [];
    const steps: Step[] = [
      gegeben("Getriebe und Maßstäbe", [
        `Kurbel ${nm(A0)}${nm(A)} (Glied ${n1}) dreht mit ${om(n1)} = ${f2(w1)} s⁻¹ (${sinn(w1)})${a1 ? `, ${al(n1)} = ${f2(a1)} s⁻²` : ", konstant (α₁₀ = 0)"}.`,
        schub ? `${nm(B)} ist ein Schieber auf gerader Führung (Pol ${nm(B)}₀ im Unendlichen).` : `${nm(B)} läuft auf einem Kreis um ${nm(B0!)} (Glied ${n3}).`,
        massText(s),
        `Bei Euler betrachtest du immer zwei Punkte derselben Ebene (hier ${nm(A)} und ${nm(B)} auf der Koppel ${n2}).`,
      ], pk, gl, extra),
    ];
    const d = eulerDyade({ P0: A0, P: A, Q: B, fuehr: schub ? { art: "schub", winkel: zahl(w, "winkel", 0) } : { art: "dreh", Q0: B0! }, n1, n2, n3, w1, a1, ...s });
    steps.push(...d.steps);
    if (d.error) return { steps, results: [], lengths: [], error: d.error };
    let tab = [...d.tabelle];
    const werte = [...d.werte];
    const results = [{ label: B.lab, p: B.p, text: `a_${b.B} = ${fmt(len(d.aQ))} mm/s²` }];
    const lengths = [
      { name: `${nm(A0)}${nm(A)}`, mm: dist(A0.p, A.p) },
      { name: `${nm(A)}${nm(B)}`, mm: dist(A.p, B.p) },
      ...(B0 && !schub ? [{ name: `${nm(B0)}${nm(B)}`, mm: dist(B0.p, B.p) }] : []),
      { name: `Pfeil a_${b.B}`, mm: len(d.aQ) / s.ka },
    ];
    if (mitC && cc) {
      const C = P(cc, "C");
      const k = punktAufGlied({ X: A, aX: d.aP, xFest: false, C, aXOrt: `${nm(B)} (im Beschleunigungsplan, Summe a_${b.A}n + a_${b.A}t)`, w: d.w2, a: d.a2, n: n2, chip: "Koppelpunkt C", ...s });
      steps.push(...k.steps);
      tab = [...tab, ...k.tabelle];
      werte.push({ name: "a_C", wert: `${fmt(len(k.aC))} mm/s²` });
      results.push({ label: C.lab, p: C.p, text: `a_C = ${fmt(len(k.aC))} mm/s²` });
      lengths.push({ name: "Pfeil a_C", mm: len(k.aC) / s.ka });
    }
    steps.push(tabellenSchritt(tab, "Tabelle zur Ermittlung der Beschleunigungen", "Tabelle", pk.map((k) => k.p)));
    return { steps, results, lengths, werte };
  },
  beispiele: [
    {
      id: "a61",
      titel: "A 6.1 Schubkurbel (Übung 9)",
      text: "Punkte vom Aufgabenblatt Aufgaben_U9 S. 1 ausgemessen, ω₁₀ = 2 s⁻¹, M 1:1, Mv 1:1, Ma 1:2. Musterlösung (U9 Folien 12–14): v_BA = 63,5 mm/s, ω₂₀ = 1,06 s⁻¹, a_BAt = 28 mm/s², α₂₀ = 0,47 s⁻², a_C = 152 mm/s². App: a_BAt ≈ 25,7 mm/s², α₂₀ ≈ 0,43 s⁻² – Unterschied ≈ 1,2 mm Zeichnung bei Ma 1:2 (Ablesegenauigkeit).",
      werte: { bez: "AB", fuehrung: "schub", koppel: "ja", A0: pt(233.85, 580.2), A: pt(307.7, 537.8), B: pt(446.8, 635.25), C: pt(411.5, 537.8), winkel: 0, w: 2, alpha: 0, M: 1, kv: 1, ka: 2 },
    },
    {
      id: "a64a",
      titel: "A 6.4a Scheibenwischer: ω₃₀ und α₃₀ (Übung 9)",
      text: "Punkte vom Aufgabenblatt Aufgaben_U9 S. 2, ω₁₀ = −5 s⁻¹, M 1:1, Mv 1:2,5, Ma 1:5. Musterlösung (U9 Folien 18–19): |ω₃₀| = 72,5/30 = 2,42 s⁻¹, α₃₀ = 365/30 = 12,17 s⁻². App: |ω₃₀| ≈ 2,46 s⁻¹, α₃₀ ≈ 12,4 s⁻² (Ablesegenauigkeit ±1–2 mm).",
      werte: { bez: "AB", fuehrung: "dreh", koppel: "nein", A0: pt(255.3, 601.4), A: pt(198.35, 601.4), B: pt(94.45, 497.3), B0: pt(168.2, 455.0), w: -5, alpha: 0, M: 1, kv: 2.5, ka: 5 },
    },
    {
      id: "f16",
      titel: "Probeklausur F16, Aufgabe 4c (Strandbeest)",
      text: "Punkte A₀, F, G, H₀ vom Lösungsblatt S. 10 (Rasterbild, ±0,3 mm), ω = 1 rad/s gegen den Uhrzeigersinn, M 1:1, Mv 2:1, Ma 4:1. Musterlösung (Klausurhinweise Folien 26–27): v_F = 13, v_G = 17,5, v_GF = 6 mm/s; a_Fn = 13, a_Gn = 8,27, a_GFn = 0,88, a_Gt = 18,5, a_GFt = 30,5 mm/s²; α_H₀HG = 0,48 rad/s². App: v_G ≈ 16,6 mm/s, α ≈ 0,49 rad/s².",
      werte: { bez: "FG", fuehrung: "dreh", koppel: "nein", A0: pt(246.2, 358.2, 841.92), A: pt(262.2, 390.6, 841.92), B: pt(328.2, 275.4, 841.92), B0: pt(346.7, 382.7, 841.92), w: 1, alpha: 0, M: 1, kv: 0.5, ka: 0.25 },
    },
  ],
};

// ---------- Typ 2: Sechsgliedriges Getriebe (Scheibenwischer A 6.4) ----------

const sechs: Aufgabentyp = {
  id: "sechsglied",
  titel: "Sechsgliedriges Getriebe: zweimal Euler hintereinander",
  text: "Scheibenwischergetriebe A 6.4: a) ω₃₀, α₃₀ über A–B, b) a_C auf der Schwinge B₀BC, c) a_D über das zweite Viergelenk B₀CDD₀.",
  felder: () => [
    { key: "A0", kind: "punkt", label: "A₀ (Gestell, Kurbel 1)" },
    { key: "A", kind: "punkt", label: "A (Kurbel 1 – Koppel 2)" },
    { key: "B", kind: "punkt", label: "B (Koppel 2 – Schwinge 3)" },
    { key: "B0", kind: "punkt", label: "B₀ (Gestell, Schwinge 3)" },
    { key: "C", kind: "punkt", label: "C (Schwinge 3 – Koppel 4)" },
    { key: "D", kind: "punkt", label: "D (Koppel 4 – Schwinge 5)" },
    { key: "D0", kind: "punkt", label: "D₀ (Gestell, Schwinge 5)" },
    omegaFeld("w", "ω₁₀ der Kurbel"),
    alphaFeld("alpha", "α₁₀ der Kurbel"),
    ...massFelder,
  ],
  loese: (w) => {
    const ks = ["A0", "A", "B", "B0", "C", "D", "D0"];
    const p = ks.map((k) => punkt(w, k));
    if (p.some((x) => !x)) return fehlt("alle Punkte");
    const [A0, A, B, B0, C, D, D0] = [P(p[0]!, "A", "0"), P(p[1]!, "A"), P(p[2]!, "B"), P(p[3]!, "B", "0"), P(p[4]!, "C"), P(p[5]!, "D"), P(p[6]!, "D", "0")];
    const s = skalen(w);
    if (!skalaOk(s)) return fail("Die Maßstäbe müssen größer als 0 sein.");
    const w1 = zahl(w, "w", NaN), a1 = zahl(w, "alpha", 0);
    if (!Number.isFinite(w1)) return fehlt("ω₁₀");
    const steps: Step[] = [
      gegeben("Getriebe und Maßstäbe", [
        `Kurbel A₀A (Glied 1) mit ω₁₀ = ${f2(w1)} s⁻¹ (${sinn(w1)}). Glied 3 = Schwinge B₀BC (ein starres Dreieck), Glied 4 = Koppel CD, Glied 5 = Schwinge D₀D.`,
        massText(s),
        "Vorgehen wie in der Übung: 1. relevante Ebene finden, 2. Geschwindigkeiten mit Euler, 3. Beschleunigungen mit Euler, 4. ω₃₀ und α₃₀ ausrechnen.",
      ], [A0, A, B, B0, C, D, D0], [[A0.p, A.p], [A.p, B.p], [B0.p, B.p], [B0.p, C.p], [C.p, D.p], [D0.p, D.p]]),
    ];
    const d1 = eulerDyade({ P0: A0, P: A, Q: B, fuehr: { art: "dreh", Q0: B0 }, n1: "1", n2: "2", n3: "3", w1, a1, teil: "a) ", ...s });
    steps.push(...d1.steps);
    if (d1.error) return { steps, results: [], lengths: [], error: d1.error };
    steps.push(tabellenSchritt(d1.tabelle, "a) Tabelle für a_B", "a) Tabelle", [A.p, B.p, B0.p]));
    const kc = punktAufGlied({ X: B0, aX: { x: 0, y: 0 }, xFest: true, C, w: d1.w3, a: d1.a3, n: "3", chip: "b) Punkt C", ...s });
    steps.push(...kc.steps);
    steps.push({
      chip: "b) Punkt C",
      title: "Kontrolle mit Burmester/Mehmke",
      text: [
        "In der Übung wird a_C mit dem Satz von Burmester (ΔB₀BC ~ Δ der Beschleunigungsspitzen) bzw. Mehmke bestimmt: Das Dreieck aus den Pfeilspitzen von a_B₀ = 0, a_B und a_C ist dem Dreieck B₀BC ähnlich.",
        `Kontrolle: Winkel zwischen a_B und a_C muss gleich dem Winkel ∠BB₀C sein, Längenverhältnis |a_C|/|a_B| = B₀C/B₀B.`,
      ],
      rechnung: [`|a_C| / |a_B| = ${f2(len(kc.aC) / len(d1.aQ))},  B₀C / B₀B = ${f2(dist(B0.p, C.p) / dist(B0.p, B.p))}`],
      shapes: [], tools: [], focus: [B0.p, B.p, C.p],
    });
    const vC = d1.w3; // ω30 für Teil c
    const d2 = eulerDyade({ P0: B0, P: C, Q: D, fuehr: { art: "dreh", Q0: D0 }, n1: "3", n2: "4", n3: "5", w1: vC, a1: d1.a3, teil: "c) ", ...s });
    steps.push(...d2.steps);
    if (d2.error) return { steps, results: [], lengths: [], error: d2.error };
    steps.push(tabellenSchritt(d2.tabelle, "c) Tabelle für a_D", "c) Tabelle", [C.p, D.p, D0.p]));
    const werte = [
      { name: "ω₃₀", wert: `${f2(d1.w3)} s⁻¹` },
      { name: "α₃₀", wert: `${f2(d1.a3)} s⁻²` },
      { name: "a_B", wert: `${fmt(len(d1.aQ))} mm/s²` },
      { name: "a_C", wert: `${fmt(len(kc.aC))} mm/s²` },
      { name: "ω₄₀", wert: `${f2(d2.w2)} s⁻¹` },
      { name: "ω₅₀", wert: `${f2(d2.w3)} s⁻¹` },
      { name: "a_D (= a_D50)", wert: `${fmt(len(d2.aQ))} mm/s²` },
    ];
    return {
      steps,
      results: [
        { label: B.lab, p: B.p, text: `a_B = ${fmt(len(d1.aQ))} mm/s²` },
        { label: C.lab, p: C.p, text: `a_C = ${fmt(len(kc.aC))} mm/s²` },
        { label: D.lab, p: D.p, text: `a_D = ${fmt(len(d2.aQ))} mm/s²` },
      ],
      lengths: [
        { name: "B₀B", mm: dist(B0.p, B.p) },
        { name: "B₀C", mm: dist(B0.p, C.p) },
        { name: "Pfeil a_B", mm: len(d1.aQ) / s.ka },
        { name: "Pfeil a_C", mm: len(kc.aC) / s.ka },
        { name: "Pfeil a_D", mm: len(d2.aQ) / s.ka },
      ],
      werte,
    };
  },
  beispiele: [
    {
      id: "a64",
      titel: "A 6.4 Scheibenwischergetriebe a)–c) (Übung 9)",
      text: "Punkte vom Aufgabenblatt Aufgaben_U9 S. 2 ausgemessen, ω₁₀ = −5 s⁻¹, M 1:1, Mv 1:2,5, Ma 1:5. Musterlösung (U9 Folien 18–26): |ω₃₀| = 2,42 s⁻¹, α₃₀ = 12,17 s⁻², |a_C| = 275 mm/s², |a_D| = 220 mm/s². App: a_C ≈ 276, a_D ≈ 226 mm/s² (Unterschied a_D ≈ 1,2 mm Zeichnung bei Ma 1:5).",
      werte: { A0: pt(255.3, 601.4), A: pt(198.35, 601.4), B: pt(94.45, 497.3), B0: pt(168.2, 455.0), C: pt(139.65, 503.9), D: pt(363.0, 464.65), D0: pt(392.9, 494.85), w: -5, alpha: 0, M: 1, kv: 2.5, ka: 5 },
    },
  ],
};

// ---------- Typ 3: Relativbeschleunigung ----------

const relativ: Aufgabentyp = {
  id: "relativ",
  titel: "Satz der Relativbeschleunigungen (mit Coriolis)",
  text: "a_P30 = a_P20 + a_P32 + 2·ω20 × v_P32: Kurbelschleife A 6.11 (a_A30, ω₃₀, α₃₀, ω₂₁) oder Schubkurbel A 6.1 nach Übung 10.",
  felder: (w) => {
    const ks = wahl(w, "art", "schleife") === "schleife";
    return [
      { key: "art", kind: "wahl", label: "Getriebe", standard: "schleife", optionen: [{ wert: "schleife", text: "Kurbelschleife (Kulissenstein in einer Schleife)" }, { wert: "schub", text: "Schubkurbel (B als Punkt des Schiebers)" }] },
      { key: "A0", kind: "punkt", label: "A₀ (Gestellpunkt der Kurbel 1)" },
      { key: "A", kind: "punkt", label: ks ? "A (Kurbel 1 – Kulissenstein 2)" : "A (Kurbel 1 – Koppel 2)" },
      ...(ks
        ? [
          { key: "S", kind: "punkt", label: "S (beliebiger zweiter Punkt auf der Mittellinie der Schleife)", hint: "Die Mittellinie (strichpunktiert) läuft durch A." } as Feld,
          { key: "B0", kind: "punkt", label: "B₀ (Drehpunkt der Kulisse 3)" } as Feld,
        ]
        : [
          { key: "B", kind: "punkt", label: "B (Koppel 2 – Schieber 3)" } as Feld,
          { key: "winkel", kind: "zahl", label: "Richtung der Führung", einheit: "°", standard: 0 } as Feld,
        ]),
      omegaFeld("w", "ω₁₀ der Kurbel"),
      alphaFeld("alpha", "α₁₀ der Kurbel"),
      ...massFelder,
    ];
  },
  loese: (w) => {
    const ks = wahl(w, "art", "schleife") === "schleife";
    const s = skalen(w);
    if (!skalaOk(s)) return fail("Die Maßstäbe müssen größer als 0 sein.");
    const w1 = zahl(w, "w", NaN), a1 = zahl(w, "alpha", 0);
    if (!Number.isFinite(w1)) return fehlt("ω₁₀");
    const a0 = punkt(w, "A0"), a = punkt(w, "A");
    if (!a0 || !a) return fehlt("A₀", "A");
    const A0 = P(a0, "A", "0"), A = P(a, "A");
    if (ks) {
      const sp = punkt(w, "S"), b0 = punkt(w, "B0");
      if (!sp || !b0) return fehlt("S", "B₀");
      const S = P(sp, "S"), B0 = P(b0, "B", "0");
      const u = { x: sp.x - a.x, y: sp.y - a.y };
      const steps: Step[] = [
        gegeben("Kurbelschleife und Maßstäbe", [
          `Kurbel A₀A (1) mit ω₁₀ = ${f2(w1)} s⁻¹ (${sinn(w1)}). Kulissenstein 2 in A gleitet in der geraden Schleife der Kulisse 3, die um B₀ dreht.`,
          "Gesucht: a) a_A30 (A als Punkt der Ebene 3), b) ω₃₀ und α₃₀, c) ω₂₁.",
          massText(s),
        ], [A0, A, S, B0], [[A0.p, A.p], [B0.p, sp]], [{ t: "line", l: { p: a, d: { x: u.x / Math.hypot(u.x, u.y), y: u.y / Math.hypot(u.x, u.y) } }, role: "help" }]),
      ];
      const r = kurbelschleife({ A0, A, S, B0, w1, a1, ...s });
      steps.push(...r.steps);
      if (r.error) return { steps, results: [], lengths: [], error: r.error };
      steps.push(tabellenSchritt(r.tabelle, "Tabelle zur Ermittlung der Beschleunigungen", "Tabelle", [A0.p, A.p, B0.p]));
      return {
        steps,
        results: [{ label: A.lab, p: A.p, text: `a_A30 = ${fmt(len(r.aRes))} mm/s²` }],
        lengths: [{ name: "A₀A", mm: dist(a0, a) }, { name: "AB₀", mm: dist(a, b0) }, { name: "Pfeil a_A30", mm: len(r.aRes) / s.ka }],
        werte: r.werte,
      };
    }
    const bb = punkt(w, "B");
    if (!bb) return fehlt("B");
    const B = P(bb, "B");
    const wi = zahl(w, "winkel", 0);
    const steps: Step[] = [
      gegeben("Schubkurbel und Maßstäbe", [
        `Kurbel A₀A (1) mit ω₁₀ = ${f2(w1)} s⁻¹ (${sinn(w1)}). Schieber 3 in B auf gerader Führung (${fmt(wi)}° gegen die x-Achse).`,
        "Gesucht: a_B mit dem Satz der Relativbeschleunigungen – Führungsebene ist die Kurbel 1.",
        massText(s),
      ], [A0, A, B], [[A0.p, A.p], [A.p, B.p]], [{ t: "line", l: { p: bb, d: { x: Math.cos((wi * Math.PI) / 180), y: Math.sin((wi * Math.PI) / 180) } }, role: "help" }]),
    ];
    const r = schubkurbelRelativ({ A0, A, B, winkel: wi, w1, a1, ...s });
    steps.push(...r.steps);
    if (r.error) return { steps, results: [], lengths: [], error: r.error };
    steps.push(tabellenSchritt(r.tabelle, "Tabelle zur Ermittlung der Beschleunigungen", "Tabelle", [A0.p, A.p, B.p]));
    return {
      steps,
      results: [{ label: B.lab, p: B.p, text: `a_B30 = ${fmt(len(r.aRes))} mm/s²` }],
      lengths: [{ name: "A₀B", mm: dist(a0, bb) }, { name: "AB", mm: dist(a, bb) }, { name: "Pfeil a_B30", mm: len(r.aRes) / s.ka }],
      werte: r.werte,
    };
  },
  beispiele: [
    {
      id: "a611",
      titel: "A 6.11 Kurbelschleife (Übung 10)",
      text: "Punkte vom Aufgabenblatt Aufgaben_U10 S. 2 ausgemessen (S = Mitte der Schleife am unteren Ende), ω₁₀ = 2 s⁻¹, M 1:1, Mv 2:1, Ma 1:1. Musterlösung (U10 Folien 10–11): |a_A30| = 24 mm/s², |ω₃₀| = 0,45 s⁻¹, |α₃₀| = 0,22 s⁻². App: 24,4 mm/s², 0,44 s⁻¹, 0,22 s⁻². Für c) (ω₂₁) steht keine Zahl auf den Folien.",
      werte: { art: "schleife", A0: pt(360.35, 545.55), A: pt(409.5, 517.35), S: pt(316.1, 678.8), B0: pt(360.35, 744.45), w: 2, alpha: 0, M: 1, kv: 0.5, ka: 1 },
    },
    {
      id: "a61rel",
      titel: "A 6.1 Schubkurbel mit Relativbeschleunigung (Übung 10)",
      text: "Gleiche Punkte wie A 6.1 (Aufgaben_U10 S. 1, identisch mit Aufgaben_U9 S. 1), ω₁₀ = 2 s⁻¹. Maßstäbe wie auf U10 Folie 14: Mv 1:2, Ma 1:8 (das Aufgabenblatt nennt Mv 1:1, Ma 1:2 – auf die Werte in mm/s² hat das keinen Einfluss). Musterlösung (U10 Folie 16): |a_B30| = 148 mm/s². App: ≈ 144,8 mm/s² (0,4 mm Zeichnung bei Ma 1:8; dasselbe a_B wie mit Euler).",
      werte: { art: "schub", A0: pt(233.85, 580.2), A: pt(307.7, 537.8), B: pt(446.8, 635.25), winkel: 0, w: 2, alpha: 0, M: 1, kv: 2, ka: 8 },
    },
  ],
};

export const kapitel: Kapitel = {
  id: "beschleunigungen",
  nr: 4,
  titel: "Beschleunigungen",
  text: "Satz von Euler (a_B = a_A + a_BAn + a_BAt) und Satz der Relativbeschleunigungen mit Coriolis-Anteil – Geschwindigkeits- und Beschleunigungsplan mit Maßstäben, ω und α der Glieder, Klausurtabelle.",
  typen: [euler, sechs, relativ],
};

export { mm };
