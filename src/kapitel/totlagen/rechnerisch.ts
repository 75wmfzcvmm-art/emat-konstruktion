/**
 * Aufgabentyp: rechnerische Totlagensynthese aus zwei Totlagen eines Schwingenpunktes
 * (Probeklausur EMAT-F16, Aufgabe 2a; Klausurhinweise Folien 8–10).
 * In den Totlagen liegen Kurbel D₀D und Koppel DC auf einer Geraden:
 * D₀C_gestreckt = n₁ = l_DC + l_D0D, D₀C_überdeckt = n₂ = l_DC − l_D0D.
 */
import { type Vec, add, v, dist, fmt, angleOf } from "../../geometry/vec";
import type { Aufgabentyp, Feld, Shape, Step, Solution, Werte } from "../types";
import { punkt, zahl, wahl } from "../types";
import { ausZweiTotlagen } from "./geo";
import { L, kreis } from "./hilfen";

const r2d = (x: number) => (x * 180) / Math.PI;

export function loeseRechnerisch(w: Werte): Solution {
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  const D0 = punkt(w, "D0");
  if (!D0) return fail("Der Kurbeldrehpunkt D₀ fehlt.");
  let C1: Vec | undefined, C2: Vec | undefined;
  const sk: Shape[] = [{ t: "point", p: D0, label: L("D", "0"), role: "given" }];

  if (wahl(w, "variante", "klausur") === "klausur") {
    const A0 = punkt(w, "A0"), K1 = punkt(w, "K1"), K2 = punkt(w, "K2");
    const lA0A = zahl(w, "lA0A"), lAK = zahl(w, "lAK"), lA0C = zahl(w, "lA0C"), alpha = zahl(w, "alpha");
    const zweig = wahl(w, "zweig", "plus") === "plus" ? 1 : -1;
    if (!A0 || !K1 || !K2) return fail("A₀, K (Totlage 1) und K (Totlage 2) fehlen.");
    if (!(lA0A > 0 && lAK > 0 && lA0C > 0)) return fail("Längen l_A0A, l_AK und l_A0C eingeben.");
    const Ks = [K1, K2];
    const m = Ks.map((K) => dist(A0, K));
    const a1 = Ks.map((K) => angleOf(A0, K));
    const c = m.map((mi) => (-lAK * lAK + lA0A * lA0A + mi * mi) / (2 * lA0A * mi));
    if (c.some((x) => Math.abs(x) > 1)) return fail("Das Dreieck A₀AK lässt sich nicht schließen – Längen oder K-Lagen prüfen.");
    const a2 = c.map((x) => r2d(Math.acos(x)));
    const phi = a1.map((x, j) => x + zweig * a2[j]);
    const Cs = phi.map((p) => add(A0, { x: lA0C * Math.cos(((p + alpha) * Math.PI) / 180), y: lA0C * Math.sin(((p + alpha) * Math.PI) / 180) }));
    const As = phi.map((p) => add(A0, { x: lA0A * Math.cos((p * Math.PI) / 180), y: lA0A * Math.sin((p * Math.PI) / 180) }));
    [C1, C2] = Cs;
    sk.push({ t: "point", p: A0, label: L("A", "0"), role: "given" });
    Ks.forEach((K, j) => sk.push({ t: "point", p: K, label: L("K", `${j + 1}`), role: "given" }));
    steps.push({
      chip: "Rechnung",
      title: "Kurbelwinkel φ₁₀ in beiden Totlagen (Kosinussatz)",
      text: [
        `Im Dreieck A₀AK sind alle drei Seiten bekannt: l_A0A, l_AK und m = A₀K.`,
        `α₁ ist der Richtungswinkel von A₀K, α₂ der Winkel bei A₀ im Dreieck A₀AK. Es gilt φ₁₀ = α₁ ${zweig > 0 ? "+" : "−"} α₂.`,
      ],
      rechnung: [
        `m₁;₂ = √(x_K² + y_K²) = ${fmt(m[0], 2)} mm; ${fmt(m[1], 2)} mm`,
        `α₁;₁,₂ = tan⁻¹(y_K / x_K) = ${fmt(a1[0], 2)}°; ${fmt(a1[1], 2)}°`,
        `α₂;₁,₂ = cos⁻¹((−l_AK² + l_A0A² + m²) / (2 · l_A0A · m)) = ${fmt(a2[0], 2)}°; ${fmt(a2[1], 2)}°`,
        `φ₁₀;₁,₂ = α₁ ${zweig > 0 ? "+" : "−"} α₂ = ${fmt(phi[0], 2)}°; ${fmt(phi[1], 2)}°`,
      ],
      shapes: [...sk, ...As.flatMap((A, j): Shape[] => [{ t: "seg", a: A0, b: A, role: "link" }, { t: "seg", a: A, b: Ks[j], role: "link" }, { t: "point", p: A, label: L("A", `${j + 1}`), role: "result" }])],
      tools: [],
      focus: [A0, D0, ...Ks],
    });
    steps.push({
      chip: "Rechnung",
      title: "Gelenk C in beiden Totlagen",
      text: [`C sitzt auf dem Glied A₀A unter dem Winkel α zu A₀A, Abstand l_A0C von A₀.`],
      rechnung: [
        `x_C;₁,₂ = l_A0C · cos(φ₁₀ + α) = ${fmt(Cs[0].x - A0.x, 3)} mm; ${fmt(Cs[1].x - A0.x, 3)} mm`,
        `y_C;₁,₂ = l_A0C · sin(φ₁₀ + α) = ${fmt(Cs[0].y - A0.y, 3)} mm; ${fmt(Cs[1].y - A0.y, 3)} mm`,
      ],
      shapes: Cs.flatMap((C, j): Shape[] => [{ t: "seg", a: A0, b: C, role: "link" }, { t: "point", p: C, label: L("C", `${j + 1}`), role: "result" }]),
      tools: [],
      focus: [A0, D0, ...Cs],
    });
  } else {
    C1 = punkt(w, "C1"); C2 = punkt(w, "C2");
    if (!C1 || !C2) return fail("Die beiden Totlagen C₁ und C₂ fehlen.");
    sk.push({ t: "point", p: C1, label: L("C", "1"), role: "given" }, { t: "point", p: C2, label: L("C", "2"), role: "given" });
    steps.push({ chip: "Gegeben", title: "Gegebene Punkte", text: [`Kurbeldrehpunkt D₀ und die beiden Totlagen C₁, C₂ des Schwingenpunktes.`], shapes: sk, tools: [], focus: [D0, C1, C2] });
  }

  const R = ausZweiTotlagen(D0, C1!, C2!);
  const gestreckt = R.n1 >= R.n2 ? C1! : C2!, ueber = R.n1 >= R.n2 ? C2! : C1!;
  const Dg = add(D0, { x: (gestreckt.x - D0.x) * (R.kurbel / Math.max(R.n1, R.n2)), y: (gestreckt.y - D0.y) * (R.kurbel / Math.max(R.n1, R.n2)) });
  const Du = add(D0, { x: -(ueber.x - D0.x) * (R.kurbel / Math.min(R.n1, R.n2)), y: -(ueber.y - D0.y) * (R.kurbel / Math.min(R.n1, R.n2)) });
  steps.push({
    chip: "Rechnung",
    title: "Kurbel- und Koppellänge aus den Totlagen",
    text: [
      `In der gestreckten Totlage gilt D₀C = l_DC + l_D0D, in der überdeckten D₀C = l_DC − l_D0D.`,
      `Addieren bzw. subtrahieren liefert beide Längen.`,
    ],
    rechnung: [
      `n₁;₂ = √((x_C − x_D0)² + (y_C − y_D0)²) = ${fmt(R.n1, 2)} mm; ${fmt(R.n2, 2)} mm`,
      `l_DC = (n₁ + n₂) / 2 = (${fmt(R.n1, 2)} + ${fmt(R.n2, 2)}) mm / 2 = ${fmt(R.koppel, 2)} mm`,
      `l_D0D = |n₁ − n₂| / 2 = |${fmt(R.n1, 2)} − ${fmt(R.n2, 2)}| mm / 2 = ${fmt(R.kurbel, 2)} mm`,
    ],
    shapes: [
      ...sk,
      kreis(D0, R.kurbel),
      { t: "seg", a: D0, b: gestreckt, role: "link" },
      { t: "seg", a: Du, b: ueber, role: "link", dashed: true },
      { t: "point", p: Dg, label: L("D", "a"), role: "result" },
      { t: "point", p: Du, label: L("D", "i"), role: "result" },
    ],
    tools: [],
    focus: [D0, C1!, C2!],
  });
  return {
    steps,
    results: [{ label: L("D", "a"), p: Dg, text: "Kurbel in der gestreckten Totlage" }, { label: L("D", "i"), p: Du, text: "Kurbel in der überdeckten Totlage" }],
    lengths: [{ name: "l_DC", mm: R.koppel }, { name: "l_D0D", mm: R.kurbel }],
    werte: [
      { name: "n₁", wert: `${fmt(R.n1, 2)} mm` },
      { name: "n₂", wert: `${fmt(R.n2, 2)} mm` },
      { name: "l_DC (Koppel)", wert: `${fmt(R.koppel, 2)} mm` },
      { name: "l_D0D (Kurbel)", wert: `${fmt(R.kurbel, 2)} mm` },
    ],
  };
}

export const rechnerischTyp: Aufgabentyp = {
  id: "rechnerisch",
  titel: "Rechnerische Totlagensynthese aus zwei Totlagen",
  text: "Kurbel und Koppel aus den beiden Totlagen eines Schwingenpunktes: l_Koppel = (n₁ + n₂)/2, l_Kurbel = (n₁ − n₂)/2 – Probeklausur F16, Aufgabe 2a.",
  felder: (w) => {
    const f: Feld[] = [
      { key: "variante", kind: "wahl", label: "Gegeben sind …", optionen: [{ wert: "klausur", text: "Koppelpunkt K in beiden Totlagen (wie Klausur F16)" }, { wert: "direkt", text: "die Totlagen C₁, C₂ des Schwingenpunktes direkt" }], standard: "klausur" },
      { key: "D0", kind: "punkt", label: "Kurbeldrehpunkt D₀", hint: "Koordinaten in mm eintippen" },
    ];
    if (wahl(w, "variante", "klausur") === "klausur")
      f.push(
        { key: "A0", kind: "punkt", label: "Drehpunkt A₀ der Schwinge" },
        { key: "lA0A", kind: "zahl", label: "l_A0A", einheit: "mm" },
        { key: "lAK", kind: "zahl", label: "l_AK", einheit: "mm" },
        { key: "lA0C", kind: "zahl", label: "l_A0C", einheit: "mm" },
        { key: "alpha", kind: "zahl", label: "Winkel α zwischen A₀A und A₀C", einheit: "°", hint: "gegen den Uhrzeigersinn von A₀A aus" },
        { key: "K1", kind: "punkt", label: "K in Totlage 1" },
        { key: "K2", kind: "punkt", label: "K in Totlage 2" },
        { key: "zweig", kind: "wahl", label: "φ₁₀ = α₁ ± α₂", optionen: [{ wert: "plus", text: "α₁ + α₂ (A links von A₀K, wie Musterlösung)" }, { wert: "minus", text: "α₁ − α₂" }], standard: "plus" },
      );
    else f.push({ key: "C1", kind: "punkt", label: "Schwingenpunkt in Totlage 1" }, { key: "C2", kind: "punkt", label: "Schwingenpunkt in Totlage 2" });
    return f;
  },
  loese: loeseRechnerisch,
  beispiele: [
    {
      id: "f16-2a",
      titel: "Probeklausur F16, Aufgabe 2a",
      text: "KL_EMAT_F16 / Klausurhinweise Folien 8–10: l_A0A = 18 mm, l_AK = 40 mm, l_A0C = 27 mm, α = 20°, A₀ = (0|0), D₀ = (−45|9), K₁ = (30|49), K₂ = (21|50). Musterlösung: φ₁₀ = 70,27°; 98,69°, l_DC = 41,79 mm, l_D0D = 6,55 mm. (Auf Folie 10 stehen bei n₁;₂ versehentlich die Werte von m₁;₂ – richtig sind ≈ 48,35 und 35,24 mm.)",
      werte: { variante: "klausur", D0: v(-45, 9), A0: v(0, 0), lA0A: 18, lAK: 40, lA0C: 27, alpha: 20, K1: v(30, 49), K2: v(21, 50), zweig: "plus" },
    },
    {
      id: "uk8-2a",
      titel: "Übungsklausur 8, Aufgabe 2 a",
      text: "Gleiche Zahlen wie F16 2a: l_A0A = 18 mm, l_AK = 40 mm, l_A0C = 27 mm, α = 20°, D₀ = (−45|9), K₁ = (30|49), K₂ = (21|50). Musterlösung: m₁;₂ = 57,45; 54,23 mm, α₁ = 58,52°; 67,22°, α₂ = 11,75°; 31,48°, φ₁₀ = 70,27°; 98,69°, x_C = −0,13; −12,96 mm, y_C = 27,00; 23,68 mm, n₁;₂ = 48,45; 35,24 mm. Achtung: die ML schreibt l_D0D = (n₁+n₂)/2 = 41,79 mm und l_DC = (n₁−n₂)/2 = 6,55 mm – die Bezeichnungen sind vertauscht: die Kurbel D₀D ist das kurze Glied (6,55 mm), die Koppel DC 41,79 mm (so auch F16).",
      werte: { variante: "klausur", D0: v(-45, 9), A0: v(0, 0), lA0A: 18, lAK: 40, lA0C: 27, alpha: 20, K1: v(30, 49), K2: v(21, 50), zweig: "plus" },
    },
  ],
};

