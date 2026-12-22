/**
 * Aufgabentyp „Momentanpol + gedrehte Geschwindigkeiten“ (A 5.7 Ölpumpe, A 5.12 Garagentor,
 * Probeklausur F16 Aufgabe 4a, allgemeines Viergelenk).
 */
import type { Aufgabentyp, Feld, Werte, Solution, Vec, Label } from "../types";
import { punkt, zahl, wahl } from "../types";
import { sub, perp, len, dist, fmt } from "../../geometry/vec";
import {
  Bau, P, lab, massstab, type Massstab, type Pkt, type G, fest, mms, mm, P_, vL, gL, mvText,
  gegebenSchritt, kurbelSchritt, polSchritt, gedrehtSchritt, zurueckSchritt, eulerSchritt, bahntangenteSchritt,
  omegaSchritt, omegaAusPol, drehV,
} from "./kern";

type Bauform = "viergelenk" | "oelpumpe" | "garagentor" | "strandbeest";

const BAUFORMEN: { wert: Bauform; text: string }[] = [
  { wert: "viergelenk", text: "Viergelenk A₀ABB₀ (+ Koppelpunkt K)" },
  { wert: "oelpumpe", text: "Ölpumpe A 5.7: Viergelenk + Glied 5 (BC) an Schwinge C₀C" },
  { wert: "garagentor", text: "Garagentor A 5.12: Kurbel A₀AC, Glieder 2–5" },
  { wert: "strandbeest", text: "Strandbeest (Probeklausur F16, 4a): Fußpunkt K" },
];

const PUNKTE: Record<Bauform, [string, string][]> = {
  viergelenk: [["A0", "A₀ (Drehpunkt Kurbel 1)"], ["A", "A (Kurbel–Koppel)"], ["B", "B (Koppel–Schwinge)"], ["B0", "B₀ (Drehpunkt Schwinge 3)"]],
  oelpumpe: [["A0", "A₀"], ["A", "A"], ["B", "B"], ["B0", "B₀"], ["C", "C"], ["C0", "C₀"]],
  garagentor: [["A0", "A₀"], ["A", "A"], ["C", "C (Ende der Kurbel 1)"], ["B", "B"], ["B0", "B₀"], ["D", "D"], ["E", "E (Ende von Glied 5)"]],
  strandbeest: [["A0", "A₀"], ["A", "A"], ["B", "B"], ["B0", "B₀"], ["C", "C"], ["E", "E"], ["D", "D"], ["K", "K (Fußpunkt)"]],
};

export function felderGedreht(w: Werte): Feld[] {
  const bf = wahl(w, "bauform", "viergelenk") as Bauform;
  const f: Feld[] = [
    { key: "bauform", kind: "wahl", label: "Getriebe", optionen: BAUFORMEN, standard: "viergelenk" },
    ...(PUNKTE[bf] ?? PUNKTE.viergelenk).map(([key, label]): Feld => ({ key, kind: "punkt", label })),
  ];
  if (bf === "viergelenk") {
    f.push({
      key: "kwahl", kind: "wahl", label: "Koppelpunkt K", standard: "keiner",
      optionen: [
        { wert: "keiner", text: "kein Koppelpunkt" },
        { wert: "punkt", text: "Koppelpunkt K antippen" },
        { wert: "tangente", text: "K auf Gerade AB mit vorgegebener Bahntangente" },
      ],
    });
    const kw = wahl(w, "kwahl", "keiner");
    if (kw === "punkt") f.push({ key: "K", kind: "punkt", label: "K (Koppelpunkt)" });
    if (kw === "tangente") f.push({ key: "beta", kind: "zahl", label: "Richtung der Bahntangente von K", einheit: "°", standard: 90, hint: "90° = senkrecht, 0° = waagerecht" });
  }
  if (bf === "oelpumpe") f.push({ key: "beta", kind: "zahl", label: "Bahntangente von K (auf Gerade CB)", einheit: "°", standard: 90, hint: "90° = senkrecht (A 5.7 b)" });
  f.push(
    { key: "omega", kind: "zahl", label: "ω des Antriebs (Kurbel)", einheit: "1/s", standard: 1, hint: "+ gegen den Uhrzeigersinn, − im Uhrzeigersinn; bei „beliebig“ einfach ±1" },
    {
      key: "mv", kind: "wahl", label: "Geschwindigkeitsmaßstab", standard: "mw",
      optionen: [
        { wert: "mw", text: "Mv = M/ω (gedrehtes ṽA = Strecke AA₀)" },
        { wert: "frei", text: "Mv als Zahl (mm Pfeil je mm/s)" },
      ],
    },
  );
  if (wahl(w, "mv", "mw") === "frei") f.push({ key: "kv", kind: "zahl", label: "Mv", einheit: "mm je mm/s", standard: 1, hint: "„Mv 2:1“ → 2; „1 mm ≙ 2 mm/s“ → 0,5" });
  f.push({ key: "m", kind: "zahl", label: "Zeichenmaßstab M = 1 :", standard: 1, hint: "z. B. 20 für M = 1:20" });
  return f;
}

function pk(w: Werte, key: string, letter: string, sub?: string): Pkt | undefined {
  const p = punkt(w, key);
  return p ? P(p, letter, sub) : undefined;
}

const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

export function loeseGedreht(w: Werte): Solution {
  const bf = wahl(w, "bauform", "viergelenk") as Bauform;
  const M0 = massstab(wahl(w, "mv", "mw") === "frei" ? "frei" : "mw", zahl(w, "m", 1), zahl(w, "omega", 1), zahl(w, "kv", 1), bf === "strandbeest" ? "ω" : "ω₁₀");
  if (typeof M0 === "string") return leer(M0);
  const M: Massstab = M0;
  const need = (PUNKTE[bf] ?? PUNKTE.viergelenk).map(([k]) => k);
  for (const k of need) if (!punkt(w, k)) return leer(`Punkt ${k} fehlt noch.`);
  const pts: Record<string, Pkt> = {};
  for (const k of need) pts[k] = pk(w, k, k[0], k.slice(1) || undefined)!;
  for (let i = 0; i < need.length; i++)
    for (let j = i + 1; j < need.length; j++)
      if (dist(pts[need[i]].p, pts[need[j]].p) < 0.3) return leer(`Die Punkte ${need[i]} und ${need[j]} liegen aufeinander.`);
  const omega = zahl(w, "omega", 1);
  switch (bf) {
    case "oelpumpe": return oelpumpe(M, pts, omega, zahl(w, "beta", 90));
    case "garagentor": return garagentor(M, pts, omega);
    case "strandbeest": return strandbeest(M, pts, omega);
    default: return viergelenk(M, pts, omega, wahl(w, "kwahl", "keiner"), punkt(w, "K"), zahl(w, "beta", 90));
  }
}

const Pl = (sub: string): Label => lab("P", sub);
const omegaWert = (b: Bau, name: string, Pol: Vec, Z: G) => {
  const om = omegaAusPol(b.M, Pol, Z);
  b.wert(name, `${om >= 0 ? "+" : "−"}${fmt(Math.abs(om), 3)} s⁻¹`);
};

function einleitung(M: Massstab, extra: string[]): string[] {
  return [
    ...extra,
    `Maßstab: M = 1:${fmt(M.m, 0)}, ${mvText(M)}.`,
    `Gedrehte Geschwindigkeiten werden immer um 90° ${M.s > 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn"} gedreht (Drehsinn des Antriebs).`,
  ];
}

// ---------- Viergelenk ----------

function viergelenk(M: Massstab, p: Record<string, Pkt>, omega: number, kwahl: string, Kp: Vec | undefined, beta: number): Solution {
  const { A0, A, B, B0 } = p;
  const b = new Bau(M, [A0.p, A.p, B.p, B0.p, ...(kwahl === "punkt" && Kp ? [Kp] : [])]);
  if (kwahl === "punkt" && !Kp) return leer("Koppelpunkt K fehlt noch.");
  const K0 = kwahl === "punkt" && Kp ? P(Kp, "K") : undefined;
  gegebenSchritt(b, [A0, A, B, B0, ...(K0 ? [K0] : [])], [[A0.p, A.p], [A.p, B.p], [B.p, B0.p], ...(K0 ? ([[A.p, K0.p], [B.p, K0.p]] as [Vec, Vec][]) : [])],
    einleitung(M, [
      "Glieder: Kurbel 1 (A₀A), Koppel 2 (AB), Schwinge 3 (B₀B), Gestell 4;0.",
      "Gelenke sind Pole: A₀ = P₁₀, A = P₂₁, B = P₃₂, B₀ = P₃₀.",
    ]));
  const P20 = polSchritt(b, Pl("20"),
    { p: A0.p, d: sub(A.p, A0.p), text: "Satz von Aronhold-Kennedy: P₂₀ liegt auf der Geraden P₁₀P₂₁ = A₀A. Lineal an A₀ und A anlegen, Kurbel weit verlängern." },
    { p: B0.p, d: sub(B.p, B0.p), text: "P₂₀ liegt auch auf P₃₀P₃₂ = B₀B. Schwinge ebenso verlängern." });
  const gA = kurbelSchritt(b, A0, A, omega, M.omegaName, "Kurbel 1", { v: true, g: true });
  const gB = gedrehtSchritt(b, gA, fest(M, B0), B, "schwinge", { gliedX: "Koppel 2", gliedY: "Schwinge 3" });
  if (!gB) return b.solution();
  let gK: G | null = null;
  if (kwahl === "tangente") {
    if (!P20 || b.fern(P20)) {
      b.fail("Für den Punkt mit vorgegebener Bahntangente wird der Pol P₂₀ gebraucht; er liegt hier im Unendlichen bzw. weit außerhalb.");
      return b.solution();
    }
    const K = bahntangenteSchritt(b, P20, Pl("20"), A, B, beta, lab("K"));
    if (K) gK = gedrehtSchritt(b, gA, gB, P(K, "K"), "glied", { Pol: P20, PolL: Pl("20") });
  } else if (K0) {
    gK = gedrehtSchritt(b, gA, gB, K0, "glied", { Pol: P20, PolL: Pl("20") });
  }
  zurueckSchritt(b, [gB, ...(gK ? [gK] : [])]);
  eulerSchritt(b, gA, gB, { d: perp(sub(B.p, B0.p)), text: "Durch B das Lot auf B₀B zeichnen: Wirkungslinie von vB (B dreht um B₀)." });
  if (P20 && !b.fern(P20)) omegaSchritt(b, P20, Pl("20"), gB, "ω₂₀");
  omegaWert(b, "ω₃₀", B0.p, gB);
  return b.solution();
}

// ---------- Ölpumpe A 5.7 ----------

function oelpumpe(M: Massstab, p: Record<string, Pkt>, omega: number, beta: number): Solution {
  const { A0, A, B, B0, C, C0 } = p;
  const b = new Bau(M, [A0.p, A.p, B.p, B0.p, C.p, C0.p]);
  gegebenSchritt(b, [A0, A, B, B0, C, C0], [[A0.p, A.p], [A.p, B.p], [B.p, B0.p], [C.p, B.p], [C0.p, C.p]],
    einleitung(M, [
      "Glieder: Kurbel 1 (A₀A), Koppel 2 (AB), Schwinge 3 (B₀B), Schwinge 4 (C₀C), Glied 5 (CB), Gestell 6;0.",
      "Hilfsfigur: 6 Glieder = 6 Punkte auf einem Kreis. Bekannte Pole: A₀ = P₁₀, A = P₂₁, B = P₂₃ = P₂₅ = P₃₅, B₀ = P₃₀, C = P₄₅, C₀ = P₄₀.",
      "Gesucht P₅₀: Verbinde in der Hilfsfigur 5 und 0 – das schließt die Dreiecke 5-3-0 und 5-4-0.",
    ]));
  const P50 = polSchritt(b, Pl("50"),
    { p: B0.p, d: sub(B.p, B0.p), text: "Aronhold-Kennedy (Dreieck 5-3-0): P₅₀ liegt auf P₃₀P₃₅ = B₀B. Lineal an B₀ und B, Gerade über B hinaus verlängern." },
    { p: C0.p, d: sub(C.p, C0.p), text: "Dreieck 5-4-0: P₅₀ liegt auf P₄₀P₄₅ = C₀C. Schwinge 4 über C hinaus verlängern." });
  if (!P50) {
    b.fail("B₀B und C₀C sind parallel: P₅₀ liegt im Unendlichen, Glied 5 verschiebt sich momentan nur.");
    return b.solution();
  }
  const K = bahntangenteSchritt(b, P50, Pl("50"), C, B, beta, lab("K"));
  const gA = kurbelSchritt(b, A0, A, omega, M.omegaName, "Kurbel 1", { v: true, g: true });
  const gB = gedrehtSchritt(b, gA, fest(M, B0), B, "schwinge", { gliedX: "Koppel 2", gliedY: "Schwinge 3" });
  if (!gB) return b.solution();
  const gC = gedrehtSchritt(b, gB, fest(M, C0), C, "schwinge", { gliedX: "Glied 5", gliedY: "Schwinge 4" });
  if (!gC) return b.solution();
  const gK = K ? gedrehtSchritt(b, gB, gC, P(K, "K"), "glied", { Pol: P50, PolL: Pl("50") }) : null;
  zurueckSchritt(b, [gB, gC, ...(gK ? [gK] : [])]);
  eulerSchritt(b, gA, gB, { d: perp(sub(B.p, B0.p)), text: "Durch B das Lot auf B₀B zeichnen: Wirkungslinie von vB." });
  eulerSchritt(b, gB, gC, { d: perp(sub(C.p, C0.p)), text: "Durch C das Lot auf C₀C zeichnen: Wirkungslinie von vC." });
  if (gK && K) eulerSchritt(b, gB, gK, { d: perp(sub(K, P50)), text: "Durch K die Senkrechte zum Polstrahl P₅₀K zeichnen (= vorgegebene Bahntangente): Wirkungslinie von vK." });
  if (!b.fern(P50)) omegaWert(b, "ω₅₀", P50, gC);
  return b.solution();
}

// ---------- Garagentor A 5.12 ----------

function garagentor(M: Massstab, p: Record<string, Pkt>, omega: number): Solution {
  const { A0, A, C, B, B0, D, E } = p;
  const b = new Bau(M, [A0.p, A.p, C.p, B.p, B0.p, D.p, E.p]);
  gegebenSchritt(b, [A0, A, C, B, B0, D, E], [[A0.p, C.p], [A.p, B.p], [B.p, B0.p], [B.p, D.p], [C.p, E.p]],
    einleitung(M, [
      "Glieder: Kurbel 1 (A₀AC), Glied 2 (AB), Schwinge 3 (B₀B), Glied 4 (BD), Tor 5 (CDE), Gestell 6;0.",
      "Bekannte Pole: A₀ = P₁₀, A = P₁₂, C = P₁₅, B = P₂₃ = P₃₄ = P₂₄, B₀ = P₃₀, D = P₄₅.",
    ]));
  polSchritt(b, Pl("20"),
    { p: A0.p, d: sub(A.p, A0.p), text: "Aronhold-Kennedy: P₂₀ liegt auf P₁₀P₁₂ = A₀A (Kurbel verlängern)." },
    { p: B0.p, d: sub(B.p, B0.p), text: "P₂₀ liegt auf P₃₀P₂₃ = B₀B (Schwinge verlängern)." });
  const gA = kurbelSchritt(b, A0, A, omega, M.omegaName, "Kurbel 1", { v: true, g: true });
  const gC = kurbelSchritt(b, A0, C, omega, M.omegaName, "Kurbel 1", { v: false, g: true });
  const gB = gedrehtSchritt(b, gA, fest(M, B0), B, "schwinge", { gliedX: "Glied 2", gliedY: "Schwinge 3" });
  if (!gB) return b.solution();
  const gD = gedrehtSchritt(b, gB, gC, D, "zweischlag", { gliedX: "Glied 4", gliedY: "Tor 5" });
  if (!gD) return b.solution();
  const P50 = polSchritt(b, Pl("50"),
    { p: C.p, d: gC.g, text: "Polstrahl von C: die Gerade, auf der ṽC liegt (C A₀)." },
    { p: D.p, d: gD.g, text: "Polstrahl von D: Gerade durch D und die Spitze von ṽD." },
    ["Für E wird der Pol des Tores 5 gebraucht, weil C, D und E auf einer Geraden liegen."]);
  const gE = gedrehtSchritt(b, gC, gD, E, "glied", { Pol: P50, PolL: Pl("50") });
  zurueckSchritt(b, [gB, gC, gD, ...(gE ? [gE] : [])]);
  if (gE) {
    // Kontrolle A 5.12 c: Relativgeschwindigkeit vE50 = vE10 + vE51
    const vE10 = drehV(M, A0.p, E.p, omega);
    const vE51 = sub(gE.v, vE10);
    b.wert("vE10 (Führung, ⊥ P₁₀E)", `${mms(len(vE10))} (Pfeil ${mm(len(vE10) * M.kv)})`);
    b.wert("vE51 (relativ, ⊥ P₅₁E)", `${mms(len(vE51))} (Pfeil ${mm(len(vE51) * M.kv)})`);
    if (P50 && !b.fern(P50)) omegaWert(b, "ω₅₀", P50, gE);
  }
  return b.solution();
}

// ---------- Strandbeest F16 Aufgabe 4a ----------

function strandbeest(M: Massstab, p: Record<string, Pkt>, omega: number): Solution {
  const { A0, A, B, B0, C, E, D, K } = p;
  const b = new Bau(M, [A0.p, A.p, B.p, B0.p, C.p, E.p, D.p, K.p]);
  gegebenSchritt(b, [A0, A, B, B0, C, E, D, K],
    [[A0.p, A.p], [A.p, B.p], [B.p, B0.p], [B0.p, C.p], [B.p, C.p], [A.p, E.p], [B0.p, E.p], [C.p, D.p], [D.p, E.p], [E.p, K.p], [D.p, K.p]],
    einleitung(M, [
      "Glieder: Kurbel A₀AF (Antrieb), Koppel AB, Dreieck B₀BC (dreht um B₀), Koppel AE, Schwinge B₀E, Stab CD, Fuß DEK.",
      "Weg: vA → ṽB und ṽC (Viergelenk A₀ABB₀) → ṽE (Viergelenk A₀AEB₀) → ṽD (Zweischlag CDE) → ṽK (Fuß DEK).",
    ]));
  const gA = kurbelSchritt(b, A0, A, omega, M.omegaName, "Kurbel A₀AF", { v: true, g: true });
  const gB = gedrehtSchritt(b, gA, fest(M, B0), B, "schwinge", { gliedX: "Koppel AB", gliedY: "Dreieck B₀BC" });
  if (!gB) return b.solution();
  const gC = gedrehtSchritt(b, gB, fest(M, B0), C, "schwinge", { gliedX: "Dreieck B₀BC", gliedY: "Dreieck B₀BC" });
  const gE = gedrehtSchritt(b, gA, fest(M, B0), E, "schwinge", { gliedX: "Koppel AE", gliedY: "Schwinge B₀E" });
  if (!gC || !gE) return b.solution();
  const gD = gedrehtSchritt(b, gC, gE, D, "zweischlag", { gliedX: "Stab CD", gliedY: "Fuß DEK" });
  if (!gD) return b.solution();
  const gK = gedrehtSchritt(b, gD, gE, K, "glied", {});
  if (!gK) return b.solution();
  zurueckSchritt(b, [gK]);
  b.ergebnis(lab("K"), K.p, `|vK| = ${mms(len(gK.v))}`);
  b.wert("Hinweis", "K liegt nahe am Momentanpol des Fußes DEK – kleine Zeichenfehler ändern |vK| stark.");
  return b.solution();
}

// ---------- Beispiele ----------

const v = (x: number, y: number): Vec => ({ x, y });

/** A 5.7 Ölpumpe, Lösungsblatt Aufgaben_U7 S. 2, Gelenkmittelpunkte aus der Vektorzeichnung (mm, y nach oben). */
export const OELPUMPE = { A0: v(111.21, 92.8), A: v(94.45, 103.43), B: v(95.33, 219.87), B0: v(136.57, 207.14), C: v(43.5, 206.21), C0: v(38.31, 76.86) };
/** A 5.12 Garagentor, Aufgaben_U7 S. 3. */
export const GARAGENTOR = { A0: v(88.98, 96.51), A: v(109.01, 96.51), C: v(139.04, 96.48), B: v(75.78, 118.77), B0: v(88.98, 156.53), D: v(90.68, 132.1), E: v(48.43, 163.18) };
/** Probeklausur F16, Lösungsblatt S. 10 (Rasterbild, Mittelpunkte auf ca. ±0,3 mm ausgemessen). */
export const STRANDBEEST = {
  A0: v(87.13, 170.47), A: v(80.65, 181.75), B: v(37.03, 197.05), B0: v(51.18, 161.84),
  C: v(16.85, 148.55), D: v(32.93, 114.6), E: v(65.35, 126.47), K: v(82.08, 86.21),
};

export const gedreht: Aufgabentyp = {
  id: "gedreht",
  titel: "Momentanpol & gedrehte Geschwindigkeiten",
  text: "Pol Pᵢ₀ über Polstrahlen (Aronhold-Kennedy), gedrehte Geschwindigkeiten mit Parallelen, Kontrolle mit dem Satz von Euler; Punkt mit vorgegebener Bahntangente (A 5.7, A 5.12, Probeklausur F16 4a).",
  felder: felderGedreht,
  loese: loeseGedreht,
  beispiele: [
    {
      id: "a57",
      titel: "A 5.7 Ölpumpe (a–d)",
      text: "Lösungsblatt A 5.7 (Aufgaben_U7 S. 2), M 1:1, Mv = M/ω₁₀, ω₁₀ beliebig (hier +1 s⁻¹). Musterlösung (U7 Folie 13/17/21, nur qualitativ): P₅₀ links oberhalb von B, K rechts auf der Verlängerung von CB, vK waagerecht.",
      werte: { bauform: "oelpumpe", ...OELPUMPE, beta: 90, omega: 1, mv: "mw", m: 1 },
    },
    {
      id: "a512",
      titel: "A 5.12 Garagentor (a, b)",
      text: "Aufgaben_U7 S. 3, M 1:20, Mv = M/ω₁₀, ω₁₀ < 0 (hier −1 s⁻¹). Musterlösung (U8 Folie 23): Pfeillängen vE10 = 78 mm, vE50 = 46 mm, vE51 = 38 mm.",
      werte: { bauform: "garagentor", ...GARAGENTOR, omega: -1, mv: "mw", m: 20 },
    },
    {
      id: "f16",
      titel: "Probeklausur F16, Aufgabe 4a (Strandbeest)",
      text: "KL_EMAT_F16 S. 10, M 1:1, Mv 2:1, ω = 1 rad/s gegen den Uhrzeigersinn. Musterlösung (Klausurhinweise Folie 22): |vK| = 1,3 mm/s. Achtung: K liegt fast im Pol des Fußes, die App liefert mit den ausgemessenen Punkten ≈ 0,3 mm/s – beides ist im Rahmen der Zeichengenauigkeit.",
      werte: { bauform: "strandbeest", ...STRANDBEEST, omega: 1, mv: "frei", kv: 2, m: 1 },
    },
    {
      id: "uk6a4",
      titel: "Übungsklausur 6, Aufgabe 4 a/b (v_K und ϑ₂₀)",
      text: "ML S. 11 (Rasterbild ≈ 220 dpi, Punkte ±0,3 mm), M 1:1, Mv 1:1, ω₁₀ = 1 s⁻¹. Musterlösung: v_K als Pfeil (ohne Zahl), ϑ₂₀ = 19,5° am Pol P₂₀ zwischen P₂₀A und der Linie zur Spitze von ṽ_A. Bei M = Mv = 1:1 gilt tan ϑ₂₀ = |ω₂₀|. App: |ω₂₀| ≈ 0,348 s⁻¹ → ϑ₂₀ = arctan 0,348 ≈ 19,2°, v_K ≈ 17,1 mm/s.",
      werte: { bauform: "viergelenk", A0: { x: 40.71, y: 139.79 }, A: { x: 55.53, y: 169.77 }, B: { x: 116.21, y: 190.87 }, B0: { x: 130.53, y: 139.29 }, kwahl: "punkt", K: { x: 76.36, y: 212.03 }, omega: 1, mv: "frei", kv: 1, m: 1 },
    },
    {
      id: "vg",
      titel: "Viergelenk: Punkt K mit waagerechter Bahntangente (zum Üben)",
      text: "Glieder 1–3 des Garagentors A 5.12 (Aufgaben_U7 S. 3) als Viergelenk A₀ABB₀, M 1:20, Mv = M/ω₁₀, ω₁₀ = −1 s⁻¹. Gesucht: Punkt K auf AB, der sich momentan waagerecht bewegt. Keine Musterlösung – zum Üben.",
      werte: { bauform: "viergelenk", A0: GARAGENTOR.A0, A: GARAGENTOR.A, B: GARAGENTOR.B, B0: GARAGENTOR.B0, kwahl: "tangente", beta: 0, omega: -1, mv: "mw", m: 20 },
    },
  ],
};

export { gL, vL, P_ };
