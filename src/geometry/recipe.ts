/**
 * Dreilagensynthese nach dem Übungs-Rezept (EMAT, 3./4. Übung):
 *  1. gesuchtes Gelenk bestimmen
 *  2. Ebenen bestimmen, die das Gelenk verbindet
 *  3. Bezugsebene auswählen
 *  4. Gelenk- bzw. Gliedpunkte in die Bezugsebene übertragen
 *  5. Kreismittelpunktskonstruktion (Mittelsenkrechten zum Schnitt bringen)
 *
 * Alle Koordinaten in Papier-Millimetern, y nach oben.
 */
import { type Vec, dist, angleOf, rotate, wrap180, fmt, add, scale, sub, norm } from "./vec";
import {
  type Line, bisector, intersect, circleCircle, rigidTransfer, side, lineAtAngle,
} from "./primitives";

/** Punktname wie im Skript: Buchstabe + optionaler Index, z. B. A0 = {letter:"A", idx:"0"}. */
export type Name = { letter: string; idx?: string };
/** Beschriftung mit tiefgestelltem und hochgestelltem Teil, z. B. A₀,₂¹. */
export type Label = { letter: string; sub?: string; sup?: string };

export type Bezug =
  | { kind: "gestell" }
  /** Glied dreht um einen festen Punkt; angles[j] = Drehwinkel von Lage 1 nach Lage j+1 (angles[0] = 0), mathematisch positiv. */
  | { kind: "dreh"; center: Vec; centerName: Name; angles: number[] }
  /** Glied (z. B. Koppel) ist über zwei Merkpunkte P, Q in jeder Lage gegeben. */
  | { kind: "ebene"; marks: { p: Vec; q: Vec }[]; pName: Name; qName: Name };

export type Finish =
  | { kind: "kreis" }
  /** Zwei Lagen + das gesuchte Gelenk liegt auf einer Geraden durch p unter dem Winkel angle. */
  | { kind: "gerade"; p: Vec; pName: Name; angle: number };

export type Task = {
  searched: Name;
  planes: [string, string];
  bezug: Bezug;
  /** Bekannter Punkt der anderen Ebene, absolute Lage in Lage 1..n. fixed = Gestellpunkt (in allen Lagen gleich). */
  known: { name: Name; points: Vec[]; fixed: boolean };
  /** Bezugslage, 0-basiert (meist 0 = Lage 1). */
  refLage: number;
  finish: Finish;
  /** Gelenk auch in den übrigen Lagen einzeichnen. */
  alleLagen?: boolean;
  /** Nummern der Lagen für die Beschriftung, z. B. [1, 3]. Standard: 1, 2, 3. */
  lagenNr?: number[];
};

export type Role = "given" | "help" | "transfer" | "bisector" | "result" | "link" | "velocity" | "accel" | "curve";
export type Shape =
  | { t: "point"; p: Vec; label?: Label; role: Role }
  | { t: "seg"; a: Vec; b: Vec; role: Role; dashed?: boolean }
  | { t: "line"; l: Line; role: Role }
  | { t: "arc"; c: Vec; r: number; from: number; to: number; role: Role }
  | { t: "angle"; c: Vec; from: number; sweep: number; r: number; text: string; role: Role }
  /** Pfeil von a nach b (Geschwindigkeits-/Beschleunigungsvektor), optional beschriftet. */
  | { t: "arrow"; a: Vec; b: Vec; role: Role; label?: Label; dashed?: boolean }
  /** Linienzug (Kurve, Diagramm, Kurvenscheibe); closed = geschlossen. */
  | { t: "poly"; pts: Vec[]; role: Role; closed?: boolean; dashed?: boolean }
  /** Freier Text an Position p (z. B. Achsenbeschriftung). */
  | { t: "text"; p: Vec; text: string; role: Role; size?: number };

export type Tool =
  /** Zirkel: Nadel in center, Mine bei Winkel at. */
  | { t: "zirkel"; center: Vec; r: number; at: number }
  /** Geodreieck: Nullpunkt in origin, lange Kante in Richtung dir; mark = abzulesender Winkel (vorzeichenbehaftet) */
  | { t: "geodreieck"; origin: Vec; dir: number; mark?: number }
  | { t: "lineal"; a: Vec; b: Vec };

export type Step = {
  /** Rezeptschritt der Lagensynthese (nur Kapitel Lagensynthese). */
  rezept?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Freies Etikett über dem Schritt, z. B. "Totlagen" oder "Rechnung"; ersetzt rezept. */
  chip?: string;
  /** Rechenzeilen (Formeln mit eingesetzten Zahlen), werden als Rechnung angezeigt. */
  rechnung?: string[];
  title: string;
  text: string[];
  shapes: Shape[];
  tools: Tool[];
  focus: Vec[];
};

export type Result = { label: Label; p: Vec; text: string };
export type Solution = {
  steps: Step[];
  results: Result[];
  lengths: { name: string; mm: number }[];
  /** Weitere Ergebnisse mit Einheit, z. B. { name: "φH", wert: "164,0°" }. */
  werte?: { name: string; wert: string }[];
  error?: string;
};

// ---------- Beschriftungen ----------

export const nameText = (n: Name) => n.letter + (n.idx ?? "");
export const labelText = (l: Label) => l.letter + (l.sub ? l.sub : "") + (l.sup ? "^" + l.sup : "");
const SUBS: Record<string, string> = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", ",": "‚" };
const SUPS: Record<string, string> = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Beschriftung als Fließtext mit Unicode-Indizes, z. B. "A₀‚₂¹". */
export function pretty(l: Label): string {
  const s = (l.sub ?? "").split("").map((c) => SUBS[c] ?? c).join("");
  const p = (l.sup ?? "").split("").map((c) => SUPS[c] ?? c).join("");
  return l.letter + s + p;
}
const prettyName = (n: Name) => pretty({ letter: n.letter, sub: n.idx });

/** Lage-Beschriftung eines Punktes: fester Punkt X0 bleibt X0, beweglicher Punkt X bekommt X_j. */
let NR: (j: number) => number = (j) => j + 1;
function lageLabel(n: Name, j: number, fixed: boolean): Label {
  if (fixed) return { letter: n.letter, sub: n.idx };
  return { letter: n.letter, sub: n.idx ? `${n.idx},${NR(j)}` : `${NR(j)}` };
}
/** Übertragener Punkt: X_j^r bzw. X0,j^r. */
function transferLabel(n: Name, j: number, r: number): Label {
  return { letter: n.letter, sub: n.idx ? `${n.idx},${NR(j)}` : `${NR(j)}`, sup: `${NR(r)}` };
}

// ---------- Hilfen für die Werkzeugtexte ----------

const mm = (x: number) => `${fmt(x)} mm`;
const grad = (x: number) => `${fmt(Math.abs(x))}°`;
const sinn = (a: number) => (a >= 0 ? "gegen den Uhrzeigersinn" : "im Uhrzeigersinn");

/** Zirkelöffnung für die Mittelsenkrechte: runder Wert, deutlich mehr als die halbe Strecke. */
export function bisectorRadius(d: number): number {
  const min = d / 2;
  const r = Math.ceil((min * 1.3) / 5) * 5;
  return Math.max(r, Math.ceil(min + 5));
}

function arcAround(c: Vec, target: Vec, span = 18): { from: number; to: number } {
  const a = angleOf(c, target);
  return { from: a - span, to: a + span };
}

// ---------- Teilkonstruktionen ----------

/** Mittelsenkrechte der Strecke u v als drei Werkzeugschritte. */
function bisectorSteps(u: Vec, uL: Label, v: Vec, vL: Label): { steps: Step[]; line: Line } {
  const d = dist(u, v);
  const r = bisectorRadius(d);
  const [s1, s2] = circleCircle(u, r, v, r);
  const line = bisector(u, v);
  const U = pretty(uL), V = pretty(vL);
  const steps: Step[] = [
    {
      rezept: 5,
      title: `Mittelsenkrechte ${U}${V}: Zirkel in ${U}`,
      text: [
        `Zirkel auf ${mm(r)} öffnen (mehr als die halbe Strecke ${U}${V} = ${mm(d / 2)}).`,
        `Nadel in ${U} einstechen und zwei kurze Bögen schlagen: einen oberhalb, einen unterhalb der Strecke ${U}${V}.`,
      ],
      shapes: [
        { t: "seg", a: u, b: v, role: "help", dashed: true },
        { t: "arc", c: u, r, ...arcAround(u, s1), role: "help" },
        { t: "arc", c: u, r, ...arcAround(u, s2), role: "help" },
      ],
      tools: [{ t: "zirkel", center: u, r, at: angleOf(u, s1) }],
      focus: [u, v, s1, s2],
    },
    {
      rezept: 5,
      title: `Mittelsenkrechte ${U}${V}: Zirkel in ${V}`,
      text: [
        `Zirkelöffnung nicht verändern (${mm(r)}).`,
        `Nadel in ${V} einstechen und die beiden Bögen von eben kreuzen.`,
      ],
      shapes: [
        { t: "arc", c: v, r, ...arcAround(v, s1), role: "help" },
        { t: "arc", c: v, r, ...arcAround(v, s2), role: "help" },
      ],
      tools: [{ t: "zirkel", center: v, r, at: angleOf(v, s2) }],
      focus: [u, v, s1, s2],
    },
    {
      rezept: 5,
      title: `Mittelsenkrechte ${U}${V} zeichnen`,
      text: [
        `Geodreieck (als Lineal) an die beiden Kreuzungspunkte anlegen und eine lange Gerade durchziehen.`,
        `Alternative ohne Zirkel: Mitte von ${U}${V} bei ${mm(d / 2)} markieren, Geodreieck mit der Mittellinie auf ${U}${V} und dem Nullpunkt in der Mitte anlegen, senkrecht zeichnen.`,
      ],
      shapes: [{ t: "line", l: line, role: "bisector" }],
      tools: [{ t: "lineal", a: s1, b: s2 }],
      focus: [u, v, s1, s2],
    },
  ];
  return { steps, line };
}

/** Punkt x um m drehen (kinematische Umkehrung), Ergebnis als zwei Werkzeugschritte. */
function rotateSteps(x: Vec, xL: Label, m: Vec, mL: Label, alpha: number, out: Vec, outL: Label, glied: string): Step[] {
  const X = pretty(xL), M = pretty(mL), O = pretty(outL);
  const r = dist(m, x);
  const dir = angleOf(m, x);
  return [
    {
      rezept: 4,
      title: `${X} in die Bezugsebene drehen: Winkel antragen`,
      text: [
        `Kinematische Umkehrung: Das Glied ${glied} wird festgehalten, deshalb dreht sich ${X} um ${M} genau entgegengesetzt.`,
        `Geodreieck mit dem Nullpunkt (Mitte der langen Kante) auf ${M} legen, die Null-Linie zeigt nach ${X}.`,
        `${grad(alpha)} ${sinn(alpha)} ablesen, markieren und von ${M} aus eine Linie durch die Markierung ziehen.`,
      ],
      shapes: [
        { t: "seg", a: m, b: x, role: "help", dashed: true },
        { t: "angle", c: m, from: dir, sweep: alpha, r: Math.min(18, r * 0.5), text: grad(alpha), role: "help" },
        { t: "seg", a: m, b: add(m, scale(norm(sub(out, m)), r * 1.15)), role: "help" },
      ],
      tools: [{ t: "geodreieck", origin: m, dir, mark: alpha }],
      focus: [m, x, out],
    },
    {
      rezept: 4,
      title: `${O} mit dem Zirkel abtragen`,
      text: [
        `Nadel in ${M} einstechen, Mine auf ${X} stellen (Abstand ${mm(r)}).`,
        `Bogen bis zur neuen Linie schlagen. Der Schnittpunkt ist ${O}. Sauber beschriften!`,
      ],
      shapes: [
        { t: "arc", c: m, r, from: Math.min(dir, dir + alpha), to: Math.max(dir, dir + alpha), role: "help" },
        { t: "point", p: out, label: outL, role: "transfer" },
      ],
      tools: [{ t: "zirkel", center: m, r, at: angleOf(m, out) }],
      focus: [m, x, out],
    },
  ];
}

/** Punkt x aus der Lage (pj,qj) in die Lage (pr,qr) übertragen: Dreieckskonstruktion mit dem Zirkel. */
function triangleSteps(
  x: Vec, xL: Label, pj: Vec, pjL: Label, qj: Vec, qjL: Label, pr: Vec, prL: Label, qr: Vec, qrL: Label, out: Vec, outL: Label,
): Step[] {
  const X = pretty(xL), PJ = pretty(pjL), QJ = pretty(qjL), PR = pretty(prL), QR = pretty(qrL), O = pretty(outL);
  const a = dist(pj, x), b = dist(qj, x);
  return [
    {
      rezept: 4,
      title: `${X} übertragen: Abstand von ${PJ}`,
      text: [
        `Zirkel in ${PJ} einstechen und die Mine auf ${X} stellen (Abstand ${mm(a)}).`,
        `Mit dieser Öffnung in ${PR} einstechen und einen Bogen ungefähr dort schlagen, wo der Punkt hinkommt.`,
        `Alternative: Lage ${PJ}${QJ} und ${X} auf Transparentpapier durchpausen, Pause auf ${PR}${QR} legen und ${X} durchstechen.`,
      ],
      shapes: [
        { t: "seg", a: pj, b: x, role: "help", dashed: true },
        { t: "arc", c: pr, r: a, ...arcAround(pr, out, 14), role: "help" },
      ],
      tools: [{ t: "zirkel", center: pr, r: a, at: angleOf(pr, out) }],
      focus: [pj, qj, x, pr, qr, out],
    },
    {
      rezept: 4,
      title: `${X} übertragen: Abstand von ${QJ}`,
      text: [
        `Zirkel in ${QJ} einstechen und die Mine auf ${X} stellen (Abstand ${mm(b)}).`,
        `In ${QR} einstechen und den ersten Bogen kreuzen. Achtung: der Punkt liegt auf derselben Seite von ${PR}${QR} wie ${X} von ${PJ}${QJ}.`,
        `Der Kreuzungspunkt ist ${O}.`,
      ],
      shapes: [
        { t: "seg", a: qj, b: x, role: "help", dashed: true },
        { t: "arc", c: qr, r: b, ...arcAround(qr, out, 14), role: "help" },
        { t: "point", p: out, label: outL, role: "transfer" },
      ],
      tools: [{ t: "zirkel", center: qr, r: b, at: angleOf(qr, out) }],
      focus: [pj, qj, x, pr, qr, out],
    },
  ];
}

// ---------- Hauptlöser ----------

export function solveTask(task: Task): Solution {
  const steps: Step[] = [];
  const results: Result[] = [];
  const lengths: { name: string; mm: number }[] = [];
  const { bezug, known, refLage: r, finish } = task;
  NR = (j) => task.lagenNr?.[j] ?? j + 1;
  const n = known.points.length;
  const S = prettyName(task.searched);
  const K = known.name;

  const fail = (error: string): Solution => ({ steps, results, lengths, error });
  if (finish.kind === "kreis" && n !== 3) return fail("Für den Kreismittelpunkt werden genau drei Lagen gebraucht.");
  if (finish.kind === "gerade" && n !== 2) return fail("Für Mittelsenkrechte + Gerade werden genau zwei Lagen gebraucht.");
  if (r < 0 || r >= n) return fail("Die Bezugslage gibt es nicht.");
  if (bezug.kind === "dreh" && bezug.angles.length !== n) return fail("Für jede Lage wird ein Winkel gebraucht.");
  if (bezug.kind === "ebene" && bezug.marks.length !== n) return fail("Für jede Lage werden die beiden Merkpunkte gebraucht.");

  const givenShapes: Shape[] = [];
  // Gegebene Punkte
  if (known.fixed) givenShapes.push({ t: "point", p: known.points[0], label: lageLabel(K, 0, true), role: "given" });
  else known.points.forEach((p, j) => givenShapes.push({ t: "point", p, label: lageLabel(K, j, false), role: "given" }));
  if (bezug.kind === "dreh") givenShapes.push({ t: "point", p: bezug.center, label: { letter: bezug.centerName.letter, sub: bezug.centerName.idx }, role: "given" });
  if (bezug.kind === "ebene")
    bezug.marks.forEach((m, j) => {
      givenShapes.push({ t: "point", p: m.p, label: lageLabel(bezug.pName, j, false), role: "given" });
      givenShapes.push({ t: "point", p: m.q, label: lageLabel(bezug.qName, j, false), role: "given" });
      givenShapes.push({ t: "seg", a: m.p, b: m.q, role: j === r ? "link" : "help" });
    });
  if (finish.kind === "gerade") givenShapes.push({ t: "point", p: finish.p, label: { letter: finish.pName.letter, sub: finish.pName.idx }, role: "given" });

  const bezugText =
    bezug.kind === "gestell" ? "das Gestell"
      : bezug.kind === "dreh" ? `das Glied, das um ${prettyName(bezug.centerName)} dreht, in Lage ${NR(r)}`
        : `die Ebene ${prettyName(bezug.pName)}${prettyName(bezug.qName)} in Lage ${NR(r)}`;

  steps.push({
    rezept: 1,
    title: "Gegebenes einzeichnen",
    text: [
      `Gesucht: Gelenk ${S}. Es verbindet ${task.planes[0]} mit ${task.planes[1]}.`,
      `Bezugsebene: ${bezugText}. Von dort aus gesehen bewegt sich ${prettyName(K)} auf einem Kreis um ${S}.`,
      `Prüfe, ob alle gegebenen Punkte auf deinem Blatt so beschriftet sind wie hier.`,
    ],
    shapes: givenShapes,
    tools: [],
    focus: givenShapes.flatMap((s) => (s.t === "point" ? [s.p] : [])),
  });

  // Schritt 4: in die Bezugsebene übertragen
  const pts: { p: Vec; label: Label }[] = [];
  for (let j = 0; j < n; j++) {
    const x = known.points[j];
    const xL = lageLabel(K, j, known.fixed);
    if (j === r || bezug.kind === "gestell") {
      pts.push({ p: x, label: xL });
      continue;
    }
    const outL = transferLabel(K, j, r);
    if (bezug.kind === "dreh") {
      const alpha = wrap180(bezug.angles[r] - bezug.angles[j]);
      const out = rotate(x, bezug.center, alpha);
      const mL = { letter: bezug.centerName.letter, sub: bezug.centerName.idx };
      steps.push(...rotateSteps(x, xL, bezug.center, mL, alpha, out, outL, `um ${pretty(mL)}`));
      pts.push({ p: out, label: outL });
    } else {
      const mj = bezug.marks[j], mr = bezug.marks[r];
      const out = rigidTransfer(mj.p, mj.q, mr.p, mr.q, x);
      steps.push(
        ...triangleSteps(
          x, xL,
          mj.p, lageLabel(bezug.pName, j, false), mj.q, lageLabel(bezug.qName, j, false),
          mr.p, lageLabel(bezug.pName, r, false), mr.q, lageLabel(bezug.qName, r, false),
          out, outL,
        ),
      );
      pts.push({ p: out, label: outL });
    }
  }

  // Schritt 5: Kreismittelpunkt
  let J: Vec | null = null;
  const JL: Label = { letter: task.searched.letter, sub: task.searched.idx ? `${task.searched.idx},${NR(r)}` : `${NR(r)}` };
  if (bezug.kind === "gestell" && task.searched.idx === "0") JL.sub = task.searched.idx; // Gestellgelenk: A0, nicht A0,1

  if (finish.kind === "kreis") {
    const b1 = bisectorSteps(pts[0].p, pts[0].label, pts[1].p, pts[1].label);
    const b2 = bisectorSteps(pts[1].p, pts[1].label, pts[2].p, pts[2].label);
    steps.push(...b1.steps, ...b2.steps);
    J = intersect(b1.line, b2.line);
    if (!J) return fail("Die drei Punkte liegen auf einer Geraden: Die Mittelsenkrechten sind parallel, es gibt keinen Kreismittelpunkt.");
    steps.push({
      rezept: 5,
      title: `Schnittpunkt ist ${pretty(JL)}`,
      text: [
        `Der Schnittpunkt der beiden Mittelsenkrechten ist das gesuchte Gelenk ${pretty(JL)}.`,
        `Probe: Zirkel in ${pretty(JL)} einstechen, auf ${pretty(pts[0].label)} öffnen (${mm(dist(J, pts[0].p))}). Der Kreis muss durch ${pts.map((q) => pretty(q.label)).join(", ")} gehen.`,
      ],
      shapes: [
        { t: "arc", c: J, r: dist(J, pts[0].p), from: 0, to: 360, role: "help" },
        { t: "point", p: J, label: JL, role: "result" },
      ],
      tools: [{ t: "zirkel", center: J, r: dist(J, pts[0].p), at: angleOf(J, pts[0].p) }],
      focus: [J, ...pts.map((q) => q.p)],
    });
  } else {
    const gL: Label = { letter: finish.pName.letter, sub: finish.pName.idx };
    const gl = lineAtAngle(finish.p, finish.angle);
    steps.push({
      rezept: 5,
      title: `Gerade durch ${pretty(gL)} unter ${grad(finish.angle)}`,
      text: [
        `Geodreieck mit dem Nullpunkt auf ${pretty(gL)} legen, die Null-Linie zeigt waagerecht nach rechts (in x-Richtung).`,
        `${grad(finish.angle)} ${sinn(finish.angle)} markieren und eine lange Gerade durch ${pretty(gL)} und die Markierung ziehen.`,
      ],
      shapes: [
        { t: "angle", c: finish.p, from: 0, sweep: finish.angle, r: 15, text: grad(finish.angle), role: "help" },
        { t: "line", l: gl, role: "bisector" },
      ],
      tools: [{ t: "geodreieck", origin: finish.p, dir: 0, mark: finish.angle }],
      focus: [finish.p, ...pts.map((q) => q.p)],
    });
    const b1 = bisectorSteps(pts[0].p, pts[0].label, pts[1].p, pts[1].label);
    steps.push(...b1.steps);
    J = intersect(b1.line, gl);
    if (!J) return fail("Mittelsenkrechte und Gerade sind parallel: kein Schnittpunkt.");
    steps.push({
      rezept: 5,
      title: `Schnittpunkt ist ${pretty(JL)}`,
      text: [`Mittelsenkrechte und Gerade schneiden sich im gesuchten Gelenk ${pretty(JL)}.`],
      shapes: [{ t: "point", p: J, label: JL, role: "result" }],
      tools: [],
      focus: [J, ...pts.map((q) => q.p)],
    });
  }

  results.push({ label: JL, p: J, text: `${pretty(JL)} = Gelenk ${S} in Lage ${NR(r)}` });
  const xr = pts[r];
  lengths.push({ name: `${S}–${prettyName(K)}  (${pretty(JL)}${pretty(xr.label)})`, mm: dist(J, xr.p) });

  // Getriebe in der Bezugslage
  const linkShapes: Shape[] = [{ t: "seg", a: J, b: known.points[r], role: "link" }];
  if (bezug.kind === "dreh") {
    linkShapes.push({ t: "seg", a: bezug.center, b: J, role: "link" });
    lengths.push({ name: `${prettyName(bezug.centerName)}–${S}`, mm: dist(bezug.center, J) });
  }
  if (bezug.kind === "ebene") {
    const m = bezug.marks[r];
    linkShapes.push({ t: "seg", a: m.p, b: J, role: "link" }, { t: "seg", a: m.q, b: J, role: "link" });
  }
  steps.push({
    rezept: 6,
    title: `Glieder in Lage ${NR(r)} einzeichnen`,
    text: [
      `Verbinde ${pretty(JL)} mit ${pretty(lageLabel(K, r, known.fixed))}` +
        (bezug.kind === "dreh" ? ` und mit ${prettyName(bezug.centerName)}.` : "."),
      ...lengths.map((l) => `Länge ${l.name}: ${mm(l.mm)} (mit dem Geodreieck nachmessen).`),
    ],
    shapes: linkShapes,
    tools: [],
    focus: linkShapes.flatMap((l) => (l.t === "seg" ? [l.a, l.b] : [])),
  });

  // Optional: Gelenk in allen Lagen
  if (task.alleLagen) {
    for (let j = 0; j < n; j++) {
      if (j === r) continue;
      const jL: Label = { letter: task.searched.letter, sub: task.searched.idx ? `${task.searched.idx},${NR(j)}` : `${NR(j)}` };
      if (bezug.kind === "dreh") {
        const alpha = wrap180(bezug.angles[j] - bezug.angles[r]);
        const out = rotate(J, bezug.center, alpha);
        const mL = { letter: bezug.centerName.letter, sub: bezug.centerName.idx };
        const st = rotateSteps(J, JL, bezug.center, mL, alpha, out, jL, `um ${pretty(mL)}`);
        st[0].text[0] = `Jetzt zurück in Lage ${NR(j)}: ${pretty(JL)} dreht mit dem Glied um ${grad(alpha)}.`;
        st.forEach((s) => (s.rezept = 6));
        steps.push(...st);
        results.push({ label: jL, p: out, text: `${pretty(jL)} = Gelenk ${S} in Lage ${NR(j)}` });
      } else if (bezug.kind === "ebene") {
        const mj = bezug.marks[j], mr = bezug.marks[r];
        const out = rigidTransfer(mr.p, mr.q, mj.p, mj.q, J);
        const st = triangleSteps(
          J, JL,
          mr.p, lageLabel(bezug.pName, r, false), mr.q, lageLabel(bezug.qName, r, false),
          mj.p, lageLabel(bezug.pName, j, false), mj.q, lageLabel(bezug.qName, j, false),
          out, jL,
        );
        st.forEach((s) => (s.rezept = 6));
        steps.push(...st);
        results.push({ label: jL, p: out, text: `${pretty(jL)} = Gelenk ${S} in Lage ${NR(j)}` });
      }
    }
  }

  return { steps, results, lengths };
}

// ---------- Zweischlag: Punkt aus zwei Längen ----------

export type ZweischlagTask = {
  searched: Name;
  /** len = Abstand zum gesuchten Punkt; lens (optional) = eigener Abstand je Lage, z. B. Hublängen eines Zylinders. */
  a: { name: Name; points: Vec[]; fixed: boolean; len: number; lens?: number[] };
  b: { name: Name; points: Vec[]; fixed: boolean; len: number; lens?: number[] };
  /** Gesuchter Punkt liegt links (+1) oder rechts (-1) der Richtung a→b (in Lage 1), danach stetig fortgesetzt. */
  seite: 1 | -1;
};

export function solveZweischlag(task: ZweischlagTask): Solution {
  NR = (j) => j + 1;
  const steps: Step[] = [];
  const results: Result[] = [];
  const n = Math.max(task.a.points.length, task.b.points.length);
  const at = (o: ZweischlagTask["a"], j: number) => (o.fixed ? o.points[0] : o.points[j]);
  const lenAt = (o: ZweischlagTask["a"], j: number) => o.lens?.[j] ?? o.len;
  const lenText = (o: ZweischlagTask["a"]) =>
    o.lens && o.lens.length ? `${o.lens.slice(0, n).map((l, j) => `${mm(l)} (Lage ${j + 1})`).join(", ")}` : mm(o.len);
  const given: Shape[] = [];
  for (const o of [task.a, task.b]) {
    if (o.fixed) given.push({ t: "point", p: o.points[0], label: lageLabel(o.name, 0, true), role: "given" });
    else o.points.forEach((p, j) => given.push({ t: "point", p, label: lageLabel(o.name, j, false), role: "given" }));
  }
  const S = prettyName(task.searched);
  steps.push({
    rezept: 1,
    title: "Gegebenes einzeichnen",
    text: [
      `Gesucht: Gelenk ${S} in jeder Lage. Es hat den Abstand ${lenText(task.a)} von ${prettyName(task.a.name)} und ${lenText(task.b)} von ${prettyName(task.b.name)}.`,
      `Darum liegt ${S} im Schnittpunkt zweier Kreise (Zweischlag).`,
    ],
    shapes: given,
    tools: [],
    focus: given.flatMap((s) => (s.t === "point" ? [s.p] : [])),
  });
  let prev: Vec | null = null;
  for (let j = 0; j < n; j++) {
    const A = at(task.a, j), B = at(task.b, j);
    const AL = lageLabel(task.a.name, j, task.a.fixed), BL = lageLabel(task.b.name, j, task.b.fixed);
    const la = lenAt(task.a, j), lb = lenAt(task.b, j);
    const cand = circleCircle(A, la, B, lb);
    if (cand.length === 0) return { steps, results, lengths: [], error: `Lage ${j + 1}: Die Kreise schneiden sich nicht – die Längen passen nicht zusammen.` };
    let G: Vec;
    if (prev) G = cand.reduce((best, c) => (dist(c, prev!) < dist(best, prev!) ? c : best));
    else G = cand.find((c) => Math.sign(side(A, B, c)) === task.seite) ?? cand[0];
    prev = G;
    const GL: Label = { letter: task.searched.letter, sub: task.searched.idx ? `${task.searched.idx},${j + 1}` : `${j + 1}` };
    steps.push(
      {
        rezept: 5,
        title: `Lage ${j + 1}: Kreis um ${pretty(AL)}`,
        text: [`Zirkel auf ${mm(la)} öffnen (am Geodreieck abmessen), in ${pretty(AL)} einstechen und einen Bogen dort schlagen, wo ${S} ungefähr liegt.`],
        shapes: [{ t: "arc", c: A, r: la, ...arcAround(A, G, 16), role: "help" }],
        tools: [{ t: "zirkel", center: A, r: la, at: angleOf(A, G) }],
        focus: [A, B, G],
      },
      {
        rezept: 5,
        title: `Lage ${j + 1}: Kreis um ${pretty(BL)}`,
        text: [
          `Zirkel auf ${mm(lb)} öffnen, in ${pretty(BL)} einstechen und den ersten Bogen kreuzen.`,
          cand.length > 1 ? `Es gibt zwei Schnittpunkte. Nimm den, der zur Skizze passt (hier markiert). Das ist ${pretty(GL)}.` : `Der Schnittpunkt ist ${pretty(GL)}.`,
        ],
        shapes: [
          { t: "arc", c: B, r: lb, ...arcAround(B, G, 16), role: "help" },
          { t: "point", p: G, label: GL, role: "result" },
          { t: "seg", a: A, b: G, role: "link" },
          { t: "seg", a: B, b: G, role: "link" },
        ],
        tools: [{ t: "zirkel", center: B, r: lb, at: angleOf(B, G) }],
        focus: [A, B, G],
      },
    );
    results.push({ label: GL, p: G, text: `${pretty(GL)} = Gelenk ${S} in Lage ${j + 1}` });
  }
  return { steps, results, lengths: [] };
}
