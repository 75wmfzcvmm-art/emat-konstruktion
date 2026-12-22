/**
 * Aufgabentyp „Satz von Euler“: Gelenkpunkt C zwischen zwei angetriebenen Kurbeln (fünfgliedriges
 * Getriebe, Klausuraufgabe KL-GTI-H01 5. Aufgabe aus Aufgaben_U8, gelöst in U8 Folie 14/16/18).
 */
import type { Aufgabentyp, Feld, Werte, Solution, Vec } from "../types";
import { punkt, zahl } from "../types";
import { dist } from "../../geometry/vec";
import {
  Bau, P, lab, massstab, gegebenSchritt, kurbelSchritt, eulerZweischlagSchritt, drehenSchritt, gedrehtSchritt,
  zurueckSchritt, polSchritt, omegaSchritt, mvText,
} from "./kern";

const felder = (_w: Werte): Feld[] => [
  { key: "A0", kind: "punkt", label: "A₀ (Antrieb 1)" },
  { key: "A", kind: "punkt", label: "A" },
  { key: "B0", kind: "punkt", label: "B₀ (Antrieb 4)" },
  { key: "B", kind: "punkt", label: "B" },
  { key: "C", kind: "punkt", label: "C (Gelenk zwischen 2 und 3)" },
  { key: "K", kind: "punkt", label: "K (Punkt auf Glied 2 = ACK)" },
  { key: "w10", kind: "zahl", label: "ω₁₀z", einheit: "1/s", standard: 1.5, hint: "+ gegen den Uhrzeigersinn" },
  { key: "w40", kind: "zahl", label: "ω₄₀z", einheit: "1/s", standard: 2 },
  { key: "kv", kind: "zahl", label: "Mv", einheit: "mm je mm/s", standard: 0.5, hint: "1 mm ≙ 2 mm/s → 0,5" },
  { key: "m", kind: "zahl", label: "Zeichenmaßstab M = 1 :", standard: 1 },
];

function loese(w: Werte): Solution {
  const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });
  const keys = ["A0", "A", "B0", "B", "C", "K"];
  for (const k of keys) if (!punkt(w, k)) return leer(`Punkt ${k} fehlt noch.`);
  const [A0, A, B0, B, C, K] = keys.map((k) => P(punkt(w, k)!, k[0], k.slice(1) || undefined));
  for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (dist([A0, A, B0, B, C, K][i].p, [A0, A, B0, B, C, K][j].p) < 0.3) return leer(`Die Punkte ${keys[i]} und ${keys[j]} liegen aufeinander.`);
  const w10 = zahl(w, "w10", 1.5), w40 = zahl(w, "w40", 2);
  if (w40 === 0) return leer("ω₄₀ darf nicht 0 sein (sonst ist B fest – dann ist es ein Viergelenk).");
  const M = massstab("frei", zahl(w, "m", 1), w10, zahl(w, "kv", 0.5), "ω₁₀");
  if (typeof M === "string") return leer(M);
  const b = new Bau(M, [A0, A, B0, B, C, K].map((p) => p.p));
  gegebenSchritt(b, [A0, A, B0, B, C, K], [[A0.p, A.p], [A.p, C.p], [C.p, K.p], [A.p, K.p], [C.p, B.p], [B.p, B0.p], [A0.p, B0.p]], [
    "Fünfgliedriges Drehgelenkgetriebe: Kurbel 1 (A₀A) und Kurbel 4 (B₀B) sind angetrieben, Glied 2 (ACK) und Glied 3 (CB) verbinden sie.",
    `M = 1:${M.m}, ${mvText(M)}.`,
  ]);
  const gA = kurbelSchritt(b, A0, A, w10, "ω₁₀", "Kurbel 1", { v: true, g: false });
  const gB = kurbelSchritt(b, B0, B, w40, "ω₄₀", "Kurbel 4", { v: true, g: false });
  const gC = eulerZweischlagSchritt(b, gA, gB, C);
  if (!gC) return b.solution();
  // b) gedrehte Geschwindigkeiten für K
  drehenSchritt(b, [gA, gC]);
  const gK = gedrehtSchritt(b, gA, gC, K, "glied", { gliedX: "Glied 2" });
  if (gK) zurueckSchritt(b, [gK]);
  // c) Pol P20 und ω20
  const P20 = polSchritt(b, lab("P", "20"),
    { p: A.p, d: gA.g, text: "Lot auf vA in A: das ist die Gerade A₀A (Polstrahl von A, ṽA liegt darauf)." },
    { p: C.p, d: gC.g, text: "Lot auf vC in C: die Gerade durch C und die Spitze von ṽC." });
  if (P20 && !b.fern(P20)) omegaSchritt(b, P20, lab("P", "20"), gC, "ω₂₀");
  return b.solution();
}

const v = (x: number, y: number): Vec => ({ x, y });
/** KL-GTI-H01 Blatt 1 (Aufgaben_U8 S. 4), Gelenkmittelpunkte aus der Vektorzeichnung (mm, y nach oben). */
export const H01 = { A0: v(101.99, 138.34), A: v(78.31, 169.49), B0: v(149.61, 138.34), B: v(175.29, 160.95), C: v(112.52, 193.95), K: v(102.08, 222.09) };

export const euler: Aufgabentyp = {
  id: "euler",
  titel: "Satz von Euler: Gelenk zwischen zwei Antrieben",
  text: "vC = vA + vCA = vB + vCB als Geschwindigkeitsplan, dann vK mit gedrehten Geschwindigkeiten und Pol P₂₀ mit ω₂₀ (Klausuraufgabe H01, 8. Übung).",
  felder,
  loese,
  beispiele: [
    {
      id: "h01",
      titel: "KL-GTI-H01, 5. Aufgabe (a–c)",
      text: "Aufgaben_U8 S. 4, M 1:1, Mv = 1 mm ≙ 2 mm/s, ω₁₀z = +1,5 s⁻¹, ω₄₀z = +2,0 s⁻¹. Musterlösung (U8 Folie 14/16/18): vA = 60 mm/s, vB = 68 mm/s, vC = 72 mm/s, vK = 100 mm/s, P₂₀C = 72 mm, ω₂₀ = +1 s⁻¹.",
      werte: { ...H01, w10: 1.5, w40: 2, kv: 0.5, m: 1 },
    },
  ],
};
