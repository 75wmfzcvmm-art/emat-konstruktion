/**
 * Aufgabentyp: Totlagen der Schwinge aus den Lagen eines Abtriebspunktes (Übungsklausur 4, A 4; Übungsklausur 5, A 4 b/c).
 * Erst B_a, B_i der Schwinge mit Zirkel finden (Kreis um B₀ mit l₃ ∩ Kreis um den Abtriebspunkt),
 * ggf. auf einen zweiten Punkt der Schwinge übertragen (ternäres Glied), dann ψ_H ablesen und
 * entweder klassisch synthetisieren (A₀ gesucht) oder mit gegebenem A₀ analysieren (l₁, l₂, φ_H).
 */
import { type Vec, add, sub, scale, dist, angleOf, rotate, fmt, v, norm, wrap180 } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";
import type { Aufgabentyp, Feld, Shape, Step, Solution, Werte } from "../types";
import { punkt, zahl, wahl } from "../types";
import { phiHaus } from "./geo";
import { loeseKlassisch, phiFelder } from "./klassisch";
import { L, massFelder, massAus, aufPapier, laenge, echtTxt, bogen } from "./hilfen";

const zusatzOpt = [
  { wert: "e", text: "Versetzung e" },
  { wert: "l1", text: "Kurbellänge l₁" },
  { wert: "l2", text: "Koppellänge l₂" },
  { wert: "l4", text: "Gestelllänge l₄" },
  { wert: "yA0", text: "y-Koordinate von A₀" },
];

export function loeseAbtrieb(w: Werte): Solution {
  const M = massAus(w);
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  const B0 = punkt(w, "B0");
  const l3 = aufPapier(M, zahl(w, "l3"));
  if (!B0) return fail("Der Schwingendrehpunkt B₀ fehlt.");
  if (!(l3 > 0)) return fail("Schwingenlänge l₃ eingeben.");
  const links = wahl(w, "seite", "links") === "links";
  const art = wahl(w, "art", "punkte");
  const B0L = L("B", "0");

  // 1) Abtriebslagen: Mittelpunkte und Radien der zweiten Kreise
  let Qa: Vec | undefined, Qi: Vec | undefined, ra = 0, ri = 0;
  const QaL = art === "abstand" ? L("C", "0") : L("C", "a"), QiL = art === "abstand" ? L("C", "0") : L("C", "i");
  if (art === "abstand") {
    Qa = Qi = punkt(w, "C0");
    ra = aufPapier(M, zahl(w, "rhoA"));
    ri = aufPapier(M, zahl(w, "rhoI"));
    if (!Qa) return fail("Der Gestellpunkt C₀ des Abtriebs fehlt.");
  } else {
    Qa = punkt(w, "Ca"); Qi = punkt(w, "Ci");
    ra = ri = aufPapier(M, zahl(w, "rho"));
    if (!Qa || !Qi) return fail("Die Lagen C_a und C_i des Abtriebspunktes fehlen.");
  }
  if (!(ra > 0 && ri > 0)) return fail("Abstände zum Abtriebspunkt eingeben.");
  const QA = Qa!, QI = Qi!;
  const schnitt = (Q: Vec, r: number) => {
    const s = circleCircle(Q, r, B0, l3);
    return s.length === 0 ? undefined : s.length === 1 ? s[0] : links ? s[0] : s[1];
  };
  const Ba0 = schnitt(QA, ra), Bi0 = schnitt(QI, ri);
  if (!Ba0 || !Bi0) return fail("Die Kreise schneiden sich nicht – Längen oder Punkte prüfen.");

  const given: Shape[] = [{ t: "point", p: B0, label: B0L, role: "given" }];
  if (art === "abstand") given.push({ t: "point", p: QA, label: QaL, role: "given" });
  else given.push({ t: "point", p: QA, label: QaL, role: "given" }, { t: "point", p: QI, label: QiL, role: "given" });
  steps.push({
    chip: "Totlagen",
    title: "Kreis um B₀ mit der Schwingenlänge",
    text: [`Zirkel auf l₃ = ${laenge(M, l3)} öffnen, in B₀ einstechen und den Bogen schlagen, auf dem der Schwingenpunkt B läuft.`],
    shapes: [...given, { t: "arc", c: B0, r: l3, from: Math.min(angleOf(B0, Ba0), angleOf(B0, Bi0)) - 25, to: Math.max(angleOf(B0, Ba0), angleOf(B0, Bi0)) + 25, role: "help" }],
    tools: [{ t: "zirkel", center: B0, r: l3, at: angleOf(B0, Ba0) }],
    focus: [B0, QA, QI, Ba0, Bi0],
  });
  const lage = (Q: Vec, QL: ReturnType<typeof L>, r: number, B: Vec, aussen: boolean): Step => ({
    chip: "Totlagen",
    title: `${aussen ? "Äußere" : "Innere"} Totlage B_${aussen ? "a" : "i"}`,
    text: [
      art === "abstand"
        ? `Zirkel auf ${QL.letter}${QL.sub}B = ${laenge(M, r)} (Abtrieb in der ${aussen ? "äußeren" : "inneren"} Totlage) öffnen, in ${QL.letter}${QL.sub} einstechen und den Bogen um B₀ schneiden.`
        : `Zirkel auf CB = ${laenge(M, r)} öffnen, in C_${aussen ? "a" : "i"} einstechen und den Bogen um B₀ schneiden.`,
      `Nimm den Schnittpunkt ${links ? "links" : "rechts"} der Richtung ${QL.letter}${QL.sub ?? ""}→B₀ (wie in der Skizze): B_${aussen ? "a" : "i"}.`,
    ],
    shapes: [bogen(Q, r, B, 15), { t: "seg", a: Q, b: B, role: "link", dashed: true }, { t: "seg", a: B0, b: B, role: "link" }, { t: "point", p: B, label: L("B", aussen ? "a" : "i"), role: "result" }],
    tools: [{ t: "zirkel", center: Q, r, at: angleOf(Q, B) }],
    focus: [Q, B0, B],
  });
  steps.push(lage(QA, QaL, ra, Ba0, true), lage(QI, QiL, ri, Bi0, false));

  // 2) ggf. Übertrag auf den zweiten Schwingenpunkt (ternäres Glied)
  let Ba = Ba0, Bi = Bi0;
  if (wahl(w, "uebertrag", "nein") === "ja") {
    const delta = zahl(w, "delta");
    const l3b = aufPapier(M, zahl(w, "l3b"));
    if (!(l3b > 0)) return fail("Länge B₀B* des zweiten Schwingenpunktes eingeben.");
    const auf = (B: Vec) => add(B0, scale(norm(sub(rotate(B, B0, delta), B0)), l3b));
    Ba = auf(Ba0); Bi = auf(Bi0);
    steps.push({
      chip: "Totlagen",
      title: "Totlagen auf den zweiten Gelenkpunkt der Schwinge übertragen",
      text: [
        `Das Glied ist starr: Geodreieck mit dem Nullpunkt auf B₀ und der Null-Linie auf B₀B_a legen, ${fmt(Math.abs(delta))}° ${delta >= 0 ? "gegen den" : "im"} Uhrzeigersinn abtragen.`,
        `Auf dieser Geraden ${laenge(M, l3b)} von B₀ aus abtragen: B*_a. Genauso von B₀B_i aus: B*_i.`,
      ],
      shapes: [
        { t: "angle", c: B0, from: angleOf(B0, Ba0), sweep: delta, r: 12, text: `${fmt(Math.abs(delta))}°`, role: "help" },
        { t: "angle", c: B0, from: angleOf(B0, Bi0), sweep: delta, r: 9, text: `${fmt(Math.abs(delta))}°`, role: "help" },
        { t: "seg", a: B0, b: Ba, role: "link" }, { t: "seg", a: B0, b: Bi, role: "link", dashed: true },
        { t: "point", p: Ba, label: { letter: "B", sub: "a", sup: "*" }, role: "result" },
        { t: "point", p: Bi, label: { letter: "B", sub: "i", sup: "*" }, role: "result" },
      ],
      tools: [{ t: "geodreieck", origin: B0, dir: angleOf(B0, Ba0), mark: wrap180(delta) }],
      focus: [B0, Ba, Bi, Ba0, Bi0],
    });
  }
  const psiH = Math.abs(wrap180(angleOf(B0, Bi) - angleOf(B0, Ba)));
  const sH = dist(Ba, Bi);
  steps.push({
    chip: "Totlagen",
    title: "Schwingwinkel ψ_H ablesen",
    text: [`Geodreieck mit dem Nullpunkt auf B₀ an B₀B_a anlegen und den Winkel bis B₀B_i ablesen: ψ_H = ${fmt(psiH)}°.`],
    rechnung: [`ψ_H = ${fmt(psiH, 2)}°`, `s_H = B_aB_i = ${laenge(M, sH)}`],
    shapes: [{ t: "angle", c: B0, from: angleOf(B0, Ba), sweep: wrap180(angleOf(B0, Bi) - angleOf(B0, Ba)), r: 15, text: `ψ_H = ${fmt(psiH)}°`, role: "result" }],
    tools: [{ t: "geodreieck", origin: B0, dir: angleOf(B0, Ba), mark: wrap180(angleOf(B0, Bi) - angleOf(B0, Ba)) }],
    focus: [B0, Ba, Bi],
  });
  const basis = [
    { label: L("B", "a"), p: Ba, text: "Schwinge in der äußeren Totlage" },
    { label: L("B", "i"), p: Bi, text: "Schwinge in der inneren Totlage" },
  ];
  const werte = [{ name: "ψ_H", wert: `${fmt(psiH, 1)}°` }, { name: "s_H", wert: echtTxt(M, sH) }];

  const weiter = wahl(w, "weiter", "nur");
  if (weiter === "synthese") {
    const k = loeseKlassisch({ ...w, eingabe: "punkte", Ba, Bi, B0 });
    if (k.error) return { ...fail(k.error), steps: [...steps, ...k.steps.slice(1)] };
    return { ...k, steps: [...steps, ...k.steps.slice(1)], werte: [...werte, ...(k.werte ?? [])], results: [...basis, ...k.results] };
  }
  if (weiter === "analyse") {
    const A0 = punkt(w, "A0");
    if (!A0) return fail("Den Kurbeldrehpunkt A₀ eingeben.");
    const da = dist(A0, Ba), di = dist(A0, Bi);
    const l1 = (da - di) / 2, l2 = (da + di) / 2;
    if (!(l1 > 0)) return fail("A₀ liegt näher an B_a als an B_i – so ist B_a keine äußere Totlage.");
    const Aa = add(A0, scale(norm(sub(Ba, A0)), l1)), Ai = add(A0, scale(norm(sub(A0, Bi)), l1));
    const phiH = phiHaus(A0, Ba, Bi);
    const pos = wahl(w, "dreh", "pos") === "pos";
    const r = pos ? phiH / (360 - phiH) : (360 - phiH) / phiH;
    steps.push(
      {
        chip: "Analyse",
        title: "Längen aus den Totlagen abmessen",
        text: [
          `Lineal an A₀ und B_a anlegen und A₀B_a = l₁ + l₂ messen, dann A₀B_i = l₂ − l₁.`,
          `Kurbellänge l₁ = halbe Differenz: Auf A₀B_a von A₀ aus l₁ abtragen → A_a; auf der Verlängerung von B_iA₀ über A₀ hinaus → A_i.`,
        ],
        rechnung: [
          `l₁ + l₂ = A₀B_a = ${laenge(M, da)}`,
          `l₂ − l₁ = A₀B_i = ${laenge(M, di)}`,
          `l₁ = (${fmt(da)} − ${fmt(di)}) mm / 2 = ${laenge(M, l1)}`,
          `l₂ = (${fmt(da)} + ${fmt(di)}) mm / 2 = ${laenge(M, l2)}`,
        ],
        shapes: [
          { t: "point", p: A0, label: L("A", "0"), role: "given" },
          { t: "seg", a: A0, b: Ba, role: "link" }, { t: "seg", a: Ai, b: Bi, role: "link", dashed: true },
          { t: "point", p: Aa, label: L("A", "a"), role: "result" }, { t: "point", p: Ai, label: L("A", "i"), role: "result" },
        ],
        tools: [{ t: "lineal", a: A0, b: Ba }],
        focus: [A0, Ba, Bi],
      },
      {
        chip: "Analyse",
        title: "Hubwinkel φ_H und Zeitverhältnis",
        text: [
          `φ_H mathematisch positiv an der Kurbel von A₀A_a nach A₀A_i ablesen (Geodreieck mit Nullpunkt auf A₀).`,
          `Bei ${pos ? "positiv" : "negativ"} drehender Kurbel dauert a→i ${pos ? "φ_H" : "360° − φ_H"}.`,
        ],
        rechnung: [
          `φ_H = ${fmt(phiH, 1)}°`,
          pos ? `t(a→i) / t(i→a) = φ_H / (360° − φ_H) = ${fmt(phiH, 1)}° / ${fmt(360 - phiH, 1)}° = ${fmt(r, 2)}` : `t(a→i) / t(i→a) = (360° − φ_H) / φ_H = ${fmt(360 - phiH, 1)}° / ${fmt(phiH, 1)}° = ${fmt(r, 2)}`,
        ],
        shapes: [{ t: "angle", c: A0, from: angleOf(A0, Aa), sweep: phiH, r: 10, text: `φ_H = ${fmt(phiH)}°`, role: "result" }, { t: "seg", a: A0, b: Aa, role: "link" }, { t: "seg", a: A0, b: Ai, role: "link" }],
        tools: [{ t: "geodreieck", origin: A0, dir: angleOf(A0, Aa), mark: wrap180(phiH) }],
        focus: [A0, Aa, Ai],
      },
    );
    werte.push(
      { name: "l₁", wert: echtTxt(M, l1) }, { name: "l₂", wert: echtTxt(M, l2) },
      { name: "φ_H", wert: `${fmt(phiH, 1)}°` }, { name: "t(a→i) / t(i→a)", wert: fmt(r, 2) },
    );
    return {
      steps,
      results: [...basis, { label: L("A", "a"), p: Aa, text: "Kurbel in der äußeren Totlage" }, { label: L("A", "i"), p: Ai, text: "Kurbel in der inneren Totlage" }],
      lengths: [{ name: "l₁", mm: l1 }, { name: "l₂", mm: l2 }, { name: "A₀B_a = l₁ + l₂", mm: da }, { name: "A₀B_i = l₂ − l₁", mm: di }],
      werte,
    };
  }
  return { steps, results: basis, lengths: [{ name: "s_H", mm: sH }], werte };
}

// ÜK 4, A 4 (Lösungsblatt S. 13, M 1:1, Ursprung A₀ des ternären Gliedes), C₀ abgemessen.
export const UK4 = { A0: v(0, 0), C0: v(-37.13, -25.66) };
// ÜK 5, A 4 (Lösungsblätter S. 14/16, M 1:1, Ursprung B₀; S. 16 ist im PDF um ≈ 0,94 verkleinert, zurückskaliert).
export const UK5 = { B0: v(0, 0), Ca: v(-21.5, 137.9), Ci: v(-37.4, 60.2), A0: v(0, -65.9) };

export const abtriebTyp: Aufgabentyp = {
  id: "abtrieb",
  titel: "Totlagen der Schwinge aus den Lagen des Abtriebs",
  text: "B_a, B_i der Schwinge aus Zylinderlängen oder Lagen C_a, C_i eines Koppelpunktes (Zirkel), ψ_H ablesen, dann A₀ klassisch suchen oder mit gegebenem A₀ l₁, l₂ und φ_H bestimmen – Übungsklausur 4 A 4, Übungsklausur 5 A 4 b/c.",
  felder: (w) => {
    const f: Feld[] = [
      { key: "B0", kind: "punkt", label: "Schwingendrehpunkt B₀", hint: "in Klausur 4 heißt er A₀ (ternäres Glied)" },
      { key: "l3", kind: "zahl", label: "Schwingenlänge l₃ = B₀B (bis zum Abtriebsgelenk)", einheit: "wie Aufgabe" },
      { key: "art", kind: "wahl", label: "Abtrieb gegeben als …", optionen: [{ wert: "abstand", text: "Gestellpunkt C₀ und Abstand C₀B in beiden Totlagen (Zylinder)" }, { wert: "punkte", text: "Lagen C_a, C_i eines Punktes mit festem Abstand CB" }], standard: "punkte" },
    ];
    if (wahl(w, "art", "punkte") === "abstand")
      f.push(
        { key: "C0", kind: "punkt", label: "Gestellpunkt C₀ des Zylinders" },
        { key: "rhoA", kind: "zahl", label: "C₀B in der äußeren Totlage", einheit: "wie Aufgabe" },
        { key: "rhoI", kind: "zahl", label: "C₀B in der inneren Totlage", einheit: "wie Aufgabe" },
      );
    else f.push({ key: "Ca", kind: "punkt", label: "C in der äußeren Totlage (C_a)" }, { key: "Ci", kind: "punkt", label: "C in der inneren Totlage (C_i)" }, { key: "rho", kind: "zahl", label: "Länge CB", einheit: "wie Aufgabe" });
    f.push(
      { key: "seite", kind: "wahl", label: "B liegt (Blick von C bzw. C₀ nach B₀) …", optionen: [{ wert: "links", text: "links" }, { wert: "rechts", text: "rechts" }], standard: "links" },
      { key: "uebertrag", kind: "wahl", label: "Zweiter Gelenkpunkt B* auf der Schwinge (ternäres Glied)?", optionen: [{ wert: "nein", text: "nein" }, { wert: "ja", text: "ja, Totlagen übertragen" }], standard: "nein" },
    );
    if (wahl(w, "uebertrag", "nein") === "ja")
      f.push({ key: "delta", kind: "zahl", label: "Winkel von B₀B nach B₀B*", einheit: "°", hint: "gegen den Uhrzeigersinn positiv" }, { key: "l3b", kind: "zahl", label: "Länge B₀B*", einheit: "wie Aufgabe" });
    const weiter = wahl(w, "weiter", "nur");
    f.push({ key: "weiter", kind: "wahl", label: "Danach …", optionen: [{ wert: "nur", text: "nur Totlagen und ψ_H" }, { wert: "synthese", text: "Kurbeldrehpunkt A₀ klassisch konstruieren" }, { wert: "analyse", text: "A₀ ist gegeben: l₁, l₂, φ_H bestimmen" }], standard: "nur" });
    if (weiter === "synthese") {
      f.push(...phiFelder(w));
      const z = wahl(w, "zusatz", "e");
      f.push(
        { key: "zusatz", kind: "wahl", label: "Zusätzlich gegeben", optionen: zusatzOpt, standard: "e" },
        { key: "zusatzWert", kind: "zahl", label: z === "yA0" ? "y_A0 (Blatt-Koordinate)" : "Wert der Zusatzgröße", einheit: z === "yA0" ? "mm" : "wie Aufgabe" },
      );
      if (z === "l4") f.push({ key: "loesung", kind: "zahl", label: "Lösung Nr.", standard: 1 });
    }
    if (weiter === "analyse")
      f.push({ key: "A0", kind: "punkt", label: "Kurbeldrehpunkt A₀" }, { key: "dreh", kind: "wahl", label: "Antrieb der Kurbel", optionen: [{ wert: "pos", text: "mathematisch positiv" }, { wert: "neg", text: "mathematisch negativ" }], standard: "pos" });
    f.push(...massFelder(1, "mm"));
    return f;
  },
  loese: loeseAbtrieb,
  beispiele: [
    {
      id: "uk4-4",
      titel: "Übungsklausur 4, Aufgabe 4 a/b",
      text: "Kraftheber: Bezeichnungen der Klausur → App: A₀ (ternäres Glied) = B₀, A = B, A₁ = B*, gesuchtes B₀ (Kurbel 5) = A₀. A₀A = 35 mm, A₀A₁ = 50 mm, ∢AA₀A₁ = 100° (A₁ im Uhrzeigersinn), C₀A_a = 43 mm, C₀A_i = 62 mm, t_aus = 1,18 · t_ein (Ausfahren = a→i, ω₅₀ > 0) → φ_H = 195°, e = 11 mm. C₀ vom Lösungsblatt abgemessen. Musterlösung: φ_H = 195°, φ̄_H = 15°, ψ_H = 40° (abgelesen); Längen für b nennt sie nicht.",
      werte: { B0: UK4.A0, l3: 35, art: "abstand", C0: UK4.C0, rhoA: 43, rhoI: 62, seite: "links", uebertrag: "ja", delta: -100, l3b: 50, weiter: "synthese", phiVorgabe: "zeit", zeit: 1.18, dreh: "pos", zusatz: "e", zusatzWert: 11, massstab: 1, einheit: "mm" },
    },
    {
      id: "uk5-4b",
      titel: "Übungsklausur 5, Aufgabe 4 b",
      text: "Filmgreifer: CB = 104 mm, B₀B = 76 mm, t_rück/t_hin = 1 → φ_H = 180°, e = 0. C_a, C_i vom Lösungsblatt abgemessen. „Ein mögliches Getriebe“: hier mit l₂ = 97 mm aus der Zeichnung der Musterlösung. Musterlösung: φ_H = 180°, ψ_H = 66°, e = 0 (dann l₁ = s_H/2).",
      werte: { B0: UK5.B0, l3: 76, art: "punkte", Ca: UK5.Ca, Ci: UK5.Ci, rho: 104, seite: "rechts", uebertrag: "nein", weiter: "synthese", phiVorgabe: "zeit", zeit: 1, dreh: "pos", zusatz: "l2", zusatzWert: 97, massstab: 1, einheit: "mm" },
    },
    {
      id: "uk5-4c",
      titel: "Übungsklausur 5, Aufgabe 4 c/d",
      text: "Wie b), aber A₀ ist gegeben (vom Lösungsblatt S. 16 abgemessen). Rückweg C_a→C_i = a→i, Kurbel positiv. Musterlösung: l₁ + l₂ = 126 mm, l₂ − l₁ = 69 mm → l₁ = 28,5 mm, φ_H = 218° (aus Zeichnung), t_R/t_H = φ_H/(360° − φ_H) = 1,54.",
      werte: { B0: UK5.B0, l3: 76, art: "punkte", Ca: UK5.Ca, Ci: UK5.Ci, rho: 104, seite: "rechts", uebertrag: "nein", weiter: "analyse", A0: UK5.A0, dreh: "pos", massstab: 1, einheit: "mm" },
    },
  ],
};
