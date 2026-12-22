/**
 * Vorlesung 11, Folien 16–19 und Katalogdatenberechnung.xlsx:
 * aus Katalogdaten induzierte Spannung, Verlustmoment, Verlustleistungen, Wirkungsgrad
 * und mechanische Anlaufzeitkonstante berechnen.
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { zahl } from "../types";
import { umbrechen, z, zu } from "./zahl";
import { P } from "./diagramm";

const PI = Math.PI;

const felder = (_w: Werte): Feld[] => [
  { key: "UN", kind: "zahl", label: "Nennspannung U_Nenn", einheit: "V", standard: 48 },
  { key: "n0", kind: "zahl", label: "Leerlaufdrehzahl n₀", einheit: "min⁻¹", standard: 10100 },
  { key: "I0", kind: "zahl", label: "Leerlaufstrom I₀", einheit: "A", standard: 0.348 },
  { key: "IN", kind: "zahl", label: "Nennstrom I_Nenn", einheit: "A", standard: 3.95 },
  { key: "kM", kind: "zahl", label: "Drehmomentkonstante k_M", einheit: "mNm/A", standard: 44.8 },
  { key: "kn", kind: "zahl", label: "Drehzahlkonstante k_n", einheit: "min⁻¹/V", standard: 213 },
  { key: "R", kind: "zahl", label: "Anschlusswiderstand R", einheit: "Ω", standard: 1.03 },
  { key: "J", kind: "zahl", label: "Rotorträgheitsmoment J_mot", einheit: "g·cm²", standard: 101, hint: "1,01·10⁻⁵ kgm² = 101 gcm²" },
];

/** Leistungsbilanz als Balken: P_el = P_mech + P_V,el + P_V,mech. */
function bilanz(Pel: number, Pve: number, Pvm: number): Shape[] {
  const L = 100, s = L / Pel, y = 0, H = 12;
  const x1 = (Pel - Pve - Pvm) * s, x2 = x1 + Pve * s;
  const box = (a: number, b: number, role: "result" | "help" | "given"): Shape => ({ t: "poly", pts: [P(a, y), P(b, y), P(b, y + H), P(a, y + H)], role, closed: true });
  return [
    box(0, L, "given"),
    box(0, x1, "result"),
    box(x1, x2, "help"),
    box(x2, L, "help"),
    { t: "text", p: P(L / 2, y + H + 4), text: `P_el = ${z(Pel, 4)} W`, role: "given", size: 0.5 },
    { t: "text", p: P(x1 / 2, y + H / 2), text: `P_mech = ${z(Pel - Pve - Pvm)} W`, role: "result", size: 0.5 },
    { t: "text", p: P((x1 + x2) / 2, y - 4), text: `P_V,el = ${z(Pve)} W`, role: "help", size: 0.42 },
    { t: "text", p: P((x2 + L) / 2, y - 9), text: `P_V,mech = ${z(Pvm)} W`, role: "help", size: 0.42 },
  ];
}

function loese(w: Werte): Solution {
  const steps: Step[] = [];
  const werte: { name: string; wert: string }[] = [];
  const UN = zahl(w, "UN"), n0 = zahl(w, "n0"), I0 = zahl(w, "I0"), IN = zahl(w, "IN");
  const kM = zahl(w, "kM") / 1000, kn = zahl(w, "kn"), R = zahl(w, "R"), J = zahl(w, "J") * 1e-7;
  if (!(UN > 0 && n0 > 0 && IN > 0 && kM > 0 && kn > 0)) return { steps, results: [], lengths: [], error: "U_Nenn, n₀, I_Nenn, k_M und k_n müssen größer als 0 sein." };
  if (!(I0 >= 0 && R >= 0 && J >= 0)) return { steps, results: [], lengths: [], error: "I₀, R und J dürfen nicht negativ sein." };

  const Uind = n0 / kn;
  const MV = kM * I0;
  const om = (2 * PI * n0) / 60;
  const Pvm = MV * om;
  const Pve = Uind * I0;
  const Pel = UN * IN;
  const eta = (Pel - Pve - Pvm) / Pel;
  const kw = 60 / (2 * PI * kn); // V·s/rad
  const Tm = (J * R) / (kM * kw);
  const bal = bilanz(Pel, Pve, Pvm);
  const fokus = [P(-15, -14), P(115, 20)];

  steps.push({
    chip: "Kenngrößen",
    title: "Induzierte Spannung und Verlustmoment",
    text: [
      "Im Leerlauf dreht der Motor mit n₀; die dabei induzierte Gegenspannung folgt aus der Drehzahlkonstante.",
      "Der Leerlaufstrom I₀ deckt nur die Reibung: Er erzeugt das mechanische Verlustmoment.",
    ],
    rechnung: [
      `U_ind = n₀ / k_n = ${z(n0, 4)} min⁻¹ / ${z(kn)} min⁻¹/V = ${zu(Uind, "V")}`,
      `M_V,mech = k_M · I₀ = ${z(kM * 1000)} mNm/A · ${z(I0)} A = ${zu(MV * 1000, "mNm", 4)}`,
      `ω₀ = 2π · n₀/60 = ${zu(om, "rad/s", 5)}`,
    ],
    shapes: [],
    tools: [],
    focus: [],
  });
  steps.push({
    chip: "Leistung",
    title: "Verlustleistungen und Wirkungsgrad",
    text: [
      "Leistungsbilanz: P_el = P_mech + P_V,el + P_V,mech.",
      "Rechne beide Verlustleistungen mit den Leerlaufwerten und ziehe sie von der elektrischen Nennleistung ab.",
    ],
    rechnung: [
      `P_V,mech = M_V,mech · ω₀ = ${z(MV * 1000, 4)} mNm · ${z(om, 5)} rad/s = ${zu(Pvm, "W")}`,
      `P_V,el = U_ind · I₀ = ${z(Uind)} V · ${z(I0)} A = ${zu(Pve, "W")}`,
      `P_Nenn,el = U_Nenn · I_Nenn = ${z(UN)} V · ${z(IN)} A = ${zu(Pel, "W", 4)}`,
      `η = (P_Nenn,el − P_V,el − P_V,mech) / P_Nenn,el = (${z(Pel, 4)} − ${z(Pve)} − ${z(Pvm)}) / ${z(Pel, 4)} = ${z(eta, 3)} = ${zu(eta * 100, "%")}`,
    ],
    shapes: bal,
    tools: [],
    focus: fokus,
  });
  steps.push({
    chip: "Dynamik",
    title: "Mechanische Anlaufzeitkonstante",
    text: [
      "Beim Anlauf mit konstanter Spannung verhält sich der Motor wie ein Verzögerungsglied 1. Ordnung.",
      "Rechne J in kgm² um (1 gcm² = 10⁻⁷ kgm²) und k_ω = 1/k_n in V·s/rad.",
    ],
    rechnung: [
      `k_ω = 60 / (2π · k_n) = 60 / (2π · ${z(kn)}) = ${zu(kw, "V·s/rad")}  (Kontrolle: ≈ k_M = ${z(kM)} Nm/A)`,
      `T_mech = J_mot · R / (k_M · k_ω) = ${z(J)} kgm² · ${z(R)} Ω / (${z(kM)} · ${z(kw)}) = ${zu(Tm * 1000, "ms")}`,
    ],
    shapes: [],
    tools: [],
    focus: [],
  });
  werte.push(
    { name: "U_ind", wert: zu(Uind, "V") },
    { name: "M_V,mech", wert: zu(MV * 1000, "mNm", 4) },
    { name: "ω₀", wert: zu(om, "rad/s", 5) },
    { name: "P_V,mech", wert: zu(Pvm, "W") },
    { name: "P_V,el", wert: zu(Pve, "W") },
    { name: "P_Nenn,el", wert: zu(Pel, "W", 4) },
    { name: "η", wert: zu(eta * 100, "%") },
    { name: "T_mech", wert: zu(Tm * 1000, "ms") },
  );
  for (const st of steps) st.rechnung = umbrechen(st.rechnung);
  return { steps, results: [], lengths: [], werte };
}

const motor = (UN: number, n0: number, I0: number, IN: number, kM: number, kn: number, R: number) => ({ UN, n0, I0, IN, kM, kn, R, J: 101 });

export const katalog: Aufgabentyp = {
  id: "katalog",
  titel: "Katalogdaten auswerten (Verluste, Wirkungsgrad, Anlaufzeit)",
  text: "Vorlesung 11, Folien 16–19 und Katalogdatenberechnung.xlsx: aus den Datenblattwerten U_ind, Verlustmoment, Verlustleistungen, Wirkungsgrad und T_mech.",
  felder,
  loese,
  beispiele: [
    {
      id: "v11-motor1",
      titel: "Vorlesung 11 – Motor 1",
      text: "V11 Folien 17–19 (maxon-Motor, 48 V). Musterlösung: U_ind = 47,4 V, M_V,mech = 15,59 mNm, ω = 1057,6 rad/s, P_V,mech = 16,5 W, P_V,el = 16,5 W, P_Nenn,el = 189,6 W, η = 0,826, T_mech = 5,18 ms.",
      werte: motor(48, 10100, 0.348, 3.95, 44.8, 213, 1.03),
    },
    {
      id: "xlsx-motor2",
      titel: "Katalogdatenberechnung.xlsx – Motor 2",
      text: "Werte aus Katalogdatenberechnung.xlsx (Vorlesung 11), Spalte Motor 2. Keine Folie; die Tabelle rechnet: η = 87,0 %, T_mech = 5,17 ms.",
      werte: motor(48, 7240, 0.202, 3.08, 62.8, 152, 2.02),
    },
    {
      id: "xlsx-motor3",
      titel: "Katalogdatenberechnung.xlsx – Motor 3",
      text: "Werte aus Katalogdatenberechnung.xlsx (Vorlesung 11), Spalte Motor 3. Keine Folie; die Tabelle rechnet: η = 90,5 %, T_mech = 4,81 ms.",
      werte: motor(48, 4720, 0.105, 2.19, 96.1, 99.4, 4.4),
    },
    {
      id: "xlsx-motor4",
      titel: "Katalogdatenberechnung.xlsx – Motor 4",
      text: "Werte aus Katalogdatenberechnung.xlsx (Vorlesung 11), Spalte Motor 4. Keine Folie; die Tabelle rechnet: η = 91,9 %, T_mech = 4,59 ms.",
      werte: motor(48, 3610, 0.0714, 1.74, 126, 76.1, 7.19),
    },
  ],
};
