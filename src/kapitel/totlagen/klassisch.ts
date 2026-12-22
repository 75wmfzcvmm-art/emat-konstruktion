/**
 * Aufgabentyp: „klassische“ Totlagensynthese (5. Übung, Folien 10–24; A 4.4, A 4.3, A 4.5 b/c).
 * Grundvorgabe: B_a, B_i (bzw. l₃ und ψ_H oder s_H) und φ_H, dazu eine weitere Größe (e, l₁, l₂, l₄).
 */
import { type Vec, add, sub, scale, dist, angleOf, rotate, fmt, v, norm, cross } from "../../geometry/vec";
import { lineThrough, type Line } from "../../geometry/primitives";
import type { Aufgabentyp, Feld, Shape, Step, Solution, Werte } from "../types";
import { punkt, zahl, wahl } from "../types";
import { klassisch, klassischLoesen, phiHausZeit, uebertragung, totlagen, type Bedingung, type Getriebe } from "./geo";
import { L, massFelder, massAus, aufPapier, laenge, echtTxt, mittelsenkrechte, winkelSchritt, kreis, bogen } from "./hilfen";


export function phiFelder(w: Werte): Feld[] {
  const f: Feld[] = [
    { key: "phiVorgabe", kind: "wahl", label: "Hubwinkel φ_H ist …", optionen: [{ wert: "winkel", text: "direkt gegeben" }, { wert: "zeit", text: "über ein Zeitverhältnis gegeben" }], standard: "winkel" },
  ];
  if (wahl(w, "phiVorgabe", "winkel") === "winkel") f.push({ key: "phiH", kind: "zahl", label: "Hubwinkel φ_H", einheit: "°" });
  else
    f.push(
      { key: "zeit", kind: "zahl", label: "Zeitverhältnis t(B_a→B_i) / t(B_i→B_a)", hint: "Welche Bewegung geht von B_a nach B_i? Z. B. A 4.7: Öffnen = B_a→B_i, also 8/7 = 1,143", standard: 1 },
      { key: "dreh", kind: "wahl", label: "Antrieb der Kurbel", optionen: [{ wert: "pos", text: "mathematisch positiv (gegen Uhrzeiger)" }, { wert: "neg", text: "mathematisch negativ (im Uhrzeigersinn)" }], standard: "pos" },
    );
  return f;
}

/** φH aus den Feldern, dazu der Rechenschritt (Folie 12, 5. Übung). */
export function phiSchritt(w: Werte): { phiH: number; step: Step } | { error: string } {
  if (wahl(w, "phiVorgabe", "winkel") === "winkel") {
    const phiH = zahl(w, "phiH", NaN);
    if (!(phiH > 0 && phiH < 360)) return { error: "φ_H muss zwischen 0° und 360° liegen." };
    return {
      phiH,
      step: {
        chip: "Rechnung",
        title: "Hubwinkel φ_H und Differenzwinkel φ̄_H",
        text: [
          `φ_H wird immer mathematisch positiv an der Kurbel von der äußeren (A_a) in die innere Totlage (A_i) abgetragen.`,
          phiH < 180 ? "φ_H < 180°: A₀ liegt in der negativen y-Halbebene." : phiH > 180 ? "φ_H > 180°: A₀ liegt in der positiven y-Halbebene." : "φ_H = 180°: A₀ liegt auf der Geraden B_aB_i (e = 0).",
        ],
        rechnung: [`φ̄_H = φ_H − 180° = ${fmt(phiH)}° − 180° = ${fmt(phiH - 180)}°`],
        shapes: [], tools: [], focus: [],
      },
    };
  }
  const r = zahl(w, "zeit", NaN);
  if (!(r > 0)) return { error: "Das Zeitverhältnis muss größer als 0 sein." };
  const pos = wahl(w, "dreh", "pos") === "pos";
  const phiH = phiHausZeit(r, pos);
  return {
    phiH,
    step: {
      chip: "Rechnung",
      title: "φ_H aus dem Zeitverhältnis (kleine Skizze machen!)",
      text: [
        `Bei konstanter Antriebsdrehzahl verhalten sich die Zeiten wie die Kurbelwinkel. Die Kurbel dreht ${pos ? "positiv" : "negativ"}: von A_a nach A_i überstreicht sie ${pos ? "φ_H" : "360° − φ_H"}.`,
        `Skizze: Kreis um A₀, A_a und A_i eintragen, φ_H gegen den Uhrzeigersinn von A_a nach A_i, Drehpfeil der Kurbel dazu.`,
        phiH < 180 ? "φ_H < 180°: A₀ liegt in der negativen y-Halbebene." : phiH > 180 ? "φ_H > 180°: A₀ liegt in der positiven y-Halbebene." : "φ_H = 180°: e = 0, A₀ liegt auf der Geraden B_aB_i.",
      ],
      rechnung: pos
        ? [`t(B_a→B_i) / t(B_i→B_a) = φ_H / (360° − φ_H) = ${fmt(r, 3)}`, `φ_H = 360° · ${fmt(r, 3)} / (1 + ${fmt(r, 3)}) = ${fmt(phiH, 2)}°`, `φ̄_H = φ_H − 180° = ${fmt(phiH - 180, 2)}°`]
        : [`t(B_a→B_i) / t(B_i→B_a) = (360° − φ_H) / φ_H = ${fmt(r, 3)}`, `φ_H = 360° / (1 + ${fmt(r, 3)}) = ${fmt(phiH, 2)}°`, `φ̄_H = φ_H − 180° = ${fmt(phiH - 180, 2)}°`],
      shapes: [], tools: [], focus: [],
    },
  };
}

export function loeseKlassisch(w: Werte): Solution {
  const M = massAus(w);
  const steps: Step[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], error });
  const eing = wahl(w, "eingabe", "schwinge");
  let Ba: Vec | undefined, Bi: Vec | undefined, B0: Vec | undefined;
  const BaL = L("B", "a"), BiL = L("B", "i"), B0L = L("B", "0");

  if (eing === "schwinge") {
    B0 = punkt(w, "B0");
    const Br = punkt(w, "BaRichtung");
    const l3 = aufPapier(M, zahl(w, "l3"));
    const psi = zahl(w, "psiH");
    if (!B0 || !Br) return fail("B₀ und die Richtung von B₀ nach B_a fehlen.");
    if (!(l3 > 0 && psi > 0 && psi < 180)) return fail("l₃ > 0 und 0° < ψ_H < 180° eingeben.");
    const s = wahl(w, "psiSinn", "pos") === "pos" ? 1 : -1;
    Ba = add(B0, scale(norm(sub(Br, B0)), l3));
    Bi = rotate(Ba, B0, s * psi);
    steps.push(
      {
        chip: "Gegeben",
        title: "B_a: Schwinge in der äußeren Totlage",
        text: [
          `Zirkel auf l₃ = ${laenge(M, l3)} öffnen, in B₀ einstechen und den Bogen ziehen, auf dem B läuft.`,
          `B_a liegt auf der Richtung aus der Skizze von B₀ aus.`,
        ],
        shapes: [{ t: "point", p: B0, label: B0L, role: "given" }, bogen(B0, l3, Ba, 50), { t: "seg", a: B0, b: Ba, role: "link" }, { t: "point", p: Ba, label: BaL, role: "given" }],
        tools: [{ t: "zirkel", center: B0, r: l3, at: angleOf(B0, Ba) }],
        focus: [B0, Ba, Bi],
      },
      winkelSchritt(B0, B0L, angleOf(B0, Ba), "B₀B_a", s * psi, "ψ_H", "B_i: Schwingwinkel ψ_H antragen", [`Die Gerade schneidet den Bogen in B_i. B_aB_i = s_H = ${laenge(M, dist(Ba, Bi))}.`], "Gegeben"),
    );
    steps[steps.length - 1].shapes.push({ t: "point", p: Bi, label: BiL, role: "given" }, { t: "seg", a: B0, b: Bi, role: "link", dashed: true });
  } else {
    Ba = punkt(w, "Ba"); Bi = punkt(w, "Bi");
    if (eing === "punkte") B0 = punkt(w, "B0");
    const schub = eing === "schub";
    if (!Ba || !Bi) return fail("B_a und B_i fehlen.");
    if (eing === "punkte" && !B0) return fail("B₀ fehlt.");
    const sh: Shape[] = [{ t: "point", p: Ba, label: BaL, role: "given" }, { t: "point", p: Bi, label: BiL, role: "given" }];
    if (B0) sh.push({ t: "point", p: B0, label: B0L, role: "given" }, { t: "seg", a: B0, b: Ba, role: "link" }, { t: "seg", a: B0, b: Bi, role: "link", dashed: true });
    else sh.push({ t: "line", l: lineThrough(Ba, Bi), role: "help" });
    steps.push({
      chip: "Gegeben",
      title: "Totlagen B_a und B_i einzeichnen",
      text: [
        `B_a = äußere Totlage (Kurbel und Koppel gestreckt), B_i = innere Totlage (überdeckt).`,
        `Hubstrecke s_H = B_aB_i = ${laenge(M, dist(Ba, Bi))}.` + (B0 ? ` Schwinge l₃ = B₀B_a = ${laenge(M, dist(B0, Ba))}.` : schub ? " Schubkurbel: B bewegt sich auf der Geraden B_aB_i." : " Der Schwingendrehpunkt wird für die Synthese nicht gebraucht."),
      ],
      shapes: sh,
      tools: [],
      focus: B0 ? [Ba, Bi, B0] : [Ba, Bi],
    });
  }
  const s = dist(Ba, Bi);
  if (s < 1e-6) return fail("B_a und B_i fallen zusammen.");

  const ph = phiSchritt(w);
  if ("error" in ph) return fail(ph.error);
  steps.push(ph.step);
  const phiH = ph.phiH;
  const K = klassisch(Ba, Bi, phiH);
  const dirX = angleOf(Ba, Bi), dirY = dirX + 90;
  const far = (o: Vec, d: number, k: number) => add(o, scale(v(Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)), k));

  // KOS
  steps.push({
    chip: "Konstruktion",
    title: "Schritt 1: Koordinatensystem in B_a",
    text: [
      `x-Achse: Gerade durch B_a und B_i, positiv von B_a nach B_i.`,
      `y-Achse: Geodreieck mit dem Nullpunkt auf B_a und der Mittellinie auf der x-Achse anlegen, Senkrechte zeichnen. Positiv ist die Seite, die man erreicht, wenn man +x um 90° gegen den Uhrzeigersinn dreht.`,
    ],
    shapes: [
      { t: "arrow", a: far(Ba, dirX, -10), b: far(Ba, dirX, s + 25), role: "help" },
      { t: "arrow", a: far(Ba, dirY, -10), b: far(Ba, dirY, 35), role: "help" },
      { t: "text", p: far(far(Ba, dirX, s + 28), dirY, 3), text: "x", role: "help" },
      { t: "text", p: far(far(Ba, dirY, 38), dirX, 3), text: "y", role: "help" },
    ],
    tools: [{ t: "geodreieck", origin: Ba, dir: dirX, mark: 90 }],
    focus: [Ba, Bi, far(Ba, dirY, 35)],
  });

  // Zusatzbedingung lesen
  const art = wahl(w, "zusatz", "e") as Bedingung["art"];
  const wertRoh = zahl(w, "zusatzWert", NaN);
  if (!Number.isFinite(wertRoh)) return fail("Wert der Zusatzgröße fehlt.");
  if (art === "l4" && !B0) return fail("l₄ geht nur mit gegebenem B₀.");
  const wert = art === "yAmin" || art === "yA0" ? wertRoh : aufPapier(M, wertRoh);
  const bed: Bedingung = { art, wert, B0 };

  const kA0Shapes: Shape[] = [];
  let Bm = K.Bm;
  if (K.kA0 && K.kAa) {
    const { phib } = K;
    // φ̄H von der +y-Achse abtragen (Richtung: um −φ̄H gedreht)
    steps.push(winkelSchritt(Ba, BaL, dirY, "der positiven y-Achse", -phib, "φ̄_H", "Schritt 2: φ̄_H an der y-Achse antragen", [`Auf dieser Geraden liegt der Mittelpunkt M_A0 des Kreises k_A0 (Satz vom Mittelpunktwinkel).`]));
    const ms = mittelsenkrechte(Ba, BaL, Bi, BiL);
    steps.push(...ms.steps);
    const MA0 = K.kA0.M, rA0 = K.kA0.r;
    const sg = phib > 0 ? 1 : -1;
    // gültiger Bogen: Seite sg, x_lokal > s/2
    const arcFrom = angleOf(MA0, Bi), apexAng = angleOf(MA0, K.A0(0.999));
    const sweep = ((apexAng - arcFrom + 540) % 360) - 180;
    kA0Shapes.push({ t: "arc", c: MA0, r: rA0, from: Math.min(arcFrom, arcFrom + sweep), to: Math.max(arcFrom, arcFrom + sweep), role: "curve" });
    steps.push({
      chip: "Konstruktion",
      title: "Schritt 3: Kreis k_A0 (alle möglichen Lagen von A₀)",
      text: [
        `Der Schnittpunkt der Geraden aus Schritt 2 mit der Mittelsenkrechten ist M_A0. Die Mitte von B_aB_i ist B_m.`,
        `Zirkel in M_A0 einstechen, auf B_a öffnen (r = ${fmt(rA0)} mm) und den Kreis k_A0 schlagen – er geht auch durch B_i.`,
        `A₀ liegt auf dem Bogen in der ${sg > 0 ? "positiven" : "negativen"} y-Halbebene, und zwar näher an B_i als an B_a (dicker Bogen).`,
      ],
      shapes: [
        { t: "point", p: MA0, label: L("M", "A0"), role: "help" },
        { t: "point", p: Bm, label: L("B", "m"), role: "help" },
        kreis(MA0, rA0), ...kA0Shapes,
      ],
      tools: [{ t: "zirkel", center: MA0, r: rA0, at: angleOf(MA0, Ba) }],
      focus: [Ba, Bi, MA0, K.A0(0.5)],
    });

    // kAa (immer gebraucht, um Aa einzutragen)
    steps.push(winkelSchritt(Ba, BaL, dirY, "der positiven y-Achse", -phib / 2, "φ̄_H/2", "Schritt 4: φ̄_H/2 an der y-Achse antragen", [`Auf dieser Geraden liegt M_Aa, der Mittelpunkt von k_Aa.`]));
    const ms2 = mittelsenkrechte(Ba, BaL, Bm, L("B", "m"));
    steps.push(...ms2.steps);
    const MAa = K.kAa.M, rAa = K.kAa.r;
    steps.push({
      chip: "Konstruktion",
      title: "Schritt 5: Kreis k_Aa (alle möglichen Lagen von A_a)",
      text: [`Schnitt der Geraden aus Schritt 4 mit der Mittelsenkrechten von B_aB_m ist M_Aa.`, `Zirkel in M_Aa einstechen, auf B_a öffnen (r = ${fmt(rAa)} mm), Kreis k_Aa schlagen – er geht auch durch B_m.`],
      shapes: [{ t: "point", p: MAa, label: L("M", "Aa"), role: "help" }, kreis(MAa, rAa, "curve")],
      tools: [{ t: "zirkel", center: MAa, r: rAa, at: angleOf(MAa, Ba) }],
      focus: [Ba, Bm, MAa],
    });
    if (art === "l1" && K.kAq) {
      steps.push(winkelSchritt(Ba, BaL, dirX, "der positiven x-Achse", -phib / 2, "φ̄_H/2", "Schritt 6: φ̄_H/2 an der x-Achse antragen (für k_Ā)", [`Schnitt mit der Mittelsenkrechten von B_aB_m ist M_Ā.`]));
      steps.push({
        chip: "Konstruktion",
        title: "Schritt 7: Kreis k_Ā",
        text: [`Ā ist der Punkt auf B_aA₀ mit B_aĀ = l₁. Seine möglichen Lagen liegen auf k_Ā.`, `Zirkel in M_Ā einstechen, auf B_a öffnen (r = ${fmt(K.kAq.r)} mm), Kreis k_Ā schlagen – er geht auch durch B_m.`],
        shapes: [{ t: "point", p: K.kAq.M, label: L("M", "Ā"), role: "help" }, kreis(K.kAq.M, K.kAq.r, "curve")],
        tools: [{ t: "zirkel", center: K.kAq.M, r: K.kAq.r, at: angleOf(K.kAq.M, Ba) }],
        focus: [Ba, Bm, K.kAq.M],
      });
    }
  } else {
    // φH = 180°: e = 0
    steps.push({
      chip: "Konstruktion",
      title: "Sonderfall φ_H = 180°: A₀ auf der Geraden B_aB_i",
      text: [
        `φ̄_H = 0 → e = 0: A₀ liegt auf der Verlängerung von B_aB_i über B_i hinaus.`,
        `Die Kurbellänge ist damit schon fest: l₁ = s_H / 2 = ${laenge(M, s / 2)}.`,
      ],
      rechnung: [`l₁ = B_aB_i / 2 = ${fmt(s)} mm / 2 = ${fmt(s / 2)} mm`],
      shapes: [{ t: "line", l: lineThrough(Ba, Bi), role: "curve" }, { t: "point", p: Bm, label: L("B", "m"), role: "help" }],
      tools: [{ t: "lineal", a: Ba, b: add(Bi, scale(K.ex, 60)) }],
      focus: [Ba, Bi, add(Bi, scale(K.ex, 60))],
    });
    if (art === "e") return fail("Bei φ_H = 180° ist e = 0 – wähle eine andere Zusatzgröße (l₂, l₄ oder y_Amin).");
    if (art === "l1") return fail("Bei φ_H = 180° ist l₁ = s_H/2 schon festgelegt – wähle l₂, l₄ oder y_Amin.");
  }
  if (art === "yAmin" && K.kA0) return fail("Die Vorgabe y_Amin ist hier nur für φ_H = 180° vorgesehen (A 4.5 b).");

  const sols = klassischLoesen(K, bed);
  if (sols.length === 0) return fail(`Kein A₀ auf dem gültigen Bogen erfüllt ${artName(art)} = ${fmt(wertRoh)} – Wert prüfen (z. B. e zu groß, l₁ ≥ s_H/2).`);
  const idx = Math.min(sols.length - 1, Math.max(0, Math.round(zahl(w, "loesung", 1)) - 1));
  const G = sols[idx];
  const mehrdeutig = sols.length > 1 ? ` Es gibt ${sols.length} Lösungen; hier Lösung ${idx + 1} (umschaltbar unter „Lösung“).` : "";

  const A0L = L("A", "0"), AaL = L("A", "a");
  const A0pt: Shape = { t: "point", p: G.A0, label: A0L, role: "result" };
  switch (art) {
    case "e": {
      const off = scale(K.ey, K.phib > 0 ? G.e : -G.e);
      const ln: Line = { p: add(Ba, off), d: K.ex };
      steps.push({
        chip: "Konstruktion",
        title: `Versetzung e = ${echtTxt(M, wert)} abtragen → A₀`,
        text: [
          `e ist das Lot von A₀ auf die Gerade B_aB_i. Geodreieck senkrecht zur x-Achse anlegen und e = ${laenge(M, wert)} auf der ${K.phib > 0 ? "positiven" : "negativen"} y-Seite abtragen (zweimal, dann verbinden).`,
          `Die Parallele zur x-Achse schneidet den dicken Bogen von k_A0 in A₀.${mehrdeutig}`,
        ],
        shapes: [{ t: "line", l: ln, role: "help" }, { t: "seg", a: Ba, b: add(Ba, off), role: "help", dashed: true }, A0pt],
        tools: [{ t: "geodreieck", origin: add(Ba, scale(K.ex, s / 2)), dir: dirX, mark: K.phib > 0 ? 90 : -90 }],
        focus: [Ba, Bi, G.A0],
      });
      break;
    }
    case "l4":
      steps.push({
        chip: "Konstruktion",
        title: `Gestelllänge l₄ = ${echtTxt(M, wert)} → A₀`,
        text: [`Zirkel auf l₄ = ${laenge(M, wert)} öffnen, in B₀ einstechen und k_A0 schneiden: A₀.${mehrdeutig}`],
        shapes: [bogen(B0!, wert, G.A0, 15), A0pt],
        tools: [{ t: "zirkel", center: B0!, r: wert, at: angleOf(B0!, G.A0) }],
        focus: [B0!, G.A0, Ba, Bi],
      });
      break;
    case "l2":
      steps.push({
        chip: "Konstruktion",
        title: `Koppellänge l₂ = ${echtTxt(M, wert)} → A_a → A₀`,
        text: [
          `Zirkel auf l₂ = ${laenge(M, wert)} öffnen, in B_a einstechen und k_Aa schneiden: A_a.`,
          `Gerade von B_a durch A_a verlängern bis k_A0: A₀.${mehrdeutig}`,
        ],
        shapes: [bogen(Ba, wert, G.Aa, 15), { t: "point", p: G.Aa, label: AaL, role: "result" }, { t: "seg", a: Ba, b: G.A0, role: "help" }, A0pt],
        tools: [{ t: "zirkel", center: Ba, r: wert, at: angleOf(Ba, G.Aa) }, { t: "lineal", a: Ba, b: G.A0 }],
        focus: [Ba, G.Aa, G.A0],
      });
      break;
    case "l1":
      steps.push({
        chip: "Konstruktion",
        title: `Kurbellänge l₁ = ${echtTxt(M, wert)} → Ā → A₀`,
        text: [
          `Zirkel auf l₁ = ${laenge(M, wert)} öffnen, in B_a einstechen und k_Ā schneiden: Ā.`,
          `Gerade von B_a durch Ā verlängern bis k_A0: A₀. Schnitt mit k_Aa ist A_a.${mehrdeutig}`,
        ],
        shapes: [bogen(Ba, wert, G.Aq, 15), { t: "point", p: G.Aq, label: L("Ā"), role: "help" }, { t: "seg", a: Ba, b: G.A0, role: "help" }, A0pt],
        tools: [{ t: "zirkel", center: Ba, r: wert, at: angleOf(Ba, G.Aq) }, { t: "lineal", a: Ba, b: G.A0 }],
        focus: [Ba, G.Aq, G.A0],
      });
      break;
    case "yA0":
      steps.push({
        chip: "Konstruktion",
        title: `A₀ auf der Geraden y = ${fmt(wert)} mm`,
        text: [
          `Die y-Koordinate von A₀ ist vorgegeben (z. B. A₀y auf dem Blatt oder die Kante des Bauraums).`,
          `Geodreieck parallel zur x-Achse des Blattes anlegen und die Gerade y = ${fmt(wert)} mm ziehen. Ihr Schnitt mit dem dicken Bogen von k_A0 ist A₀.${mehrdeutig}`,
        ],
        rechnung: [`x_A0 = ${fmt(G.A0.x)} mm, y_A0 = ${fmt(G.A0.y)} mm`],
        shapes: [{ t: "line", l: { p: v(0, wert), d: v(1, 0) }, role: "help" }, A0pt],
        tools: [{ t: "lineal", a: v(G.A0.x - 40, wert), b: v(G.A0.x + 40, wert) }],
        focus: [G.A0, Ba, Bi],
      });
      break;
    case "yAmin":
      steps.push({
        chip: "Konstruktion",
        title: `Tiefster Punkt der Kurbel bei y = ${fmt(wert)} mm → A₀`,
        text: [
          `Der Kurbelkreis (Radius l₁ um A₀) soll die Gerade y = ${fmt(wert)} mm gerade berühren.`,
          `Also liegt A₀ auf der Geraden B_aB_i genau l₁ = ${laenge(M, G.l1)} über y = ${fmt(wert)} mm: Zirkel auf l₁, vom Schnitt der Geraden B_aB_i mit y = ${fmt(wert)} mm aus abtragen.`,
        ],
        rechnung: [`y_A0 = y_Amin + l₁ = ${fmt(wert)} mm + ${fmt(G.l1)} mm = ${fmt(G.A0.y)} mm`, `x_A0 = ${fmt(G.A0.x)} mm`],
        shapes: [kreis(G.A0, G.l1), { t: "line", l: { p: v(0, wert), d: v(1, 0) }, role: "help" }, A0pt],
        tools: [{ t: "zirkel", center: G.A0, r: G.l1, at: -90 }],
        focus: [G.A0, Ba, Bi],
      });
      break;
  }

  // A_a eintragen und Getriebe zeichnen
  steps.push(getriebeSchritt(G, B0, M, K.kAa ? "Gerade A₀B_a ziehen. Sie schneidet k_Aa in A_a" : `Auf A₀B_a von A₀ aus l₁ = ${laenge(M, G.l1)} abtragen: A_a`));
  const res = ergebnis(G, B0, M, phiH, steps, eing === "schub");
  return res;
}

function artName(a: Bedingung["art"]) {
  return a === "e" ? "e" : a === "l1" ? "l₁" : a === "l2" ? "l₂" : a === "l4" ? "l₄" : a === "yA0" ? "y_A0" : "y_Amin";
}

function getriebeSchritt(G: Getriebe, B0: Vec | undefined, M: ReturnType<typeof massAus>, aaText: string): Step {
  const sh: Shape[] = [
    { t: "seg", a: G.A0, b: G.Aa, role: "link" },
    { t: "seg", a: G.Aa, b: G.Ba, role: "link" },
    { t: "seg", a: G.A0, b: G.Bi, role: "help", dashed: true },
    { t: "seg", a: G.A0, b: G.Ai, role: "help", dashed: true },
    { t: "point", p: G.Aa, label: L("A", "a"), role: "result" },
    { t: "point", p: G.Ai, label: L("A", "i"), role: "result" },
    { t: "point", p: G.A0, label: L("A", "0"), role: "result" },
  ];
  if (B0) sh.push({ t: "seg", a: B0, b: G.Ba, role: "link" }, { t: "seg", a: B0, b: G.A0, role: "help", dashed: true });
  return {
    chip: "Ergebnis",
    title: "Getriebe in der äußeren Totlage einzeichnen",
    text: [
      `${aaText} (Strecklage: A_a liegt zwischen A₀ und B_a).`,
      `Kurbel l₁ = A₀A_a = ${laenge(M, G.l1)}, Koppel l₂ = A_aB_a = ${laenge(M, G.l2)}` + (B0 ? `, Gestell l₄ = A₀B₀ = ${laenge(M, dist(G.A0, B0))}.` : "."),
      `Probe: A_i liegt auf der Verlängerung von B_iA₀ über A₀ hinaus, A₀A_i = l₁.`,
    ],
    rechnung: [
      `l₁ = (A₀B_a − A₀B_i) / 2 = (${fmt(dist(G.A0, G.Ba))} − ${fmt(dist(G.A0, G.Bi))}) mm / 2 = ${fmt(G.l1)} mm`,
      `l₂ = (A₀B_a + A₀B_i) / 2 = (${fmt(dist(G.A0, G.Ba))} + ${fmt(dist(G.A0, G.Bi))}) mm / 2 = ${fmt(G.l2)} mm`,
    ],
    shapes: sh,
    tools: [{ t: "lineal", a: G.A0, b: G.Ba }],
    focus: [G.A0, G.Ba, G.Bi, ...(B0 ? [B0] : [])],
  };
}

function ergebnis(G: Getriebe, B0: Vec | undefined, M: ReturnType<typeof massAus>, phiH: number, steps: Step[], schub: boolean): Solution {
  const werte = [
    { name: "φ_H", wert: `${fmt(phiH, 2)}°` },
    { name: "l₁", wert: echtTxt(M, G.l1) },
    { name: "l₂", wert: echtTxt(M, G.l2) },
    { name: "e", wert: echtTxt(M, G.e) },
  ];
  const lengths = [
    { name: "l₁ = A₀A_a", mm: G.l1 },
    { name: "l₂ = A_aB_a", mm: G.l2 },
    { name: "e", mm: G.e },
  ];
  if (B0) {
    const l3 = dist(B0, G.Ba), l4 = dist(B0, G.A0);
    werte.push({ name: "l₃", wert: echtTxt(M, l3) }, { name: "l₄", wert: echtTxt(M, l4) });
    lengths.push({ name: "l₄ = A₀B₀", mm: l4 });
    const mu = uebertragung(G.l1, G.l2, l3, l4);
    // Kontrolle mit der Totlagenanalyse
    const seite = Math.sign(cross(sub(B0, G.A0), sub(G.Ba, G.A0))) >= 0 ? 1 : -1;
    const T = totlagen(G.A0, B0, G.l1, G.l2, l3, seite);
    const rech: string[] = [];
    if (T) rech.push(`Kontrolle Totlagenanalyse: φ_H = ${fmt(T.phiH)}°, ψ_H = ${fmt(Math.abs(T.psiH))}°`);
    if (mu) {
      rech.push(`μ_innen = ${fmt(mu.innen)}°, μ_außen = ${fmt(mu.aussen)}° → μ_min = ${fmt(mu.min)}°`);
      werte.push({ name: "μ_min", wert: `${fmt(mu.min)}°` });
    }
    steps.push({
      chip: "Kontrolle",
      title: "Kontrolle und Übertragungswinkel",
      text: [`Rechnerische Kontrolle der Zeichnung. μ_min ist der kleinste spitze Winkel zwischen Koppel und Schwinge (Kurbel in Gestelllage).`],
      rechnung: rech,
      shapes: [], tools: [], focus: [G.A0, G.Ba, B0],
    });
  } else if (schub) {
    steps.push({
      chip: "Kontrolle",
      title: "Kontrolle Schubkurbel",
      text: [`Rechnerische Kontrolle mit den Formeln der Schubkurbel (A 4.2): Es muss s_H = B_aB_i herauskommen.`],
      rechnung: [
        `sin β_a = e / (l₂ + l₁) = ${fmt(G.e)} / ${fmt(G.l1 + G.l2)} → β_a = ${fmt((Math.asin(Math.min(1, G.e / (G.l1 + G.l2))) * 180) / Math.PI)}°`,
        `sin β_i = e / (l₂ − l₁) = ${fmt(G.e)} / ${fmt(G.l2 - G.l1)} → β_i = ${fmt((Math.asin(Math.min(1, G.e / (G.l2 - G.l1))) * 180) / Math.PI)}°`,
        `s_H = s_a − s_i = √((l₁+l₂)² − e²) − √((l₂−l₁)² − e²) = ${fmt(Math.sqrt((G.l1 + G.l2) ** 2 - G.e ** 2) - Math.sqrt((G.l2 - G.l1) ** 2 - G.e ** 2))} mm`,
      ],
      shapes: [], tools: [], focus: [G.A0, G.Ba],
    });
  }
  return {
    steps,
    results: [
      { label: L("A", "0"), p: G.A0, text: `A₀ (x = ${fmt(G.A0.x)} mm, y = ${fmt(G.A0.y)} mm)` },
      { label: L("A", "a"), p: G.Aa, text: "Kurbel in der äußeren Totlage" },
      { label: L("A", "i"), p: G.Ai, text: "Kurbel in der inneren Totlage" },
    ],
    lengths,
    werte,
  };
}

// ---------- Felder und Beispiele ----------

const zusatzOpt = (mitB0: boolean) => [
  { wert: "e", text: "Versetzung e" },
  { wert: "l1", text: "Kurbellänge l₁" },
  { wert: "l2", text: "Koppellänge l₂" },
  ...(mitB0 ? [{ wert: "l4", text: "Gestelllänge l₄" }] : []),
  { wert: "yAmin", text: "y_Amin (tiefster Punkt von A, nur φ_H = 180°)" },
  { wert: "yA0", text: "y-Koordinate von A₀ (Gerade y = konst., z. B. Bauraumkante)" },
];

// A 4.4: B₀ oben, B_a fast senkrecht darunter (Aufgabenblatt), Bi um ψH = 60° gegen den Uhrzeigersinn.
const B0_44 = v(60, 160);
const BaR_44 = add(B0_44, v(Math.cos((-79 * Math.PI) / 180) * 45, Math.sin((-79 * Math.PI) / 180) * 45));
const w44 = { eingabe: "schwinge", B0: B0_44, BaRichtung: BaR_44, l3: 45, psiH: 60, psiSinn: "pos", phiVorgabe: "winkel", phiH: 164, massstab: 10, einheit: "cm" };
// A 4.5: Lösungsblatt (M 1:1, Ursprung D₀), B_a vom Blatt, B_i aus Teil a (Kreis l₆' um K_i ∩ Kreis l₃ um B₀).
export const A45 = { D0: v(0, 0), B0: v(111.31, 95.60), Ba: v(69.67, 124.07), Ka: v(130.95, 156.67), Ki: v(130.92, 35.39), Da: v(16.40, 95.64) };
export const A45_Bi = ((): Vec => {
  const l6 = dist(A45.Ba, A45.Ka), l3 = dist(A45.B0, A45.Ba);
  const d = dist(A45.Ki, A45.B0);
  const a = (l6 * l6 - l3 * l3 + d * d) / (2 * d);
  const h = Math.sqrt(l6 * l6 - a * a);
  const u = norm(sub(A45.B0, A45.Ki));
  const base = add(A45.Ki, scale(u, a));
  const c1 = add(base, scale(v(-u.y, u.x), h)), c2 = add(base, scale(v(u.y, -u.x), h));
  return dist(c1, A45.Ba) < dist(c2, A45.Ba) ? c1 : c2;
})();

// Übungsklausuren (Dezember-Download): Punkte vom Lösungsblatt der Musterlösung abgemessen (Papier-mm, y nach oben).
const richtungsPunkt = (o: Vec, grad: number) => add(o, v(Math.cos((grad * Math.PI) / 180) * 50, Math.sin((grad * Math.PI) / 180) * 50));
/** ÜK 1, A 2 (M 1:1, Ursprung B₀): B_a unter 189,25°, B_i 50° im Uhrzeigersinn davon. */
export const UK1 = { B0: v(0, 0), BaR: richtungsPunkt(v(0, 0), 189.25) };
/** ÜK 2, A 2 (M 1:6, Ursprung B₀): B_a unter 67,0°, B_i 64° gegen den Uhrzeigersinn. */
export const UK2 = { B0: v(0, 0), BaR: richtungsPunkt(v(0, 0), 67.0) };
/** ÜK 3, A 3 c (M 3:1, Ursprung F_a): F_a, F_i auf der Schwinge, Schwingendrehpunkt A₀, Bauraum-Oberkante y = 148 mm. */
export const UK3 = { Fa: v(0, 0), Fi: v(-66.15, 50.1), A0: v(34.4, 113.78), yBauraum: 148.0, E0: v(-39.87, 148.0) };
/** ÜK 7, A 3 c (M 1:10, Ursprung A_a): Totlagen A_a = A₃, A_i = A₁ der Schwinge, ML-Zeichnung: D₀ ≈ (−76,4|10,6), D_a ≈ (−55,7|8,3). */
export const UK7 = { Aa: v(0, 0), Ai: v(-51.15, -13.76), D0: v(-76.38, 10.58), Da: v(-55.74, 8.29) };

export const klassischTyp: Aufgabentyp = {
  id: "klassisch",
  titel: "Totlagensynthese (klassisch): A₀ aus B_a, B_i, φ_H",
  text: "Kurbelschwinge oder Schubkurbel aus den Totlagen B_a, B_i (bzw. l₃ und ψ_H), dem Hubwinkel φ_H (oder Zeitverhältnis) und e, l₁, l₂ oder l₄ – A 4.4 mit Zusatzaufgaben, A 4.3, A 4.5 b/c.",
  felder: (w) => {
    const eing = wahl(w, "eingabe", "schwinge");
    const f: Feld[] = [
      { key: "eingabe", kind: "wahl", label: "Gegeben ist …", optionen: [{ wert: "schwinge", text: "B₀, Schwingenlänge l₃ und ψ_H" }, { wert: "punkte", text: "B_a, B_i und B₀ als Punkte" }, { wert: "frei", text: "nur B_a und B_i als Punkte (Kurbelschwinge, B₀ egal)" }, { wert: "schub", text: "Schubkurbel: B_a und B_i auf der Schubgeraden" }], standard: "schwinge" },
    ];
    if (eing === "schwinge")
      f.push(
        { key: "B0", kind: "punkt", label: "Schwingendrehpunkt B₀" },
        { key: "BaRichtung", kind: "punkt", label: "Punkt in Richtung B₀→B_a", hint: "nur die Richtung zählt, z. B. B_a aus der Skizze antippen" },
        { key: "l3", kind: "zahl", label: "Schwingenlänge l₃", einheit: "wie Aufgabe" },
        { key: "psiH", kind: "zahl", label: "Schwingwinkel ψ_H", einheit: "°" },
        { key: "psiSinn", kind: "wahl", label: "B_i liegt von B_a aus …", optionen: [{ wert: "pos", text: "gegen den Uhrzeigersinn um B₀" }, { wert: "neg", text: "im Uhrzeigersinn um B₀" }], standard: "pos" },
      );
    else {
      f.push({ key: "Ba", kind: "punkt", label: "Äußere Totlage B_a" }, { key: "Bi", kind: "punkt", label: "Innere Totlage B_i" });
      if (eing === "punkte") f.push({ key: "B0", kind: "punkt", label: "Schwingendrehpunkt B₀" });
    }
    f.push(...phiFelder(w));
    const z = wahl(w, "zusatz", "e");
    f.push(
      { key: "zusatz", kind: "wahl", label: "Zusätzlich gegeben", optionen: zusatzOpt(eing === "schwinge" || eing === "punkte"), standard: "e" },
      { key: "zusatzWert", kind: "zahl", label: z === "yAmin" ? "y_Amin (Blatt-Koordinate)" : z === "yA0" ? "y_A0 (Blatt-Koordinate)" : "Wert der Zusatzgröße", einheit: z === "yAmin" || z === "yA0" ? "mm" : "wie Aufgabe" },
    );
    if (z === "l4") f.push({ key: "loesung", kind: "zahl", label: "Lösung Nr.", hint: "falls der Kreis um B₀ k_A0 zweimal schneidet", standard: 1 });
    f.push(...massFelder(1, "mm"));
    return f;
  },
  loese: loeseKlassisch,
  beispiele: [
    { id: "a44", titel: "A 4.4 Fahrwerk (e = 12 cm)", text: "5. Übung, Folie 18: l₃ = 45 cm, ψ_H = 60°, φ_H = 164°, e = 12 cm, M 1:10. Musterlösung: l₁ = 21,6 cm, l₂ = 49 cm, l₄ = 69,4 cm.", werte: { ...w44, zusatz: "e", zusatzWert: 12 } },
    { id: "a44-l2", titel: "Zusatz A 4.4 (l₂ = 55 cm)", text: "5. Übung, Folie 20: wie A 4.4, aber l₂ = 55 cm statt e. Musterlösung: l₁ = 21,4 cm, e = 15,7 cm, l₄ = 75,8 cm.", werte: { ...w44, zusatz: "l2", zusatzWert: 55 } },
    { id: "a44-l4", titel: "Zusatz A 4.4 (l₄ = 70 cm)", text: "5. Übung, Folie 22: wie A 4.4, aber l₄ = 70 cm. Musterlösung: l₁ = 21,6 cm, l₂ = 49,4 cm, e = 17,6 cm (die App liefert e ≈ 12,2 cm – passt zu l₁/l₂ der Musterlösung; die 17,6 cm sind vermutlich ein Ablesefehler).", werte: { ...w44, zusatz: "l4", zusatzWert: 70, loesung: 1 } },
    { id: "a44-l1", titel: "Zusatz A 4.4 (l₁ = 21 cm)", text: "5. Übung, Folie 24: wie A 4.4, aber l₁ = 21 cm. Musterlösung: l₂ = 60,7 cm, e = 20 cm, l₄ = 82,2 cm.", werte: { ...w44, zusatz: "l1", zusatzWert: 21 } },
    { id: "a43", titel: "A 4.3 Dosierpumpe (Schubkurbel)", text: "5. Übung, Folie 32: s_H = 240 mm, t_e/t_a = 1,2 (ω > 0), l₁ = 100 mm, hier gezeichnet im M 1:4 (B_a, B_i frei gewählt). Musterlösung: l₂ = 475 mm, e_max = 254 mm.", werte: { eingabe: "schub", Ba: v(130, 40), Bi: v(130, 100), phiVorgabe: "zeit", zeit: 1.2, dreh: "pos", zusatz: "l1", zusatzWert: 100, massstab: 4, einheit: "mm" } },
    { id: "a45b", titel: "A 4.5 b Erdölpumpe (t_H/t_S = 1)", text: "6. Übung, Folie 19: B_a vom Lösungsblatt (M 1:1, Ursprung D₀), B_i aus Teil a, t_H/t_S = 1 → φ_H = 180°, y_Amin = 0. Musterlösung: x_A0 = 69 mm, y_A0 = 28 mm, l₁ = 28 mm, l₂ = 104 mm (die App liefert l₂ ≈ 68 mm; 104 mm passt nicht zu A₀B_a – vermutlich Fehler auf der Folie).", werte: { eingabe: "punkte", Ba: A45.Ba, Bi: A45_Bi, B0: A45.B0, phiVorgabe: "zeit", zeit: 1, dreh: "pos", zusatz: "yAmin", zusatzWert: 0, massstab: 1, einheit: "mm" } },
    { id: "a45c", titel: "A 4.5 c Erdölpumpe (t_H/t_S = 0,8, e = 30 mm)", text: "6. Übung, Folie 24: Heben = B_i→B_a, also t(B_a→B_i)/t(B_i→B_a) = 1/0,8 = 1,25, Kurbel positiv → φ_H = 200°; e = 30 mm (größte Versetzung = kleinstes l₁). Antwort zur Drehrichtung: mathematisch positiv – nur dann ist φ_H = 200° und A₀ liegt rechts (x_A0 > 69 mm aus b); negativ ergäbe φ_H = 160° und A₀ links. Musterlösung: x_A0 = 99 mm, y_A0 = 29 mm, l₁ = 25 mm, l₂ = 74 mm.", werte: { eingabe: "punkte", Ba: A45.Ba, Bi: A45_Bi, B0: A45.B0, phiVorgabe: "zeit", zeit: 1.25, dreh: "pos", zusatz: "e", zusatzWert: 30, massstab: 1, einheit: "mm" } },
    { id: "uk1-2", titel: "Übungsklausur 1, Aufgabe 2 a", text: "Stößel: t_E/t_A = 1,25, Ausfahren = B_a→B_i, also t(B_a→B_i)/t(B_i→B_a) = t_A/t_E = 0,8 (Kurbel positiv) → φ_H = 160°, φ̄_H = −20°; ψ_H = 50°, l₃ = 67,5 mm, A₀y = 72,5 mm (aus Aufgabe 3), M 1:1, Ursprung B₀. Richtung B₀→B_a vom Lösungsblatt abgemessen (189,25°). Musterlösung: l₁ = 26,5 mm, l₂ = 72 mm, A₀ = (−15|72,5), l₀ = 74 mm; 2 b: μ_min = 39,6°.", werte: { eingabe: "schwinge", B0: UK1.B0, BaRichtung: UK1.BaR, l3: 67.5, psiH: 50, psiSinn: "neg", phiVorgabe: "zeit", zeit: 0.8, dreh: "pos", zusatz: "yA0", zusatzWert: 72.5, massstab: 1, einheit: "mm" } },
    { id: "uk2-2", titel: "Übungsklausur 2, Aufgabe 2 a", text: "Fenster: t_Öffnen/t_Schließen = 8/7, ψ_H = 64°, l₁ = 204 mm, l₃ = 420 mm, M 1:6, Ursprung B₀. Die Musterlösung rechnet 8/7 = φ_H/(360° − φ_H) → φ_H ≈ 192° (obwohl sie „Schließen = B_a→B_i“ schreibt – mit ω₁₀ > 0 gäbe das 168°; die Zeichnung der ML benutzt 192°, daher hier 8/7 eingegeben). Musterlösung: x_A0 = −780 mm, y_A0 = −90 mm, l₂ = 858 mm; 2 b: μ_min = 37,5° (mit l₄ = 804 mm).", werte: { eingabe: "schwinge", B0: UK2.B0, BaRichtung: UK2.BaR, l3: 420, psiH: 64, psiSinn: "pos", phiVorgabe: "zeit", zeit: 8 / 7, dreh: "pos", zusatz: "l1", zusatzWert: 204, massstab: 6, einheit: "mm" } },
    { id: "uk3-3c", titel: "Übungsklausur 3, Aufgabe 3 c", text: "Abzugsvorrichtung mit Zweischlag: Die App-Bezeichnungen B_a, B_i, B₀, A₀ entsprechen F_a, F_i, A₀ (Schwinge) und E₀ der Klausur. t_senk/t_hebe = 5/7, Heben = a→i, ω₅₀ < 0 → t(a→i)/t(i→a) = 7/5 = 1,4, negativ → φ_H = 150°. Kleinstes l₅ bei E₀ an der Oberkante des Bauraums (y = 148 mm auf dem Blatt). M 3:1 → Maßstab 1 : 0,333. Punkte vom Lösungsblatt abgemessen. Musterlösung: ψ_H = 41°, l₅ = E₀E = 9 mm, l₄ = EF = 43 mm, E₀A₀ = 27 mm.", werte: { eingabe: "punkte", Ba: UK3.Fa, Bi: UK3.Fi, B0: UK3.A0, phiVorgabe: "zeit", zeit: 1.4, dreh: "neg", zusatz: "yA0", zusatzWert: UK3.yBauraum, massstab: 1 / 3, einheit: "mm" } },
    { id: "uk7-3c", titel: "Übungsklausur 7, Aufgabe 3 c", text: "Glasspeiser: Totlagen A_a = A₃ und A_i = A₁ der Schwinge A₀A (in der App B_a, B_i; der gesuchte Kurbeldrehpunkt D₀ heißt in der App A₀). φ_H = 144°, e = 300 mm, M 1:10, Punkte vom Lösungsblatt abgemessen. Die Musterlösung nennt keine Längen; aus ihrer Zeichnung abgemessen: D₀D ≈ 208 mm, DA ≈ 562 mm.", werte: { eingabe: "frei", Ba: UK7.Aa, Bi: UK7.Ai, phiVorgabe: "winkel", phiH: 144, zusatz: "e", zusatzWert: 300, massstab: 10, einheit: "mm" } },
  ],
};

