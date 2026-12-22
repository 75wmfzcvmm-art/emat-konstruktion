/**
 * Rechnerische Lagenanalyse eines Zweischlags nach dem IGMR-Hilfsblatt 3 (U2 Folie 22–38, A 2.2,
 * Übungsklausuren 1, 2, 5, 7, 8):
 *
 *   DDD (drei Drehgelenke), Vektorzug P₁ → P₂ → P₃:
 *     A = a·cos α + b·cos β,  B = a·sin α + b·sin β      (A = x_P3 − x_P1, B = y_P3 − y_P1)
 *     C_α = (A² + B² + a² − b²)/(2a),  tan(α/2) = t_α = (B ± √(A² + B² − C_α²))/(A + C_α)
 *     C_β = (A² + B² + b² − a²)/(2b),  tan(β/2) = t_β = (B ± √(A² + B² − C_β²))/(A + C_β)
 *   Wie in allen Musterlösungen: a = |P₁P₂| (positiv), b = −|P₃P₂|, damit β der Winkel des Glieds
 *   P₃P₂ am (meist gestellfesten) Punkt P₃ ist.
 *
 *   DSD (ein Schubgelenk):
 *     A = a·cos α + b·sin α,  B = a·sin α − b·cos α
 *     tan(α/2) = t = (B ± √(B² + A² − a²))/(A + a),  b = √(A² + B² − a²)
 *
 * Beide Lösungen sind die zwei Schnittpunkte zweier Kreise; die richtige Einbaulage wählt man an der
 * Skizze (U2 Folie 24). Hier: Liegt das gesuchte Gelenk links oder rechts der Verbindung P₁ → P₃?
 */
import type { Aufgabentyp, Werte, Solution, Step, Shape, Tool, Vec, Label, Feld } from "../types";
import { zahl, wahl } from "../types";
import { v, add, sub, scale, dist, cross, angleOf, rad, deg, fmt } from "../../geometry/vec";
import { pretty } from "../../geometry/recipe";
import { skizzenFaktor, massstabText } from "./grashof";

// ---------- Rechnung ----------

const n360 = (x: number) => ((x % 360) + 360) % 360;
const e = (wDeg: number): Vec => v(Math.cos(rad(wDeg)), Math.sin(rad(wDeg)));

export type Wurzel = {
  /** +1 oder −1 vor der Wurzel */
  s: 1 | -1;
  zaehler: number;
  nenner: number;
  /** t = zaehler/nenner, undefined wenn der Nenner 0 ist (Winkel 180°) */
  t?: number;
  /** 2·tan⁻¹(t) im Bereich (−180°, 180°] */
  roh: number;
  /** Winkel auf 0…360° */
  winkel: number;
};

function wurzeln(B: number, wurzel: number, nenner: number): [Wurzel, Wurzel] {
  const mk = (s: 1 | -1): Wurzel => {
    const z = B + s * wurzel;
    const ok = Math.abs(nenner) > 1e-9 * Math.max(1, Math.abs(z));
    const t = ok ? z / nenner : undefined;
    const roh = t !== undefined ? 2 * deg(Math.atan(t)) : 180;
    return { s, zaehler: z, nenner, t, roh, winkel: n360(roh) };
  };
  return [mk(1), mk(-1)];
}

export type DddLoesung = Wurzel & { P2: Vec; alpha: number; beta: number; seite: number };
export type DddErgebnis = {
  A: number; B: number; a: number; b: number; C: number; D: number;
  gesucht: "alpha" | "beta";
  loesungen: [DddLoesung, DddLoesung];
};

/** Zweischlag DDD. P1, P3 bekannt, a = |P1P2|, l = |P3P2| (b = −l). null, wenn sich die Kreise nicht schneiden. */
export function zweischlagDDD(P1: Vec, P3: Vec, a: number, l: number, gesucht: "alpha" | "beta"): DddErgebnis | null {
  const A = P3.x - P1.x, B = P3.y - P1.y, b = -l;
  const q = A * A + B * B;
  const C = gesucht === "alpha" ? (q + a * a - b * b) / (2 * a) : (q + b * b - a * a) / (2 * b);
  const D = q - C * C;
  if (D < -1e-9 * Math.max(1, q)) return null;
  const ws = wurzeln(B, Math.sqrt(Math.max(0, D)), A + C);
  const d13 = sub(P3, P1);
  const los = ws.map((wz) => {
    let P2: Vec, alpha: number, beta: number;
    if (gesucht === "alpha") {
      alpha = wz.winkel;
      P2 = add(P1, scale(e(alpha), a));
      beta = n360(angleOf(P3, P2));
    } else {
      beta = wz.winkel;
      P2 = add(P3, scale(e(beta), l));
      alpha = n360(angleOf(P1, P2));
    }
    return { ...wz, P2, alpha, beta, seite: Math.sign(cross(d13, sub(P2, P1))) };
  }) as [DddLoesung, DddLoesung];
  return { A, B, a, b, C, D, gesucht, loesungen: los };
}

export type DsdLoesung = Wurzel & { b: number; J: Vec; seite: number };
export type DsdErgebnis = { A: number; B: number; a: number; D: number; loesungen: [DsdLoesung, DsdLoesung] };

/**
 * Zweischlag DSD (Hilfsblatt 3 unten). P1 → P3 = a·(cos α, sin α) + b·(sin α, −cos α).
 * J = P1 + b·(sin α, −cos α) = P3 − a·(cos α, sin α): Fußpunkt auf der Schubgeraden durch P1, |P3J| = |a|.
 */
export function zweischlagDSD(P1: Vec, P3: Vec, a: number): DsdErgebnis | null {
  const A = P3.x - P1.x, B = P3.y - P1.y;
  const D = A * A + B * B - a * a;
  if (D < -1e-9 * Math.max(1, A * A + B * B)) return null;
  const ws = wurzeln(B, Math.sqrt(Math.max(0, D)), A + a);
  const d13 = sub(P3, P1);
  const los = ws.map((wz) => {
    const al = wz.winkel;
    const b = A * Math.sin(rad(al)) - B * Math.cos(rad(al));
    const J = sub(P3, scale(e(al), a));
    return { ...wz, b, J, seite: Math.sign(cross(d13, sub(J, P1))) };
  }) as [DsdLoesung, DsdLoesung];
  return { A, B, a, D, loesungen: los };
}

// ---------- Darstellung ----------

const f2 = (x: number) => fmt(x, 2);
const gr = (x: number) => `${fmt(x, 2)}°`;
const mmT = (x: number) => `${fmt(x, 2)} mm`;
/** Zahl in Klammern, wenn negativ – wie in den Musterlösungen „(−26,5)²“. */
const kl = (x: number) => (x < 0 ? `(${f2(x)})` : f2(x));
const tText = (w: Wurzel) => (w.t === undefined ? "∞ (Nenner 0)" : fmt(w.t, 4));

function lab(s: string): Label {
  const m = /^([A-Za-z]+)(\d*)$/.exec(s);
  return m && m[2] ? { letter: m[1], sub: m[2] } : { letter: s };
}

export const NAMEN = [
  { wert: "B|A|A0|B0", text: "B → A → A₀ (ÜK 1, ÜK 7: Gelenk A am Gestellpunkt A₀)" },
  { wert: "A|B|B0|A0", text: "A → B → B₀ (A 2.2, ÜK 5: Gelenk B am Gestellpunkt B₀)" },
  { wert: "C|D|D0|B0", text: "C → D → D₀ (ÜK 2, Dachfenster)" },
  { wert: "A0|A|K|O", text: "A₀ → A → K (ÜK 8: Kurbel A₀A aus Koppelpunkt K)" },
  { wert: "G|J|H0|O", text: "G → J → H₀ (ÜK 2, Gasdruckfeder, Schub)" },
  { wert: "P1|P2|P3|Q0", text: "P₁ → P₂ → P₃ (allgemein)" },
];

type Bez = { P1: Label; P2: Label; P3: Label; Q: Label; K: Label };
function bez(w: Werte): Bez {
  const [p1, p2, p3, q] = wahl(w, "namen", "B|A|A0|B0").split("|");
  return { P1: lab(p1), P2: lab(p2), P3: lab(p3), Q: lab(q ?? "Q0"), K: lab(wahl(w, "kname", "K")) };
}

const pt = (p: Vec, label: Label | undefined, role: Shape["role"]): Shape => ({ t: "point", p, label, role });

function richtungsText(dx: number, dy: number): string {
  const q = dx >= 0 ? (dy >= 0 ? "1. Quadrant (rechts oben)" : "4. Quadrant (rechts unten)") : dy >= 0 ? "2. Quadrant (links oben)" : "3. Quadrant (links unten)";
  return q;
}

// ---------- Lösung ----------

export function loeseLagenanalyse(w: Werte): Solution {
  const leer: Solution = { steps: [], results: [], lengths: [] };
  const ansatz = wahl(w, "ansatz", "ddd") === "dsd" ? "dsd" : "ddd";
  const N = bez(w);
  const n1 = pretty(N.P1), n2 = pretty(N.P2), n3 = pretty(N.P3), nq = pretty(N.Q);
  const steps: Step[] = [];

  // Startpunkt P1
  const kurbel = wahl(w, "p1art", "punkt") === "kurbel";
  let P1: Vec, Q: Vec | undefined;
  const rech1: string[] = [];
  if (kurbel) {
    Q = v(zahl(w, "xq"), zahl(w, "yq"));
    const r = zahl(w, "rq"), ph = zahl(w, "phiq");
    if (!(r > 0)) return { ...leer, error: `Die Länge ${nq}${n1} muss größer als 0 sein.` };
    P1 = add(Q, scale(e(ph), r));
    rech1.push(
      `x_${n1} = x_${nq} + ${nq}${n1}·cos φ = ${f2(Q.x)} + ${f2(r)}·cos(${gr(ph)}) = ${mmT(P1.x)}`,
      `y_${n1} = y_${nq} + ${nq}${n1}·sin φ = ${f2(Q.y)} + ${f2(r)}·sin(${gr(ph)}) = ${mmT(P1.y)}`,
    );
  } else {
    P1 = v(zahl(w, "x1"), zahl(w, "y1"));
  }
  const P3 = v(zahl(w, "x3"), zahl(w, "y3"));
  if (dist(P1, P3) < 1e-9) return { ...leer, error: `${n1} und ${n3} fallen zusammen – der Zweischlag ist unbestimmt.` };
  const links = wahl(w, "lage", "links") === "links";

  // Ergebnisse je Ansatz
  let P2: Vec, P2b: Vec, gew: 0 | 1;
  let refBasis: Vec | undefined, refWinkel = 0;
  const werte: { name: string; wert: string }[] = [];

  // Zeichenmaßstab
  const pkte = [P1, P3, ...(Q ? [Q] : [])];

  if (ansatz === "ddd") {
    const a = zahl(w, "a"), l = zahl(w, "l");
    if (!(a > 0) || !(l > 0)) return { ...leer, error: "Die Gliedlängen a und l müssen größer als 0 sein." };
    const gesucht = wahl(w, "gesucht", "beta") === "alpha" ? "alpha" : "beta";
    const r = zweischlagDDD(P1, P3, a, l, gesucht);
    const f = dist(P1, P3);
    if (!r) {
      return {
        ...leer,
        error: `Die Kreise um ${n1} (r = ${mmT(a)}) und um ${n3} (r = ${mmT(l)}) schneiden sich nicht: |${n1}${n3}| = ${mmT(f)} liegt nicht zwischen |a − l| = ${mmT(Math.abs(a - l))} und a + l = ${mmT(a + l)}. In dieser Stellung lässt sich der Zweischlag nicht montieren.`,
      };
    }
    const [L1, L2] = r.loesungen;
    gew = (links ? L1.seite >= L2.seite : L1.seite <= L2.seite) ? 0 : 1;
    const G = r.loesungen[gew], O = r.loesungen[1 - gew];
    P2 = G.P2; P2b = O.P2;
    pkte.push(P2, P2b);
    const gs = gesucht === "alpha" ? "α" : "β";
    const os = gesucht === "alpha" ? "β" : "α";

    steps.push({
      chip: "Lagenanalyse",
      title: `Zweischlag ${n1}–${n2}–${n3} erkennen`,
      text: [
        `Bekannt sind die Lagen von ${n1} und ${n3}, gesucht ist das Gelenk ${n2} dazwischen (Zweischlag mit drei Drehgelenken, DDD).`,
        `Gliedlängen: a = ${n1}${n2} = ${mmT(a)}, ${n3}${n2} = ${mmT(l)}.`,
        ...(kurbel ? [`${n1} liegt noch nicht fest: zuerst aus ${nq}, der Länge ${nq}${n1} und dem Winkel φ berechnen.`] : []),
        "Zeichne in der Klausur die Winkel α und β, die du einführst, in die Skizze ein.",
      ],
      rechnung: [...rech1, `${n1} = (${f2(P1.x)} | ${f2(P1.y)}) mm, ${n3} = (${f2(P3.x)} | ${f2(P3.y)}) mm`],
      shapes: [], tools: [], focus: [],
    });

    steps.push({
      chip: "Rechnung",
      title: "Vektorzug aufstellen und substituieren",
      text: [
        `Vektorzug von ${n1} über ${n2} nach ${n3}: α ist der Winkel von ${n1}${n2}, β der Winkel von ${n3}${n2} (am Punkt ${n3} gemessen, mathematisch positiv gegen die x-Achse).`,
        `Weil β am Punkt ${n3} anliegt, zeigt der Vektor ${n2}→${n3} entgegen: Deshalb ist b = −${n3}${n2} negativ (so in allen Musterlösungen).`,
        `Vergleich mit dem Hilfsblatt (Allgemeine Form, DDD): A = a·cos α + b·cos β, B = a·sin α + b·sin β.`,
      ],
      rechnung: [
        `x_${n3} = x_${n1} + ${n1}${n2}·cos α − ${n3}${n2}·cos β`,
        `y_${n3} = y_${n1} + ${n1}${n2}·sin α − ${n3}${n2}·sin β`,
        `A = x_${n3} − x_${n1} = ${f2(P3.x)} − ${kl(P1.x)} = ${mmT(r.A)}`,
        `B = y_${n3} − y_${n1} = ${f2(P3.y)} − ${kl(P1.y)} = ${mmT(r.B)}`,
        `a = ${n1}${n2} = ${mmT(a)},  b = −${n3}${n2} = ${mmT(r.b)}`,
        `gesucht: ${gs} (${gesucht === "alpha" ? `Winkel von ${n1}${n2} am Punkt ${n1}` : `Winkel von ${n3}${n2} am Punkt ${n3}`})`,
      ],
      shapes: [], tools: [], focus: [],
    });

    const Cn = gesucht === "alpha" ? "C_α" : "C_β";
    const Cformel = gesucht === "alpha"
      ? `${Cn} = (A² + B² + a² − b²)/(2·a) = (${kl(r.A)}² + ${kl(r.B)}² + ${f2(a)}² − ${kl(r.b)}²)/(2·${f2(a)}) = ${mmT(r.C)}`
      : `${Cn} = (A² + B² + b² − a²)/(2·b) = (${kl(r.A)}² + ${kl(r.B)}² + ${kl(r.b)}² − ${f2(a)}²)/(2·${kl(r.b)}) = ${mmT(r.C)}`;
    steps.push({
      chip: "Rechnung",
      title: `${Cn} berechnen`,
      text: [
        `Hilfsblatt 3: ${Cn} ausrechnen. Prüfe gleich den Ausdruck unter der Wurzel – ist er negativ, schneiden sich die Kreise nicht (Getriebe in dieser Stellung nicht montierbar).`,
      ],
      rechnung: [Cformel, `A² + B² − ${Cn}² = ${f2(r.D)} mm² ≥ 0 ✓`],
      shapes: [], tools: [], focus: [],
    });

    const tz = (wz: Wurzel, i: number) => [
      `(t_${gesucht === "alpha" ? "α" : "β"})${i} = (B ${wz.s > 0 ? "+" : "−"} √(A² + B² − ${Cn}²))/(A + ${Cn}) = (${f2(r.B)} ${wz.s > 0 ? "+" : "−"} ${f2(Math.sqrt(Math.max(0, r.D)))})/(${f2(r.A)} + ${kl(r.C)}) = ${tText(wz)}`,
      `${gs}${i} = 2·tan⁻¹(t${i}) = ${gr(wz.roh)}${Math.abs(wz.roh - wz.winkel) > 1e-6 ? ` → ${gr(wz.winkel)}` : ""}`,
    ];
    const sc = (wz: Wurzel, i: number) => wz.t === undefined ? [] : [
      `sin ${gs}${i} = 2t/(1 + t²) = ${fmt(2 * wz.t / (1 + wz.t * wz.t), 4)},  cos ${gs}${i} = (1 − t²)/(1 + t²) = ${fmt((1 - wz.t * wz.t) / (1 + wz.t * wz.t), 4)}`,
    ];
    steps.push({
      chip: "Rechnung",
      title: `Halbwinkel: zwei Lösungen für ${gs}`,
      text: [
        `tan(${gs}/2) = t = (B ± √(A² + B² − ${Cn}²))/(A + ${Cn}). Beide Vorzeichen ausrechnen – es gibt immer zwei Lösungen (zwei Schnittpunkte zweier Kreise).`,
        "Negative Winkel auf 0…360° bringen (+360°), wie in der Musterlösung.",
      ],
      rechnung: [...tz(L1, 1), ...sc(L1, 1), ...tz(L2, 2), ...sc(L2, 2)],
      shapes: [], tools: [], focus: [],
    });

    const koord = (L: DddLoesung, i: number) => gesucht === "alpha"
      ? [`${n2}${i === 1 ? "₁" : "₂"}: x = x_${n1} + a·cos α${i} = ${f2(P1.x)} + ${f2(a)}·cos(${gr(L.alpha)}) = ${mmT(L.P2.x)}`,
        `${n2}${i === 1 ? "₁" : "₂"}: y = y_${n1} + a·sin α${i} = ${f2(P1.y)} + ${f2(a)}·sin(${gr(L.alpha)}) = ${mmT(L.P2.y)}`,
        `β${i} = Winkel von ${n3}${n2}${i === 1 ? "₁" : "₂"} = ${gr(L.beta)}`]
      : [`${n2}${i === 1 ? "₁" : "₂"}: x = x_${n3} + ${n3}${n2}·cos β${i} = ${f2(P3.x)} + ${f2(l)}·cos(${gr(L.beta)}) = ${mmT(L.P2.x)}`,
        `${n2}${i === 1 ? "₁" : "₂"}: y = y_${n3} + ${n3}${n2}·sin β${i} = ${f2(P3.y)} + ${f2(l)}·sin(${gr(L.beta)}) = ${mmT(L.P2.y)}`,
        `α${i} = Winkel von ${n1}${n2}${i === 1 ? "₁" : "₂"} = ${gr(L.alpha)}`];
    steps.push({
      chip: "Rechnung",
      title: `Rücksubstituieren: beide Lagen von ${n2}`,
      text: [`Aus beiden Winkeln die Koordinaten von ${n2} ausrechnen. ${os} folgt dann aus der Lage von ${n2} (Richtung von ${gesucht === "alpha" ? `${n3} nach ${n2}` : `${n1} nach ${n2}`}).`],
      rechnung: [...koord(L1, 1), ...koord(L2, 2)],
      shapes: [], tools: [], focus: [],
    });

    const sw = (s: number) => (s > 0 ? "links" : s < 0 ? "rechts" : "genau auf");
    steps.push({
      chip: "Auswahl",
      title: `Richtige Einbaulage: ${gs} = ${gr(G.winkel)}`,
      text: [
        `Die zwei Lösungen sind Spiegelbilder an der Geraden ${n1}${n3}. Welche gilt, entscheidet die Skizze der Aufgabe (U2 Folie 24).`,
        `Stell dich in ${n1} und schau nach ${n3}: Im Aufgabenbild liegt ${n2} ${links ? "links" : "rechts"} dieser Verbindung.`,
        `Lösung ${gew + 1} (t mit „${G.s > 0 ? "+" : "−"}“) liegt ${sw(G.seite)}, Lösung ${2 - gew} liegt ${sw(O.seite)} → nimm ${gs} = ${gr(G.winkel)}.`,
        `Schreib die Begründung hin, z. B. „aus der Zeichnung folgt ${gs} = ${gr(G.winkel)}“.`,
        ...(G.seite === O.seite ? ["Achtung: Beide Lösungen fallen zusammen (gestreckte bzw. gedeckte Lage, Totlage) – es gibt nur eine Lage."] : []),
      ],
      rechnung: [`${gs} = ${gr(G.winkel)}  (andere Lösung: ${gr(O.winkel)})`, `${n2} = (${f2(P2.x)} | ${f2(P2.y)}) mm,  ${os} = ${gr(gesucht === "alpha" ? G.beta : G.alpha)}`],
      shapes: [], tools: [], focus: [],
    });

    // Alternative Kosinussatz
    let altR: string[];
    if (gesucht === "alpha") {
      const d1 = n360(angleOf(P1, P3));
      const d2 = deg(Math.acos(Math.max(-1, Math.min(1, (a * a + f * f - l * l) / (2 * a * f)))));
      const erg = links ? d1 + d2 : d1 - d2;
      altR = [
        `f = |${n1}${n3}| = √(A² + B²) = √(${kl(r.A)}² + ${kl(r.B)}²) = ${mmT(f)}`,
        `δ₁ = Richtungswinkel von ${n1} nach ${n3} = ${gr(d1)}  (${richtungsText(r.A, r.B)}; tan⁻¹(|B|/|A|) = ${gr(deg(Math.atan(Math.abs(r.B) / Math.max(1e-12, Math.abs(r.A)))))})`,
        `δ₂ = arccos((a² + f² − ${n3}${n2}²)/(2·a·f)) = arccos((${f2(a)}² + ${f2(f)}² − ${f2(l)}²)/(2·${f2(a)}·${f2(f)})) = ${gr(d2)}`,
        `α = δ₁ ${links ? "+" : "−"} δ₂ = ${gr(n360(erg))}`,
      ];
    } else {
      const d1 = n360(angleOf(P3, P1));
      const d2 = deg(Math.acos(Math.max(-1, Math.min(1, (l * l + f * f - a * a) / (2 * l * f)))));
      const erg = links ? d1 - d2 : d1 + d2;
      altR = [
        `f = |${n1}${n3}| = √(A² + B²) = √(${kl(r.A)}² + ${kl(r.B)}²) = ${mmT(f)}`,
        `δ₁ = Richtungswinkel von ${n3} nach ${n1} = ${gr(d1)}  (${richtungsText(-r.A, -r.B)}; tan⁻¹(|B|/|A|) = ${gr(deg(Math.atan(Math.abs(r.B) / Math.max(1e-12, Math.abs(r.A)))))})`,
        `δ₂ = arccos((${n3}${n2}² + f² − a²)/(2·${n3}${n2}·f)) = arccos((${f2(l)}² + ${f2(f)}² − ${f2(a)}²)/(2·${f2(l)}·${f2(f)})) = ${gr(d2)}`,
        `β = δ₁ ${links ? "−" : "+"} δ₂ = ${gr(n360(erg))}`,
      ];
    }
    steps.push({
      chip: "Alternative",
      title: "Alternativ: Kosinussatz",
      text: [
        `Hilfsgerade f von ${n1} nach ${n3} einführen. δ₁ = Richtung von f (Tangens, Quadrant beachten!), δ₂ = Winkel im Dreieck ${n1}${n2}${n3} (Kosinussatz).`,
        `Ob du δ₂ addierst oder abziehst, folgt wieder aus der Einbaulage (${n2} ${links ? "links" : "rechts"} von ${n1}→${n3}).`,
      ],
      rechnung: altR,
      shapes: [], tools: [], focus: [],
    });

    werte.push(
      { name: `${gs} (gewählt)`, wert: gr(G.winkel) },
      { name: `${gs} (andere Lösung)`, wert: gr(O.winkel) },
      { name: os, wert: gr(gesucht === "alpha" ? G.beta : G.alpha) },
      { name: `t₁ / t₂`, wert: `${tText(L1)} / ${tText(L2)}` },
      { name: Cn, wert: mmT(r.C) },
      { name: `x_${n2}`, wert: mmT(P2.x) },
      { name: `y_${n2}`, wert: mmT(P2.y) },
    );
    const kp = wahl(w, "kp", "nein");
    if (kp === "p1") { refBasis = P1; refWinkel = G.alpha; }
    if (kp === "p3") { refBasis = P3; refWinkel = G.beta; }

    return fertig(w, steps, werte, { ansatz, N, P1, P3, Q, P2, P2b, a, l, refBasis, refWinkel, pkte, links });
  }

  // ---------- DSD ----------
  const a = zahl(w, "a");
  const r = zweischlagDSD(P1, P3, a);
  const m = dist(P1, P3);
  if (!r) return { ...leer, error: `|${n1}${n3}| = ${mmT(m)} ist kleiner als |a| = ${mmT(Math.abs(a))}: Die Schubgerade durch ${n1} kann den Abstand |a| von ${n3} nicht haben.` };
  const [L1, L2] = r.loesungen;
  gew = (links ? L1.seite >= L2.seite : L1.seite <= L2.seite) ? 0 : 1;
  const G = r.loesungen[gew], O = r.loesungen[1 - gew];
  P2 = G.J; P2b = O.J;
  pkte.push(P2, P2b);

  steps.push({
    chip: "Lagenanalyse",
    title: `Zweischlag ${n1}–${n2}–${n3} mit Schubgelenk erkennen`,
    text: [
      `Bekannt sind ${n1} und ${n3}. Durch ${n1} läuft eine Schubgerade, ${n3} hat von ihr den senkrechten Abstand |a| = ${mmT(Math.abs(a))} (Zweischlag DSD). Gesucht: Winkel α und Schubweg b = s.`,
      ...(kurbel ? [`${n1} zuerst aus ${nq}, ${nq}${n1} und φ berechnen.`] : []),
    ],
    rechnung: [...rech1, `${n1} = (${f2(P1.x)} | ${f2(P1.y)}) mm, ${n3} = (${f2(P3.x)} | ${f2(P3.y)}) mm`],
    shapes: [], tools: [], focus: [],
  });
  steps.push({
    chip: "Rechnung",
    title: "Vektorzug aufstellen und substituieren",
    text: [
      "Hilfsblatt 3 (DSD): A = a·cos α + b·sin α, B = a·sin α − b·cos α. Die Schubrichtung ist α − 90°, a ist der Versatz senkrecht dazu (mit Vorzeichen wie im Vektorzug, z. B. a = −e), b = s der Schubweg.",
    ],
    rechnung: [
      `A = x_${n3} − x_${n1} = ${f2(P3.x)} − ${kl(P1.x)} = ${mmT(r.A)}`,
      `B = y_${n3} − y_${n1} = ${f2(P3.y)} − ${kl(P1.y)} = ${mmT(r.B)}`,
      `a = ${mmT(a)},  b = s (gesucht)`,
    ],
    shapes: [], tools: [], focus: [],
  });
  const wz = Math.sqrt(Math.max(0, r.D));
  const tz = (x: DsdLoesung, i: number) => [
    `t${i} = (B ${x.s > 0 ? "+" : "−"} √(B² + A² − a²))/(A + a) = (${f2(r.B)} ${x.s > 0 ? "+" : "−"} ${f2(wz)})/(${f2(r.A)} + ${kl(a)}) = ${tText(x)}`,
    `α${i} = 2·tan⁻¹(t${i}) = ${gr(x.roh)}${Math.abs(x.roh - x.winkel) > 1e-6 ? ` → ${gr(x.winkel)}` : ""},  b${i} = A·sin α${i} − B·cos α${i} = ${mmT(x.b)}`,
  ];
  steps.push({
    chip: "Rechnung",
    title: "Halbwinkel: zwei Lösungen für α",
    text: [
      "tan(α/2) = t = (B ± √(B² + A² − a²))/(A + a). Beide Vorzeichen ausrechnen.",
      `Betrag des Schubwegs: |b| = √(A² + B² − a²) = ${mmT(wz)} (Pythagoras). Bei der zweiten Lösung kommt b negativ heraus – das Gelenk liegt dann auf der anderen Seite.`,
    ],
    rechnung: [...tz(L1, 1), ...tz(L2, 2)],
    shapes: [], tools: [], focus: [],
  });
  const sw = (s: number) => (s > 0 ? "links" : s < 0 ? "rechts" : "genau auf");
  steps.push({
    chip: "Auswahl",
    title: `Richtige Einbaulage: α = ${gr(G.winkel)}`,
    text: [
      `Die zwei Lösungen sind die zwei Tangenten von ${n1} an den Kreis um ${n3} mit r = |a|.`,
      `Stell dich in ${n1} und schau nach ${n3}: Im Aufgabenbild liegt der Fußpunkt ${n2} auf der Schubgeraden ${links ? "links" : "rechts"} dieser Verbindung.`,
      `Lösung ${gew + 1} liegt ${sw(G.seite)}, Lösung ${2 - gew} ${sw(O.seite)} → α = ${gr(G.winkel)}, s = b = ${mmT(G.b)}.`,
    ],
    rechnung: [
      `${n2}: x = x_${n3} − a·cos α = ${f2(P3.x)} − ${kl(a)}·cos(${gr(G.winkel)}) = ${mmT(G.J.x)}`,
      `${n2}: y = y_${n3} − a·sin α = ${f2(P3.y)} − ${kl(a)}·sin(${gr(G.winkel)}) = ${mmT(G.J.y)}`,
      `Schubrichtung α − 90° = ${gr(n360(G.winkel - 90))}`,
    ],
    shapes: [], tools: [], focus: [],
  });
  const a1 = deg(Math.acos(Math.min(1, Math.abs(a) / m)));
  steps.push({
    chip: "Alternative",
    title: "Alternativ: Kosinus im rechtwinkligen Dreieck",
    text: [`Hilfsgerade m = |${n1}${n3}|. Im Dreieck ${n1}${n2}${n3} ist bei ${n2} ein rechter Winkel – der Kosinus reicht (U2 Folie 32).`],
    rechnung: [
      `m = √(A² + B²) = ${mmT(m)}`,
      `α₁ = arccos(|a|/m) = arccos(${f2(Math.abs(a))}/${f2(m)}) = ${gr(a1)}  (Winkel bei ${n3})`,
      `Richtung ${n3}→${n1} = ${gr(n360(angleOf(P3, P1)))},  Richtung ${n3}→${n2} = ${gr(n360(angleOf(P3, P1)))} ${links ? "−" : "+"} ${gr(a1)} = ${gr(n360(angleOf(P3, G.J)))}`,
      `α = Richtung ${n3}→${n2}${a > 0 ? " − 180° (weil a > 0)" : " (weil a < 0)"} = ${gr(G.winkel)}`,
    ],
    shapes: [], tools: [], focus: [],
  });
  werte.push(
    { name: "α (gewählt)", wert: gr(G.winkel) },
    { name: "α (andere Lösung)", wert: gr(O.winkel) },
    { name: "s = b", wert: mmT(G.b) },
    { name: "t₁ / t₂", wert: `${tText(L1)} / ${tText(L2)}` },
    { name: `x_${n2}`, wert: mmT(P2.x) },
    { name: `y_${n2}`, wert: mmT(P2.y) },
  );
  const kp = wahl(w, "kp", "nein");
  if (kp === "p1") { refBasis = P1; refWinkel = n360(G.winkel - 90); }
  if (kp === "p3") { refBasis = P3; refWinkel = n360(angleOf(P3, G.J)); }
  return fertig(w, steps, werte, { ansatz, N, P1, P3, Q, P2, P2b, a: Math.abs(G.b), l: Math.abs(a), refBasis, refWinkel, pkte, links, alpha: G.winkel });
}

type Geo = {
  ansatz: "ddd" | "dsd"; N: Bez; P1: Vec; P3: Vec; Q?: Vec; P2: Vec; P2b: Vec;
  /** DDD: a = |P1P2|, l = |P3P2|; DSD: a = |P1J| = |s|, l = |P3J| = |a| */
  a: number; l: number;
  refBasis?: Vec; refWinkel: number; pkte: Vec[]; links: boolean; alpha?: number;
};

/** Koppelpunkt, Skizze und Zirkel-Kontrolle (beide Ansätze). */
function fertig(w: Werte, steps: Step[], werte: { name: string; wert: string }[], g: Geo): Solution {
  const { N, P1, P3, Q, P2, P2b } = g;
  const n1 = pretty(N.P1), n2 = pretty(N.P2), n3 = pretty(N.P3), nq = pretty(N.Q), nk = pretty(N.K);

  // Koppelpunkt
  let K: Vec | undefined;
  let lk = 0, kap = 0;
  if (g.refBasis) {
    lk = zahl(w, "lk"); kap = zahl(w, "kappa");
    K = add(g.refBasis, scale(e(g.refWinkel + kap), lk));
    g.pkte.push(K);
  }

  // Maßstab
  let span = 0;
  for (const p of g.pkte) for (const q of g.pkte) span = Math.max(span, dist(p, q));
  const k = skizzenFaktor(Math.max(span, 1));
  const S = (p: Vec) => scale(p, k);
  const ms = massstabText(k);
  const s1 = S(P1), s2 = S(P2), s2b = S(P2b), s3 = S(P3);
  const sq = Q ? S(Q) : undefined;
  const basis: Shape[] = [
    pt(s1, N.P1, "given"), pt(s3, N.P3, "given"),
    ...(sq ? [pt(sq, N.Q, "given"), { t: "seg" as const, a: sq, b: s1, role: "link" as const }] : []),
  ];
  const achsen: Shape[] = [
    { t: "arrow", a: v(0, 0), b: v(12, 0), role: "help", label: { letter: "x" } },
    { t: "arrow", a: v(0, 0), b: v(0, 12), role: "help", label: { letter: "y" } },
  ];
  const fokus = g.pkte.map(S);

  // Skizze beider Lagen
  const lagen: Shape[] = g.ansatz === "ddd"
    ? [
      { t: "seg", a: s1, b: s2b, role: "help", dashed: true }, { t: "seg", a: s3, b: s2b, role: "help", dashed: true },
      pt(s2b, { ...N.P2, sup: "′" }, "help"),
      { t: "seg", a: s1, b: s2, role: "link" }, { t: "seg", a: s3, b: s2, role: "link" },
      pt(s2, N.P2, "result"),
    ]
    : [
      { t: "seg", a: s1, b: add(s2b, scale(sub(s2b, s1), 0.25)), role: "help", dashed: true }, { t: "seg", a: s3, b: s2b, role: "help", dashed: true },
      pt(s2b, { ...N.P2, sup: "′" }, "help"),
      { t: "seg", a: s1, b: add(s2, scale(sub(s2, s1), 0.25)), role: "link" }, { t: "seg", a: s3, b: s2, role: "link" },
      pt(s2, N.P2, "result"),
    ];
  const ins = steps.findIndex((s) => s.chip === "Auswahl");
  steps[ins] = {
    ...steps[ins],
    text: [...steps[ins].text, `Skizze im Maßstab ${ms}: gewählte Lage durchgezogen, die andere (${n2}′) gestrichelt.`],
    shapes: [...achsen, ...basis, { t: "seg", a: s1, b: s3, role: "help", dashed: true }, ...lagen],
    focus: fokus,
  };

  // Zirkel-Kontrolle
  const ra = k * g.a, rl = k * g.l;
  const tools: Tool[] = [];
  const kshapes: Shape[] = [...basis];
  let ktext: string[];
  if (g.ansatz === "ddd") {
    tools.push({ t: "zirkel", center: s1, r: ra, at: angleOf(s1, s2) }, { t: "zirkel", center: s3, r: rl, at: angleOf(s3, s2) });
    const b3 = n360(angleOf(P3, P2)), b3w = b3 > 180 ? b3 - 360 : b3;
    tools.push({ t: "geodreieck", origin: s3, dir: 0, mark: b3w });
    kshapes.push(
      { t: "arc", c: s1, r: ra, from: 0, to: 360, role: "help" }, { t: "arc", c: s3, r: rl, from: 0, to: 360, role: "help" },
      pt(s2b, { ...N.P2, sup: "′" }, "help"), pt(s2, N.P2, "result"),
      { t: "seg", a: s1, b: s2, role: "link" }, { t: "seg", a: s3, b: s2, role: "link" },
      { t: "angle", c: s3, from: 0, sweep: b3w, r: Math.min(12, rl * 0.6), text: `${fmt(b3, 1)}°`, role: "help" },
    );
    ktext = [
      `Trage ${n1} und ${n3} im Maßstab ${ms} ein (Papier: ${n1} = (${fmt(s1.x)} | ${fmt(s1.y)}) mm, ${n3} = (${fmt(s3.x)} | ${fmt(s3.y)}) mm).`,
      `Zirkel auf ${n1}${n2} = ${fmt(ra)} mm öffnen, in ${n1} einstechen, Kreis schlagen. Zirkel auf ${n3}${n2} = ${fmt(rl)} mm öffnen, in ${n3} einstechen, Kreis schlagen.`,
      `Die zwei Schnittpunkte sind die zwei Rechenlösungen. ${n2} ist der ${g.links ? "linke" : "rechte"} (von ${n1} aus nach ${n3} gesehen).`,
      `Geodreieck mit dem Nullpunkt auf ${n3}, Null-Linie waagerecht (x-Achse): Winkel von ${n3}${n2} ablesen ≈ ${fmt(b3, 1)}° – muss zur Rechnung passen.`,
    ];
  } else {
    const M = scale(add(s1, s3), 0.5), rT = dist(s1, s3) / 2;
    tools.push({ t: "zirkel", center: s3, r: rl, at: angleOf(s3, s2) }, { t: "zirkel", center: M, r: rT, at: angleOf(M, s2) }, { t: "lineal", a: s1, b: add(s2, scale(sub(s2, s1), 0.3)) });
    kshapes.push(
      { t: "arc", c: s3, r: rl, from: 0, to: 360, role: "help" }, { t: "arc", c: M, r: rT, from: 0, to: 360, role: "help" },
      pt(M, { letter: "M" }, "help"),
      pt(s2b, { ...N.P2, sup: "′" }, "help"), pt(s2, N.P2, "result"),
      { t: "seg", a: s1, b: add(s2, scale(sub(s2, s1), 0.25)), role: "link" }, { t: "seg", a: s3, b: s2, role: "link" },
    );
    ktext = [
      `Trage ${n1} und ${n3} im Maßstab ${ms} ein.`,
      `Zirkel auf |a| = ${fmt(rl)} mm öffnen, in ${n3} einstechen, Kreis schlagen.`,
      `Thaleskreis über ${n1}${n3}: Mitte M halbieren, Zirkel auf ${fmt(rT)} mm, in M einstechen. Die Schnittpunkte mit dem ersten Kreis sind die Fußpunkte – dort steht ${n3}${n2} senkrecht auf der Schubgeraden.`,
      `Lineal durch ${n1} und den ${g.links ? "linken" : "rechten"} Schnittpunkt ${n2}: das ist die Schubgerade. |${n1}${n2}| ≈ ${fmt(ra)} mm (= |s| im Maßstab).`,
    ];
  }
  steps.push({ chip: "Kontrolle", title: "Kontrolle mit dem Zirkel", text: ktext, shapes: kshapes, tools, focus: fokus });

  // Koppelpunkt
  if (K && g.refBasis) {
    const nb = g.refBasis === P1 ? n1 : n3;
    const sk = S(K), sb = S(g.refBasis);
    const refName = g.ansatz === "dsd" && g.refBasis === P1 ? "Schubrichtung (α − 90°)" : `Richtung ${nb}→${n2}`;
    const kw = n360(g.refWinkel + kap);
    steps.push({
      chip: "Koppelpunkt",
      title: `Koppelpunkt ${nk} berechnen`,
      text: [
        `${nk} sitzt fest auf dem Glied durch ${nb}: Abstand ${nb}${nk} = ${mmT(lk)}, Winkel κ = ${gr(kap)} gegen die ${refName} (positiv = gegen den Uhrzeigersinn).`,
        "Winkelsumme bilden und mit cos/sin die Koordinaten ausrechnen.",
      ],
      rechnung: [
        `Winkel von ${nb}${nk} = ${gr(g.refWinkel)} ${kap >= 0 ? "+" : "−"} ${gr(Math.abs(kap))} = ${gr(kw)}`,
        `x_${nk} = x_${nb} + ${nb}${nk}·cos(${gr(kw)}) = ${f2(g.refBasis.x)} + ${f2(lk)}·${Math.cos(rad(kw)) < 0 ? `(${fmt(Math.cos(rad(kw)), 4)})` : fmt(Math.cos(rad(kw)), 4)} = ${mmT(K.x)}`,
        `y_${nk} = y_${nb} + ${nb}${nk}·sin(${gr(kw)}) = ${f2(g.refBasis.y)} + ${f2(lk)}·${Math.sin(rad(kw)) < 0 ? `(${fmt(Math.sin(rad(kw)), 4)})` : fmt(Math.sin(rad(kw)), 4)} = ${mmT(K.y)}`,
      ],
      shapes: [
        ...basis, pt(s2, N.P2, "given"), { t: "seg", a: s1, b: s2, role: "link" }, { t: "seg", a: s3, b: s2, role: "link" },
        { t: "seg", a: sb, b: sk, role: "result" }, pt(sk, N.K, "result"),
        ...(Math.abs(kap) > 0.01 ? [{ t: "angle" as const, c: sb, from: g.refWinkel, sweep: kap, r: Math.min(10, k * lk * 0.4), text: "κ", role: "help" as const }] : []),
      ],
      tools: [{ t: "geodreieck", origin: sb, dir: g.refWinkel, mark: kap }, { t: "zirkel", center: sb, r: k * lk, at: angleOf(sb, sk) }],
      focus: fokus,
    });
    werte.push({ name: `x_${nk}`, wert: mmT(K.x) }, { name: `y_${nk}`, wert: mmT(K.y) });
  }
  werte.push({ name: "Skizzenmaßstab", wert: ms });

  return {
    steps,
    results: [
      { label: N.P2, p: s2, text: `(${f2(P2.x)} | ${f2(P2.y)}) mm` },
      ...(K ? [{ label: N.K, p: S(K), text: `(${f2(K.x)} | ${f2(K.y)}) mm` }] : []),
    ],
    lengths: [
      { name: `${n1}${n2} (Papier)`, mm: dist(s1, s2) },
      { name: `${n3}${n2} (Papier)`, mm: dist(s3, s2) },
      ...(sq ? [{ name: `${nq}${n1} (Papier)`, mm: dist(sq, s1) }] : []),
    ],
    werte,
  };
}

// ---------- Aufgabentyp ----------

function felder(w: Werte): Feld[] {
  const ansatz = wahl(w, "ansatz", "ddd");
  const N = bez(w);
  const n1 = pretty(N.P1), n2 = pretty(N.P2), n3 = pretty(N.P3), nq = pretty(N.Q);
  const f: Feld[] = [
    { key: "ansatz", kind: "wahl", label: "Zweischlag", standard: "ddd", optionen: [
      { wert: "ddd", text: "3 Drehgelenke (DDD)" },
      { wert: "dsd", text: "mit Schubgelenk (DSD)" },
    ] },
    { key: "namen", kind: "wahl", label: "Bezeichnung P₁ → P₂ → P₃", standard: "B|A|A0|B0", optionen: NAMEN, hint: "P₁ und P₃ sind bekannt, P₂ ist gesucht" },
    { key: "p1art", kind: "wahl", label: `Lage von ${n1}`, standard: "punkt", optionen: [
      { wert: "punkt", text: "Koordinaten gegeben" },
      { wert: "kurbel", text: `aus ${nq}, Länge und Winkel φ` },
    ] },
  ];
  if (wahl(w, "p1art", "punkt") === "kurbel") {
    f.push(
      { key: "xq", kind: "zahl", label: `x_${nq}`, einheit: "mm" },
      { key: "yq", kind: "zahl", label: `y_${nq}`, einheit: "mm" },
      { key: "rq", kind: "zahl", label: `Länge ${nq}${n1}`, einheit: "mm" },
      { key: "phiq", kind: "zahl", label: `Winkel φ von ${nq}${n1}`, einheit: "°", hint: "gegen die x-Achse, gegen den Uhrzeigersinn positiv (von der y-Achse gemessen: 90° − φ)" },
    );
  } else {
    f.push({ key: "x1", kind: "zahl", label: `x_${n1}`, einheit: "mm" }, { key: "y1", kind: "zahl", label: `y_${n1}`, einheit: "mm" });
  }
  f.push({ key: "x3", kind: "zahl", label: `x_${n3}`, einheit: "mm" }, { key: "y3", kind: "zahl", label: `y_${n3}`, einheit: "mm" });
  if (ansatz === "dsd") {
    f.push({ key: "a", kind: "zahl", label: "a (Versatz, mit Vorzeichen)", einheit: "mm", hint: "wie im Vektorzug, z. B. a = −e" });
  } else {
    f.push(
      { key: "a", kind: "zahl", label: `a = ${n1}${n2}`, einheit: "mm" },
      { key: "l", kind: "zahl", label: `${n3}${n2} (wird b = −${n3}${n2})`, einheit: "mm" },
      { key: "gesucht", kind: "wahl", label: "Gleichung lösen nach", standard: "beta", optionen: [
        { wert: "beta", text: `β (Winkel von ${n3}${n2} am Punkt ${n3})` },
        { wert: "alpha", text: `α (Winkel von ${n1}${n2} am Punkt ${n1})` },
      ] },
    );
  }
  f.push({ key: "lage", kind: "wahl", label: `Einbaulage: ${n2} liegt (von ${n1} nach ${n3} gesehen)`, standard: "links", optionen: [
    { wert: "links", text: "links" },
    { wert: "rechts", text: "rechts" },
  ], hint: "aus dem Aufgabenbild ablesen" });
  f.push({ key: "kp", kind: "wahl", label: "Koppelpunkt", standard: "nein", optionen: [
    { wert: "nein", text: "keiner" },
    { wert: "p1", text: ansatz === "dsd" ? `an ${n1}, gegen die Schubrichtung` : `an ${n1}, gegen ${n1}${n2}` },
    { wert: "p3", text: `an ${n3}, gegen ${n3}${n2}` },
  ] });
  if (wahl(w, "kp", "nein") !== "nein") {
    f.push(
      { key: "kname", kind: "wahl", label: "Name des Koppelpunkts", standard: "K", optionen: [
        { wert: "K", text: "K" }, { wert: "C", text: "C" }, { wert: "G", text: "G" },
      ] },
      { key: "lk", kind: "zahl", label: "Abstand zum Koppelpunkt", einheit: "mm" },
      { key: "kappa", kind: "zahl", label: "Winkel κ", einheit: "°", standard: 0, hint: "gegen den Uhrzeigersinn positiv, im Uhrzeigersinn negativ" },
    );
  }
  return f;
}

export const lagenanalyseTyp: Aufgabentyp = {
  id: "lagenanalyse",
  titel: "Rechnerische Lagenanalyse (Zweischlag)",
  text: "Gelenklage eines Zweischlags mit dem Hilfsblatt (Halbwinkel-Tangens, beide Lösungen, Auswahl) und Kosinussatz – A 2.2 (Übung 2), Übungsklausuren 1, 2, 5, 7, 8.",
  felder,
  loese: loeseLagenanalyse,
  beispiele: [
    {
      id: "uk1-3a",
      titel: "Übungsklausur 1, Aufgabe 3 a",
      text: "B₀ im Ursprung, B auf der Schwinge B₀B = 67,5 mm bei 180° (ψ_A* = 10° nach ψ_a = 190°), A₀ = (−15 | 72,5), l₂ = AB = 72 mm, l₁ = A₀A = 26,5 mm. Musterlösung: C_β = −66,6 mm, t₁ = −9,38, t₂ = −0,9, β₁ = 192,2°, β₂ = 276,03° → φ_A* = 276,03° (Kosinussatz: 270° − 35,9° + 41,9° = 276°). Hinweis: In der Musterlösung steht „A = −15 − 67,5 = 52,5“ – richtig ist −15 − (−67,5) = 52,5.",
      werte: { ansatz: "ddd", namen: "B|A|A0|B0", p1art: "kurbel", xq: 0, yq: 0, rq: 67.5, phiq: 180, x3: -15, y3: 72.5, a: 72, l: 26.5, gesucht: "beta", lage: "rechts", kp: "nein" },
    },
    {
      id: "uk2-3a",
      titel: "Übungsklausur 2, Aufgabe 3 a (Teil 1: Gelenk D, Punkt G)",
      text: "Dachfenster: C auf B₀C = 306 mm bei 170°, D₀ = (−166 | 110), CD = l₄ = 535 mm, D₀D = l₅′ = 565 mm, G auf der Verlängerung D₀G = 886 mm. Musterlösung (mit gerundetem C = (−301 | 53)): C_β = −48,2 mm, t₁ = 2,25, t₂ = −0,94, δ₂ = β = 132,1°, G = (−760 | 767,4). Mit ungerundetem C kommt β = 132,0° heraus (Abweichung 0,1° nur durch Rundung). Im Kosinussatz-Weg steht in der Musterlösung l₅″, eingesetzt ist aber 565 mm = l₅′.",
      werte: { ansatz: "ddd", namen: "C|D|D0|B0", p1art: "kurbel", xq: 0, yq: 0, rq: 306, phiq: 170, x3: -166, y3: 110, a: 535, l: 565, gesucht: "beta", lage: "links", kp: "p3", kname: "G", lk: 886, kappa: 0 },
    },
    {
      id: "uk2-3a-dsd",
      titel: "Übungsklausur 2, Aufgabe 3 a (Teil 2: Gasdruckfeder, Schub)",
      text: "G = (−760 | 767,4) aus Teil 1, H₀ = (170 | 105), a = −e = −100 mm, b = s. Musterlösung: t₁ = 0,57, t₂ = −2,17, δ₃ = 59,4° (oder 229,5°), Öffnungswinkel ϑ = 90° − δ₃ = 30,6°; Kosinussatz-Weg: 30,4°. Genau gerechnet ist δ₃ = 59,6° und ϑ = 30,4° – die 59,4° der Musterlösung kommen vom auf 0,57 gerundeten t.",
      werte: { ansatz: "dsd", namen: "G|J|H0|O", p1art: "punkt", x1: -760, y1: 767.4, x3: 170, y3: 105, a: -100, lage: "links", kp: "nein" },
    },
    {
      id: "uk5-3a",
      titel: "Übungsklausur 5, Aufgabe 3 a",
      text: "Abzugsvorrichtung: A₀ = (20 | 0), B₀ = (0 | 25), l₁ = A₀A = 53 mm bei φ = 29° gegen die y-Achse (also 90° − 29° = 61° gegen die x-Achse; das Bild ist um 180° gedreht, x nach links, y nach unten – rechnen geht genauso), l_AB = 11 mm, B₀B = l₂ = 53 mm, K mit l_AK = 86 mm und κ = ∢KAB = 120°. Musterlösung: A = (45,7 | 46,35), B = (51,61 | 37,08), K = (85,4 | 122,64).",
      werte: { ansatz: "ddd", namen: "A|B|B0|A0", p1art: "kurbel", xq: 20, yq: 0, rq: 53, phiq: 61, x3: 0, y3: 25, a: 11, l: 53, gesucht: "beta", lage: "links", kp: "p1", kname: "K", lk: 86, kappa: 120 },
    },
    {
      id: "uk7-2a",
      titel: "Übungsklausur 7, Aufgabe 2 a (Greifer)",
      text: "B = (0 | 38,22) (x_B = 0, y_B = s), A₀ = (−11,66 | 70,96), l_AB = 33,7 mm, l_A₀A = 21,5 mm, C mit l_BC = 80 mm, κ = 24° im Uhrzeigersinn gegen BA. Musterlösung (Kosinussatz): m = 34,754 mm, β₁ = 109,603°, β₂ = 36,569°, C = (−42,597 | 105,936). Teil b (η = 64,389°) ist ein eigener Kosinussatz und hier nicht enthalten.",
      werte: { ansatz: "ddd", namen: "B|A|A0|B0", p1art: "punkt", x1: 0, y1: 38.22, x3: -11.66, y3: 70.96, a: 33.7, l: 21.5, gesucht: "beta", lage: "links", kp: "p1", kname: "C", lk: 80, kappa: -24 },
    },
    {
      id: "uk8-2a-t1",
      titel: "Übungsklausur 8, Aufgabe 2 a (Totlage 1: φ₁₀)",
      text: "A₀ = (0 | 0), K in Totlage 1 = (30 | 49), l_A₀A = 18 mm, l_AK = 40 mm, C auf der Kurbel: l_A₀C = 27 mm, 20° gegen A₀A. Musterlösung: C_α = 56,25 mm, t = 0,7038 / 0,4324, φ₁₀ = 70,28° (andere Lösung 46,77°), C = (−0,13 | 27,00). Die Totlagensynthese danach (n₁ = |CD₀|, l_D₀D = (n₁ + n₂)/2, l_DC = (n₁ − n₂)/2) gehört ins Kapitel Totlagen. Achtung: Die Musterlösung nennt n₁ = 48,45 mm, aus ihrem eigenen C folgt 48,35 mm (ihr l_D₀D = 41,79 mm passt zu 48,35).",
      werte: { ansatz: "ddd", namen: "A0|A|K|O", p1art: "punkt", x1: 0, y1: 0, x3: 30, y3: 49, a: 18, l: 40, gesucht: "alpha", lage: "links", kp: "p1", kname: "C", lk: 27, kappa: 20 },
    },
    {
      id: "uk8-2a-t2",
      titel: "Übungsklausur 8, Aufgabe 2 a (Totlage 2: φ₁₀)",
      text: "Wie Totlage 1, aber K = (21 | 50). Musterlösung: C_α = 46,25 mm, t = 1,1646 / 0,3224, φ₁₀ = 98,70° (andere Lösung 35,74°), C = (−12,96 | 23,68).",
      werte: { ansatz: "ddd", namen: "A0|A|K|O", p1art: "punkt", x1: 0, y1: 0, x3: 21, y3: 50, a: 18, l: 40, gesucht: "alpha", lage: "links", kp: "p1", kname: "C", lk: 27, kappa: 20 },
    },
    {
      id: "a22a",
      titel: "A 2.2 a: Kurbelschwinge, Gelenk B und Koppelpunkt K",
      text: "U2 Folie 33–38: A₀ = (0 | 0), A₀A = 200 mm bei φ = 30°, B₀ = (343 | 0), AB = 370 mm, B₀B = 500 mm, AK = 200 mm, κ = 30°. Musterlösung: A = (173,2 | 100), C_α = −100,36 mm, t = 1,0021 / −3,8824, δ = α = 90,14° (andere −151,11°), B = (172,30 | 469,99), K = (73,2 | 273,2); Kosinussatz: ψ = 109,94°, B = (172,48 | 470,03). Genau: B ≈ (172,4 | 470,0), K ≈ (72,8 | 273,0) – die Musterlösung rundet bei K etwas grob.",
      werte: { ansatz: "ddd", namen: "A|B|B0|A0", p1art: "kurbel", xq: 0, yq: 0, rq: 200, phiq: 30, x3: 343, y3: 0, a: 370, l: 500, gesucht: "alpha", lage: "links", kp: "p1", kname: "K", lk: 200, kappa: 30 },
    },
    {
      id: "a22b",
      titel: "A 2.2 b: Kurbelschleife (Schubgelenk)",
      text: "U2 Folie 27–32: A₀ = (0 | 0), A₀A = 200 mm bei φ = 30°, B₀ = (540 | 0), e = 160 mm (a = −e), AK = 200 mm, κ = 110° gegen die Schubrichtung δ − 90°. Musterlösung: A = 366,8 mm, B = −100 mm, t = 1,1841 / −2,1513, δ = 99,64°, s = 344,88 mm, B = (513,32 | 157,76), K = (74,4 | 273,90); Kosinus: m = 380,19 mm, ψ = 99,6°.",
      werte: { ansatz: "dsd", namen: "A|B|B0|A0", p1art: "kurbel", xq: 0, yq: 0, rq: 200, phiq: 30, x3: 540, y3: 0, a: -160, lage: "links", kp: "p1", kname: "K", lk: 200, kappa: 110 },
    },
  ],
};
