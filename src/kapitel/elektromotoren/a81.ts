/**
 * Übung 13, Aufgabe 8.1 (Motorenauswahl, Dauerbetrieb):
 *  Schritt 1  Lastdaten aus dem Drehzahl-Zeit-Profil (Beschleunigungsmoment, Effektivmoment)
 *  Schritt 2  Umrechnung über das Getriebe auf die Motorseite (n_mot, M_mot,max, M_mot,eff, P_max)
 *  Schritt 3  Motorkennlinie im Extremarbeitspunkt (n0,theor, I, U, η) und Prüfung gegen den Verstärker
 */
import type { Aufgabentyp, Feld, Label, Shape, Solution, Step, Vec, Werte } from "../types";
import { zahl, wahl } from "../types";
import { umbrechen, z, zu } from "./zahl";
import { P, achsen, bruch, xMarke, yMarke, zk } from "./diagramm";

const PI = Math.PI;

// ---------- Diagramme ----------

type Phasen = { t1: number; t2: number; t3: number; t4: number; n: number };

/** Zeitachse mit verkürzter Konstantfahrt: Rampen und Pause bekommen lesbare Breiten. */
function zeitachse(ph: Phasen) {
  const ta = ph.t1, tk = ph.t2 - ph.t1, tb = ph.t3 - ph.t2, tp = ph.t4 - ph.t3;
  const tmax = Math.max(ta, tb, tp);
  const wa = 12 + 16 * (ta / tmax), wb = 12 + 16 * (tb / tmax), wp = 12 + 14 * (tp / tmax), wk = 50;
  const x = [0, wa, wa + wk, wa + wk + wb, wa + wk + wb + wp];
  return { x, wa, wb, wp, wk, ta, tk, tb, tp };
}

function profilShapes(ph: Phasen, y0: number): { shapes: Shape[]; pts: Vec[]; focus: Vec[] } {
  const ax = zeitachse(ph);
  const H = 32;
  const [x0, x1, x2, x3, x4] = ax.x;
  const pts = [P(x0, y0), P(x1, y0 + H), P(x2, y0 + H), P(x3, y0), P(x4, y0)];
  const shapes: Shape[] = [
    ...achsen(P(0, y0), x4 + ax.wa + 18, H + 14, "t [s]", "n [min⁻¹]"),
    { t: "poly", pts, role: "curve" },
    { t: "poly", pts: [P(x4, y0), P(x4 + ax.wa, y0 + H), P(x4 + ax.wa + 10, y0 + H)], role: "curve", dashed: true },
    ...bruch((x1 + x2) / 2, y0 + H),
    ...bruch((x1 + x2) / 2, y0),
    ...xMarke(x1, y0, zk(ph.t1)),
    ...xMarke(x2, y0, zk(ph.t2)),
    ...xMarke(x3, y0, zk(ph.t3)),
    ...xMarke(x4, y0, zk(ph.t4)),
    { t: "poly", pts: [P(x1, y0), P(x1, y0 + H)], role: "help", dashed: true },
    { t: "poly", pts: [P(x2, y0), P(x2, y0 + H)], role: "help", dashed: true },
    { t: "text", p: P((x1 + x2) / 2 + 12, y0 + H + 4), text: `n = ${zk(ph.n)} min⁻¹`, role: "given", size: 0.5 },
    { t: "text", p: P(x1 / 2 - 4, y0 + H / 2 + 3), text: "①", role: "given", size: 0.6 },
    { t: "text", p: P((x1 + x2) / 2, y0 + H / 2), text: "②", role: "given", size: 0.6 },
    { t: "text", p: P((x2 + x3) / 2 + 4, y0 + H / 2 + 3), text: "③", role: "given", size: 0.6 },
    { t: "text", p: P((x3 + x4) / 2, y0 + 5), text: "④", role: "given", size: 0.6 },
  ];
  return { shapes, pts, focus: [P(-10, y0 - 8), P(x4 + ax.wa + 18, y0 + H + 18)] };
}

function momentShapes(ph: Phasen, M: number[], y0: number): Shape[] {
  const ax = zeitachse(ph);
  const [x0, x1, x2, x3, x4] = ax.x;
  const mmax = Math.max(...M.map(Math.abs), 1e-12);
  const s = 24 / mmax;
  const ys = M.map((m) => y0 + m * s);
  const pts = [P(x0, ys[0]), P(x1, ys[0]), P(x1, ys[1]), P(x2, ys[1]), P(x2, ys[2]), P(x3, ys[2]), P(x3, ys[3]), P(x4, ys[3])];
  const out: Shape[] = [
    ...achsen(P(0, y0), x4 + ax.wa + 18, 30, "t", "M [Nm]"),
    { t: "poly", pts, role: "result" },
    ...bruch((x1 + x2) / 2, y0),
  ];
  const xs = [(x0 + x1) / 2, (x1 + x2) / 2, (x2 + x3) / 2, (x3 + x4) / 2];
  M.forEach((m, k) => out.push({ t: "text", p: P(xs[k], ys[k] + (k === 3 ? -4 : 3)), text: `M${"₁₂₃₄"[k]} = ${z(m)}`, role: "result", size: 0.42 }));
  return out;
}

export type KennlinieDaten = {
  n0: number; // Leerlaufdrehzahl der gezeichneten Kennlinie [min⁻¹]
  MH: number; // zugehöriges Anhaltemoment [Nm]
  ap?: { M: number; n: number }; // Arbeitspunkt (optional)
  kat?: { n0: number; MH: number }; // Katalogkennlinie (gestrichelt)
  nGrenz?: number; // k_n·U_max
  MGrenz?: number; // k_M·I_max
  mEinheit: "mNm" | "Nm";
  y0?: number;
  /** feste Achsenlängen (M, n), damit eine zweite Kennlinie in dieselbe Zeichnung passt */
  skala?: { M: number; n: number };
  /** nur Kennlinie/Punkte zeichnen (Achsen stehen schon aus einem früheren Schritt) */
  ohneAchsen?: boolean;
  n0Label?: Label;
  MHLabel?: Label;
  /** M_H-Punkt weglassen (wenn er zu nah am Arbeitspunkt läge) */
  ohneMH?: boolean;
};

/** Drehzahl-Drehmoment-Kennlinie mit Arbeitspunkt (Achsen in min⁻¹ und mNm bzw. Nm). */
export function kennlinieShapes(d: KennlinieDaten): { shapes: Shape[]; ap?: Vec; focus: Vec[] } {
  const y0 = d.y0 ?? 0;
  const f = d.mEinheit === "mNm" ? 1000 : 1;
  const Mmax = d.skala?.M ?? Math.max(d.MH, d.kat?.MH ?? 0, d.MGrenz ?? 0, d.ap?.M ?? 0) * 1.12;
  const nmax = d.skala?.n ?? Math.max(d.n0, d.kat?.n0 ?? 0, d.nGrenz ?? 0, d.ap?.n ?? 0) * 1.12;
  const sx = 110 / Mmax, sy = 56 / nmax;
  const q = (M: number, n: number) => P(M * sx, y0 + n * sy);
  const ap = d.ap ? q(d.ap.M, d.ap.n) : undefined;
  const shapes: Shape[] = d.ohneAchsen ? [] : [...achsen(P(0, y0), 122, 64, `M [${d.mEinheit}]`, "n [min⁻¹]")];
  if (d.kat) {
    shapes.push({ t: "poly", pts: [q(0, d.kat.n0), q(d.kat.MH, 0)], role: "given", dashed: true });
    shapes.push({ t: "text", p: P(q(0, d.kat.n0).x + 22, q(0, d.kat.n0).y + 1), text: "Katalog-Kennlinie", role: "given", size: 0.42 });
  }
  if (d.nGrenz !== undefined) {
    shapes.push({ t: "poly", pts: [q(0, d.nGrenz), q(Mmax, d.nGrenz)], role: "help", dashed: true });
    shapes.push({ t: "text", p: P(q(Mmax, d.nGrenz).x - 16, q(0, d.nGrenz).y + 3), text: `k_n·U_max = ${zk(d.nGrenz)}`, role: "help", size: 0.42 });
  }
  if (d.MGrenz !== undefined) {
    shapes.push({ t: "poly", pts: [q(d.MGrenz, 0), q(d.MGrenz, nmax)], role: "help", dashed: true });
    shapes.push({ t: "text", p: P(q(d.MGrenz, 0).x + 13, y0 + 22), text: `k_M·I_max = ${zk(d.MGrenz * f)}`, role: "help", size: 0.42 });
  }
  shapes.push(
    { t: "poly", pts: [q(0, d.n0), q(d.MH, 0)], role: "result" },
    { t: "point", p: q(0, d.n0), label: d.n0Label ?? { letter: "n", sub: "0" }, role: "result" },
    ...yMarke(0, q(0, d.n0).y, zk(d.n0)),
  );
  if (!d.ohneMH) {
    shapes.push(
      { t: "point", p: q(d.MH, 0), label: d.MHLabel ?? { letter: "M", sub: "H" }, role: "result" },
      ...xMarke(q(d.MH, 0).x, y0, zk(d.MH * f)),
    );
  }
  if (d.ap && ap) {
    shapes.push(
      { t: "poly", pts: [q(d.ap.M, 0), ap, q(0, d.ap.n)], role: "help", dashed: true },
      { t: "point", p: ap, label: { letter: "AP" }, role: "result" },
      ...yMarke(0, ap.y, zk(d.ap.n)),
      ...xMarke(ap.x, y0, zk(d.ap.M * f)),
    );
  }
  return { shapes, ap, focus: [P(0, y0), q(Mmax, nmax)] };
}

// ---------- Aufgabentyp ----------

const felder = (w: Werte): Feld[] => {
  const f: Feld[] = [
    {
      key: "quelle", kind: "wahl", label: "Arbeitspunkt", standard: "zyklus",
      optionen: [
        { wert: "zyklus", text: "aus Drehzahlprofil + Getriebe berechnen (a–g)" },
        { wert: "direkt", text: "Motor-Arbeitspunkt direkt eingeben (nur e–g)" },
        { wert: "last", text: "nur Lastdaten aus dem Drehzahlprofil (M_L, M_eff)" },
      ],
    },
  ];
  const q = wahl(w, "quelle", "zyklus");
  if (q === "last") {
    f.push(
      { key: "n", kind: "zahl", label: "Drehzahl Konstantfahrt n", einheit: "min⁻¹", standard: 50 },
      { key: "t1", kind: "zahl", label: "Ende Beschleunigen t₁", einheit: "s", standard: 2 },
      { key: "t2", kind: "zahl", label: "Beginn Bremsen t₂", einheit: "s", standard: 58 },
      { key: "t3", kind: "zahl", label: "Stillstand erreicht t₃", einheit: "s", standard: 60 },
      { key: "t4", kind: "zahl", label: "Ende Pause = Zyklusende t₄", einheit: "s", standard: 61 },
      { key: "J", kind: "zahl", label: "Trägheitsmoment J_L", einheit: "kg·m²", standard: 0.04 },
      { key: "Mc", kind: "zahl", label: "konstantes Moment während der Bewegung", einheit: "Nm", standard: 0.4 },
    );
    return f;
  }
  if (q === "zyklus") {
    f.push(
      { key: "n", kind: "zahl", label: "Drehzahl Konstantfahrt n", einheit: "min⁻¹", standard: 60, hint: "Abtrieb (Bewegungseinrichtung)" },
      { key: "t1", kind: "zahl", label: "Ende Beschleunigen t₁", einheit: "s", standard: 1 },
      { key: "t2", kind: "zahl", label: "Beginn Bremsen t₂", einheit: "s", standard: 59 },
      { key: "t3", kind: "zahl", label: "Stillstand erreicht t₃", einheit: "s", standard: 60 },
      { key: "t4", kind: "zahl", label: "Ende Pause = Zyklusende t₄", einheit: "s", standard: 60.5 },
      { key: "J", kind: "zahl", label: "Trägheitsmoment J_L", einheit: "kg·m²", standard: 0.03, hint: "3·10⁻² kgm² = 0,03" },
      { key: "Mc", kind: "zahl", label: "konstantes Moment während der Bewegung", einheit: "Nm", standard: 0.3 },
      { key: "i", kind: "zahl", label: "Getriebeübersetzung i", standard: 89 },
      { key: "eta", kind: "zahl", label: "Getriebewirkungsgrad η", einheit: "%", standard: 59 },
      { key: "MD", kind: "zahl", label: "Getriebe: max. Dauermoment M_D", einheit: "Nm", standard: 0.4 },
      { key: "Mzul", kind: "zahl", label: "Getriebe: kurzzeitig zul. Moment", einheit: "Nm", standard: 0.5 },
    );
  } else {
    f.push(
      { key: "nmot", kind: "zahl", label: "Motordrehzahl n_mot", einheit: "min⁻¹", standard: 5340 },
      { key: "Mmot", kind: "zahl", label: "max. Motormoment M_mot,max", einheit: "mNm", standard: 9.3 },
    );
  }
  f.push(
    { key: "kM", kind: "zahl", label: "Drehmomentkonstante k_M", einheit: "mNm/A", standard: 10.9 },
    { key: "kn", kind: "zahl", label: "Drehzahlkonstante k_n", einheit: "min⁻¹/V", standard: 875 },
    { key: "steig", kind: "zahl", label: "Kennliniensteigung Δn/ΔM", einheit: "min⁻¹/mNm", standard: 461, hint: "461·10³ min⁻¹/Nm = 461 min⁻¹/mNm" },
    { key: "n0kat", kind: "zahl", label: "Katalog-Leerlaufdrehzahl n₀ (nur Skizze)", einheit: "min⁻¹", standard: 10200 },
    { key: "MHkat", kind: "zahl", label: "Katalog-Anhaltemoment M_H (nur Skizze)", einheit: "mNm", standard: 22.8 },
    { key: "Umax", kind: "zahl", label: "Verstärker: max. Spannung", einheit: "V", standard: 15 },
    { key: "Imax", kind: "zahl", label: "Verstärker: max. Strom", einheit: "A", standard: 2 },
  );
  return f;
};

const ok = (b: boolean) => (b ? "✓" : "✗");

function loese(w: Werte): Solution {
  const steps: Step[] = [];
  const werte: { name: string; wert: string }[] = [];
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], werte, error });
  const quelle = wahl(w, "quelle", "zyklus");

  let nmot: number, Mmot: number;
  let MmotEff: number | undefined;

  if (quelle === "zyklus" || quelle === "last") {
    const n = zahl(w, "n"), t1 = zahl(w, "t1"), t2 = zahl(w, "t2"), t3 = zahl(w, "t3"), t4 = zahl(w, "t4");
    const J = zahl(w, "J"), Mc = zahl(w, "Mc"), i = zahl(w, "i"), eta = zahl(w, "eta") / 100;
    const MD = zahl(w, "MD"), Mzul = zahl(w, "Mzul");
    if (!(n > 0)) return fail("Die Drehzahl n muss größer als 0 sein.");
    if (!(t1 > 0 && t2 > t1 && t3 > t2 && t4 >= t3)) return fail("Die Zeitpunkte müssen 0 < t₁ < t₂ < t₃ ≤ t₄ erfüllen.");
    if (!(J >= 0)) return fail("Das Trägheitsmoment darf nicht negativ sein.");
    if (quelle === "zyklus" && !(i > 0)) return fail("Die Übersetzung i muss größer als 0 sein.");
    if (quelle === "zyklus" && !(eta > 0 && eta <= 1)) return fail("Der Wirkungsgrad muss zwischen 0 und 100 % liegen.");
    const ph = { n, t1, t2, t3, t4 };
    const ax = zeitachse(ph);
    const { ta, tk, tb, tp } = ax;
    const tges = t4;
    const om = (2 * PI * n) / 60;
    const prof = profilShapes(ph, 50);

    steps.push({
      chip: "Lastdaten",
      title: "Drehzahlprofil in Phasen zerlegen",
      text: [
        "Teile den Zyklus in vier Phasen: ① Beschleunigen, ② Konstantfahrt, ③ Bremsen, ④ Pause.",
        "Lies die Dauer jeder Phase an der Zeitachse ab (Differenz der Zeitmarken).",
      ],
      rechnung: [
        `t₁ = ${z(ta)} s − 0 = ${z(ta)} s`,
        `t₂ = ${z(t2)} s − ${z(t1)} s = ${z(tk)} s`,
        `t₃ = ${z(t3)} s − ${z(t2)} s = ${z(tb)} s`,
        `t₄ = ${z(t4)} s − ${z(t3)} s = ${z(tp)} s`,
        `t_ges = ${z(tges)} s`,
      ],
      shapes: prof.shapes,
      tools: [],
      focus: prof.focus,
    });

    const aA = om / ta, aB = om / tb;
    const MLa = J * aA, MLb = J * aB;
    const gleich = Math.abs(ta - tb) < 1e-9;
    steps.push({
      chip: "a) Rechnung",
      title: "Beschleunigungsmoment M_L = J · α",
      text: [
        "Rechne die Drehzahländerung in eine Winkelgeschwindigkeit um (Δω = 2π/60 · Δn) und teile durch die Rampenzeit.",
        gleich ? "Beschleunigen und Bremsen dauern gleich lang – das Moment ist in beiden Rampen gleich groß." : "Beschleunigen und Bremsen dauern unterschiedlich lang – rechne beide Rampen getrennt.",
      ],
      rechnung: [
        `Δω = 2π/60 · ${z(n)} min⁻¹ = ${zu(om, "rad/s")}`,
        `M_L = J_L · Δω/Δt = ${z(J)} kgm² · ${z(om)} rad/s / ${z(ta)} s = ${zu(MLa, "Nm")}`,
        ...(gleich ? [] : [`M_L,Brems = ${z(J)} kgm² · ${z(om)} rad/s / ${z(tb)} s = ${zu(MLb, "Nm")}`]),
      ],
      shapes: [],
      tools: [],
      focus: prof.focus,
    });
    werte.push({ name: "M_L (Beschleunigen)", wert: zu(MLa, "Nm") });
    if (!gleich) werte.push({ name: "M_L (Bremsen)", wert: zu(MLb, "Nm") });

    const M = [Mc + MLa, Mc, Mc - MLb, 0];
    const tt = [ta, tk, tb, tp];
    const summe = M.reduce((s, m, k) => s + m * m * tt[k], 0);
    const Meff = Math.sqrt(summe / tges);
    const Mmax = Math.max(...M.map(Math.abs));
    const kMax = M.findIndex((m) => Math.abs(m) === Mmax);
    const MmaxName = `M${"₁₂₃₄"[kMax]}`;
    const mom = momentShapes(ph, M, -6);
    steps.push({
      chip: "b) Rechnung",
      title: "Moment je Phase und Effektivmoment",
      text: [
        "Beim Beschleunigen kommt M_L zum konstanten Moment dazu, beim Bremsen wird es abgezogen, in der Pause ist das Moment 0.",
        "Das Effektivmoment ist der quadratische Mittelwert über den ganzen Zyklus.",
      ],
      rechnung: [
        `M₁ = M_const + M_L = ${z(Mc)} + ${z(MLa)} = ${zu(M[0], "Nm")}`,
        `M₂ = M_const = ${zu(M[1], "Nm")}`,
        `M₃ = M_const − M_L = ${z(Mc)} − ${z(MLb)} = ${zu(M[2], "Nm")}`,
        `M₄ = ${zu(0, "Nm")}`,
        `M_eff = √( (t₁·M₁² + t₂·M₂² + t₃·M₃² + t₄·M₄²) / t_ges )`,
        `M_eff = √( (${z(ta)}·${z(M[0])}² + ${z(tk)}·${z(M[1])}² + ${z(tb)}·${z(M[2])}² + ${z(tp)}·0²) / ${z(tges)} ) = ${zu(Meff, "Nm")}`,
      ],
      shapes: mom,
      tools: [],
      focus: [...prof.focus, P(0, -34)],
    });
    werte.push({ name: "M₁ / M₂ / M₃ / M₄", wert: `${z(M[0])} / ${z(M[1])} / ${z(M[2])} / 0 Nm` });
    werte.push({ name: "M_eff (Abtrieb)", wert: zu(Meff, "Nm") });

    if (quelle === "last") {
      // Übungsklausur 5, A 2 c: qualitative Kennlinie mit n0, M_H, I_A und Steigung
      const kl = kennlinieShapes({ n0: 1, MH: 1, mEinheit: "Nm", y0: -110, skala: { M: 1.25, n: 1.25 }, n0Label: { letter: "n", sub: "0" }, MHLabel: { letter: "M", sub: "H" } });
      const shapes = kl.shapes.filter((x) => x.t !== "text" || !/^[\d,]+$/.test(x.text));
      shapes.push(
        { t: "text", p: P(110 / 1.25 + 6, -110 + 5), text: "I_A (Anlaufstrom bei M_H)", role: "help", size: 0.42 },
        { t: "poly", pts: [P(0, -110 + 4), P(110 / 1.25, -110 + 4 + 56 / 1.25 - 8)], role: "help", dashed: true },
        { t: "text", p: P(110 / 1.25 + 4, -110 + 56 / 1.25), text: "I(M) steigt linear", role: "help", size: 0.42 },
        { t: "text", p: P(48, -110 + 34), text: "Steigung Δn/ΔM", role: "help", size: 0.45 },
      );
      steps.push({
        chip: "c) Skizze",
        title: "Lineare, fallende Motorkennlinie skizzieren",
        text: [
          "Gerade von der Leerlaufdrehzahl n₀ (M = 0) bis zum Haltemoment M_H (n = 0). Die Steigung Δn/ΔM als Steigungsdreieck markieren.",
          "Der Strom steigt linear mit dem Moment (M = k_M · I); bei M_H fließt der Anlaufstrom I_A.",
        ],
        rechnung: [],
        shapes,
        tools: [],
        focus: kl.focus,
      });
      for (const st of steps) st.rechnung = umbrechen(st.rechnung);
      return { steps, results: [], lengths: [], werte };
    }

    nmot = i * n;
    Mmot = Mmax / (i * eta);
    MmotEff = Meff / (i * eta);
    steps.push({
      chip: "c) Getriebe",
      title: "Über das Getriebe auf die Motorwelle umrechnen",
      text: [
        "i = n_an/n_ab = M_ab/M_an: Die Drehzahl wird mit i multipliziert, das Moment durch i · η geteilt.",
        "Prüfe zuerst, ob das Getriebe hält: Effektivmoment gegen das Dauermoment, Maximalmoment gegen das kurzzeitig zulässige Moment.",
      ],
      rechnung: [
        `M_eff = ${z(Meff)} Nm ≤ M_D = ${z(MD)} Nm ${ok(Meff <= MD)}`,
        `M_max = |${MmaxName}| = ${z(Mmax)} Nm ≤ M_zul = ${z(Mzul)} Nm ${ok(Mmax <= Mzul)}`,
        `n_mot = i · n = ${z(i)} · ${z(n)} min⁻¹ = ${zu(nmot, "min⁻¹", 4)}`,
        `M_mot,max = M_max/(i·η) = ${z(Mmax)} Nm / (${z(i)} · ${z(eta, 2)}) = ${zu(Mmot, "Nm")}`,
        `M_mot,eff = M_eff/(i·η) = ${z(Meff)} Nm / (${z(i)} · ${z(eta, 2)}) = ${zu(MmotEff, "Nm")}`,
      ],
      shapes: [],
      tools: [],
      focus: [],
    });
    werte.push({ name: "Getriebe geeignet", wert: Meff <= MD && Mmax <= Mzul ? "ja" : "nein" });
    werte.push({ name: "n_mot", wert: zu(nmot, "min⁻¹", 4) });
    werte.push({ name: "M_mot,max", wert: zu(Mmot, "Nm") });
    werte.push({ name: "M_mot,eff", wert: zu(MmotEff, "Nm") });

    const Pmax = Mmot * (2 * PI * nmot) / 60;
    steps.push({
      chip: "d) Rechnung",
      title: "Maximale Motorleistung",
      text: [`Rechne mit dem größten Motormoment (${MmaxName}) bei voller Drehzahl – das ist die Leistung, die der Motor im ungünstigsten Moment des Zyklus liefern muss.`],
      rechnung: [`P_max = M_mot,max · ω = ${z(Mmot)} Nm · ${z(nmot, 4)} min⁻¹ · 2π/60 = ${zu(Pmax, "W")}`],
      shapes: [],
      tools: [],
      focus: [],
    });
    werte.push({ name: "P_max", wert: zu(Pmax, "W") });
  } else {
    nmot = zahl(w, "nmot");
    Mmot = zahl(w, "Mmot") / 1000;
    if (!(nmot > 0) || !(Mmot > 0)) return fail("Drehzahl und Moment des Arbeitspunkts müssen größer als 0 sein.");
  }

  // ---------- e) bis g): Kennlinie ----------
  const kM = zahl(w, "kM") / 1000, kn = zahl(w, "kn"), steig = zahl(w, "steig") * 1000;
  const n0kat = zahl(w, "n0kat"), MHkat = zahl(w, "MHkat") / 1000;
  const Umax = zahl(w, "Umax"), Imax = zahl(w, "Imax");
  if (!(kM > 0 && kn > 0 && steig > 0)) return fail("k_M, k_n und die Kennliniensteigung müssen größer als 0 sein.");

  const n0t = nmot + steig * Mmot;
  const MHt = n0t / steig;
  const nGrenz = kn * Umax;
  const kl = kennlinieShapes({
    n0: n0t, MH: MHt, ap: { M: Mmot, n: nmot }, mEinheit: "mNm",
    kat: n0kat > 0 && MHkat > 0 ? { n0: n0kat, MH: MHkat } : undefined,
    nGrenz: Umax > 0 ? nGrenz : undefined, MGrenz: Imax > 0 ? kM * Imax : undefined,
    y0: quelle === "zyklus" ? -130 : 0,
  });
  steps.push({
    chip: "e) Kennlinie",
    title: "Leerlaufdrehzahl aus Arbeitspunkt und Steigung",
    text: [
      "Die Kennlinie n(M) ist bei konstanter Spannung eine Gerade mit der Steigung −Δn/ΔM aus dem Datenblatt.",
      "Lege sie durch den Extremarbeitspunkt (M_mot,max | n_mot) und verlängere sie bis zur n-Achse: Dort liegt n₀,theor.",
      `Prüfe: Reicht die Drehzahlkonstante? Mit der vollen Verstärkerspannung erreicht der Motor höchstens k_n · U_max.`,
    ],
    rechnung: [
      `n₀,theor = n_mot + Δn/ΔM · M_mot,max = ${z(nmot, 4)} + ${z(steig)} min⁻¹/Nm · ${z(Mmot)} Nm = ${zu(n0t, "min⁻¹", 4)}`,
      `k_n · U_max = ${z(kn)} min⁻¹/V · ${z(Umax)} V = ${zu(nGrenz, "min⁻¹", 4)} ${nGrenz >= n0t ? "≥" : "<"} ${z(n0t, 4)} min⁻¹ ${ok(nGrenz >= n0t)}`,
      `M_H,theor = n₀,theor/(Δn/ΔM) = ${zu(MHt, "Nm")}`,
    ],
    shapes: kl.shapes,
    tools: [],
    focus: kl.focus,
  });
  werte.push({ name: "n₀,theor", wert: zu(n0t, "min⁻¹", 4) });
  werte.push({ name: "Drehzahlkonstante ausreichend", wert: nGrenz >= n0t ? "ja" : "nein" });

  const I = Mmot / kM;
  const U = n0t / kn;
  steps.push({
    chip: "f) Rechnung",
    title: "Strom und Spannung im Arbeitspunkt",
    text: [
      "Der Strom folgt aus dem Moment (M = k_M · I), die Spannung aus der Leerlaufdrehzahl der Kennlinie (n₀ = k_n · U).",
      "Vergleiche beides mit den Grenzen des Verstärkers.",
    ],
    rechnung: [
      `I = M_mot,max / k_M = ${z(Mmot)} Nm / ${z(kM)} Nm/A = ${zu(I, "A", 2)} ${I <= Imax ? "≤" : ">"} ${z(Imax)} A ${ok(I <= Imax)}`,
      `U = n₀,theor / k_n = ${z(n0t, 4)} min⁻¹ / ${z(kn)} min⁻¹/V = ${zu(U, "V")} ${U <= Umax ? "≤" : ">"} ${z(Umax)} V ${ok(U <= Umax)}`,
    ],
    shapes: [],
    tools: [],
    focus: kl.focus,
  });
  werte.push({ name: "I (Arbeitspunkt)", wert: zu(I, "A", 2) });
  werte.push({ name: "U (Arbeitspunkt)", wert: zu(U, "V") });
  werte.push({ name: "Verstärker reicht", wert: I <= Imax && U <= Umax ? "ja" : "nein" });

  const Pmech = Mmot * (2 * PI * nmot) / 60;
  const Pel = U * I;
  const etaM = Pmech / Pel;
  steps.push({
    chip: "g) Rechnung",
    title: "Wirkungsgrad im Arbeitspunkt",
    text: ["Mechanische Leistung im Arbeitspunkt geteilt durch die aufgenommene elektrische Leistung U · I."],
    rechnung: [
      `P_mech = M_mot,max · 2π · n_mot/60 = ${zu(Pmech, "W")}`,
      `P_el = U · I = ${z(U)} V · ${z(I, 2)} A = ${zu(Pel, "W")}`,
      `η = P_mech / P_el = ${z(Pmech)} / ${z(Pel)} = ${zu(etaM * 100, "%", 3)}`,
    ],
    shapes: [],
    tools: [],
    focus: kl.focus,
  });
  werte.push({ name: "η Motor", wert: zu(etaM * 100, "%", 3) });

  for (const st of steps) st.rechnung = umbrechen(st.rechnung);
  return { steps, results: [], lengths: [], werte };
}

export const a81: Aufgabentyp = {
  id: "a81",
  titel: "Motorauswahl: Lastzyklus → Getriebe → Kennlinie",
  text: "Übung 13, A 8.1 a–g und Übungsklausur 5, A 2: Lastmomente aus dem Drehzahlprofil, Umrechnung über das Getriebe, Arbeitspunkt auf der Motorkennlinie und Prüfung gegen den Verstärker.",
  felder,
  loese,
  beispiele: [
    {
      id: "a81-uebung",
      titel: "A 8.1 (Übung 13)",
      text: "Aufgaben_U13, A 8.1 mit Lösung U13 Folien 20–30. Musterlösung: M_L = 0,188 Nm, M_eff = 0,301 Nm, n_mot = 5340 min⁻¹, M_mot,max = 9,3·10⁻³ Nm, M_mot,eff = 5,73·10⁻³ Nm, P = 5,2 W, n₀,theor = 9627 min⁻¹, I = 0,85 A, U = 11 V, η = 56 %.",
      werte: {
        quelle: "zyklus", n: 60, t1: 1, t2: 59, t3: 60, t4: 60.5, J: 0.03, Mc: 0.3, i: 89, eta: 59, MD: 0.4, Mzul: 0.5,
        kM: 10.9, kn: 875, steig: 461, n0kat: 10200, MHkat: 22.8, Umax: 15, Imax: 2,
      },
    },
    {
      id: "a81-direkt",
      titel: "A 8.1 e–g (nur Kennlinie)",
      text: "U13 Folien 28 und 30: Arbeitspunkt n_mot = 5340 min⁻¹, M_mot,max = 9,3·10⁻³ Nm direkt vorgegeben. Musterlösung: n₀,theor = 9627 min⁻¹, I = 0,85 A, U = 11 V, η = 56 %.",
      werte: { quelle: "direkt", nmot: 5340, Mmot: 9.3, kM: 10.9, kn: 875, steig: 461, n0kat: 10200, MHkat: 22.8, Umax: 15, Imax: 2 },
    },
    {
      id: "uk5-a2",
      titel: "Übungsklausur 5, Aufgabe 2 a–c",
      text: "Drehzahlprofil Bild 2-1: n = 50 min⁻¹, Rampen 0–2 s und 58–60 s, Pause bis 61 s, J_L = 4·10⁻² kgm², M_const = 0,4 Nm. Musterlösung: M_L = 0,105 Nm; M₁ = 0,505 Nm, M₂ = 0,4 Nm, M₃ = 0,295 Nm, M₄ = 0; M_eff = 0,398 Nm. (Ersatzwert M_L = 0,2 Nm → M_eff = 0,4 Nm.)",
      werte: { quelle: "last", n: 50, t1: 2, t2: 58, t3: 60, t4: 61, J: 0.04, Mc: 0.4 },
    },
  ],
};
