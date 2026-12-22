/**
 * Geschwindigkeits- und Beschleunigungsplan wie in der 9./10. Übung (EMAT, IGMR):
 * Bekannte Vektoren werden maßstäblich aneinandergehängt, durch die Spitze der Kette wird
 * die Wirkungslinie (WL) des unbekannten Anteils gelegt, von der anderen Seite der
 * Grundgleichung ebenso – der Schnittpunkt der beiden WL liefert die unbekannten Beträge.
 *
 * Alle Vektoren physikalisch (mm/s bzw. mm/s²), Lagen in Papier-mm (y nach oben).
 * Maßstab k: 1 mm Pfeillänge ≙ k mm/s (bzw. mm/s²).
 */
import { type Vec, add, sub, scale, len, norm, angleOf, cross, dist, fmt, perp } from "../../geometry/vec";
import { intersect } from "../../geometry/primitives";
import type { Label, Shape, Step, Tool } from "../types";

export const K_MM = 25.4 / 72;
/** PDF-Koordinaten (pt, y nach unten) → Papier-mm (y nach oben, Ursprung linke untere Blattecke). */
export const pt = (x: number, y: number, hoehe = 842): Vec => ({ x: x * K_MM, y: (hoehe - y) * K_MM });

export const sinn = (w: number) => (w >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn");
export const mm = (x: number) => `${fmt(x)} mm`;
export const f2 = (x: number) => {
  const a = Math.abs(x);
  if (a === 0 || a >= 0.1) return fmt(x, 2);
  // sehr kleine Werte (z. B. ω = 0,052 s⁻¹ in Übungsklausur 2): drei gültige Ziffern
  return fmt(x, Math.min(8, 2 - Math.floor(Math.log10(a))));
};
/** Betrag mit sinnvoller Stellenzahl: unter 1 drei gültige Ziffern, sonst eine Nachkommastelle. */
export const fz = (x: number) => (Math.abs(x) >= 1 || x === 0 ? fmt(x) : f2(x));

/** Richtung eines Anteils, bezogen auf die Strecke a→b (Namen für den Text). */
export type Ref = { art: "par" | "senk"; a: Vec; b: Vec; an: string; bn: string };

export type Komp = {
  /** Name im Text, z. B. "a_An". */
  name: string;
  lab: Label;
  /** bekannt: physikalischer Vektor */
  vec?: Vec;
  /** unbekannt: Richtung der Wirkungslinie */
  dir?: Vec;
  /** Betragsformel wie in der Tabelle, z. B. "v_A²/A₀A" */
  formel: string;
  /** Richtung wie in der Tabelle, z. B. "A → A₀" oder "⊥ AA₀" */
  richtung: string;
  ref?: Ref;
  /** Der Pfeil steht schon an diesem Punkt und wird nur parallel verschoben. */
  kopie?: string;
  /** Zusatz zum Richtungssinn, z. B. "in Drehrichtung von ω₁₀". */
  sinnText?: string;
};

export type PlanErgebnis = {
  steps: Step[];
  /** Spitze des Ergebnispfeils (Papier) */
  X: Vec;
  /** unbekannter Anteil links / rechts (physikalisch) */
  uL: Vec;
  uR: Vec;
  /** Ergebnisvektor (physikalisch) */
  erg: Vec;
  /** gezeichnete Pfeile (Papier), zum Nachmessen in Tests */
  pfeile: { name: string; a: Vec; b: Vec }[];
};

function refText(r: Ref, linie = false): string {
  if (r.art === "par") return `Geodreieck mit einer Hilfslinie auf ${r.an}${r.bn} ausrichten und parallel ${linie ? "an den Punkt" : "an den Pfeilanfang"} schieben`;
  return `Geodreieck so legen, dass die Mittellinie (90°-Linie) parallel zu ${r.an}${r.bn} liegt, dann an der langen Kante zeichnen`;
}

function richtungZeile(k: Komp, d: Vec): string {
  const dir = angleOf({ x: 0, y: 0 }, d);
  const base = k.ref ? `: ${refText(k.ref)}` : "";
  return `Richtung ${k.richtung}${base}. Kontrolle: der Pfeil zeigt unter ${fmt(dir)}° gegen die x-Achse.`;
}

const wl = (p: Vec, d: Vec, X: Vec, extra = 18): Shape => {
  const u = norm(d);
  const t = (X.x - p.x) * u.x + (X.y - p.y) * u.y;
  const t0 = Math.min(0, t) - extra, t1 = Math.max(0, t) + extra;
  return { t: "seg", a: add(p, scale(u, t0)), b: add(p, scale(u, t1)), role: "help", dashed: true };
};

/**
 * Plan zeichnen: links = rechts (Grundgleichung). Beide Listen: erst die bekannten Anteile
 * (vec), als letztes der unbekannte Anteil (dir).
 */
export function plan(cfg: {
  o: Vec;
  oName: string;
  links: Komp[];
  rechts: Komp[];
  k: number;
  art: "v" | "a";
  ergebnis: { name: string; lab: Label };
  chip: string;
  /** Text der Grundgleichung, z. B. "a_B = a_A + a_BA" */
  gleichung: string;
}): PlanErgebnis | { error: string } {
  const { o, k, art } = cfg;
  const einheit = art === "v" ? "mm/s" : "mm/s²";
  const role = art === "v" ? "velocity" : "accel";
  const sk = `${art === "v" ? "Mv" : "Ma"}: 1 mm ≙ ${fmt(k, k < 1 ? 2 : 1)} ${einheit}`;
  const steps: Step[] = [];
  const pfeile: { name: string; a: Vec; b: Vec }[] = [];
  const kette = (liste: Komp[]) => {
    const bekannt = liste.slice(0, -1);
    const unb = liste[liste.length - 1];
    let tip = o;
    const nullen: string[] = [];
    let vorher = cfg.oName;
    for (const c of bekannt) {
      const v = c.vec!;
      const l = len(v) / k;
      if (len(v) < 1e-9) {
        nullen.push(c.name);
        continue;
      }
      const end = add(tip, scale(v, 1 / k));
      const text: string[] = [];
      if (nullen.length) text.push(`${nullen.join(", ")} = 0, ${nullen.length > 1 ? "entfallen" : "entfällt"}.`);
      nullen.length = 0;
      if (c.kopie) {
        text.push(`${c.name} steht schon an ${c.kopie}. Parallel verschieben: Geodreieck an den Pfeil ${c.name} legen, mit einem zweiten Lineal als Führung nach ${vorher === cfg.oName ? cfg.oName : `die Spitze von ${vorher}`} schieben und den Pfeil gleich lang (${mm(l)}) zeichnen.`);
      } else {
        text.push(`Betrag ${c.formel} = ${fmt(len(v))} ${einheit} → Pfeillänge ${fmt(len(v))} / ${fmt(k, k < 1 ? 2 : 1)} = ${mm(l)} (${sk}).`);
        text.push(richtungZeile(c, v));
        if (c.sinnText) text.push(c.sinnText);
      }
      text.push(`Anfang: ${vorher === cfg.oName ? `im Punkt ${cfg.oName}` : `an der Spitze von ${vorher}`}. Spitze mit Pfeil markieren und „${c.name}“ daneben schreiben.`);
      steps.push({
        chip: cfg.chip,
        title: `${c.name} antragen (${mm(l)})`,
        text,
        shapes: [{ t: "arrow", a: tip, b: end, role, label: c.lab }],
        tools: [{ t: "geodreieck", origin: tip, dir: angleOf(tip, end) } as Tool],
        focus: [o, tip, end],
      });
      pfeile.push({ name: c.name, a: tip, b: end });
      vorher = c.name;
      tip = end;
    }
    return { tip, unb, nullen: [...nullen], vorher };
  };
  const L = kette(cfg.links);
  const R = kette(cfg.rechts);
  const dL = L.unb.dir!, dR = R.unb.dir!;
  const X = intersect({ p: L.tip, d: norm(dL) }, { p: R.tip, d: norm(dR) });
  if (!X) return { error: `Die Wirkungslinien von ${L.unb.name} und ${R.unb.name} sind parallel – in dieser Stellung lässt sich der Plan nicht schließen.` };
  const wlStep = (c: Komp, p: Vec, vorher: string, nullen: string[], first: boolean): Step => ({
    chip: cfg.chip,
    title: `Wirkungslinie von ${c.name}`,
    text: [
      ...(nullen.length ? [`${nullen.join(", ")} = 0, ${nullen.length > 1 ? "entfallen" : "entfällt"}.`] : []),
      `${c.name}: ${c.formel === "?" ? "Betrag" : `Betrag ${c.formel}`} unbekannt, nur die Richtung ist bekannt.`,
      `Durch ${vorher === cfg.oName ? `den Punkt ${cfg.oName}` : `die Spitze von ${vorher}`} eine lange gestrichelte Linie ziehen (${c.richtung})${c.ref ? `: ${refText(c.ref, true)}` : ""}.`,
      ...(first ? [] : [`Wo sich die beiden gestrichelten Linien schneiden, liegt die Spitze von ${cfg.ergebnis.name}.`]),
    ],
    shapes: [wl(p, c.dir!, X)],
    tools: [{ t: "geodreieck", origin: p, dir: angleOf({ x: 0, y: 0 }, c.dir!) }],
    focus: [o, p, X],
  });
  steps.push(wlStep(L.unb, L.tip, L.vorher, L.nullen, true));
  steps.push(wlStep(R.unb, R.tip, R.vorher, R.nullen, false));
  const uL = scale(sub(X, L.tip), k), uR = scale(sub(X, R.tip), k), erg = scale(sub(X, o), k);
  const lE = dist(o, X);
  const zeile = (name: string, a: Vec, b: Vec) => `${name}: ${mm(dist(a, b))} · ${fmt(k, k < 1 ? 2 : 1)} = ${fmt(dist(a, b) * k)} ${einheit}`;
  const shapes: Shape[] = [{ t: "point", p: X, role: "result" }];
  if (dist(L.tip, X) > 1e-6) shapes.push({ t: "arrow", a: L.tip, b: X, role, label: L.unb.lab });
  if (dist(R.tip, X) > 1e-6) shapes.push({ t: "arrow", a: R.tip, b: X, role, label: R.unb.lab });
  if (lE > 1e-6) shapes.push({ t: "arrow", a: o, b: X, role: "result", label: cfg.ergebnis.lab });
  pfeile.push({ name: L.unb.name, a: L.tip, b: X }, { name: R.unb.name, a: R.tip, b: X }, { name: cfg.ergebnis.name, a: o, b: X });
  steps.push({
    chip: cfg.chip,
    title: `${cfg.ergebnis.name} ablesen`,
    text: [
      `Schnittpunkt markieren. ${cfg.gleichung}: Pfeil von ${cfg.oName} zum Schnittpunkt ist ${cfg.ergebnis.name}.`,
      `Pfeillängen mit dem Lineal messen und mit dem Maßstab (${sk}) umrechnen.`,
    ],
    rechnung: [
      zeile(cfg.ergebnis.name, o, X),
      ...(dist(L.tip, o) > 1e-6 ? [zeile(L.unb.name, L.tip, X)] : []),
      ...(dist(R.tip, o) > 1e-6 ? [zeile(R.unb.name, R.tip, X)] : []),
    ],
    shapes,
    tools: [{ t: "lineal", a: o, b: X }],
    focus: [o, X, L.tip, R.tip],
  });
  return { steps, X, uL, uR, erg, pfeile };
}

/** Bekannte Anteile aneinanderhängen, Summe ist das Ergebnis (z. B. a_C = a_A + a_CAn + a_CAt). */
export function kette(cfg: {
  o: Vec; oName: string; teile: Komp[]; k: number; art: "v" | "a"; ergebnis: { name: string; lab: Label }; chip: string; gleichung: string;
}): { steps: Step[]; erg: Vec; X: Vec } {
  const { o, k } = cfg;
  const einheit = cfg.art === "v" ? "mm/s" : "mm/s²";
  // Trick: Plan mit „unbekannten“ Anteilen, die auf Null hinauslaufen, wäre umständlich – hier direkt.
  const sk = `${cfg.art === "v" ? "Mv" : "Ma"}: 1 mm ≙ ${fmt(k, k < 1 ? 2 : 1)} ${einheit}`;
  const steps: Step[] = [];
  let tip = o;
  let vorher = cfg.oName;
  let sum: Vec = { x: 0, y: 0 };
  const nullen: string[] = [];
  for (const c of cfg.teile) {
    const v = c.vec!;
    sum = add(sum, v);
    if (len(v) < 1e-9) { nullen.push(c.name); continue; }
    const end = add(tip, scale(v, 1 / k));
    const l = len(v) / k;
    const text: string[] = [];
    if (nullen.length) text.push(`${nullen.join(", ")} = 0, ${nullen.length > 1 ? "entfallen" : "entfällt"}.`);
    nullen.length = 0;
    if (c.kopie) text.push(`${c.name} steht schon an ${c.kopie}: parallel verschieben (Geodreieck anlegen, an einem zweiten Lineal entlang schieben), Länge ${mm(l)}.`);
    else {
      text.push(`Betrag ${c.formel} = ${fmt(len(v))} ${einheit} → Pfeillänge ${mm(l)} (${sk}).`);
      text.push(richtungZeile(c, v));
      if (c.sinnText) text.push(c.sinnText);
    }
    text.push(`Anfang: ${vorher === cfg.oName ? `im Punkt ${cfg.oName}` : `an der Spitze von ${vorher}`}.`);
    steps.push({
      chip: cfg.chip, title: `${c.name} antragen (${mm(l)})`, text,
      shapes: [{ t: "arrow", a: tip, b: end, role: cfg.art === "v" ? "velocity" : "accel", label: c.lab }],
      tools: [{ t: "geodreieck", origin: tip, dir: angleOf(tip, end) }],
      focus: [o, tip, end],
    });
    vorher = c.name;
    tip = end;
  }
  steps.push({
    chip: cfg.chip,
    title: `${cfg.ergebnis.name} ablesen`,
    text: [`${cfg.gleichung}: Pfeil von ${cfg.oName} zur letzten Spitze ziehen, Länge messen und mit ${sk} umrechnen.`],
    rechnung: [`${cfg.ergebnis.name}: ${mm(dist(o, tip))} · ${fmt(k, k < 1 ? 2 : 1)} = ${fmt(len(sum))} ${einheit}`],
    shapes: [{ t: "arrow", a: o, b: tip, role: "result", label: cfg.ergebnis.lab }],
    tools: [{ t: "lineal", a: o, b: tip }],
    focus: [o, tip],
  });
  return { steps, erg: sum, X: tip };
}

/** Geschwindigkeit eines Punktes p eines um p0 drehenden Glieds (physikalisch, Längen mit m skaliert). */
export const vDreh = (w: number, p0: Vec, p: Vec, m: number): Vec => scale(perp(sub(p, p0)), w * m);
export const aNorm = (w: number, p0: Vec, p: Vec, m: number): Vec => scale(sub(p, p0), -w * w * m);
export const aTang = (al: number, p0: Vec, p: Vec, m: number): Vec => scale(perp(sub(p, p0)), al * m);
/** Vorzeichenbehaftete Winkelgeschwindigkeit aus Relativgeschwindigkeit v von q gegenüber p. */
export const omegaAus = (p: Vec, q: Vec, v: Vec, m: number): number => {
  const r = scale(sub(q, p), m);
  return cross(r, v) / (r.x * r.x + r.y * r.y);
};
