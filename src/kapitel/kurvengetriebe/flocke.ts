/**
 * Näherungsverfahren von Flocke (12. Übung, A 7.6 Rollenhebel, A 7.8 Stößel).
 *
 * Idee: Die Geschwindigkeiten im Wendepunkt W (größte Geschwindigkeit) werden mit Mv = M/ω
 * gezeichnet und um 90° im Drehsinn von ω gedreht. Dann ist der gedrehte Vektor ṽB10 genau
 * die Strecke B → A0, der gedrehte Vektor ṽB21 die Strecke A0 → Spitze von ṽB20.
 * Der Übertragungswinkel μ ist der Winkel an der Spitze zwischen ṽB20 und der Linie zur Lage von A0.
 * μ ≥ μmin ⇒ A0 liegt in einem Keil mit dem halben Öffnungswinkel 90° − μmin.
 */
import type { Aufgabentyp, Feld, Result, Shape, Solution, Step, Tool, Werte } from "../types";
import { zahl, wahl, punkt } from "../types";
import { type Vec, add, sub, scale, norm, perp, dist, dot, cross, angleOf, rotate, wrap180, len } from "../../geometry/vec";
import { lineAtAngle, type Line } from "../../geometry/primitives";
import { f, g, mm } from "./hilfen";

const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });

export type Wende = {
  /** Lage des Rollenmittelpunkts im Wendepunkt. */
  W: Vec;
  /** Richtung der tatsächlichen Geschwindigkeit vB20 (Einheitsvektor). */
  vdir: Vec;
  /** Länge des gezeichneten Vektors in Papier-mm. */
  lz: number;
  /** Achse des zulässigen Keils (Seite, auf der A0 liegen muss). */
  achse: Vec;
};

export type Keil = { T: Vec; dVek: Vec; achse: Vec; beta: number; ränder: [Vec, Vec] };

/** Spitze des gedrehten Vektors und Keil für A0. sOm = +1: ω gegen den Uhrzeigersinn. */
export function keil(wd: Wende, sOm: number, mu: number): Keil {
  const vt = rotate(wd.vdir, { x: 0, y: 0 }, 90 * sOm);
  const T = add(wd.W, scale(vt, wd.lz));
  const beta = 90 - mu;
  const r1 = rotate(wd.achse, { x: 0, y: 0 }, beta), r2 = rotate(wd.achse, { x: 0, y: 0 }, -beta);
  return { T, dVek: vt, achse: wd.achse, beta, ränder: [r1, r2] };
}

/** Konvexes Polygon gegen Halbebene {X: cross(d, X − p)·s ≥ 0} beschneiden. */
function clip(poly: Vec[], p: Vec, d: Vec, s: number): Vec[] {
  const inside = (x: Vec) => cross(d, sub(x, p)) * s >= -1e-9;
  const out: Vec[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ia = inside(a), ib = inside(b);
    if (ia) out.push(a);
    if (ia !== ib) {
      const ca = cross(d, sub(a, p)), cb = cross(d, sub(b, p));
      const t = ca / (ca - cb);
      out.push(add(a, scale(sub(b, a), t)));
    }
  }
  return out;
}

/** Zulässiger Bereich für A0 = Schnitt der Keile (konvex), begrenzt auf ein großes Quadrat um c. */
export function bereich(keile: Keil[], c: Vec, R = 260): Vec[] {
  let poly: Vec[] = [
    { x: c.x - R, y: c.y - R }, { x: c.x + R, y: c.y - R }, { x: c.x + R, y: c.y + R }, { x: c.x - R, y: c.y + R },
  ];
  for (const k of keile) {
    for (const r of k.ränder) {
      const s = Math.sign(cross(r, k.achse)) || 1;
      poly = clip(poly, k.T, r, s);
    }
  }
  return poly;
}

export function imBereich(poly: Vec[], x: Vec, tol = 1e-6): boolean {
  if (poly.length < 3) return false;
  let sgn = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const c = cross(sub(b, a), sub(x, a));
    if (Math.abs(c) <= tol * Math.max(1, dist(a, b))) continue;
    const s = Math.sign(c);
    if (sgn === 0) sgn = s;
    else if (s !== sgn) return false;
  }
  return true;
}

/** Übertragungswinkel an der Spitze T: Winkel zwischen ṽB20 (Gerade W–T) und der Linie T–A0 (spitzer Winkel). */
export function mueBei(k: Keil, A0: Vec): number {
  const a = Math.abs(wrap180(angleOf(k.T, A0) - angleOf({ x: 0, y: 0 }, k.dVek)));
  return a > 90 ? 180 - a : a;
}

function lineCircle(l: Line, c: Vec, r: number): Vec[] {
  const d = sub(l.p, c);
  const bq = dot(d, l.d), cq = dot(d, d) - r * r;
  const disc = bq * bq - cq;
  if (disc < 0) return [];
  const s = Math.sqrt(disc);
  return [add(l.p, scale(l.d, -bq - s)), add(l.p, scale(l.d, -bq + s))];
}

// ---------- gemeinsame Schritte ----------

const omegaFelder = (w: Werte): Feld[] => {
  const om = wahl(w, "antrieb", "n") === "omega";
  return [
    { key: "sinnOm", kind: "wahl", label: "Drehsinn der Kurvenscheibe ω10", standard: "guz", optionen: [{ wert: "guz", text: "gegen den Uhrzeigersinn" }, { wert: "uz", text: "im Uhrzeigersinn" }] },
    { key: "antrieb", kind: "wahl", label: "Antrieb gegeben als", standard: "n", optionen: [{ wert: "n", text: "Drehzahl n" }, { wert: "omega", text: "Winkelgeschwindigkeit ω" }] },
    om ? { key: "omega", kind: "zahl", label: "ω10 der Kurvenscheibe", einheit: "1/s", standard: 2 } : { key: "n", kind: "zahl", label: "Drehzahl n der Kurvenscheibe", einheit: "1/min", standard: 20 },
  ];
};
const omegaVon = (w: Werte) => (wahl(w, "antrieb", "n") === "omega" ? zahl(w, "omega", 2) : (2 * Math.PI * zahl(w, "n", 20)) / 60);

const typFeld: Feld = {
  key: "typ", kind: "wahl", label: "Kurvengetriebetyp", standard: "F",
  optionen: [{ wert: "F", text: "F-Kurvengetriebe (Rolle läuft im Hubanstieg von A0 weg)" }, { wert: "P", text: "P-Kurvengetriebe (Rolle läuft im Hubanstieg auf A0 zu)" }],
};

/** Schritte: Vektoren zeichnen, Keile antragen, Bereich. */
function flockeSchritte(
  wenden: { wd: Wende; name: string; vReal: number; nameW: string }[], sOm: number, mu: number, om: number, k: number,
  typ: string,
): { steps: Step[]; keile: Keil[]; poly: Vec[] } {
  const steps: Step[] = [];
  const keile = wenden.map((x) => keil(x.wd, sOm, mu));
  const Mv = 1 / k / om;
  const sinnText = sOm > 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn";
  const vecShapes: Shape[] = [];
  wenden.forEach((x, i) => {
    const K = keile[i];
    vecShapes.push({ t: "arrow", a: x.wd.W, b: K.T, role: "velocity", label: { letter: "ṽ", sub: x.name } });
  });
  steps.push({
    chip: "Geschwindigkeit",
    title: "Gedrehte Geschwindigkeiten im Wendepunkt",
    text: [
      `Im Wendepunkt ist die Geschwindigkeit am größten. Geschwindigkeitsmaßstab Mv = M/ω10 = ${k === 1 ? "1 mmz/mm" : `1/${f(k, 0)} mmz/mm`} / ${f(om, 3)} s⁻¹ = ${f(Mv, 3)} mmz/(mm/s).`,
      `Den Vektor vB20 um 90° im Drehsinn der Kurvenscheibe (${sinnText}) gedreht antragen. ${wenden.length > 1 ? "Hubanstieg und Hubabstieg zeigen in entgegengesetzte Richtungen." : ""}`,
      ...wenden.map((x, i) => `ṽ${x.name}: Geodreieck mit dem Nullpunkt in ${x.nameW} anlegen, ${mm(x.wd.lz)} in Richtung ${f(wrap180(angleOf({ x: 0, y: 0 }, keile[i].dVek)), 0)}° abmessen, Pfeil zeichnen.`),
    ],
    rechnung: [
      ...wenden.map((x) => `v${x.name},z = v·Mv = ${f(x.vReal, 1)} mm/s · ${f(Mv, 3)} mmz/(mm/s) = ${f(x.wd.lz, 1)} mm`),
      ...(Math.abs(Math.round(Mv * 100) / 100 - Mv) > 1e-3
        ? [`Mit dem gerundeten Mv = ${f(Mv, 2)} (wie auf dem Aufgabenblatt): ${wenden.map((x) => `${f(x.vReal * Math.round(Mv * 100) / 100, 1)} mm`).join(" bzw. ")} – der Unterschied ist zeichnerisch egal.`]
        : []),
    ],
    shapes: vecShapes,
    tools: wenden.map((x, i): Tool => ({ t: "geodreieck", origin: x.wd.W, dir: angleOf({ x: 0, y: 0 }, keile[i].dVek) })),
    focus: [...wenden.map((x) => x.wd.W), ...keile.map((q) => q.T)],
  });

  wenden.forEach((x, i) => {
    const K = keile[i];
    const dir = angleOf({ x: 0, y: 0 }, K.dVek);
    const l1 = lineAtAngle(K.T, angleOf({ x: 0, y: 0 }, K.ränder[0]));
    const l2 = lineAtAngle(K.T, angleOf({ x: 0, y: 0 }, K.ränder[1]));
    const lineShapes: Shape[] = [{ t: "line", l: l1, role: "help" }, { t: "line", l: l2, role: "help" }];
    // μmin liegt zwischen der Pfeilgeraden (dir bzw. dir + 180°) und der Randgeraden
    const refs = K.ränder.map((r) => {
      const rnd = angleOf({ x: 0, y: 0 }, r);
      const ref = Math.abs(wrap180(rnd - dir)) <= 90 ? dir : dir + 180;
      return { rnd, ref, mark: wrap180(rnd - ref) };
    });
    const ang: Shape[] = refs.map((q) => angShape(K.T, q.ref, q.rnd, 9, "μmin"));
    const [mark0, mark1] = refs.map((q) => q.mark);
    steps.push({
      chip: "Flocke",
      title: `μmin an der Spitze von ṽ${x.name} antragen`,
      text: [
        `Geodreieck mit dem Nullpunkt auf die Pfeilspitze von ṽ${x.name} legen, lange Kante auf der Geraden des Pfeils.`,
        `${g(mu)} nach beiden Seiten ablesen (einmal ${mark0 >= 0 ? "gegen" : "im"}, einmal ${mark1 >= 0 ? "gegen" : "im"} Uhrzeigersinn) und zwei lange Geraden durch die Spitze ziehen.`,
        `A0 muss so liegen, dass die Linie von der Spitze zu A0 mit dem Pfeil mindestens ${g(mu)} einschließt: also im Keil zwischen den beiden Geraden auf der ${typ}-Seite.`,
      ],
      shapes: [...lineShapes, ...ang],
      tools: [
        { t: "geodreieck", origin: K.T, dir: refs[0].ref, mark: mark0 },
        { t: "geodreieck", origin: K.T, dir: refs[1].ref, mark: mark1 },
      ],
      focus: [K.T, x.wd.W, add(K.T, scale(K.achse, 60))],
    });
  });

  const c = wenden[0].wd.W;
  const poly = bereich(keile, c);
  return { steps, keile, poly };
}

/** Bereichsumriss bis zur Tiefe tiefe (mm) ab der Spitze zeichnen (das große Quadrat abschneiden). */
function bereichFormen(poly: Vec[], c: Vec, achse: Vec, tiefe = 140): Shape[] {
  const fern = add(c, scale(achse, tiefe));
  const cut = clip(poly, fern, perp(achse), Math.sign(cross(perp(achse), sub(c, fern))) || 1);
  return cut.length >= 3 ? [{ t: "poly", pts: cut, role: "result", closed: true }] : [];
}

// ---------- A 7.6: Rollenhebel ----------

export const flockeHebel: Aufgabentyp = {
  id: "flocke-hebel",
  titel: "Flocke: Rollenhebel (zulässiger Bereich für A0)",
  text: "Cv aus der Wendepunktgeschwindigkeit, zulässiger Bereich für den Kurvenscheibendrehpunkt A0 bei μmin, kleinster Grundwinkel ψG bei gegebenem Abstand A0B0 und Übertragungswinkel μW, μW̄ (A 7.6).",
  felder: (w: Werte): Feld[] => {
    const vg = wahl(w, "vgabe", "v");
    return [
      { key: "B0", kind: "punkt", label: "B0 (Hebeldrehpunkt)" },
      { key: "B", kind: "punkt", label: "B (Rollenmittelpunkt, Hebel in Wendepunktlage W)", hint: "Auf dem Lösungsblatt ist der Hebel in der Lage W gezeichnet." },
      { key: "l2", kind: "zahl", label: "Hebellänge l2 = B0B", einheit: "mm", standard: 60 },
      { key: "k", kind: "zahl", label: "Maßstab 1 : k", hint: "1 für M = 1:1", standard: 1 },
      { key: "sinnPsi", kind: "wahl", label: "ψ (Hubanstieg) dreht den Hebel", standard: "uz", optionen: [{ wert: "uz", text: "im Uhrzeigersinn um B0" }, { wert: "guz", text: "gegen den Uhrzeigersinn um B0" }] },
      { key: "psiH", kind: "zahl", label: "Hub ψH", einheit: "°", standard: 30 },
      { key: "pP", kind: "zahl", label: "Hubanstieg φP1", einheit: "°", standard: 90 },
      { key: "pN", kind: "zahl", label: "Hubabstieg φN3", einheit: "°", standard: 90 },
      ...omegaFelder(w),
      { key: "vgabe", kind: "wahl", label: "Gegeben ist", standard: "v", optionen: [{ wert: "v", text: "Geschwindigkeit vBW in den Wendepunkten" }, { wert: "cv", text: "Kennwert Cv der Übergangsfunktion" }] },
      ...(vg === "v"
        ? ([
            { key: "vW", kind: "zahl", label: "vBW (Hubanstieg)", einheit: "mm/s", standard: 75 },
            { key: "vWb", kind: "zahl", label: "vBW̄ (Hubabstieg)", einheit: "mm/s", standard: 75 },
          ] as Feld[])
        : ([
            { key: "cvAn", kind: "zahl", label: "Cv Hubanstieg", standard: 1.875 },
            { key: "cvAb", kind: "zahl", label: "Cv Hubabstieg", standard: 1.875 },
          ] as Feld[])),
      { key: "lw", kind: "zahl", label: "Lage W: ψW/ψH", hint: "0,5 bei symmetrischer Übergangsfunktion", standard: 0.5 },
      { key: "lwb", kind: "zahl", label: "Lage W̄: ψW̄/ψH", hint: "0,5 bei symmetrischer Übergangsfunktion", standard: 0.5 },
      { key: "mu", kind: "zahl", label: "μmin", einheit: "°", standard: 60 },
      typFeld,
      { key: "a0wahl", kind: "wahl", label: "Lage von A0", standard: "l3", optionen: [{ wert: "l3", text: "Abstand A0B0 vorgeben (kleinster Grundwinkel)" }, { wert: "punkt", text: "A0 selbst wählen (z. B. im Bauraum, kleinster rG)" }] },
      ...(wahl(w, "a0wahl", "l3") === "punkt"
        ? ([{ key: "A0", kind: "punkt", label: "A0 (gewählter Kurvenscheibendrehpunkt)", hint: "Im zulässigen Bereich, möglichst nah an BA" }] as Feld[])
        : ([{ key: "l3", kind: "zahl", label: "Gestelllänge A0B0 = l3", einheit: "mm", hint: "0 = keine Vorgabe (nur Bereich bestimmen)", standard: 0 }] as Feld[])),
    ];
  },
  loese: (w) => loeseHebel(w),
  beispiele: [
    {
      id: "a76",
      titel: "A 7.6 – Rollenhebel, μmin = 60°, A0B0 = 110 mm",
      text: "Übung 12, A 7.6: φP1 = φN3 = π/2, ψH = π/6, ω10 = 2 s⁻¹ (gegen den Uhrzeigersinn), l2 = 60 mm, vBW = vBW̄ = 75 mm/s, μmin = 60°, F-Kurvengetriebe, A0B0 = 110 mm, M 1:1. Punkte B, B0 wie auf dem Lösungsblatt. Musterlösung (U12 Folie 19, 21, 23): Cv = 1,875, Vektorlänge 37,5 mm, ψG = 35°.",
      werte: {
        B0: { x: 147, y: 179 }, B: { x: 87, y: 179 }, l2: 60, k: 1, sinnPsi: "uz", psiH: 30, pP: 90, pN: 90,
        sinnOm: "guz", antrieb: "omega", omega: 2, vgabe: "v", vW: 75, vWb: 75, lw: 0.5, lwb: 0.5, mu: 60, typ: "F", a0wahl: "l3", l3: 110,
      },
    },
    {
      id: "uk3-a6c",
      titel: "Übungsklausur 3, Aufgabe 6 c – Rollenhebel mit Bauraum",
      text: "ψH = 60°, φP1 = 90°, φN3 = 60°, B0B = 50 mm, ω10 = 1,5 s⁻¹ im Uhrzeigersinn, vB,max,an = 100 mm/s, vB,max,ab = 164,25 mm/s (aus 6 b), Abstieg mit λ = 0,75 (W̄ liegt 45° hinter BĀ = BB, also ψW̄/ψH = 0,25), μmin = 45° (n10 = 14,3 min⁻¹ ≤ 30 min⁻¹), M 1:1. B0, B (in W) und A0 im Bauraum aus der Musterlösung ausgemessen. Musterlösung: Vektorlängen 66,67 mm / 109,5 mm, F-Kurvengetriebe, A0B0 = 122 mm, rG = 88,0 mm, ψG = 39°.",
      werte: {
        B0: { x: 181.3, y: 160.7 }, B: { x: 131.2, y: 160.7 }, l2: 50, k: 1, sinnPsi: "uz", psiH: 60, pP: 90, pN: 60,
        sinnOm: "uz", antrieb: "omega", omega: 1.5, vgabe: "v", vW: 100, vWb: 164.25, lw: 0.5, lwb: 0.25, mu: 45, typ: "F",
        a0wahl: "punkt", A0: { x: 137.8, y: 47.0 },
      },
    },
  ],
};

export function loeseHebel(w: Werte): Solution {
  const B0 = punkt(w, "B0"), Bt = punkt(w, "B");
  if (!B0 || !Bt) return leer("Bitte B0 und B (Hebel in Wendepunktlage) eingeben.");
  if (dist(B0, Bt) < 1e-6) return leer("B und B0 dürfen nicht zusammenfallen.");
  const l2 = zahl(w, "l2", 60), k = zahl(w, "k", 1);
  const psiH = zahl(w, "psiH", 30), pP = zahl(w, "pP", 90), pN = zahl(w, "pN", 90);
  const om = omegaVon(w);
  const sOm = wahl(w, "sinnOm", "guz") === "guz" ? 1 : -1;
  const sPsi = wahl(w, "sinnPsi", "uz") === "guz" ? 1 : -1;
  const mu = zahl(w, "mu", 60), typ = wahl(w, "typ", "F");
  const lw = zahl(w, "lw", 0.5), lwb = zahl(w, "lwb", 0.5), l3 = wahl(w, "a0wahl", "l3") === "punkt" ? 0 : zahl(w, "l3", 0);
  if (!(l2 > 0 && k > 0 && psiH > 0 && pP > 0 && pN > 0 && om > 0)) return leer("l2, k, ψH, φP1, φN3 und ω müssen größer als 0 sein.");
  if (!(mu > 0 && mu < 90)) return leer("μmin muss zwischen 0° und 90° liegen.");
  const psiR = (psiH * Math.PI) / 180, pPr = (pP * Math.PI) / 180, pNr = (pN * Math.PI) / 180;
  let vW: number, vWb: number, cvAn: number, cvAb: number;
  if (wahl(w, "vgabe", "v") === "v") {
    vW = zahl(w, "vW", 75); vWb = zahl(w, "vWb", 75);
    cvAn = (pPr / psiR) * (1 / om) * (vW / l2); cvAb = (pNr / psiR) * (1 / om) * (vWb / l2);
  } else {
    cvAn = zahl(w, "cvAn", 1.875); cvAb = zahl(w, "cvAb", 1.875);
    vW = l2 * cvAn * (psiR / pPr) * om; vWb = l2 * cvAb * (psiR / pNr) * om;
  }
  if (!(vW > 0 && vWb > 0)) return leer("Die Geschwindigkeiten müssen größer als 0 sein.");

  const u = norm(sub(Bt, B0));
  const W = add(B0, scale(u, l2 / k));
  const Wb = rotate(W, B0, sPsi * (lwb - lw) * psiH);
  const BA = rotate(W, B0, -sPsi * lw * psiH);
  const BB = rotate(W, B0, sPsi * (1 - lw) * psiH);
  const vRise = scale(norm(perp(sub(W, B0))), sPsi);
  const vFall = scale(norm(perp(sub(Wb, B0))), -sPsi);
  const sTyp = typ === "F" ? 1 : -1;
  const wenden = [
    { wd: { W, vdir: vRise, lz: vW / om / k, achse: scale(vRise, -sTyp) }, name: "BW", vReal: vW, nameW: "W" },
    { wd: { W: Wb, vdir: vFall, lz: vWb / om / k, achse: scale(vFall, sTyp) }, name: "BW̄", vReal: vWb, nameW: "W̄" },
  ];
  const steps: Step[] = [];
  const lagen: Shape[] = [
    { t: "point", p: B0, label: { letter: "B", sub: "0" }, role: "given" },
    { t: "seg", a: B0, b: W, role: "link" },
    { t: "point", p: W, label: { letter: "W" }, role: "given" },
    { t: "seg", a: B0, b: BA, role: "help", dashed: true },
    { t: "seg", a: B0, b: BB, role: "help", dashed: true },
    { t: "arc", c: B0, r: l2 / k, ...arcVon(B0, BA, BB), role: "help" },
    { t: "point", p: BA, label: { letter: "B", sub: "A" }, role: "given" },
    { t: "point", p: BB, label: { letter: "B", sub: "B" }, role: "given" },
  ];
  if (dist(W, Wb) > 0.05) lagen.push({ t: "point", p: Wb, label: { letter: "W̄" }, role: "given" });

  // a) Cv
  const vg = wahl(w, "vgabe", "v") === "v";
  steps.push({
    chip: "Rechnung",
    title: vg ? "Geschwindigkeitskennwert Cv" : "Geschwindigkeit im Wendepunkt",
    text: [
      `Geschwindigkeit des Rollenmittelpunkts: vB = l2·ψ̇, im Wendepunkt vBW = l2·ψ̇W = l2·max ψ̇.`,
      `Mit max ψ̇ = Cv·ψH/φP·ω10 (Winkel im Bogenmaß).`,
      vg ? `Cv = ${f(cvAn, 3)}${Math.abs(cvAn - 1.875) < 0.01 ? " → das ist das 3-4-5-Polynom (Hilfsblatt: Cv = 1,88)." : Math.abs(cvAn - 2) < 0.01 ? " → geneigte Sinuslinie oder modifiziertes Beschleunigungstrapez (Cv = 2)." : Math.abs(cvAn - 1.5) < 0.01 ? " → 2-3-Polynom (Cv = 1,5)." : "."}` : `Damit ist die Geschwindigkeit im Wendepunkt bekannt.`,
    ],
    rechnung: vg
      ? [
          `Cv = φP1/ψH · 1/ω10 · vBW/l2 = ${f(pPr, 4)}/${f(psiR, 4)} · 1/${f(om, 3)} s⁻¹ · ${f(vW, 1)} mm/s / ${f(l2, 1)} mm = ${f(cvAn, 3)}`,
          ...(Math.abs(cvAb - cvAn) > 1e-9 ? [`Cv (Abstieg) = φN3/ψH · 1/ω10 · vBW̄/l2 = ${f(cvAb, 3)}`] : []),
        ]
      : [
          `vBW = l2·Cv·ψH/φP1·ω10 = ${f(l2, 1)} mm · ${f(cvAn, 3)} · ${f(psiR, 4)}/${f(pPr, 4)} · ${f(om, 3)} s⁻¹ = ${f(vW, 1)} mm/s`,
          `vBW̄ = l2·Cv·ψH/φN3·ω10 = ${f(vWb, 1)} mm/s`,
        ],
    shapes: lagen,
    tools: [],
    focus: [B0, W, BA, BB],
  });

  const r = flockeSchritte(wenden, sOm, mu, om, k, typ);
  steps.push(...r.steps);
  const { keile, poly } = r;
  const achse = norm(add(wenden[0].wd.achse, wenden[1].wd.achse));
  const bf = bereichFormen(poly, W, len(achse) > 0 ? achse : wenden[0].wd.achse);
  if (poly.length < 3) {
    steps.push({ chip: "Ergebnis", title: "Kein zulässiger Bereich", text: ["Die Keile schneiden sich nicht. Prüfe μmin und die Geschwindigkeiten."], shapes: [], tools: [], focus: [W] });
    return { steps, results: [], lengths: [], error: "Kein zulässiger Bereich für A0." };
  }
  const apex = poly.reduce((best, p) => (dist(p, W) < dist(best, W) ? p : best));
  steps.push({
    chip: "Ergebnis",
    title: `Zulässiger Bereich für A0 (${typ}-Kurvengetriebe)`,
    text: [
      `Wo sich die Keile beider Pfeile überlappen, ist μ ≥ ${g(mu)} im Hubanstieg und im Hubabstieg. Bereich schraffieren und „${typ}-Kurvengetriebe“ dranschreiben.`,
      typ === "F" ? `F-Kurvengetriebe: Im Hubanstieg entfernt sich die Rolle von A0, darum liegt der Bereich auf der Seite, von der die Rolle wegläuft.` : `P-Kurvengetriebe: Im Hubanstieg läuft die Rolle auf A0 zu.`,
      `Die Spitze des Bereichs liegt ${mm(dist(apex, W) * k)} von W entfernt.`,
    ],
    shapes: [...bf, { t: "text", p: add(apex, scale(achse, 25)), text: `${typ}-Kurvengetriebe`, role: "result", size: 0.7 }],
    tools: [],
    focus: [W, ...keile.map((q) => q.T), apex, add(apex, scale(achse, 40))],
  });

  const werte: { name: string; wert: string }[] = [
    { name: "Cv Anstieg / Abstieg", wert: `${f(cvAn, 3)} / ${f(cvAb, 3)}` },
    { name: "Vektorlänge ṽBW / ṽBW̄", wert: `${mm(wenden[0].wd.lz)} / ${mm(wenden[1].wd.lz)}` },
  ];
  const results: Result[] = [{ label: { letter: "W" }, p: W, text: "Rollenmittelpunkt im Wendepunkt" }];
  const lengths: { name: string; mm: number }[] = [];

  const A0w = wahl(w, "a0wahl", "l3") === "punkt" ? punkt(w, "A0") : undefined;
  if (A0w) {
    const A0 = A0w;
    const drin = imBereich(poly, A0, 1e-3);
    const pg = Math.abs(wrap180(angleOf(B0, A0) - angleOf(B0, BA)));
    const muW = mueBei(keile[0], A0), muWb = mueBei(keile[1], A0);
    const a1 = angleOf(B0, A0), a2 = angleOf(B0, BA);
    const rG = dist(A0, BA) * k, l3w = dist(A0, B0) * k;
    steps.push({
      chip: "Hauptabmessungen",
      title: "A0 wählen und Hauptabmessungen messen",
      text: [
        `A0 in den zulässigen Bereich legen${drin ? "" : " – Achtung: der eingegebene Punkt liegt NICHT im zulässigen Bereich"}. Für einen kleinen Grundkreis so nah wie möglich an BA (Bauraum beachten).`,
        `A0B0 mit dem Lineal messen, Grundkreisradius rG = A0BA (Rolle in der unteren Rast), Grundwinkel ψG = ∠(B0A0, B0BA) mit dem Geodreieck in B0.`,
      ],
      rechnung: [
        `A0B0 = ${mm(l3w)}`, `rG = A0BA = ${mm(rG)}`, `ψG = ${f(pg, 1)}°`,
        `μW = ${f(muW, 1)}°, μW̄ = ${f(muWb, 1)}° ${muW >= mu - 0.05 && muWb >= mu - 0.05 ? "≥" : "<"} μmin = ${g(mu)}`,
      ],
      shapes: [
        { t: "seg", a: B0, b: A0, role: "link", dashed: true },
        { t: "seg", a: A0, b: BA, role: "result" },
        { t: "point", p: A0, label: { letter: "A", sub: "0" }, role: "result" },
        angShape(B0, a2, a1, 18, `ψG = ${f(pg, 0)}°`),
        { t: "seg", a: keile[0].T, b: A0, role: "help" },
        { t: "seg", a: keile[1].T, b: A0, role: "help" },
      ],
      tools: [{ t: "lineal", a: A0, b: B0 }, { t: "geodreieck", origin: B0, dir: a2, mark: wrap180(a1 - a2) }],
      focus: [B0, A0, W, BA],
    });
    results.push({ label: { letter: "A", sub: "0" }, p: A0, text: "gewählter Kurvenscheibendrehpunkt" });
    werte.push({ name: "A0B0", wert: mm(l3w) }, { name: "rG", wert: mm(rG) }, { name: "ψG", wert: `${f(pg, 1)}°` }, { name: "μW / μW̄", wert: `${f(muW, 1)}° / ${f(muWb, 1)}°` }, { name: "A0 im zulässigen Bereich", wert: drin ? "ja" : "nein" });
    lengths.push({ name: "A0B0", mm: l3w }, { name: "Grundkreisradius rG = A0BA", mm: rG });
  } else if (l3 > 0) {
    const R = l3 / k;
    const cand: Vec[] = [];
    for (const K of keile) for (const rr of K.ränder) for (const p of lineCircle({ p: K.T, d: rr }, B0, R)) if (imBereich(poly, p, 1e-4)) cand.push(p);
    const psiG = (p: Vec) => Math.abs(wrap180(angleOf(B0, p) - angleOf(B0, BA)));
    if (cand.length === 0) {
      steps.push({ chip: "Grundwinkel", title: "Kreis um B0 trifft den Bereich nicht", text: [`Der Kreis mit A0B0 = ${mm(l3)} um B0 schneidet den zulässigen Bereich nicht. Dann gibt es mit diesem Abstand kein brauchbares A0.`], shapes: [{ t: "arc", c: B0, r: R, from: 0, to: 360, role: "help" }], tools: [{ t: "zirkel", center: B0, r: R, at: angleOf(B0, apex) }], focus: [B0, W, apex] });
    } else {
      const A0 = cand.reduce((b, p) => (psiG(p) < psiG(b) ? p : b));
      const pg = psiG(A0);
      const muW = mueBei(keile[0], A0), muWb = mueBei(keile[1], A0);
      const a1 = angleOf(B0, A0), a2 = angleOf(B0, BA);
      const ar = arcVon(B0, A0, A0, 25);
      steps.push({
        chip: "Grundwinkel",
        title: "A0 auf dem Kreis um B0 mit kleinstem ψG",
        text: [
          `Zirkel auf A0B0 = ${mm(R)} öffnen, in B0 einstechen und einen Bogen durch den zulässigen Bereich schlagen.`,
          `A0 auf diesem Bogen so wählen, dass der Winkel zwischen B0A0 und der Ausgangslage B0BA am kleinsten ist: das ist der Schnitt des Bogens mit dem Bereichsrand, der BA am nächsten liegt.`,
          `Grundwinkel ψG mit dem Geodreieck in B0 messen: ψG = ${f(pg, 1)}°.`,
        ],
        rechnung: [`ψG = ∠(B0A0, B0BA) = ${f(pg, 1)}°`, `Grundkreisradius rG = A0BA = ${mm(dist(A0, BA) * k)}`],
        shapes: [
          { t: "arc", c: B0, r: R, ...ar, role: "help" },
          { t: "seg", a: B0, b: A0, role: "link", dashed: true },
          { t: "point", p: A0, label: { letter: "A", sub: "0" }, role: "result" },
          angShape(B0, a2, a1, 18, `ψG = ${f(pg, 0)}°`),
        ],
        tools: [{ t: "zirkel", center: B0, r: R, at: a1 }, { t: "geodreieck", origin: B0, dir: a2, mark: wrap180(a1 - a2) }],
        focus: [B0, A0, W, BA],
      });
      steps.push({
        chip: "Übertragungswinkel",
        title: "Übertragungswinkel μW und μW̄ eintragen",
        text: [
          `Verbinde A0 mit den Pfeilspitzen von ṽBW und ṽBW̄ (das sind die gedrehten Relativgeschwindigkeiten ṽB21).`,
          `μ ist der Winkel an der Pfeilspitze zwischen ṽB20 und dieser Linie. Mit dem Geodreieck messen.`,
        ],
        rechnung: [`μW = ${f(muW, 1)}°`, `μW̄ = ${f(muWb, 1)}°`, `beide ≥ μmin = ${g(mu)} ✓`],
        shapes: [
          { t: "seg", a: keile[0].T, b: A0, role: "result" },
          { t: "seg", a: keile[1].T, b: A0, role: "result" },
          muShape(keile[0], A0, "μW"),
          muShape(keile[1], A0, "μW̄"),
        ],
        tools: [{ t: "geodreieck", origin: keile[0].T, dir: muRef(keile[0], A0), mark: wrap180(angleOf(keile[0].T, A0) - muRef(keile[0], A0)) }],
        focus: [A0, W, keile[0].T, keile[1].T],
      });
      results.push({ label: { letter: "A", sub: "0" }, p: A0, text: "Kurvenscheibendrehpunkt (kleinster Grundwinkel)" });
      werte.push({ name: "ψG", wert: `${f(pg, 1)}°` }, { name: "μW / μW̄", wert: `${f(muW, 1)}° / ${f(muWb, 1)}°` });
      lengths.push({ name: "Grundkreisradius rG = A0BA", mm: dist(A0, BA) * k });
    }
  }
  return { steps, results, lengths, werte };
}

function arcVon(c: Vec, a: Vec, b: Vec, extra = 6): { from: number; to: number } {
  const a1 = angleOf(c, a), a2 = angleOf(c, b);
  let d = wrap180(a2 - a1);
  const from = d >= 0 ? a1 : a2;
  d = Math.abs(d);
  return { from: from - extra, to: from + d + extra };
}
function angShape(c: Vec, from: number, to: number, r: number, text: string): Shape {
  const d = wrap180(to - from);
  return d >= 0 ? { t: "angle", c, from, sweep: d, r, text, role: "result" } : { t: "angle", c, from: to, sweep: -d, r, text, role: "result" };
}
/** Winkel zwischen Pfeilgerade (Richtung von T zurück zu W oder weiter) und T→A0 (spitz). */
function muRef(K: Keil, A0: Vec): number {
  const dir = angleOf({ x: 0, y: 0 }, K.dVek);
  const a = angleOf(K.T, A0);
  return Math.abs(wrap180(a - dir)) <= 90 ? dir : dir + 180;
}
function muShape(K: Keil, A0: Vec, text: string): Shape {
  return angShape(K.T, muRef(K, A0), angleOf(K.T, A0), 11, text);
}

// ---------- A 7.8: gerade geführter Stößel ----------

export const flockeStoessel: Aufgabentyp = {
  id: "flocke-stoessel",
  titel: "Flocke: Stößel (zulässiger Bereich für A0)",
  text: "Zulässiger Bereich für den Kurvenscheibendrehpunkt A0 beim gerade geführten Stößel, Lage von A0 bei Versetzung e und kleinster Kurvenscheibe, größter Radius rmax der Rollenmittelpunktsbahn (A 7.8).",
  felder: (w: Werte): Feld[] => {
    const vg = wahl(w, "vgabe", "v");
    return [
      { key: "BA", kind: "punkt", label: "BA (Rollenmittelpunkt in der unteren Rast)" },
      { key: "BB", kind: "punkt", label: "BB (Rollenmittelpunkt in der oberen Rast)", hint: "Gibt nur die Richtung +s vor; die Länge kommt aus sH." },
      { key: "sH", kind: "zahl", label: "Hub sH", einheit: "mm", standard: 40 },
      { key: "k", kind: "zahl", label: "Maßstab 1 : k", hint: "1 für M = 1 mmz/mm", standard: 1 },
      ...omegaFelder(w),
      { key: "vgabe", kind: "wahl", label: "Gegeben ist", standard: "v", optionen: [{ wert: "v", text: "größte Geschwindigkeit (aus dem v-t-Diagramm)" }, { wert: "cv", text: "Kennwert Cv der Übergangsfunktion" }] },
      ...(vg === "v"
        ? ([
            { key: "vAn", kind: "zahl", label: "vmax Anstieg", einheit: "mm/s", standard: 80 },
            { key: "vAb", kind: "zahl", label: "vmax Abstieg (Betrag)", einheit: "mm/s", standard: 40 },
          ] as Feld[])
        : ([
            { key: "cvAn", kind: "zahl", label: "Cv Hubanstieg", standard: 1.875 },
            { key: "cvAb", kind: "zahl", label: "Cv Hubabstieg", standard: 1.875 },
            { key: "pP", kind: "zahl", label: "Hubanstieg φP1", einheit: "°", standard: 90 },
            { key: "pN", kind: "zahl", label: "Hubabstieg φN3", einheit: "°", standard: 90 },
          ] as Feld[])),
      { key: "lw", kind: "zahl", label: "Lage W (Anstieg): sW/sH", hint: "0,5 bei symmetrischer Übergangsfunktion", standard: 0.5 },
      { key: "lwb", kind: "zahl", label: "Lage W̄ (Abstieg): sW̄/sH", standard: 0.5 },
      { key: "mu", kind: "zahl", label: "μmin", einheit: "°", standard: 45 },
      typFeld,
      { key: "e", kind: "zahl", label: "Versetzung e", einheit: "mm", hint: "0 = zentrisch. e > 0: Stößelachse liegt rechts von A0 (in Richtung B0∞), wie in A 7.10", standard: 0 },
      { key: "pendel", kind: "wahl", label: "Kurvenscheibe", standard: "dreht", optionen: [{ wert: "dreht", text: "läuft um (Abstieg mit gleichem Drehsinn)" }, { wert: "pendelt", text: "pendelt (Abstieg = Anstieg rückwärts, ω kehrt um)" }] },
      ...(wahl(w, "pendel", "dreht") === "pendelt"
        ? ([{ key: "omAb", kind: "zahl", label: "|ω| im Wendepunkt Hubabstieg", einheit: "1/s", hint: "0 = gleiches |ω| wie im Hubanstieg", standard: 0 }] as Feld[])
        : []),
    ];
  },
  loese: (w) => loeseStoessel(w),
  beispiele: [
    {
      id: "a78",
      titel: "A 7.8 – Stößel, μ = 45°, e = 0",
      text: "Übung 12, A 7.8: sH = 40 mm, n = 20 1/min (Mv = 0,48 mmz/(mm/s)), vmax = 80 mm/s im Anstieg und 40 mm/s im Abstieg (aus dem v-t-Diagramm), W bei s = 20 mm, μ = 45°, Drehsinn gegen den Uhrzeigersinn, e = 0. BA, BB wie in der vorbereiteten Skizze. Musterlösung (U12 Folie 28): F-Kurvengetriebe unten, P oben, rmax = 58 mm.",
      werte: {
        BA: { x: 144.4, y: 93.6 }, BB: { x: 144.4, y: 133.6 }, sH: 40, k: 1, sinnOm: "guz", antrieb: "n", n: 20,
        vgabe: "v", vAn: 80, vAb: 40, lw: 0.5, lwb: 0.5, mu: 45, typ: "F", e: 0, pendel: "dreht",
      },
    },
    {
      id: "uk5-a6f",
      titel: "Übungsklausur 5, Aufgabe 6 f – P-Kurvengetriebe",
      text: "Nadelbarre: vB,max = 5 m/s im An- und Abstieg, sH = 10 mm, ω10 = 50 s⁻¹, μmin = 60° (Rollenstößel), P-Kurvengetriebe, M 1:2. Schubachse waagerecht wie auf dem Lösungsblatt, W = W̄ in der Mitte. Musterlösung: Mv 1:100 → Vektoren 50 mm, mögliche Lagen von A0 rechts auf der Schubachse (Spitze des Bereichs ca. 87 mm von W, gemessen).",
      werte: {
        BA: { x: 71.4, y: 125.1 }, BB: { x: 76.4, y: 125.1 }, sH: 10, k: 2, sinnOm: "guz", antrieb: "omega", omega: 50,
        vgabe: "v", vAn: 5000, vAb: 5000, lw: 0.5, lwb: 0.5, mu: 60, typ: "P", e: 0, pendel: "dreht",
      },
    },
    {
      id: "uk2-a6d",
      titel: "Übungsklausur 2, Aufgabe 6 d – Schleife (pendelnd)",
      text: "Ersatzgetriebe der Schleife: sH = 150 mm, M 1:3, max|v| = 5,04 mm/s (aus 6 c), ω = 0,03 s⁻¹, Drehsinn +γrel gegen den Uhrzeigersinn, μmin = 45°, e = 0. Die Kurve wird im Hubabstieg rückwärts durchlaufen, darum nur ein gedrehter Vektor; zusätzlich μmin in den Rastlagen A und B. Musterlösung: Mv = 11,1:1 → ṽW = 56 mm, F-Bereich unten, P-Bereich oben (Spitzen auf einer Parallelen zur Stößelachse durch die Pfeilspitze).",
      werte: {
        BA: { x: 102.5, y: 119.3 }, BB: { x: 102.5, y: 169.3 }, sH: 150, k: 3, sinnOm: "guz", antrieb: "omega", omega: 0.03,
        vgabe: "v", vAn: 5.04, vAb: 5.04, lw: 0.5, lwb: 0.5, mu: 45, typ: "F", e: 0, pendel: "pendelt", omAb: 0,
      },
    },
    {
      id: "uk4-a5d",
      titel: "Übungsklausur 4, Aufgabe 5 d – konstante Geschwindigkeit",
      text: "Bindemaschine: vkonst = 4,5 mm/s über den ganzen Hub (sH = 15 mm), n10 = 0,2 s⁻¹ → ω10 = 1,257 s⁻¹, μmin = 60°, e = 0, M 1 mmz : 2,5 mm. Wie in der Musterlösung nur ein Vektor, angetragen in der untersten Lage BA (W = BA, lw = 0), dazu μmin in BA. Musterlösung: rG = sG = 193 mm. ABWEICHUNG: Die Musterlösung zeichnet mit Mv = 1 mmz : 0,1 mm/s (Vektor 45 mm). Richtig wäre Mv = M/ω10 = 1 mmz : 3,14 mm/s, also ein Vektor von nur 1,4 mm – damit kommt rG ≈ 6 mm heraus. Mit dem Mv der Musterlösung (entspricht ω = 0,04 s⁻¹) liefert die App die 193 mm (siehe Test). Hinweis: Beim echten Tellerstößel ist μ immer 90°; die Musterlösung behandelt ihn wie einen Rollenstößel.",
      werte: {
        BA: { x: 105.1, y: 163.9 }, BB: { x: 105.1, y: 169.9 }, sH: 15, k: 2.5, sinnOm: "uz", antrieb: "n", n: 12,
        vgabe: "v", vAn: 4.5, vAb: 4.5, lw: 0, lwb: 0, mu: 60, typ: "F", e: 0, pendel: "pendelt", omAb: 0,
      },
    },
    {
      id: "uk1-a6d",
      titel: "Übungsklausur 1, Aufgabe 6 d/e – pendelnde Kurvenscheibe",
      text: "sH = 75 mm, M 1:1, ṡW = 283 mm/s bei γ̇ = 8,08 s⁻¹ (Anstieg) und ṡW̄ = 189 mm/s bei 5,4 s⁻¹ (Abstieg) → beide Vektoren ca. 35 mm, Drehsinn im Uhrzeigersinn, μmin = 60°, Zentrifugal = F-Kurvengetriebe, e = 5 mm (A0 links der Stößelachse). Musterlösung: e = 5 mm, rG = 38 mm, sG = 38 mm. Die App setzt A0 auf den Eintrittspunkt in den Bereich und kommt auf kleinere Werte (sG ≈ 32 mm): Die Bereichsgrenze ist in der Musterlösung etwas steiler als 60° gezeichnet, A0 = 38 mm liegt aber ebenfalls im zulässigen Bereich.",
      werte: {
        BA: { x: 97.2, y: 146.2 }, BB: { x: 97.2, y: 221.2 }, sH: 75, k: 1, sinnOm: "uz", antrieb: "omega", omega: 8.08,
        vgabe: "v", vAn: 283, vAb: 189, lw: 0.5, lwb: 0.5, mu: 60, typ: "F", e: 5, pendel: "pendelt", omAb: 5.4,
      },
    },
  ],
};

export function loeseStoessel(w: Werte): Solution {
  const BAt = punkt(w, "BA"), BBt = punkt(w, "BB");
  if (!BAt || !BBt) return leer("Bitte BA und BB eingeben.");
  if (dist(BAt, BBt) < 1e-6) return leer("BA und BB dürfen nicht zusammenfallen.");
  const sH = zahl(w, "sH", 40), k = zahl(w, "k", 1);
  const om = omegaVon(w);
  const sOm = wahl(w, "sinnOm", "guz") === "guz" ? 1 : -1;
  const mu = zahl(w, "mu", 45), typ = wahl(w, "typ", "F"), e = zahl(w, "e", 0);
  const lw = zahl(w, "lw", 0.5), lwb = zahl(w, "lwb", 0.5);
  if (!(sH > 0 && k > 0 && om > 0)) return leer("sH, k und ω müssen größer als 0 sein.");
  if (!(mu > 0 && mu < 90)) return leer("μmin muss zwischen 0° und 90° liegen.");
  let vAn: number, vAb: number;
  const extra: string[] = [];
  if (wahl(w, "vgabe", "v") === "v") { vAn = zahl(w, "vAn", 80); vAb = zahl(w, "vAb", 40); }
  else {
    const pPr = (zahl(w, "pP", 90) * Math.PI) / 180, pNr = (zahl(w, "pN", 90) * Math.PI) / 180;
    vAn = zahl(w, "cvAn", 1.875) * (sH / pPr) * om; vAb = zahl(w, "cvAb", 1.875) * (sH / pNr) * om;
    extra.push(`vmax = Cv·sH/φP·ω: Anstieg ${f(vAn, 1)} mm/s, Abstieg ${f(vAb, 1)} mm/s`);
  }
  vAb = Math.abs(vAb);
  if (!(vAn > 0 && vAb > 0)) return leer("Die Geschwindigkeiten müssen größer als 0 sein.");
  const u = norm(sub(BBt, BAt));
  const BA = BAt, BB = add(BA, scale(u, sH / k));
  const W = add(BA, scale(u, (lw * sH) / k)), Wb = add(BA, scale(u, (lwb * sH) / k));
  const sTyp = typ === "F" ? 1 : -1;
  const pendel = wahl(w, "pendel", "dreht") === "pendelt";
  const omAbIn = pendel ? zahl(w, "omAb", 0) : 0;
  const omAb = omAbIn > 0 ? omAbIn : om;
  // Pendelnde Scheibe: v und ω kehren beide um → der gedrehte Vektor zeigt im Abstieg in dieselbe Richtung wie im Anstieg.
  const wenden = [
    { wd: { W, vdir: u, lz: vAn / om / k, achse: scale(u, -sTyp) }, name: "zAn", vReal: vAn, nameW: "W" },
    { wd: { W: Wb, vdir: pendel ? u : scale(u, -1), lz: vAb / omAb / k, achse: scale(u, -sTyp) }, name: "zAb", vReal: vAb, nameW: dist(W, Wb) > 0.05 ? "W̄" : "W" },
  ];
  if (pendel && omAbIn > 0) extra.push(`Hubabstieg mit |ω| = ${f(omAb, 3)} s⁻¹: ṽzAb = ${f(vAb, 1)} mm/s / ${f(omAb, 3)} s⁻¹ = ${f(vAb / omAb, 1)} mm (wirklich)`);
  const basis: Shape[] = [
    { t: "seg", a: BA, b: BB, role: "link" },
    { t: "point", p: BA, label: { letter: "B", sub: "A" }, role: "given" },
    { t: "point", p: BB, label: { letter: "B", sub: "B" }, role: "given" },
    { t: "point", p: W, label: { letter: "W" }, role: "given" },
    { t: "arrow", a: add(BA, scale(perp(u), -30)), b: add(BA, add(scale(perp(u), -30), scale(u, 15))), role: "given" },
    { t: "text", p: add(BA, add(scale(perp(u), -36), scale(u, 10))), text: "+s", role: "given" },
  ];
  if (dist(W, Wb) > 0.05) basis.push({ t: "point", p: Wb, label: { letter: "W̄" }, role: "given" });
  const steps: Step[] = [];
  steps.push({
    chip: "Flocke",
    title: "Wozu dient das Verfahren von Flocke?",
    text: [
      `Zweck: zulässigen Bereich für den Kurvenscheibendrehpunkt A0 bestimmen, damit ein möglichst kleiner Grundkreisradius gewählt werden kann, ohne μmin zu unterschreiten.`,
      `Nötig: Weg des Gelenks B am Abtriebsglied, Drehzahl (und Drehsinn) der Kurvenscheibe, größte Geschwindigkeit in den Wendepunkten, kleinster zulässiger Übertragungswinkel μmin.`,
      `Richtwert aus der Übung: μmin ≥ 45° für Rollenhebel und n ≤ 30 1/min, sonst μmin ≥ 60°.`,
    ],
    rechnung: [`ω = 2π·n/60 = ${f(om, 3)} s⁻¹`, `Mv = M/ω = 1/(${f(k, 0)}·${f(om, 3)} s⁻¹) = ${f(1 / k / om, 2)} mmz/(mm/s)`, ...extra],
    shapes: basis,
    tools: [],
    focus: [BA, BB],
  });
  const r = flockeSchritte(wenden, sOm, mu, om, k, typ);
  steps.push(...r.steps);
  let { keile, poly } = r;
  const achse = scale(u, -sTyp);
  if (pendel) {
    // Rastlagen: Geschwindigkeit 0 → „Pfeilspitze“ = Rollenmittelpunkt selbst; μmin gegen die Querrichtung antragen.
    const rast = [BA, BB].map((p) => keil({ W: p, vdir: u, lz: 0, achse }, sOm, mu));
    const rs: Shape[] = [];
    for (const K of rast) for (const rr of K.ränder) rs.push({ t: "line", l: lineAtAngle(K.T, angleOf({ x: 0, y: 0 }, rr)), role: "help" });
    const q = perp(u);
    steps.push({
      chip: "Flocke",
      title: "μmin auch in den Rastlagen BA und BB",
      text: [
        `Bei der pendelnden Kurvenscheibe fallen die gedrehten Vektoren von Hubanstieg und Hubabstieg aufeinander. Der Keil an der Pfeilspitze ist dann nur einseitig begrenzt.`,
        `In den Rastlagen ist die Geschwindigkeit 0, die „Pfeilspitze“ liegt im Rollenmittelpunkt selbst. Darum in BA und BB eine Querlinie (senkrecht zur Stößelachse) zeichnen und von ihr aus ${g(mu)} nach beiden Seiten antragen.`,
        `A0 muss in allen Keilen liegen (Musterlösung Übungsklausur 1 und 2, Aufgabe 6 d).`,
      ],
      shapes: [...rs, { t: "seg", a: add(BA, scale(q, -25 / k)), b: add(BA, scale(q, 25 / k)), role: "help" }, { t: "seg", a: add(BB, scale(q, -25 / k)), b: add(BB, scale(q, 25 / k)), role: "help" }],
      tools: [{ t: "geodreieck", origin: BA, dir: angleOf({ x: 0, y: 0 }, q), mark: mu }, { t: "geodreieck", origin: BB, dir: angleOf({ x: 0, y: 0 }, q), mark: mu }],
      focus: [BA, BB, ...keile.map((x) => x.T)],
    });
    keile = [...keile, ...rast];
    poly = bereich(keile, W);
  }
  const bf = bereichFormen(poly, W, achse);
  if (poly.length < 3) return { steps, results: [], lengths: [], error: "Kein zulässiger Bereich für A0." };
  const apex = poly.reduce((best, p) => (dist(p, W) < dist(best, W) ? p : best));
  steps.push({
    chip: "Ergebnis",
    title: `Zulässiger Bereich für A0 (${typ}-Kurvengetriebe)`,
    text: [
      `Überlappung der Keile beider Pfeile schraffieren: dort ist μ ≥ ${g(mu)} im An- und Abstieg.`,
      `${typ === "F" ? "Unterhalb (auf der Seite von BA): F-Kurvengetriebe, die Rolle läuft im Hubanstieg von A0 weg." : "Oberhalb (auf der Seite von BB): P-Kurvengetriebe, die Rolle läuft im Hubanstieg auf A0 zu."} Der gegenüberliegende Bereich ist der des ${typ === "F" ? "P" : "F"}-Kurvengetriebes.`,
    ],
    shapes: [...bf, { t: "text", p: add(apex, scale(achse, 22)), text: `${typ}-Kurvengetriebe`, role: "result", size: 0.7 }],
    tools: [],
    focus: [W, ...keile.map((q) => q.T), apex, add(apex, scale(achse, 30))],
  });
  // c) A0 auf der Achse mit Versetzung e (kleinste Kurvenscheibe)
  const nR = rotate(u, { x: 0, y: 0 }, -90);
  const achsLinie: Line = { p: add(W, scale(nR, -e / k)), d: achse };
  // Eintritt der Linie in den Bereich (nächster Punkt zu W)
  let best: Vec | null = null;
  for (const K of keile) for (const rr of K.ränder) {
    const den = cross(achsLinie.d, rr);
    if (Math.abs(den) < 1e-12) continue;
    const t = cross(sub(K.T, achsLinie.p), rr) / den;
    const p = add(achsLinie.p, scale(achsLinie.d, t));
    if (t >= -1e-9 && imBereich(poly, p, 1e-4) && (!best || dist(p, achsLinie.p) < dist(best, achsLinie.p))) best = p;
  }
  const results: Result[] = [{ label: { letter: "W" }, p: W, text: "Wendepunkt" }];
  const werte = [{ name: "Vektorlänge ṽzAn / ṽzAb", wert: `${mm(wenden[0].wd.lz)} / ${mm(wenden[1].wd.lz)}` }];
  const lengths: { name: string; mm: number }[] = [];
  if (best) {
    const A0 = best;
    const rmax = Math.max(dist(A0, BA), dist(A0, BB)) * k;
    const rmin = Math.min(dist(A0, BA), dist(A0, BB)) * k;
    const far = dist(A0, BA) > dist(A0, BB) ? BA : BB;
    const near = far === BA ? BB : BA;
    const sG = Math.abs(dot(sub(A0, near), u)) * k;
    steps.push({
      chip: "Ergebnis",
      title: `A0 für e = ${f(e, 1)} mm und kleinste Kurvenscheibe`,
      text: [
        e === 0 ? `Zentrische Führung: Die Stößelachse (Gerade BABB) verlängern, bis sie in den Bereich eintritt.` : `Parallele zur Stößelachse im Abstand |e| = ${mm(Math.abs(e))} zeichnen (A0 liegt ${e > 0 ? "links" : "rechts"} der Stößelachse) und verlängern, bis sie in den Bereich eintritt.`,
        `Möglichst kleine Kurvenscheibe: A0 auf den Eintrittspunkt, also so nah wie möglich an die Bahn von B.`,
        `Größter Radius der Rollenmittelpunktsbahn: rmax = A0${far === BB ? "BB" : "BA"} mit dem Geodreieck messen.`,
      ],
      rechnung: [`rmax = A0${far === BB ? "BB" : "BA"} = ${f(rmax, 1)} mm`, `rG = ${f(rmin, 1)} mm (Abstand zur Rast ${far === BB ? "BA" : "BB"})`, ...(e !== 0 ? [`sG = ${f(sG, 1)} mm (Abstand von A0 zur Rastlage längs der Stößelachse), e = ${f(e, 1)} mm`] : [])],
      shapes: [
        { t: "line", l: achsLinie, role: "help" },
        { t: "point", p: A0, label: { letter: "A", sub: "0" }, role: "result" },
        { t: "seg", a: A0, b: far, role: "result", dashed: true },
      ],
      tools: [{ t: "lineal", a: A0, b: far }],
      focus: [A0, BA, BB, ...keile.map((q) => q.T)],
    });
    results.push({ label: { letter: "A", sub: "0" }, p: A0, text: "Kurvenscheibendrehpunkt" });
    lengths.push({ name: "rmax", mm: rmax }, { name: "rG", mm: rmin });
    werte.push({ name: "rmax", wert: `${f(rmax, 1)} mm` }, { name: "rG", wert: `${f(rmin, 1)} mm` }, { name: "sG", wert: `${f(sG, 1)} mm` });
  } else {
    steps.push({ chip: "Ergebnis", title: "Achse trifft den Bereich nicht", text: [`Die Gerade im Abstand e = ${mm(e)} trifft den zulässigen Bereich nicht. Wähle ein anderes e.`], shapes: [{ t: "line", l: achsLinie, role: "help" }], tools: [], focus: [W, apex] });
  }
  return { steps, results, lengths, werte };
}
