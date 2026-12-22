/**
 * Aufgabentyp „Übersetzungsverhältnis über Relativpole“ (A 5.3 Scheibenwischer, Probeklausur F16 4b).
 *   i_j0/i0 = ω_j0 / ω_i0 = ± P_i0P_ji / P_j0P_ji
 * Vorzeichen wie in der Übung: Relativpol außerhalb der beiden Gestellpole → positiv, dazwischen → negativ.
 */
import type { Aufgabentyp, Feld, Werte, Solution, Vec, Label } from "../types";
import { punkt, zahl, wahl } from "../types";
import { sub, dist, dot, fmt } from "../../geometry/vec";
import { Bau, P, lab, mm, P_, gegebenSchritt, polSchritt, type Pkt, type Massstab } from "./kern";

type Form = "viergelenk" | "watt";

const PUNKTE: Record<Form, [string, string][]> = {
  viergelenk: [["A0", "A₀ = P₁₀ (Antrieb)"], ["A", "A = P₂₁"], ["B", "B = P₃₂"], ["B0", "B₀ = P₃₀ (Abtrieb)"]],
  watt: [["E0", "E₀ = P₁₀ (Kurbel)"], ["E", "E = P₁₂"], ["F", "F = P₂₃"], ["F0", "F₀ = P₃₀ (Wischhebel 3)"], ["G", "G = P₃₄"], ["H", "H = P₄₅"], ["H0", "H₀ = P₅₀ (Wischhebel 5)"]],
};

const felder = (w: Werte): Feld[] => {
  const fm = wahl(w, "form", "viergelenk") as Form;
  return [
    {
      key: "form", kind: "wahl", label: "Getriebe", standard: "viergelenk",
      optionen: [
        { wert: "viergelenk", text: "Viergelenk A₀ABB₀ (i₃₀/₁₀)" },
        { wert: "watt", text: "Scheibenwischer A 5.3: zwei Viergelenke hintereinander (Glieder 1–5)" },
      ],
    },
    ...(PUNKTE[fm] ?? PUNKTE.viergelenk).map(([key, label]): Feld => ({ key, kind: "punkt", label })),
    { key: "n", kind: "zahl", label: "Drehzahl der Kurbel n₁₀", einheit: "1/min", standard: 0, hint: "0 = nur Übersetzungsverhältnisse; + gegen den Uhrzeigersinn" },
    { key: "m", kind: "zahl", label: "Zeichenmaßstab M = 1 :", standard: 1, hint: "z. B. 5 für M = 1:5" },
  ];
};

const Pl = (s: string): Label => lab("P", s);

/** Übersetzungsschritt: ω_j0/ω_i0 aus den Gestellpolen Pi0, Pj0 und dem Relativpol Pji. */
function uebSchritt(b: Bau, name: string, Pi0: Pkt, Pj0: Pkt, Pji: Pkt, oZ: string, oN: string): number {
  const a = dist(Pi0.p, Pji.p), c = dist(Pj0.p, Pji.p);
  const aussen = dot(sub(Pji.p, Pi0.p), sub(Pji.p, Pj0.p)) > 0;
  const i = c < 1e-9 ? Infinity : (aussen ? 1 : -1) * (a / c);
  const m = b.M.m;
  const Ai = P_(Pi0.l), Aj = P_(Pj0.l), R = P_(Pji.l);
  b.step({
    chip: "Rechnung",
    title: `Übersetzungsverhältnis ${name}`,
    text: [
      `Am Relativpol ${R} haben beide Glieder dieselbe Geschwindigkeit: ${oN} · ${Ai}${R} = ${oZ} · ${Aj}${R}.`,
      `Strecken ${Ai}${R} und ${Aj}${R} abmessen${m !== 1 ? ` und mit ${fmt(m, 0)} malnehmen (M = 1:${fmt(m, 0)})` : ""}.`,
      aussen
        ? `${R} liegt außerhalb von ${Ai} und ${Aj} → positives Vorzeichen (beide Glieder drehen gleichsinnig).`
        : `${R} liegt zwischen ${Ai} und ${Aj} → negatives Vorzeichen (die Glieder drehen gegensinnig).`,
    ],
    rechnung: [
      `${Ai}${R} = ${mm(a)}${m !== 1 ? ` → ${mm(a * m)}` : ""};  ${Aj}${R} = ${mm(c)}${m !== 1 ? ` → ${mm(c * m)}` : ""}`,
      `${name} = ${oZ}/${oN} = ${aussen ? "+" : "−"} ${Ai}${R} / ${Aj}${R} = ${aussen ? "+" : "−"} ${mm(a * m)} / ${mm(c * m)} = ${fmt(i, 3)}`,
    ],
    shapes: [
      { t: "seg", a: Pi0.p, b: Pji.p, role: "result" },
      { t: "seg", a: Pj0.p, b: Pji.p, role: "help", dashed: true },
      { t: "point", p: Pji.p, label: Pji.l, role: "result" },
    ],
    tools: [{ t: "lineal", a: Pi0.p, b: Pji.p }],
    focus: [Pi0.p, Pj0.p, Pji.p],
  });
  b.wert(name, fmt(i, 3));
  return i;
}

function loese(w: Werte): Solution {
  const leer = (error: string): Solution => ({ steps: [], results: [], lengths: [], error });
  const fm = wahl(w, "form", "viergelenk") as Form;
  const keys = (PUNKTE[fm] ?? PUNKTE.viergelenk).map(([k]) => k);
  for (const k of keys) if (!punkt(w, k)) return leer(`Punkt ${k} fehlt noch.`);
  const m = zahl(w, "m", 1);
  if (!(m > 0)) return leer("Der Maßstab muss größer als 0 sein.");
  const n = zahl(w, "n", 0);
  const M: Massstab = { m, kv: 1, s: 1, omega: 1, omegaName: "ω₁₀", art: "frei" };
  const q = (k: string, _pol: string): Pkt => P(punkt(w, k)!, k[0], k.slice(1) || undefined);
  const b = new Bau(M, keys.map((k) => punkt(w, k)!));
  const omega10 = (2 * Math.PI * n) / 60;
  const ws: { name: string; i: number }[] = [];
  const relPol = (Pl: Label, a1: Vec, a2: Vec, t1: string, b1: Vec, b2: Vec, t2: string, extra: string[] = []): Pkt | null => {
    const p = polSchritt(b, Pl, { p: a1, d: sub(a2, a1), text: t1 }, { p: b1, d: sub(b2, b1), text: t2 }, extra, "Relativpol");
    if (!p) {
      b.fail(`${P_(Pl)} liegt im Unendlichen (die beiden Geraden sind parallel): Dann ist das Verhältnis ±1, die Glieder drehen momentan gleich schnell.`);
      return null;
    }
    return { p, l: Pl };
  };
  if (fm === "viergelenk") {
    const A0 = q("A0", "10"), A = q("A", "21"), B = q("B", "32"), B0 = q("B0", "30");
    gegebenSchritt(b, [A0, A, B, B0], [[A0.p, A.p], [A.p, B.p], [B.p, B0.p]], [
      "Glieder: Antrieb 1 (A₀A), Koppel 2 (AB), Abtrieb 3 (B₀B), Gestell 0. Jedes Gelenk ist ein Relativpol: A₀ = P₁₀, A = P₂₁, B = P₃₂, B₀ = P₃₀.",
      "Gesucht i₃₀/₁₀ = ω₃₀/ω₁₀ = ± P₁₀P₃₁ / P₃₀P₃₁ – dafür wird der Relativpol P₃₁ gebraucht.",
    ]);
    const P31 = relPol(Pl("31"), A0.p, B0.p, "Aronhold-Kennedy (Glieder 3, 1, 0): P₃₁ liegt auf P₁₀P₃₀ = Gerade A₀B₀ (Gestell) – Lineal anlegen und verlängern.",
      A.p, B.p, "Glieder 3, 1, 2: P₃₁ liegt auf P₂₁P₃₂ = Koppelgerade AB – ebenfalls verlängern.");
    if (!P31) return b.solution();
    ws.push({ name: "ω₃₀", i: uebSchritt(b, "i₃₀/₁₀", { p: A0.p, l: Pl("10") }, { p: B0.p, l: Pl("30") }, P31, "ω₃₀", "ω₁₀") });
  } else {
    const E0 = q("E0", "10"), E = q("E", "12"), F = q("F", "23"), F0 = q("F0", "30"), G = q("G", "34"), H = q("H", "45"), H0 = q("H0", "50");
    gegebenSchritt(b, [E0, E, F, F0, G, H, H0], [[E0.p, E.p], [E.p, F.p], [F0.p, F.p], [F0.p, G.p], [F.p, G.p], [G.p, H.p], [H.p, H0.p]], [
      "Glieder: Kurbel 1 (E₀E), Koppel 2 (EF), Wischhebel 3 (F₀FG), Koppel 4 (GH), Wischhebel 5 (H₀H), Gestell 6;0.",
      "Pole aus den Gelenken: P₁₀ = E₀, P₁₂ = E, P₂₃ = F, P₃₀ = F₀, P₃₄ = G, P₄₅ = H, P₅₀ = H₀.",
      "Hilfsfigur (6 Punkte): gesucht werden P₃₁, P₃₅ und P₅₁.",
    ]);
    const P31 = relPol(Pl("31"), E0.p, F0.p, "Dreieck 3-1-0: P₃₁ liegt auf P₁₀P₃₀ = E₀F₀.", E.p, F.p, "Dreieck 3-1-2: P₃₁ liegt auf P₁₂P₂₃ = EF.");
    if (!P31) return b.solution();
    const P35 = relPol(Pl("35"), F0.p, H0.p, "Dreieck 3-5-0: P₃₅ liegt auf P₃₀P₅₀ = F₀H₀.", G.p, H.p, "Dreieck 3-5-4: P₃₅ liegt auf P₃₄P₄₅ = GH.");
    if (!P35) return b.solution();
    const P51 = relPol(Pl("51"), E0.p, H0.p, "Dreieck 5-1-0: P₅₁ liegt auf P₁₀P₅₀ = E₀H₀.", P31.p, P35.p, "Dreieck 5-1-3: P₅₁ liegt auf P₁₃P₃₅ (Gerade durch die eben gefundenen Pole P₃₁ und P₃₅).");
    if (!P51) return b.solution();
    const i31 = uebSchritt(b, "i₃₀/₁₀", { p: E0.p, l: Pl("10") }, { p: F0.p, l: Pl("30") }, P31, "ω₃₀", "ω₁₀");
    const i51 = uebSchritt(b, "i₅₀/₁₀", { p: E0.p, l: Pl("10") }, { p: H0.p, l: Pl("50") }, P51, "ω₅₀", "ω₁₀");
    uebSchritt(b, "i₃₀/₅₀", { p: H0.p, l: Pl("50") }, { p: F0.p, l: Pl("30") }, P35, "ω₃₀", "ω₅₀");
    ws.push({ name: "ω₃₀", i: i31 }, { name: "ω₅₀", i: i51 });
  }
  if (n !== 0 && !b.error) {
    b.step({
      chip: "Rechnung",
      title: "Winkelgeschwindigkeiten",
      text: ["Drehzahl in Winkelgeschwindigkeit umrechnen und mit den Übersetzungsverhältnissen malnehmen."],
      rechnung: [
        `ω₁₀ = 2π · n₁₀ / 60 = 2π · ${fmt(n, 0)} / 60 s = ${fmt(omega10, 3)} s⁻¹`,
        ...ws.map((x) => `${x.name} = i · ω₁₀ = ${fmt(x.i, 3)} · ${fmt(omega10, 3)} s⁻¹ = ${fmt(x.i * omega10, 3)} s⁻¹`),
      ],
      shapes: [],
      tools: [],
      focus: keys.map((k) => punkt(w, k)!),
    });
    b.wert("ω₁₀", `${fmt(omega10, 3)} s⁻¹`);
    for (const x of ws) b.wert(x.name, `${fmt(x.i * omega10, 3)} s⁻¹`);
  }
  return b.solution();
}

const v = (x: number, y: number): Vec => ({ x, y });
/** A 5.3 Scheibenwischer, Aufgaben_U8 S. 1 (Vektorzeichnung), oben Zwischenlage, unten Parklage. */
export const WISCHER_ZWISCHEN = { E0: v(79.93, 124.74), E: v(70.13, 124.7), F: v(43.62, 151.92), F0: v(55.73, 156.47), G: v(47.48, 146.33), H: v(162.45, 166.65), H0: v(171.11, 156.47) };
export const WISCHER_PARK = { E0: v(79.21, 29.22), E: v(71.65, 35.4), F: v(42.19, 59.59), F0: v(54.78, 60.95), G: v(44.47, 53.2), H: v(159.58, 68.82), H0: v(170.37, 60.95) };
/** Probeklausur F16, Lösungsblatt S. 10 (Rasterbild, ±0,3 mm). */
export const F16_VG = { A0: v(87.13, 170.47), A: v(80.65, 181.75), B: v(37.03, 197.05), B0: v(51.18, 161.84) };

export const uebersetzung: Aufgabentyp = {
  id: "uebersetzung",
  titel: "Übersetzungsverhältnis über Relativpole",
  text: "Relativpole mit dem Satz von Aronhold-Kennedy, i = ± P₁₀P₃₁ / P₃₀P₃₁ mit Vorzeichenregel (A 5.3 Scheibenwischer, Probeklausur F16 4b).",
  felder,
  loese,
  beispiele: [
    {
      id: "a53z",
      titel: "A 5.3 Scheibenwischer – Zwischenlage",
      text: "Aufgaben_U8 S. 1 (obere Skizze), M 1:5, n = 60 min⁻¹. Musterlösung (U8 Folie 9): i₃₀/₁₀ = 320/525 = 0,61; i₅₀/₁₀ = −150/345 = −0,43; i₃₀/₅₀ = −340/250 = −1,36.",
      werte: { form: "watt", ...WISCHER_ZWISCHEN, n: 60, m: 5 },
    },
    {
      id: "a53p",
      titel: "A 5.3 Scheibenwischer – Parklage",
      text: "Aufgaben_U8 S. 1 (untere Skizze), M 1:5, n = 60 min⁻¹. Musterlösung (U8 Folie 11): i₃₀/₁₀ = 0, i₅₀/₁₀ = 0, i₃₀/₅₀ = −355/235 = −1,51.",
      werte: { form: "watt", ...WISCHER_PARK, n: 60, m: 5 },
    },
    {
      id: "f16b",
      titel: "Probeklausur F16, Aufgabe 4b",
      text: "KL_EMAT_F16 S. 10, M 1:1: Glied B₀BC (3) gegen Antrieb A₀AF (1). Musterlösung (Klausurhinweise Folie 23): i₃₀/₁₀ = 16 mm / 54 mm = 0,296.",
      werte: { form: "viergelenk", ...F16_VG, n: 0, m: 1 },
    },
  ],
};
