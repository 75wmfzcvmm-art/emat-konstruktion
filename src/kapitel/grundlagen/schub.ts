/**
 * Umlauffähigkeit mit Schubgelenk (V02 Folie 17/18, U2 Folie 9–15, A 2.1):
 *   3 Drehgelenke + 1 Schubgelenk: l_min + e < l′ umlauffähig, = durchschlagfähig, > totalschwingfähig.
 *   l_min, l′ = die beiden Längen zwischen Drehgelenken, e = Versatz der Schubachse.
 *   2 Drehgelenke + 2 Schubgelenke: immer umlauffähig für ε ≠ 0.
 */
import type { Aufgabentyp, Werte, Solution, Step, Shape, Vec } from "../types";
import { zahl, wahl } from "../types";
import { v, add, sub, scale, dist, mid, angleOf, rad, fmt, norm } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";
import { laufeigenschaft, zeichen, skizzenFaktor, massstabText, type Lauf } from "./grashof";

const mm = (x: number) => `${fmt(x)} mm`;

export type SchubErgebnis = { lauf: Lauf; bezeichnung: string; erklaerung: string[]; kurzErst: boolean };

/** Einordnung. a = erstes Glied (l1 = A₀A), b = l2 (Schubkurbel) bzw. l4 (Schleife). */
export function schubEinordnung(bauform: "schubkurbel" | "schleife", a: number, b: number, e: number): SchubErgebnis {
  const kurzErst = a <= b;
  const lmin = Math.min(a, b), lp = Math.max(a, b);
  const lauf = laufeigenschaft(lmin + Math.abs(e), lp);
  const erklaerung: string[] = [];
  let bezeichnung: string;
  if (bauform === "schubkurbel") {
    if (lauf === "totalschwingfähig") {
      bezeichnung = "Schubkurbelkette, totalschwingfähig";
      erklaerung.push("Kein Glied läuft um: A₀A schwingt nur hin und her, der Schieber pendelt.");
    } else if (kurzErst) {
      bezeichnung = "Schubkurbel";
      erklaerung.push("Das kürzere Glied ist l1 = A₀A (am Gestell) → A₀A ist die Kurbel und läuft um, der Schieber gleitet hin und her: Schubkurbel.");
    } else {
      bezeichnung = "Schubkurbelkette mit umlaufender Koppel";
      erklaerung.push("Das kürzere Glied ist die Koppel l2 = AB → nur sie läuft relativ zu ihren Nachbargliedern um, A₀A ist keine Kurbel (schwingt).");
    }
  } else {
    if (lauf === "totalschwingfähig") {
      bezeichnung = "Schwingschleife";
      erklaerung.push("Kein Glied läuft um: A₀A und die Schleife um B₀ schwingen nur (Schwingschleife, totalschwingfähig).");
    } else if (!kurzErst) {
      bezeichnung = "Kurbelschleife";
      erklaerung.push("Das kürzere Glied ist das Gestell l4 = A₀B₀ → A₀A und die Schleife um B₀ laufen beide um: (umlaufende) Kurbelschleife.");
    } else {
      bezeichnung = "Kurbelschleife mit schwingender Schleife";
      erklaerung.push("Das kürzere Glied ist l1 = A₀A → A₀A läuft als Kurbel um, die Schleife um B₀ schwingt nur.");
    }
  }
  if (lauf === "durchschlagfähig") {
    bezeichnung += " (durchschlagfähig)";
    erklaerung.push("Gleichheit: Es gibt eine Verzweigungslage – dort kann das Getriebe durchschlagen.");
  }
  return { lauf, bezeichnung, erklaerung, kurzErst };
}

const P = (p: Vec, letter: string, sub?: string, role: "given" | "result" = "given"): Shape =>
  ({ t: "point", p, label: { letter, sub }, role });

export function loeseSchub(w: Werte): Solution {
  const bauform = wahl(w, "bauform", "schubkurbel");
  const leer: Solution = { steps: [], results: [], lengths: [] };

  if (bauform === "zweischub") {
    const eps = zahl(w, "eps", 90);
    const ok = Math.abs(Math.sin(rad(eps))) > 1e-6;
    const step: Step = {
      chip: "Einordnung",
      title: ok ? "2 Schubgelenke: umlauffähig" : "ε = 0: Sonderfall",
      text: [
        "Bei je 2 Dreh- und 2 Schubgelenken gilt (V02 Folie 18, U2 Folie 9): immer umlauffähig, solange der Winkel ε zwischen den beiden Schubrichtungen ≠ 0 ist.",
        "Schubgelenke benachbart (D–D–S–S), Gestell mit Dreh- und Schubgelenk: Kreuzschubkurbel. Gestell mit zwei Drehgelenken, Schubgelenke an der Koppel: Doppelschleife.",
        ok ? "Hier ist ε ≠ 0 → umlauffähig." : "ε = 0: die Schubrichtungen sind parallel – das Getriebe klemmt bzw. ist nicht lauffähig.",
      ],
      rechnung: [`ε = ${fmt(eps)}° ${ok ? "≠" : "="} 0`],
      shapes: [], tools: [], focus: [],
    };
    return { ...leer, steps: [step], werte: [{ name: "Laufeigenschaft", wert: ok ? "umlauffähig" : "nicht lauffähig (ε = 0)" }] };
  }

  const sk = bauform === "schubkurbel";
  const a = zahl(w, "l1"), b = zahl(w, sk ? "l2" : "l4"), e = Math.abs(zahl(w, "e", 0));
  if (!(a > 0) || !(b > 0)) return { ...leer, error: "Die Längen müssen größer als 0 sein." };
  const bK = sk ? "l2" : "l4";
  const r = schubEinordnung(sk ? "schubkurbel" : "schleife", a, b, e);
  const [kmin, kp, vmin, vp] = r.kurzErst ? ["l1", bK, a, b] : [bK, "l1", b, a];
  const steps: Step[] = [];
  steps.push({
    chip: "Rechnung",
    title: `Regel für 3 Dreh- + 1 Schubgelenk: ${r.lauf}`,
    text: [
      "Nur die beiden Längen zwischen Drehgelenken zählen (l_min und l′), dazu der Versatz e der Schubachse.",
      sk ? "Schubkurbel: l1 = A₀A, l2 = AB; e = Abstand der Schubachse von A₀." : "Schleife: l1 = A₀A, l4 = A₀B₀; e = Abstand der Schleifengeraden von B₀.",
      "umlauffähig bei l_min + e < l′, durchschlagfähig bei „=“, totalschwingfähig bei „>“.",
    ],
    rechnung: [
      `l_min = ${kmin} = ${mm(vmin)},  l′ = ${kp} = ${mm(vp)},  e = ${mm(e)}`,
      `${kmin} + e ${zeichen(r.lauf)} ${kp}`,
      `${fmt(vmin)} mm + ${fmt(e)} mm ${zeichen(r.lauf)} ${fmt(vp)} mm`,
      `${fmt(vmin + e)} mm ${zeichen(r.lauf)} ${fmt(vp)} mm`,
    ],
    shapes: [], tools: [], focus: [],
  });
  steps.push({
    chip: "Einordnung",
    title: `Bezeichnung: ${r.bezeichnung}`,
    text: r.erklaerung,
    shapes: [], tools: [], focus: [],
  });

  const k = skizzenFaktor(Math.max(a, b, e, 1));
  const ms = massstabText(k);
  const L = (x: number) => k * x;
  const phiW = zahl(w, "phi", 60);
  const A0 = v(0, 0);
  const Apos = (phi: number) => v(L(a) * Math.cos(rad(phi)), L(a) * Math.sin(rad(phi)));

  if (sk) {
    // Schubachse waagerecht im Abstand e unter A0
    const yS = -L(e);
    let phi = phiW, B: Vec | null = null;
    for (let d = 0; d <= 180 && !B; d++) {
      for (const s of d === 0 ? [1] : [1, -1]) {
        const A = Apos(phiW + s * d);
        const h = A.y - yS;
        if (Math.abs(h) <= L(b)) { phi = phiW + s * d; B = v(A.x + Math.sqrt(L(b) ** 2 - h * h), yS); break; }
      }
    }
    if (!B) return { ...leer, steps, error: "Keine Stellung möglich – Längen prüfen." };
    const A = Apos(phi);
    const x0 = Math.min(-L(a), B.x) - 10, x1 = Math.max(L(a), B.x) + 10;
    const F = v(0, yS);
    steps.push({
      chip: "Skizze",
      title: "Schubachse im Abstand e zeichnen",
      text: [
        `Skizze im Maßstab ${ms}. A₀ markieren.`,
        e > 0
          ? `Geodreieck mit dem Nullpunkt auf A₀, senkrecht nach unten ${mm(L(e))} abtragen und dort mit dem Geodreieck die waagerechte Schubachse ziehen.`
          : "e = 0: Die Schubachse geht durch A₀ – waagerechte Linie durch A₀ ziehen.",
      ],
      shapes: [P(A0, "A", "0"), { t: "seg", a: v(x0, yS), b: v(x1, yS), role: "given" }, ...(e > 0 ? [{ t: "seg" as const, a: A0, b: F, role: "help" as const, dashed: true }] : [])],
      tools: [{ t: "geodreieck", origin: F, dir: 0 }],
      focus: [A0, v(x0, yS), v(x1, yS)],
    });
    steps.push({
      chip: "Skizze",
      title: `Kurbel A₀A unter φ = ${fmt(phi, 0)}°`,
      text: [
        ...(Math.abs(phi - phiW) > 0.5 ? [`Bei φ = ${fmt(phiW, 0)}° gibt es keine Stellung – nimm φ = ${fmt(phi, 0)}°.`] : []),
        `Geodreieck auf A₀ (Null-Linie parallel zur Schubachse), ${fmt(Math.abs(phi), 0)}° antragen, Zirkel ${mm(L(a))} in A₀ → A.`,
      ],
      shapes: [{ t: "angle", c: A0, from: 0, sweep: phi, r: Math.min(12, L(a) * 0.5), text: `${fmt(Math.abs(phi), 0)}°`, role: "help" }, P(A, "A"), { t: "seg", a: A0, b: A, role: "link" }],
      tools: [{ t: "geodreieck", origin: A0, dir: 0, mark: phi }, { t: "zirkel", center: A0, r: L(a), at: phi }],
      focus: [A0, A, B],
    });
    steps.push({
      chip: "Zweischlag",
      title: "Zirkel um A mit l2 schneidet die Schubachse: B",
      text: [`Zirkel auf ${mm(L(b))} öffnen, in A einstechen und die Schubachse schneiden. Der rechte Schnittpunkt ist B (Schieber). A mit B verbinden.`],
      shapes: [{ t: "arc", c: A, r: L(b), from: angleOf(A, B) - 20, to: angleOf(A, B) + 20, role: "help" }, P(B, "B", undefined, "result"), { t: "seg", a: A, b: B, role: "link" }],
      tools: [{ t: "zirkel", center: A, r: L(b), at: angleOf(A, B) }],
      focus: [A0, A, B],
    });
    const ob = yS + L(b), un = yS - L(b);
    steps.push({
      chip: "Kontrolle",
      title: "Kontrolle: bleibt A im Band ± l2 um die Schubachse?",
      text: [
        `A darf höchstens l2 = ${mm(L(b))} von der Schubachse entfernt sein. Zeichne die beiden Parallelen im Abstand l2 und den Kurbelkreis um A₀.`,
        L(a) + L(e) <= L(b) + 1e-9 ? "Der Kurbelkreis bleibt im Band → A₀A läuft um." : "Der Kurbelkreis verlässt das Band → A₀A läuft nicht voll um.",
      ],
      shapes: [
        { t: "seg", a: v(x0, ob), b: v(x1, ob), role: "help", dashed: true },
        { t: "seg", a: v(x0, un), b: v(x1, un), role: "help", dashed: true },
        { t: "arc", c: A0, r: L(a), from: 0, to: 360, role: "curve" },
      ],
      tools: [{ t: "zirkel", center: A0, r: L(a), at: 200 }],
      focus: [A0, A, B, v(x0, ob), v(x1, un)],
    });
    return {
      steps,
      results: [{ label: { letter: "B" }, p: B, text: "Schieberlage in der Skizze" }],
      lengths: [{ name: "A₀A (Papier)", mm: L(a) }, { name: "AB (Papier)", mm: L(b) }],
      werte: [{ name: "Laufeigenschaft", wert: r.lauf }, { name: "Bezeichnung", wert: r.bezeichnung }, { name: "Skizzenmaßstab", wert: ms }],
    };
  }

  // Schleife: A0, B0, Schleifengerade durch A tangential an Kreis (B0, e)
  const B0 = v(L(b), 0);
  let phi = phiW, T: Vec | null = null, A = Apos(phi);
  for (let d = 0; d <= 180 && !T; d++) {
    for (const s of d === 0 ? [1] : [1, -1]) {
      const Ap = Apos(phiW + s * d);
      if (e === 0) { if (dist(Ap, B0) > 1e-6) { T = B0; A = Ap; phi = phiW + s * d; break; } continue; }
      const M = mid(Ap, B0);
      const S = circleCircle(M, dist(Ap, B0) / 2, B0, L(e));
      if (S.length) { T = S.reduce((p, q) => (q.y > p.y ? q : p)); A = Ap; phi = phiW + s * d; break; }
    }
  }
  if (!T) return { ...leer, steps, error: "Keine Stellung möglich – A liegt immer im Versatzkreis um B₀." };
  const dir = norm(sub(T, A));
  const ende = add(T, scale(dir, 15));
  steps.push({
    chip: "Skizze",
    title: "Gestell und Kurbel zeichnen",
    text: [
      `Skizze im Maßstab ${ms}. A₀B₀ = ${mm(L(b))} waagerecht zeichnen.`,
      `Geodreieck auf A₀, φ = ${fmt(phi, 0)}° antragen, Zirkel ${mm(L(a))} in A₀ → A.`,
    ],
    shapes: [P(A0, "A", "0"), P(B0, "B", "0"), { t: "seg", a: A0, b: B0, role: "given" }, P(A, "A"), { t: "seg", a: A0, b: A, role: "link" }],
    tools: [{ t: "geodreieck", origin: A0, dir: 0, mark: phi }, { t: "zirkel", center: A0, r: L(a), at: phi }],
    focus: [A0, B0, A],
  });
  if (e > 0) {
    const M = mid(A, B0);
    steps.push({
      chip: "Zweischlag",
      title: "Schleifengerade: Tangente von A an den Versatzkreis",
      text: [
        `Zirkel ${mm(L(e))} in B₀: Versatzkreis zeichnen (die Schleifengerade hat von B₀ immer den Abstand e).`,
        `Mitte M von AB₀ markieren, Thaleskreis um M durch A und B₀ schlagen. Er schneidet den Versatzkreis im Berührpunkt T.`,
        "Gerade von A durch T ziehen: das ist die Schleife in dieser Stellung.",
      ],
      shapes: [
        { t: "arc", c: B0, r: L(e), from: 0, to: 360, role: "help" },
        { t: "arc", c: M, r: dist(A, B0) / 2, from: angleOf(M, T) - 30, to: angleOf(M, T) + 30, role: "help" },
        P(T, "T", undefined, "result"),
        { t: "seg", a: A, b: ende, role: "link" },
        { t: "seg", a: B0, b: T, role: "link" },
      ],
      tools: [{ t: "zirkel", center: B0, r: L(e), at: angleOf(B0, T) }, { t: "zirkel", center: M, r: dist(A, B0) / 2, at: angleOf(M, T) }],
      focus: [A0, B0, A, T],
    });
  } else {
    steps.push({
      chip: "Zweischlag",
      title: "Schleifengerade durch A und B₀",
      text: ["e = 0: Die Schleife geht durch B₀ – Lineal an A und B₀ anlegen und die Gerade ziehen."],
      shapes: [{ t: "seg", a: A, b: add(B0, scale(norm(sub(B0, A)), 15)), role: "link" }],
      tools: [{ t: "lineal", a: A, b: B0 }],
      focus: [A0, B0, A],
    });
  }
  const um = Math.abs(L(b) - L(a)) > L(e) + 1e-9;
  steps.push({
    chip: "Kontrolle",
    title: "Kontrolle: kommt A dem Versatzkreis zu nahe?",
    text: [
      "Die Schleife kann nur umlaufen, wenn A nie in den Versatzkreis (Radius e um B₀) gerät.",
      um ? "Der Kurbelkreis um A₀ berührt den Versatzkreis nicht → A₀A läuft um." : "Der Kurbelkreis schneidet den Versatzkreis (oder berührt ihn) → A₀A läuft nicht (frei) um.",
    ],
    shapes: [{ t: "arc", c: A0, r: L(a), from: 0, to: 360, role: "curve" }, ...(e > 0 ? [{ t: "arc" as const, c: B0, r: L(e), from: 0, to: 360, role: "help" as const }] : [])],
    tools: [{ t: "zirkel", center: A0, r: L(a), at: 200 }],
    focus: [A0, B0, A, add(A0, v(-L(a), 0)), add(B0, v(L(e), 0))],
  });
  return {
    steps,
    results: [{ label: { letter: "T" }, p: T, text: "Berührpunkt der Schleifengeraden am Versatzkreis" }],
    lengths: [{ name: "A₀A (Papier)", mm: L(a) }, { name: "A₀B₀ (Papier)", mm: L(b) }],
    werte: [{ name: "Laufeigenschaft", wert: r.lauf }, { name: "Bezeichnung", wert: r.bezeichnung }, { name: "Skizzenmaßstab", wert: ms }],
  };
}

export const schubTyp: Aufgabentyp = {
  id: "schub",
  titel: "Umlauffähigkeit mit Schubgelenk",
  text: "Schubkurbel, Kurbel-/Schwingschleife (l_min + e vs. l′) und 2 Schubgelenke – A 2.1 (Übung 2).",
  felder: (w) => {
    const bf = wahl(w, "bauform", "schubkurbel");
    const f: ReturnType<Aufgabentyp["felder"]> = [
      { key: "bauform", kind: "wahl", label: "Bauform", standard: "schubkurbel", optionen: [
        { wert: "schubkurbel", text: "Schubkurbel (Schubachse im Gestell)" },
        { wert: "schleife", text: "Kurbel-/Schwingschleife (Schleife um B₀)" },
        { wert: "zweischub", text: "2 Dreh- + 2 Schubgelenke" },
      ] },
    ];
    if (bf === "zweischub") return [...f, { key: "eps", kind: "zahl", label: "Winkel ε zwischen den Schubrichtungen", einheit: "°" }];
    return [
      ...f,
      { key: "l1", kind: "zahl", label: "l1 = A₀A", einheit: "mm" },
      bf === "schubkurbel"
        ? { key: "l2", kind: "zahl", label: "l2 = AB (Koppel)", einheit: "mm" }
        : { key: "l4", kind: "zahl", label: "l4 = A₀B₀ (Gestell)", einheit: "mm" },
      { key: "e", kind: "zahl", label: "Versatz e", einheit: "mm", standard: 0 },
      { key: "phi", kind: "zahl", label: "Winkel φ für die Skizze", einheit: "°", standard: 60, hint: "nur für die Skizze" },
    ];
  },
  loese: loeseSchub,
  beispiele: [
    { id: "sk", titel: "A 2.1: Schubkurbel", text: "U2 Folie 11 (l1 = 12, l2 = 20, e = 5). Musterlösung: 12 + 5 < 20 → umlauffähig, Schubkurbel.", werte: { bauform: "schubkurbel", l1: 12, l2: 20, e: 5, phi: 60 } },
    { id: "ksl", titel: "A 2.1: Kurbelschleife", text: "U2 Folie 14 (l1 = 20, l4 = 12, e = 2). Musterlösung: 12 + 2 < 20 → umlauffähig, Kurbelschleife.", werte: { bauform: "schleife", l1: 20, l4: 12, e: 2, phi: 60 } },
    { id: "ssl", titel: "A 2.1: Schwingschleife", text: "U2 Folie 12 (l1 = 20, l4 = 25, e = 10). Musterlösung: 20 + 10 > 25 → totalschwingfähig, Schwingschleife.", werte: { bauform: "schleife", l1: 20, l4: 25, e: 10, phi: 60 } },
    { id: "uk7-1b", titel: "Übungsklausur 7, Aufgabe 1 b", text: "Kurbel 22 mm, Gestell 44 mm, Versatz e = 18 mm (die 31 mm im Bild sind nicht e – „Korrekte Wahl von e“). Musterlösung: l_min + e = 22 + 18 = 40 mm ≤ 44 mm = l′ → umlauffähig.", werte: { bauform: "schleife", l1: 22, l4: 44, e: 18, phi: 60 } },
    { id: "ds", titel: "A 2.1: Doppelschleife / Kreuzschubkurbel", text: "U2 Folie 11 und 15: 2 Schubgelenke, Winkel ε ≠ 0 → umlauffähig (Winkel 50° wie δ im Aufgabenblatt A 2.1, S. 2).", werte: { bauform: "zweischub", eps: 50 } },
  ],
};
