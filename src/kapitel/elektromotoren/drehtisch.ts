/**
 * Probeklausur EMAT-F16, Aufgabe 5 (Drehtisch): Polynom 5. Grades → max. Geschwindigkeit/Beschleunigung
 * → benötigtes Moment → ganzzahlige Getriebeübersetzung → Motorspannung über die verschobene Kennlinie.
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { wahl, zahl } from "../types";
import { umbrechen, z, zu } from "./zahl";
import { P, achsen, xMarke, yMarke, zk } from "./diagramm";
import { kennlinieShapes } from "./a81";

const PI = Math.PI;

const felder = (w: Werte): Feld[] => [
  {
    key: "eingabe", kind: "wahl", label: "Bewegung", standard: "polynom",
    optionen: [
      { wert: "polynom", text: "Polynom 5. Grades aus Hub und Zeit (a–f)" },
      { wert: "ersatz", text: "max. Geschwindigkeit/Beschleunigung direkt (c–f)" },
    ],
  },
  ...(wahl(w, "eingabe", "polynom") === "polynom"
    ? ([
        { key: "h", kind: "zahl", label: "Drehwinkel je Schritt (Hub) φ_H", einheit: "°", standard: 90 },
        { key: "T", kind: "zahl", label: "Dauer der Drehung", einheit: "s", standard: 2 },
        { key: "tR", kind: "zahl", label: "Rast (nur Skizze)", einheit: "s", standard: 4 },
        { key: "Cv", kind: "zahl", label: "Kennwert C_v (Polynom 5. Grades)", standard: 1.88, hint: "Tabelle: 1,88 (exakt 15/8 = 1,875)" },
        { key: "Ca", kind: "zahl", label: "Kennwert C_a (Polynom 5. Grades)", standard: 5.77, hint: "Tabelle: 5,77 (exakt 10/√3 = 5,774)" },
      ] as Feld[])
    : ([
        { key: "vmax", kind: "zahl", label: "max. Geschwindigkeit max φ̇", einheit: "°/s", standard: 100 },
        { key: "amax", kind: "zahl", label: "max. Beschleunigung max φ̈", einheit: "°/s²", standard: 150 },
      ] as Feld[])),
  { key: "J", kind: "zahl", label: "reduziertes Trägheitsmoment J_red", einheit: "kg·m²", standard: 4.9 },
  { key: "Mmot", kind: "zahl", label: "max. zulässiges Motormoment", einheit: "Nm", standard: 1.2 },
  { key: "eta", kind: "zahl", label: "Wirkungsgrad η", einheit: "%", standard: 90 },
  { key: "n0", kind: "zahl", label: "Motor: Leerlaufdrehzahl n₀", einheit: "min⁻¹", standard: 4925 },
  { key: "MH", kind: "zahl", label: "Motor: Anhaltemoment M_H", einheit: "Nm", standard: 1.5 },
  { key: "UN", kind: "zahl", label: "Motor: Nennspannung U_Nenn", einheit: "V", standard: 360 },
  { key: "ne", kind: "zahl", label: "Drehzahl im Betriebspunkt n_e", einheit: "min⁻¹", standard: 240 },
];

function phiShapes(h: number, T: number, tR: number): { shapes: Shape[]; focus: { x: number; y: number }[] } {
  // Zeichnung wie Bild 5-2: Rast – Hub – Rast – Hub …, bis 4 Hübe
  const zyk = T + tR, tEnde = 4 * zyk;
  const sx = 130 / tEnde, sy = 60 / (4 * h);
  const pts = [];
  for (let k = 0; k < 4; k++) {
    const t0 = k * zyk;
    for (let j = 0; j <= 20; j++) {
      const tau = j / 20;
      const s = 10 * tau ** 3 - 15 * tau ** 4 + 6 * tau ** 5;
      pts.push(P((t0 + tau * T) * sx, (k + s) * h * sy));
    }
    pts.push(P((t0 + zyk) * sx, (k + 1) * h * sy));
  }
  const shapes: Shape[] = [
    ...achsen(P(0, 0), 140, 68, "t [s]", "φ [°]"),
    { t: "poly", pts: pts.slice(0, 21), role: "result" },
    { t: "poly", pts: pts.slice(20), role: "curve" },
    ...xMarke(T * sx, 0, zk(T)),
    ...xMarke(zyk * sx, 0, zk(zyk)),
    ...xMarke((zyk + T) * sx, 0, zk(zyk + T)),
  ];
  for (let k = 1; k <= 4; k++) shapes.push(...yMarke(0, k * h * sy, `${zk(k * h)}°`));
  return { shapes, focus: [P(0, 0), P(140, 68)] };
}

function loese(w: Werte): Solution {
  const steps: Step[] = [];
  const werte: { name: string; wert: string }[] = [];
  const h = zahl(w, "h"), T = zahl(w, "T"), tR = zahl(w, "tR");
  const Cv = zahl(w, "Cv"), Ca = zahl(w, "Ca"), J = zahl(w, "J");
  const Mmot = zahl(w, "Mmot"), eta = zahl(w, "eta") / 100;
  const n0 = zahl(w, "n0"), MH = zahl(w, "MH"), UN = zahl(w, "UN"), ne = zahl(w, "ne");
  const fail = (error: string): Solution => ({ steps, results: [], lengths: [], werte, error });
  const poly = wahl(w, "eingabe", "polynom") === "polynom";
  if (poly && !(h > 0 && T > 0)) return fail("Hub und Drehdauer müssen größer als 0 sein.");
  if (poly && !(Cv > 0 && Ca > 0)) return fail("Die Kennwerte C_v und C_a müssen größer als 0 sein.");
  if (!poly && !(zahl(w, "vmax") > 0 && zahl(w, "amax") > 0)) return fail("Geschwindigkeit und Beschleunigung müssen größer als 0 sein.");
  if (!(J >= 0 && Mmot > 0)) return fail("J_red darf nicht negativ und das Motormoment muss größer als 0 sein.");
  if (!(eta > 0 && eta <= 1)) return fail("Der Wirkungsgrad muss zwischen 0 und 100 % liegen.");
  if (!(n0 > 0 && MH > 0 && UN > 0)) return fail("n₀, M_H und U_Nenn müssen größer als 0 sein.");

  let vmax: number, amax: number;
  if (poly) {
  const phi = phiShapes(h, T, Math.max(tR, 0));
  const A = (6 * h) / T ** 5, B = (-15 * h) / T ** 4, C = (10 * h) / T ** 3;
  steps.push({
    chip: "a) Polynom",
    title: "Antriebsfunktion φ(t) als Polynom 5. Grades",
    text: [
      "Stelle φ, φ̇ und φ̈ allgemein auf und setze die sechs Randbedingungen ein: Am Anfang und am Ende der Drehung sind Geschwindigkeit und Beschleunigung 0 (stoß- und ruckfrei).",
      "Aus t = 0 folgt sofort D = E = F = 0; die übrigen drei Gleichungen bei t = T liefern A, B, C.",
    ],
    rechnung: [
      `φ(0) = 0;  φ(${z(T)} s) = ${z(h)}°`,
      `φ̇(0) = 0;  φ̇(${z(T)} s) = 0`,
      `φ̈(0) = 0;  φ̈(${z(T)} s) = 0`,
      `A = 6 · φ_H/T⁵ = 6 · ${z(h)}° / (${z(T)} s)⁵ = ${zu(A, "°/s⁵", 5)}`,
      `B = −15 · φ_H/T⁴ = −15 · ${z(h)}° / (${z(T)} s)⁴ = ${zu(B, "°/s⁴", 4)}`,
      `C = 10 · φ_H/T³ = 10 · ${z(h)}° / (${z(T)} s)³ = ${zu(C, "°/s³", 4)}`,
      `D = E = F = 0`,
    ],
    shapes: phi.shapes,
    tools: [],
    focus: phi.focus,
  });
  werte.push({ name: "A / B / C", wert: `${z(A, 5)} °/s⁵ / ${z(B, 4)} °/s⁴ / ${z(C, 4)} °/s³` });

  vmax = (Cv * h) / T;
  amax = (Ca * h) / (T * T);
  steps.push({
    chip: "b) Kennwerte",
    title: "Maximale Geschwindigkeit und Beschleunigung",
    text: [
      "Nimm die Kennwerte C_v und C_a des Polynoms 5. Grades aus der Tabelle und rechne sie mit Hub und Zeit zurück.",
      `Kontrolle: φ̇ ist in der Mitte (t = T/2) maximal, exakt 15/8 · φ_H/T = ${z((15 / 8) * h / T)} °/s.`,
    ],
    rechnung: [
      `C_v = T/φ_H · max φ̇  →  max φ̇ = C_v · φ_H/T = ${z(Cv)} · ${z(h)}° / ${z(T)} s = ${zu(vmax, "°/s")}`,
      `C_a = T²/φ_H · max φ̈  →  max φ̈ = C_a · φ_H/T² = ${z(Ca)} · ${z(h)}° / (${z(T)} s)² = ${zu(amax, "°/s²", 5)}`,
    ],
    shapes: [],
    tools: [],
    focus: phi.focus,
  });
  werte.push({ name: "max φ̇", wert: zu(vmax, "°/s") });
  werte.push({ name: "max φ̈", wert: zu(amax, "°/s²", 5) });
  } else {
    vmax = zahl(w, "vmax");
    amax = zahl(w, "amax");
    steps.push({
      chip: "Gegeben",
      title: "Ersatzwerte für die Bewegung",
      text: ["Du rechnest ab Teil c) mit den vorgegebenen Maximalwerten der Drehplatte weiter."],
      rechnung: [`max φ̇ = ${zu(vmax, "°/s")}`, `max φ̈ = ${zu(amax, "°/s²")}`],
      shapes: [],
      tools: [],
      focus: [],
    });
  }

  const M = J * amax * (PI / 180);
  steps.push({
    chip: "c) Rechnung",
    title: "Benötigtes maximales Moment",
    text: [
      "Rechne die Beschleunigung in rad/s² um (· π/180°) und multipliziere mit dem reduzierten Trägheitsmoment.",
      `Geneigte Sinuslinie: C_a = 2π ≈ 6,28 > ${z(Ca)} – die maximale Beschleunigung und damit das Moment wären größer, nicht kleiner.`,
    ],
    rechnung: [`M_max = J_red · max φ̈ = ${z(J)} kgm² · ${z(amax, 5)} °/s² · π/180° = ${zu(M, "Nm")}`],
    shapes: [],
    tools: [],
    focus: [],
  });
  werte.push({ name: "M_max (Drehplatte)", wert: zu(M, "Nm") });

  const iRoh = M / (Mmot * eta);
  const i = Math.max(1, Math.ceil(iRoh - 1e-9));
  const vMot = vmax * i * (PI / 180), aMot = amax * i * (PI / 180);
  steps.push({
    chip: "d) Getriebe",
    title: "Ganzzahlige Übersetzung",
    text: [
      "Das Getriebe muss das Moment so weit untersetzen, dass der Motor sein zulässiges Moment nicht überschreitet – mit Wirkungsgrad.",
      "Immer AUFrunden: Bei abgerundetem i wäre das Motormoment zu groß.",
      "Die Motorwelle dreht i-mal so schnell (und beschleunigt i-mal so stark) wie die Drehplatte.",
    ],
    rechnung: [
      `i = M_max,Drehplatte / (M_max,Motor · η) = ${z(M)} Nm / (${z(Mmot)} Nm · ${z(eta, 2)}) = ${z(iRoh, 4)}  →  i_Get = ${i}`,
      `φ̇_Mot = max φ̇ · i = ${z(vmax)} °/s · ${i} · π/180° = ${zu(vMot, "rad/s", 4)}`,
      `φ̈_Mot = max φ̈ · i = ${z(amax, 5)} °/s² · ${i} · π/180° = ${zu(aMot, "rad/s²", 4)}`,
    ],
    shapes: [],
    tools: [],
    focus: [],
  });
  werte.push({ name: "i_Get", wert: String(i) });
  werte.push({ name: "φ̇_Mot", wert: zu(vMot, "rad/s", 4) });
  werte.push({ name: "φ̈_Mot", wert: zu(aMot, "rad/s²", 4) });

  const Mneu = M / (eta * i);
  const kn = n0 / UN;
  const steig = n0 / MH;
  const n0neu = ne + steig * Mneu;
  const U = n0neu / kn;
  const skala = { M: Math.max(MH, n0neu / steig, Mneu) * 1.12, n: Math.max(n0, n0neu, ne) * 1.12 };
  const kl0 = kennlinieShapes({ n0, MH, mEinheit: "Nm", y0: -100, skala });
  steps.push({
    chip: "e) Skizze",
    title: "Kennlinie des Nebenschlussmotors",
    text: [
      "Der Gleichstrom-Nebenschlussmotor hat eine fallende Gerade: Mit wachsendem Moment sinkt die Drehzahl linear.",
      `Trage n₀ = ${zk(n0)} min⁻¹ auf der n-Achse und M_H = ${z(MH)} Nm auf der M-Achse ein und verbinde beide mit dem Lineal.`,
    ],
    shapes: kl0.shapes,
    tools: [],
    focus: kl0.focus,
  });

  const kl = kennlinieShapes({
    n0: n0neu, MH: n0neu / steig, ap: { M: Mneu, n: ne }, mEinheit: "Nm", y0: -100, skala, ohneAchsen: true,
    n0Label: { letter: "n", sub: "0,neu" }, ohneMH: true,
  });
  steps.push({
    chip: "f) Rechnung",
    title: "Benötigte Motorspannung",
    text: [
      "Rechne das Moment mit der gewählten Übersetzung auf die Motorwelle um.",
      "Die Steigung n₀/M_H bleibt bei anderer Spannung gleich – die Kennlinie verschiebt sich parallel, bis sie durch den Betriebspunkt (M_neu | n_e) geht.",
      "Ihre neue Leerlaufdrehzahl geteilt durch k_n ist die benötigte Spannung.",
    ],
    rechnung: [
      `M_neu = M_max / (η · i) = ${z(M)} Nm / (${z(eta, 2)} · ${i}) = ${zu(Mneu, "Nm", 4)}`,
      `k_n = n₀ / U_Nenn = ${z(n0, 4)} min⁻¹ / ${z(UN)} V = ${zu(kn, "min⁻¹/V", 5)}`,
      `n_e = k_n · U − n₀/M_H · M_neu  →  U = (n_e + n₀/M_H · M_neu) / k_n`,
      `U = (${z(ne)} + ${z(n0, 4)}/${z(MH)} · ${z(Mneu, 4)}) min⁻¹ / ${z(kn, 5)} min⁻¹/V = ${zu(U, "V", 4)}`,
    ],
    shapes: kl.shapes,
    tools: [],
    focus: kl.focus,
  });
  werte.push({ name: "M_neu", wert: zu(Mneu, "Nm", 4) });
  werte.push({ name: "k_n", wert: zu(kn, "min⁻¹/V", 5) });
  werte.push({ name: "U_benötigt", wert: zu(U, "V", 4) });

  for (const st of steps) st.rechnung = umbrechen(st.rechnung);
  return { steps, results: [], lengths: [], werte };
}

export const drehtisch: Aufgabentyp = {
  id: "drehtisch",
  titel: "Drehtisch: Bewegung → Moment → Übersetzung → Spannung",
  text: "Probeklausur EMAT-F16, Aufgabe 5 a–f: Polynom 5. Grades, max. Geschwindigkeit/Beschleunigung, Moment, ganzzahlige Übersetzung und Motorspannung aus der Kennlinie.",
  felder,
  loese,
  beispiele: [
    {
      id: "f16-a5",
      titel: "Probeklausur F16, Aufgabe 5",
      text: "KL_EMAT_F16 S. 11–14, Lösung Klausurhinweise Folien 30–36 (auch U13 Folien 37–42). Musterlösung: A = 16,875 °/s⁵, B = −84,38 °/s⁴, C = 112,5 °/s³; max φ̇ = 84,6 °/s, max φ̈ = 129,83 °/s²; M = 11,1 Nm; i = 10,28 → 11; φ̇_Mot = 16,24 rad/s, φ̈_Mot = 24,92 rad/s²; M_neu = 1,121 Nm, k_n = 13,681 min⁻¹/V, U = 286,7 V.",
      werte: { eingabe: "polynom", h: 90, T: 2, tR: 4, Cv: 1.88, Ca: 5.77, J: 4.9, Mmot: 1.2, eta: 90, n0: 4925, MH: 1.5, UN: 360, ne: 240 },
    },
    {
      id: "f16-a5-ersatz",
      titel: "Probeklausur F16, A 5 c–f mit Ersatzwerten",
      text: "Ersatzwerte aus der Klausur („falls b. nicht gelöst“): max φ̇ = 100 °/s, max φ̈ = 150 °/s². Dazu gibt es keine Musterlösung.",
      werte: { eingabe: "ersatz", vmax: 100, amax: 150, J: 4.9, Mmot: 1.2, eta: 90, n0: 4925, MH: 1.5, UN: 360, ne: 240 },
    },
    {
      id: "uk8-a5",
      titel: "Übungsklausur 8, Aufgabe 5",
      text: "Drehtisch, Motor direkt an der Drehplatte: 90° in 2 s stoß- und ruckfrei (Polynom 5. Grades), Rast 4 s, J_red = 4,9 kgm², M_max,Motor = 1,2 Nm, η = 90 %, n₀ = 4925 min⁻¹, M_H = 1,5 Nm, U_Nenn = 360 V, n_e = 240 min⁻¹ (gleiche Zahlen wie F16 A5). Musterlösung: A = 16,875 °/s⁵, B = −84,38 °/s⁴, C = 112,5 °/s³; max|φ̇| = 84,6 °/s, max|φ̈| = 129,83 °/s²; M_max = 11,1 Nm; i = 10,28 → 11; φ̇_Mot = 16,24 rad/s, φ̈_Mot = 24,92 rad/s²; M_neu = 1,121 Nm, k_n = 13,681 min⁻¹/V, U = 286,7 V.",
      werte: { eingabe: "polynom", h: 90, T: 2, tR: 4, Cv: 1.88, Ca: 5.77, J: 4.9, Mmot: 1.2, eta: 90, n0: 4925, MH: 1.5, UN: 360, ne: 240 },
    },
  ],
};
