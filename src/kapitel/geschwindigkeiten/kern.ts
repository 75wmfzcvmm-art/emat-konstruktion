/**
 * Bausteine für das Kapitel Geschwindigkeiten (EMAT, 7./8. Übung):
 *  - Geschwindigkeit eines Kurbelpunktes (v = ω · r)
 *  - Momentanpol als Schnitt zweier Polstrahlen (Lote auf bekannte Geschwindigkeiten / Polgeraden)
 *  - Methode der gedrehten Geschwindigkeiten (Parallelen durch die Spitzen, Schnitt mit Polstrahlen)
 *  - Satz von Euler (v_B = v_A + v_BA) als Geschwindigkeitsplan am Punkt
 *  - Punkt mit vorgegebener Bahntangente
 *
 * Koordinaten in Papier-mm, y nach oben. Geschwindigkeiten:
 *  v  = echte Geschwindigkeit in mm/s (Länge in echten mm, also Papier-mm · Maßstabszahl m)
 *  d  = gezeichneter Pfeil von v in Papier-mm (d = Mv · v)
 *  g  = gedrehte Geschwindigkeit ṽ: d um 90° im Drehsinn des Antriebs gedreht (wie in der Übung:
 *       bei ω10 > 0 gegen, bei ω10 < 0 im Uhrzeigersinn; ṽ eines Kurbelpunktes zeigt dann immer zum Drehpunkt).
 */
import type { Vec, Step, Shape, Tool, Label, Result, Role } from "../types";
import { add, sub, scale, cross, dot, len, dist, norm, perp, angleOf, fmt } from "../../geometry/vec";
import { type Line, intersect } from "../../geometry/primitives";
import { pretty } from "../../geometry/recipe";

export type Pkt = { p: Vec; l: Label };
export const lab = (letter: string, sub?: string, sup?: string): Label => ({ letter, sub, sup });
export const P = (p: Vec, letter: string, sub?: string): Pkt => ({ p, l: lab(letter, sub) });

/** Maßstäbe: m = Maßstabszahl (M 1:m), kv = Zeichen-mm je mm/s, s = Drehsinn für das Drehen um 90°. */
export type Massstab = {
  m: number;
  kv: number;
  s: 1 | -1;
  /** Betrag der Antriebs-Winkelgeschwindigkeit (für den Text bei Mv = M/ω). */
  omega: number;
  omegaName: string;
  /** "mw" = Mv = M/ω, "frei" = Mv als Zahl. */
  art: "mw" | "frei";
};

export function massstab(art: "mw" | "frei", m: number, omega: number, kvFrei: number, omegaName = "ω₁₀"): Massstab | string {
  if (!(m > 0)) return "Der Maßstab muss größer als 0 sein (z. B. 20 für M = 1:20).";
  if (!Number.isFinite(omega) || omega === 0) return "Die Winkelgeschwindigkeit des Antriebs darf nicht 0 sein (Vorzeichen: + gegen den Uhrzeigersinn).";
  const s: 1 | -1 = omega > 0 ? 1 : -1;
  if (art === "mw") return { m, kv: 1 / (Math.abs(omega) * m), s, omega: Math.abs(omega), omegaName, art };
  if (!(kvFrei > 0)) return "Der Geschwindigkeitsmaßstab Mv muss größer als 0 sein (Zeichen-mm je mm/s).";
  return { m, kv: kvFrei, s, omega: Math.abs(omega), omegaName, art };
}

// ---------- Texthelfer ----------

export const mm = (x: number) => `${fmt(x)} mm`;
export const P_ = (l: Label) => pretty(l);
export function mms(v: number): string {
  const a = Math.abs(v);
  const t = `${fmt(v, a < 10 ? 2 : 1)} mm/s`;
  return a >= 1000 ? `${t} = ${fmt(v / 1000, 2)} m/s` : t;
}
export const sinn = (s: number) => (s > 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn");
export const subN = (l: Label) => l.letter + (l.sub ?? "");
export const vL = (l: Label): Label => ({ letter: "v", sub: l.letter + (l.sub ?? "") });
export const gL = (l: Label): Label => ({ letter: "ṽ", sub: l.letter + (l.sub ?? "") });
/** Text für den Geschwindigkeitsmaßstab. */
export function mvText(M: Massstab): string {
  if (M.art === "mw") return `Mv = M/${M.omegaName}: für Punkte der Kurbel ist |ṽ| genau der Abstand zum Drehpunkt auf dem Blatt; alle anderen ṽ ergeben sich aus der Konstruktion`;
  return `Mv = ${fmt(M.kv, 2)} mm je mm/s (1 mm Pfeil ≙ ${fmt(1 / M.kv, 2)} mm/s)`;
}
/** Zeichenlänge → echte Geschwindigkeit, als Rechenzeile. */
export function vZeile(M: Massstab, name: Label, lenMM: number): string {
  const v = lenMM / M.kv;
  const G = P_(gL(name)), V = P_(vL(name));
  if (M.art === "mw") {
    const mt = M.m !== 1 ? ` · ${fmt(M.m, 0)}` : "";
    return `${V} = |${M.omegaName}| · |${G}|${M.m !== 1 ? " · m" : ""} = ${fmt(M.omega, 2)} s⁻¹ · ${mm(lenMM)}${mt} = ${mms(v)}`;
  }
  return `${V} = |${G}| / Mv = ${mm(lenMM)} / ${fmt(M.kv, 2)} mm/(mm/s) = ${mms(v)}`;
}

// ---------- Geschwindigkeit eines Punktes ----------

/** Bekannte Geschwindigkeit eines Punktes: echt (v), gezeichnet (d), gedreht (g) und die Pfeilspitzen. */
export type G = { pt: Pkt; v: Vec; d: Vec; g: Vec; tip: Vec; dtip: Vec };

export const rot90 = (a: Vec, s: number): Vec => (s > 0 ? perp(a) : scale(perp(a), -1));

export function ausV(M: Massstab, pt: Pkt, v: Vec): G {
  const d = scale(v, M.kv);
  const g = rot90(d, M.s);
  return { pt, v, d, g, tip: add(pt.p, g), dtip: add(pt.p, d) };
}
export function ausGedreht(M: Massstab, pt: Pkt, tip: Vec): G {
  const g = sub(tip, pt.p);
  const d = rot90(g, -M.s);
  return { pt, v: scale(d, 1 / M.kv), d, g, tip, dtip: add(pt.p, d) };
}
/** Fester Punkt (Gestellgelenk): Geschwindigkeit 0, Spitze von ṽ liegt im Punkt selbst. */
export const fest = (M: Massstab, pt: Pkt): G => ausV(M, pt, { x: 0, y: 0 });

/** Ein Punkt X dreht mit ω um X0 (echte Geschwindigkeit in mm/s, Längen mit Maßstab m). */
export function drehV(M: Massstab, X0: Vec, X: Vec, omega: number): Vec {
  return scale(perp(sub(X, X0)), omega * M.m);
}

/** Winkelgeschwindigkeit eines Gliedes aus Pol P und der Geschwindigkeit eines Punktes (vorzeichenrichtig). */
export function omegaAusPol(M: Massstab, P: Vec, Z: G): number {
  const r = scale(sub(Z.pt.p, P), M.m);
  const rr = dot(r, r);
  return rr < 1e-12 ? 0 : cross(r, Z.v) / rr;
}

// ---------- Baukasten für die Lösung ----------

export class Bau {
  steps: Step[] = [];
  results: Result[] = [];
  lengths: { name: string; mm: number }[] = [];
  werte: { name: string; wert: string }[] = [];
  error?: string;
  private mitte: Vec;
  private groesse: number;

  constructor(public M: Massstab, gegeben: Vec[]) {
    const xs = gegeben.map((p) => p.x), ys = gegeben.map((p) => p.y);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    this.mitte = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
    this.groesse = Math.max(x1 - x0, y1 - y0, 20);
  }

  /** Liegt der Punkt weit außerhalb der Zeichnung (nicht in die Ansicht zoomen)? */
  fern(p: Vec | null | undefined): boolean {
    return !p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || dist(p, this.mitte) > 1.2 * this.groesse + 80;
  }
  fokus(pts: (Vec | null | undefined)[]): Vec[] {
    return pts.filter((p): p is Vec => !this.fern(p));
  }
  step(s: Omit<Step, "focus"> & { focus: (Vec | null | undefined)[] }) {
    this.steps.push({ ...s, focus: this.fokus(s.focus) });
  }
  fail(msg: string) {
    if (!this.error) this.error = msg;
  }
  ergebnis(l: Label, p: Vec, text: string) {
    this.results.push({ label: l, p, text });
  }
  wert(name: string, wert: string) {
    this.werte.push({ name, wert });
  }
  solution() {
    return { steps: this.steps, results: this.results, lengths: this.lengths, werte: this.werte, error: this.error };
  }
}

// ---------- Formen ----------

export const lineDir = (p: Vec, d: Vec): Line => ({ p, d: norm(d) });
export const pt = (p: Pkt, role: Role = "given"): Shape => ({ t: "point", p: p.p, label: p.l, role });
export const seg = (a: Vec, b: Vec, role: "link" | "help" | "given" = "link", dashed = false): Shape => ({ t: "seg", a, b, role, dashed });
export const pfeilG = (G: G): Shape => ({ t: "arrow", a: G.pt.p, b: G.tip, role: "velocity", label: gL(G.pt.l), dashed: true });
export const pfeilV = (G: G): Shape => ({ t: "arrow", a: G.pt.p, b: G.dtip, role: "velocity", label: vL(G.pt.l) });
/** Gerade, aber nur wenn sie nicht entartet ist. */
export const gerade = (p: Vec, d: Vec, role: "help" | "bisector" | "result" = "help"): Shape[] => (len(d) < 1e-9 ? [] : [{ t: "line", l: lineDir(p, d), role }]);

// ---------- Konstruktionsschritte ----------

/** Geschwindigkeit eines Punktes X, der mit ω um X0 dreht (Kurbel / angetriebene Schwinge). */
export function kurbelSchritt(
  b: Bau, X0: Pkt, X: Pkt, omega: number, oName: string, glied: string,
  zeige: { v: boolean; g: boolean },
): G {
  const M = b.M;
  const v = drehV(M, X0.p, X.p, omega);
  const G = ausV(M, X, v);
  const r = dist(X0.p, X.p);
  const vb = len(v);
  const X0s = P_(X0.l), Xs = P_(X.l), V = P_(vL(X.l)), Gs = P_(gL(X.l));
  const rechnung = [
    `${V} = |${oName}| · ${X0s}${Xs}${M.m !== 1 ? " · m" : ""} = ${fmt(Math.abs(omega), 2)} s⁻¹ · ${mm(r)}${M.m !== 1 ? ` · ${fmt(M.m, 0)}` : ""} = ${mms(vb)}`,
    M.art === "mw"
      ? `Pfeillänge (Mv = M/${oName === M.omegaName ? oName : M.omegaName}): ${fmt(len(G.d))} mm${Math.abs(len(G.d) - r) < 0.05 ? ` = ${X0s}${Xs}` : ""}`
      : `Pfeillänge = Mv · ${V} = ${fmt(M.kv, 2)} mm/(mm/s) · ${mms(vb)} = ${mm(len(G.d))}`,
  ];
  const text: string[] = [];
  const shapes: Shape[] = [seg(X0.p, X.p, "link")];
  const tools: Tool[] = [];
  if (zeige.v) {
    text.push(
      `${Xs} dreht um ${X0s} (${glied}), also steht ${V} senkrecht auf ${X0s}${Xs} und zeigt in Drehrichtung (${sinn(omega)}).`,
      `Geodreieck mit dem Nullpunkt auf ${Xs} und der Mittellinie auf ${X0s}${Xs} legen, an der langen Kante ${mm(len(G.d))} abtragen und den Pfeil ${V} zeichnen.`,
    );
    shapes.push(pfeilV(G));
    tools.push({ t: "geodreieck", origin: X.p, dir: angleOf(X.p, G.dtip), mark: 90 * Math.sign(omega) });
  }
  if (zeige.g) {
    const spitzeInX0 = dist(G.tip, X0.p) < 0.05;
    text.push(
      `Gedrehte Geschwindigkeit ${Gs}: ${V} um 90° ${sinn(M.s)} drehen (immer im Drehsinn des Antriebs). ${Gs} liegt dann auf ${Xs}${X0s} und zeigt ${dot(G.g, sub(X0.p, X.p)) > 0 ? "zum Drehpunkt" : "vom Drehpunkt weg"}.`,
      spitzeInX0
        ? `Wegen Mv = M/ω ist ${Gs} genau die Strecke ${Xs}${X0s}: die Spitze liegt in ${X0s}. Pfeil von ${Xs} nach ${X0s} zeichnen.`
        : `Zirkel auf ${mm(len(G.g))} öffnen, in ${Xs} einstechen und auf der Geraden ${Xs}${X0s} abtragen. Pfeil ${Gs} zeichnen.`,
    );
    shapes.push(pfeilG(G));
    if (!spitzeInX0) tools.push({ t: "zirkel", center: X.p, r: len(G.g), at: angleOf(X.p, G.tip) });
    else tools.push({ t: "lineal", a: X.p, b: X0.p });
  }
  b.step({
    chip: "Geschwindigkeit",
    title: `${zeige.g && !zeige.v ? Gs : V} – ${glied}`,
    text,
    rechnung,
    shapes,
    tools,
    focus: [X0.p, X.p, G.tip, G.dtip],
  });
  b.lengths.push({ name: `${zeige.g && !zeige.v ? Gs : V} (Pfeil)`, mm: len(G.d) });
  b.wert(V, mms(vb));
  return G;
}

/** Momentanpol als Schnitt zweier Polstrahlen. Gibt null zurück, wenn sie parallel sind. */
export function polSchritt(
  b: Bau, Pl: Label, s1: { p: Vec; d: Vec; text: string }, s2: { p: Vec; d: Vec; text: string },
  extraText: string[] = [], chip = "Momentanpol",
): Vec | null {
  const Ps = P_(Pl);
  const p = intersect(lineDir(s1.p, s1.d), lineDir(s2.p, s2.d));
  const text = [...extraText, s1.text, s2.text];
  if (!p) {
    text.push(`Die beiden Polstrahlen sind parallel: ${Ps} liegt im Unendlichen, das Glied verschiebt sich momentan rein (alle Punkte gleich schnell).`);
  } else if (b.fern(p)) {
    text.push(`Der Schnittpunkt ${Ps} liegt weit außerhalb des Blattes (etwa ${mm(dist(p, s1.p))} entfernt). Du brauchst ihn nicht: Die Konstruktion unten kommt mit den Polstrahlen aus.`);
  } else {
    text.push(`Der Schnittpunkt ist ${Ps}. Klein einkreisen und beschriften.`);
  }
  const shapes: Shape[] = [...gerade(s1.p, s1.d), ...gerade(s2.p, s2.d)];
  if (p && !b.fern(p)) shapes.push({ t: "point", p, label: Pl, role: "result" });
  b.step({
    chip,
    title: `${chip} ${Ps}`,
    text,
    shapes,
    tools: [
      { t: "lineal", a: s1.p, b: p && !b.fern(p) ? p : add(s1.p, scale(norm(s1.d), 60)) },
      { t: "lineal", a: s2.p, b: p && !b.fern(p) ? p : add(s2.p, scale(norm(s2.d), 60)) },
    ],
    focus: [s1.p, s2.p, p],
  });
  if (p && !b.fern(p)) b.ergebnis(Pl, p, `Momentanpol ${Ps}`);
  return p;
}

export type Art = "schwinge" | "glied" | "zweischlag";

/**
 * Spitze der gedrehten Geschwindigkeit von Z: Parallele zu XZ durch die Spitze von ṽX geschnitten mit
 * der Parallelen zu YZ durch die Spitze von ṽY (bei festem Y ist das der Polstrahl YZ).
 * Liegen X, Y, Z auf einer Geraden (nur Art "glied"), wird stattdessen der Polstrahl PZ genommen.
 */
export function gedrehtSchnitt(X: G, Y: G, Z: Vec, Pol?: Vec | null): Vec | null {
  const dX = sub(Z, X.pt.p), dY = sub(Z, Y.pt.p);
  if (len(dX) < 1e-9) return X.tip;
  if (len(dY) < 1e-9) return Y.tip;
  if (Math.abs(cross(norm(dX), norm(dY))) > 0.02) return intersect(lineDir(X.tip, dX), lineDir(Y.tip, dY));
  if (Pol) {
    const dP = sub(Z, Pol);
    if (len(dP) < 1e-9) return Z;
    return intersect(lineDir(X.tip, dX), lineDir(Pol, dP));
  }
  return null;
}

/** Ein Konstruktionsschritt der Methode der gedrehten Geschwindigkeiten. */
export function gedrehtSchritt(
  b: Bau, X: G, Y: G, Z: Pkt, art: Art,
  o: { Pol?: Vec | null; PolL?: Label; gliedX?: string; gliedY?: string } = {},
): G | null {
  const Xs = P_(X.pt.l), Ys = P_(Y.pt.l), Zs = P_(Z.l);
  const GX = P_(gL(X.pt.l)), GY = P_(gL(Y.pt.l)), GZ = P_(gL(Z.l));
  const tip = gedrehtSchnitt(X, Y, Z.p, o.Pol);
  const kollinear = Math.abs(cross(norm(sub(Z.p, X.pt.p)), norm(sub(Z.p, Y.pt.p)))) <= 0.02;
  if (!tip) {
    b.fail(
      art === "glied"
        ? `${Zs} liegt auf der Geraden ${Xs}${Ys}, und der Pol ist nicht bekannt – ${GZ} lässt sich so nicht konstruieren.`
        : `Die Geraden ${Xs}${Zs} und ${Ys}${Zs} sind parallel (Totlage/Strecklage): ${GZ} ist so nicht bestimmbar.`,
    );
    return null;
  }
  const G = ausGedreht(b.M, Z, tip);
  const text: string[] = [];
  const shapes: Shape[] = [];
  const tools: Tool[] = [];
  const Ps = o.PolL ? P_(o.PolL) : "P";
  const yFest = len(Y.v) < 1e-12 && art === "schwinge";
  if (art === "schwinge") {
    text.push(
      `${Zs} dreht um ${Ys}${o.gliedY ? ` (${o.gliedY})` : ""}: ${GZ} liegt auf dem Polstrahl ${Ys}${Zs}. Lineal an ${Ys} und ${Zs} anlegen und die Gerade über ${Zs} hinaus verlängern.`,
      `${Xs} und ${Zs} liegen auf einem Glied${o.gliedX ? ` (${o.gliedX})` : ""}: Die Spitze von ${GZ} liegt auf der Parallelen zu ${Xs}${Zs} durch die Spitze von ${GX}.`,
      `Geodreieck mit einer Hilfslinie auf ${Xs}${Zs} legen, ohne zu drehen verschieben, bis die Kante durch die Spitze von ${GX} geht, und die Parallele ziehen.`,
      `Schnittpunkt mit dem Polstrahl = Spitze von ${GZ}. Pfeil ${GZ} von ${Zs} aus zeichnen.`,
    );
    shapes.push(...gerade(Y.pt.p, sub(Z.p, Y.pt.p)), ...gerade(X.tip, sub(Z.p, X.pt.p)));
    tools.push({ t: "lineal", a: Y.pt.p, b: tip }, { t: "geodreieck", origin: X.tip, dir: angleOf(X.pt.p, Z.p) });
  } else if (art === "glied" && kollinear) {
    text.push(
      `${Zs} liegt auf der Geraden ${Xs}${Ys}: Die Spitzen der gedrehten Geschwindigkeiten liegen dann alle auf der Parallelen zu ${Xs}${Ys} durch die Spitze von ${GX}.`,
      `Polstrahl ${Ps}${Zs} ziehen (Lineal an ${Ps} und ${Zs}). Sein Schnitt mit dieser Parallelen ist die Spitze von ${GZ}.`,
    );
    if (o.Pol) shapes.push(...gerade(o.Pol, sub(Z.p, o.Pol)));
    shapes.push(...gerade(X.tip, sub(Y.pt.p, X.pt.p)));
    tools.push({ t: "geodreieck", origin: X.tip, dir: angleOf(X.pt.p, Y.pt.p) });
    if (o.Pol) tools.push({ t: "lineal", a: o.Pol, b: tip });
  } else {
    text.push(
      art === "glied"
        ? `${Xs}, ${Ys} und ${Zs} liegen auf einem Glied. Satz von Burmester: Die Spitzen der gedrehten Geschwindigkeiten bilden eine zu ${Xs}${Ys}${Zs} ähnliche Figur.`
        : `${Zs} gehört zu zwei Gliedern: mit ${Xs}${o.gliedX ? ` (${o.gliedX})` : ""} und mit ${Ys}${o.gliedY ? ` (${o.gliedY})` : ""}.`,
      `Parallele zu ${Xs}${Zs} durch die Spitze von ${GX} ziehen (Geodreieck an ${Xs}${Zs} anlegen und parallel verschieben).`,
      yFest
        ? `Polstrahl ${Ys}${Zs} ziehen.`
        : `Parallele zu ${Ys}${Zs} durch die Spitze von ${GY} ziehen.`,
      `Der Schnittpunkt ist die Spitze von ${GZ}. Pfeil von ${Zs} aus zeichnen.`,
    );
    shapes.push(...gerade(X.tip, sub(Z.p, X.pt.p)), ...gerade(Y.tip, sub(Z.p, Y.pt.p)));
    tools.push({ t: "geodreieck", origin: X.tip, dir: angleOf(X.pt.p, Z.p) }, { t: "geodreieck", origin: Y.tip, dir: angleOf(Y.pt.p, Z.p) });
  }
  shapes.push(pfeilG(G));
  const l = len(G.g);
  b.step({
    chip: "Gedrehte Geschw.",
    title: `${GZ} konstruieren`,
    text,
    rechnung: [`|${GZ}| abmessen: ${mm(l)}`, vZeile(b.M, Z.l, l)],
    shapes,
    tools,
    focus: [X.pt.p, X.tip, Y.pt.p, Y.tip, Z.p, tip],
  });
  b.lengths.push({ name: `${GZ} (Pfeil)`, mm: l });
  b.wert(P_(vL(Z.l)), mms(len(G.v)));
  return G;
}

/** Gedrehte Geschwindigkeiten um 90° zurückdrehen (gegen den Drehsinn) → echte Geschwindigkeitspfeile. */
export function zurueckSchritt(b: Bau, Gs: G[]) {
  if (!Gs.length) return;
  const namen = Gs.map((G) => P_(vL(G.pt.l))).join(", ");
  const e = Gs[0];
  b.step({
    chip: "Gedrehte Geschw.",
    title: `Zurückdrehen: ${namen}`,
    text: [
      `Jede gedrehte Geschwindigkeit um 90° ${sinn(-b.M.s)} zurückdrehen (also entgegen der Drehung von vorhin).`,
      `Geodreieck mit dem Nullpunkt auf ${P_(e.pt.l)} und der Mittellinie auf ${P_(gL(e.pt.l))} legen, an der Kante die gleiche Länge abtragen und den Pfeil zeichnen. Genauso für die anderen Punkte.`,
      `Kontrolle: ${namen} steht jeweils senkrecht auf dem Polstrahl, die Längen bleiben gleich.`,
    ],
    shapes: Gs.flatMap((G) => [pfeilG(G), pfeilV(G)]),
    tools: Gs.slice(0, 3).map((G): Tool => ({ t: "geodreieck", origin: G.pt.p, dir: angleOf(G.pt.p, G.tip), mark: -90 * b.M.s })),
    focus: Gs.flatMap((G) => [G.pt.p, G.tip, G.dtip]),
  });
}

/**
 * Satz von Euler als Geschwindigkeitsplan am Punkt Z: v_Z = v_X + v_ZX.
 * v_X wird parallel nach Z verschoben, durch seine Spitze das Lot auf XZ (Wirkungslinie von v_ZX),
 * durch Z die bekannte Wirkungslinie von v_Z. Schnitt = Spitze von v_Z.
 */
export function eulerSchritt(b: Bau, X: G, Z: G, wl: { d: Vec; text: string }, titel = "Kontrolle mit dem Satz von Euler"): number {
  const Xs = P_(X.pt.l), Zs = P_(Z.pt.l);
  const VX = P_(vL(X.pt.l)), VZ = P_(vL(Z.pt.l));
  const zxL: Label = { letter: "v", sub: subN(Z.pt.l) + subN(X.pt.l) };
  const VZX = P_(zxL);
  const a = add(Z.pt.p, X.d); // Spitze des verschobenen v_X
  const tipEuler = intersect(lineDir(a, perp(sub(Z.pt.p, X.pt.p))), lineDir(Z.pt.p, wl.d)) ?? Z.dtip;
  const vzx = sub(Z.d, X.d);
  const lZX = len(vzx);
  const rXZ = dist(X.pt.p, Z.pt.p) * b.M.m;
  const omega = rXZ > 1e-9 ? cross(scale(sub(Z.pt.p, X.pt.p), b.M.m), sub(Z.v, X.v)) / (rXZ * rXZ) : 0;
  const abw = dist(tipEuler, Z.dtip);
  b.step({
    chip: "Satz von Euler",
    title: `${titel}: ${VZ} = ${VX} + ${VZX}`,
    text: [
      `${Xs} und ${Zs} liegen auf einem Glied, also gilt ${VZ} = ${VX} + ${VZX} mit ${VZX} senkrecht auf ${Xs}${Zs}.`,
      `${VX} mit dem Geodreieck parallel nach ${Zs} verschieben (gleiche Richtung, gleiche Länge ${mm(len(X.d))}).`,
      `Durch die Spitze das Lot auf ${Xs}${Zs} zeichnen: Wirkungslinie von ${VZX}.`,
      wl.text,
      `Der Schnittpunkt ist die Spitze von ${VZ}.${abw < 0.5 ? " Sie muss mit dem Ergebnis der gedrehten Geschwindigkeiten übereinstimmen." : ""}`,
    ],
    rechnung: [
      `|${VZX}| abmessen: ${mm(lZX)} → ${VZX} = ${mms(lZX / b.M.kv)}`,
      `ω des Gliedes ${Xs}${Zs} = ${VZX} / ${Xs}${Zs} = ${mms(lZX / b.M.kv)} / ${mm(rXZ)} = ${fmt(omega, 3)} s⁻¹ (${omega >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn"})`,
    ],
    shapes: [
      { t: "arrow", a: Z.pt.p, b: a, role: "transfer", label: vL(X.pt.l) },
      ...gerade(a, perp(sub(Z.pt.p, X.pt.p))),
      ...gerade(Z.pt.p, wl.d),
      { t: "arrow", a, b: tipEuler, role: "help", label: zxL },
      { t: "arrow", a: Z.pt.p, b: tipEuler, role: "velocity", label: vL(Z.pt.l) },
    ],
    tools: [
      { t: "geodreieck", origin: Z.pt.p, dir: angleOf(X.pt.p, X.dtip) },
      { t: "geodreieck", origin: a, dir: angleOf(X.pt.p, Z.pt.p), mark: 90 },
    ],
    focus: [Z.pt.p, a, tipEuler],
  });
  return omega;
}

/** Punkt K auf der Geraden XY, dessen Bahntangente unter dem Winkel beta verläuft (90° = senkrecht). */
export function bahntangenteSchritt(b: Bau, Pol: Vec, PolL: Label, X: Pkt, Y: Pkt, beta: number, Kl: Label): Vec | null {
  const r = (beta * Math.PI) / 180;
  const t = { x: Math.cos(r), y: Math.sin(r) };
  const n = perp(t);
  const K = intersect(lineDir(X.p, sub(Y.p, X.p)), lineDir(Pol, n));
  const Ps = P_(PolL), Ks = P_(Kl), Xs = P_(X.l), Ys = P_(Y.l);
  const richtung = Math.abs(((beta % 180) + 180) % 180 - 90) < 1e-6 ? "senkrecht" : Math.abs(((beta % 180) + 180) % 180) < 1e-6 ? "waagerecht" : `unter ${fmt(beta)}° zur Waagerechten`;
  const nRicht = Math.abs(((beta % 180) + 180) % 180 - 90) < 1e-6 ? "waagerecht" : Math.abs(((beta % 180) + 180) % 180) < 1e-6 ? "senkrecht" : `unter ${fmt(beta + 90)}°`;
  if (!K) {
    b.fail(`Der Polstrahl durch ${Ps} senkrecht zur gewünschten Bahntangente ist parallel zu ${Xs}${Ys}: Es gibt keinen solchen Punkt ${Ks}.`);
    return null;
  }
  b.step({
    chip: "Bahntangente",
    title: `Punkt ${Ks} mit ${richtung}r Bahntangente`,
    text: [
      `Die Bahntangente (= Richtung von ${P_(vL(Kl))}) steht immer senkrecht auf dem Polstrahl ${Ps}${Ks}.`,
      `Soll die Bahntangente ${richtung} sein, muss der Polstrahl ${nRicht} verlaufen.`,
      `Geodreieck mit dem Nullpunkt auf ${Ps} anlegen und die Gerade durch ${Ps} ${nRicht} zeichnen.`,
      `Gerade ${Xs}${Ys} mit dem Lineal verlängern. Der Schnittpunkt ist ${Ks}.`,
    ],
    shapes: [...gerade(Pol, n), ...gerade(X.p, sub(Y.p, X.p)), { t: "point", p: K, label: Kl, role: "result" }],
    tools: [{ t: "geodreieck", origin: Pol, dir: angleOf({ x: 0, y: 0 }, n), mark: 90 }, { t: "lineal", a: X.p, b: K }],
    focus: [Pol, X.p, Y.p, K],
  });
  b.ergebnis(Kl, K, `Punkt ${Ks}: Bahntangente ${richtung}`);
  return K;
}

/** Winkelgeschwindigkeit eines Gliedes aus Pol und einem Punkt, als Rechenschritt. */
export function omegaSchritt(b: Bau, Pol: Vec, PolL: Label, Z: G, oName: string): number {
  const w = omegaAusPol(b.M, Pol, Z);
  const r = dist(Pol, Z.pt.p);
  b.step({
    chip: "Rechnung",
    title: `Winkelgeschwindigkeit ${oName}`,
    text: [
      `Das Glied dreht momentan um ${P_(PolL)}: ${P_(vL(Z.pt.l))} = ${oName} · ${P_(PolL)}${P_(Z.pt.l)}.`,
      `Strecke ${P_(PolL)}${P_(Z.pt.l)} abmessen und ${P_(vL(Z.pt.l))} einsetzen. Vorzeichen: dreht ${P_(vL(Z.pt.l))} um ${P_(PolL)} gegen den Uhrzeigersinn → positiv.`,
    ],
    rechnung: [
      `${P_(PolL)}${P_(Z.pt.l)} = ${mm(r)}${b.M.m !== 1 ? ` (echt ${mm(r * b.M.m)})` : ""}`,
      `${oName} = ${P_(vL(Z.pt.l))} / ${P_(PolL)}${P_(Z.pt.l)} = ${mms(len(Z.v))} / ${mm(r * b.M.m)} = ${w >= 0 ? "+" : "−"}${fmt(Math.abs(w), 3)} s⁻¹`,
    ],
    shapes: [seg(Pol, Z.pt.p, "help", true), { t: "point", p: Pol, label: PolL, role: "result" }],
    tools: [{ t: "lineal", a: Pol, b: Z.pt.p }],
    focus: [Pol, Z.pt.p, Z.dtip],
  });
  b.wert(oName, `${w >= 0 ? "+" : "−"}${fmt(Math.abs(w), 3)} s⁻¹`);
  return w;
}

/** „Gegeben“-Schritt: Punkte und Glieder einzeichnen. */
export function gegebenSchritt(b: Bau, punkte: Pkt[], glieder: [Vec, Vec][], text: string[], extra: Shape[] = []) {
  b.step({
    chip: "Gegeben",
    title: "Gegebenes einzeichnen",
    text,
    shapes: [...glieder.map(([a, c]) => seg(a, c, "link")), ...punkte.map((p) => pt(p, "given")), ...extra],
    tools: [],
    focus: punkte.map((p) => p.p),
  });
}

/** Bekannte Geschwindigkeiten um 90° im Drehsinn drehen (Vorbereitung für die gedrehten Geschwindigkeiten). */
export function drehenSchritt(b: Bau, Gs: G[]) {
  const e = Gs[0];
  b.step({
    chip: "Gedrehte Geschw.",
    title: `Gedreht: ${Gs.map((G) => P_(gL(G.pt.l))).join(", ")}`,
    text: [
      `Alle bekannten Geschwindigkeiten um 90° ${sinn(b.M.s)} drehen (immer derselbe Drehsinn, hier der des Antriebs).`,
      `Geodreieck mit dem Nullpunkt auf ${P_(e.pt.l)} und der Mittellinie auf ${P_(vL(e.pt.l))} legen, senkrecht dazu dieselbe Länge (${mm(len(e.d))}) abtragen. Genauso für die anderen Punkte.`,
      `Die gedrehten Pfeile liegen auf den Polstrahlen (zeigen zum Pol oder von ihm weg).`,
    ],
    shapes: Gs.flatMap((G) => [pfeilV(G), pfeilG(G)]),
    tools: Gs.slice(0, 3).map((G): Tool => ({ t: "geodreieck", origin: G.pt.p, dir: angleOf(G.pt.p, G.dtip), mark: 90 * b.M.s })),
    focus: Gs.flatMap((G) => [G.pt.p, G.tip, G.dtip]),
  });
}

/**
 * Satz von Euler für einen Gelenkpunkt Z zwischen zwei Gliedern mit bekannten Punkten X und Y:
 * v_Z = v_X + v_ZX = v_Y + v_ZY (Geschwindigkeitsplan am Punkt Z).
 */
export function eulerZweischlagSchritt(b: Bau, X: G, Y: G, Z: Pkt): G | null {
  const Xs = P_(X.pt.l), Ys = P_(Y.pt.l), Zs = P_(Z.l);
  const VX = P_(vL(X.pt.l)), VY = P_(vL(Y.pt.l)), VZ = P_(vL(Z.l));
  const zx: Label = { letter: "v", sub: subN(Z.l) + subN(X.pt.l) }, zy: Label = { letter: "v", sub: subN(Z.l) + subN(Y.pt.l) };
  const ax = add(Z.p, X.d), ay = add(Z.p, Y.d);
  const tip = intersect(lineDir(ax, perp(sub(Z.p, X.pt.p))), lineDir(ay, perp(sub(Z.p, Y.pt.p))));
  if (!tip) {
    b.fail(`${Xs}${Zs} und ${Ys}${Zs} sind parallel (Strecklage): Die Wirkungslinien schneiden sich nicht, ${VZ} ist so nicht bestimmbar.`);
    return null;
  }
  const G = ausV(b.M, Z, scale(sub(tip, Z.p), 1 / b.M.kv));
  b.step({
    chip: "Satz von Euler",
    title: `${VZ} = ${VX} + ${P_(zx)} = ${VY} + ${P_(zy)}`,
    text: [
      `${Zs} liegt mit ${Xs} auf einem Glied und mit ${Ys} auf einem anderen. Für beide gilt der Satz von Euler; ${P_(zx)} steht senkrecht auf ${Xs}${Zs}, ${P_(zy)} senkrecht auf ${Ys}${Zs}.`,
      `${VX} parallel nach ${Zs} verschieben (Geodreieck anlegen, verschieben, gleiche Länge ${mm(len(X.d))}). Durch die Spitze das Lot auf ${Xs}${Zs} zeichnen.`,
      `${VY} ebenso nach ${Zs} verschieben (${mm(len(Y.d))}). Durch die Spitze das Lot auf ${Ys}${Zs} zeichnen.`,
      `Die beiden Lote schneiden sich in der Spitze von ${VZ}. Pfeil von ${Zs} aus zeichnen.`,
    ],
    rechnung: [
      `Grundgleichung: ${VZ} = ${VX} + ${P_(zx)} = ${VY} + ${P_(zy)}`,
      `Betrag: ${VX} = ${mms(len(X.v))}, ${VY} = ${mms(len(Y.v))}; Richtung ${P_(zx)} ⊥ ${Xs}${Zs}, ${P_(zy)} ⊥ ${Ys}${Zs}`,
      `|${VZ}| abmessen: ${mm(len(G.d))} → ${VZ} = ${mm(len(G.d))} / ${fmt(b.M.kv, 2)} mm/(mm/s) = ${mms(len(G.v))}`,
    ],
    shapes: [
      { t: "arrow", a: Z.p, b: ax, role: "transfer", label: vL(X.pt.l) },
      { t: "arrow", a: Z.p, b: ay, role: "transfer", label: vL(Y.pt.l) },
      ...gerade(ax, perp(sub(Z.p, X.pt.p))),
      ...gerade(ay, perp(sub(Z.p, Y.pt.p))),
      { t: "arrow", a: ax, b: tip, role: "help", label: zx },
      { t: "arrow", a: ay, b: tip, role: "help", label: zy },
      pfeilV(G),
    ],
    tools: [
      { t: "geodreieck", origin: ax, dir: angleOf(X.pt.p, Z.p), mark: 90 },
      { t: "geodreieck", origin: ay, dir: angleOf(Y.pt.p, Z.p), mark: 90 },
    ],
    focus: [Z.p, ax, ay, tip],
  });
  b.lengths.push({ name: `${VZ} (Pfeil)`, mm: len(G.d) });
  b.wert(VZ, mms(len(G.v)));
  return G;
}
