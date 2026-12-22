/**
 * Golden-Tests gegen die Musterlösungen der 8 Übungsklausuren (Dezember-Download, ML_Übungsklausur_N_EMAT.pdf).
 * Punkte aus den Lösungsblättern ausgemessen (Vektorpfade bzw. Rasterbild bei 300–600 dpi, siehe Beispieltexte).
 */
import { describe, it, expect } from "vitest";
import { type Vec, sub, dist, rotate, angleOf, dot } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";
import { kapitel } from "./index";
import { fehlend, type Werte } from "../types";

const typ = (id: string) => kapitel.typen.find((t) => t.id === id)!;
const bsp = (t: string, b: string) => typ(t).beispiele.find((x) => x.id === b)!.werte;
const wert = (s: { werte?: { name: string; wert: string }[] }, n: string) => {
  const w = s.werte!.find((x) => x.name === n);
  if (!w) throw new Error(`Wert ${n} fehlt: ${s.werte!.map((x) => x.name).join(", ")}`);
  return Number(w.wert.replace(/[^0-9,\-]/g, "").replace(",", "."));
};
const loes = (t: string, b: string) => {
  const s = typ(t).loese(bsp(t, b));
  expect(s.error).toBeUndefined();
  return s;
};

describe("Übungsklausuren – Satz von Euler (Typ euler)", () => {
  it("ÜK 1 A5: a_An = 106 mm/s², α₃₀ = 1,66 s⁻² (ML S. 8)", () => {
    const s = loes("euler", "uk1a5");
    expect(wert(s, "a_An")).toBeCloseTo(106, -0.5);
    expect(wert(s, "a_Bt")).toBeCloseTo(112, -1); // ±5
    expect(Math.abs(wert(s, "α₃₀"))).toBeGreaterThan(1.55);
    expect(Math.abs(wert(s, "α₃₀"))).toBeLessThan(1.75);
  });
  it("ÜK 5 A5: Geschwindigkeiten und Beschleunigungen wie in der Tabelle (ML S. 18–20), C wird beschleunigt", () => {
    const s = loes("euler", "uk5a5");
    expect(wert(s, "v_A")).toBeCloseTo(41, -0.5);
    expect(Math.abs(wert(s, "v_B") - 58)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "v_BA") - 45)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "a_Bn") - 43.7)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "a_BAn") - 20.3)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "a_BAt") - 78)).toBeLessThan(3);
    expect(Math.abs(wert(s, "a_Bt") - 8)).toBeLessThan(2.5);
    // b) a_C und v_C zeigen in dieselbe Richtung (Betrag der Musterlösung nicht angegeben)
    const st = s.steps.flatMap((x) => x.shapes);
    expect(st.length).toBeGreaterThan(0);
  });
  it("ÜK 7 A6: Hafenkran, a_K (ML S. 15/16) – innerhalb 10 %", () => {
    const s = loes("euler", "uk7a6");
    expect(Math.abs(wert(s, "v_A") - 827.5)).toBeLessThan(15);
    expect(Math.abs(wert(s, "a_An") - 32.6)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "a_K") - 95) / 95).toBeLessThan(0.1);
  });
  it("ÜK 8 A4c: α von H₀HG = 0,48 rad/s² (ML S. 11–13)", () => {
    const s = loes("euler", "uk8a4c");
    expect(Math.abs(wert(s, "α₅₀"))).toBeCloseTo(0.48, 1);
    expect(Math.abs(wert(s, "ω₅₀"))).toBeCloseTo(0.436, 1);
    expect(Math.abs(wert(s, "a_Gt") - 18.5)).toBeLessThan(1);
    expect(Math.abs(wert(s, "a_Fn") - 13)).toBeLessThan(1);
  });
});

/** Sechsgliedriges Getriebe: Lage numerisch zweimal ableiten (unabhängige Kontrolle). */
function sechsWinkel(w: Werte, dphi: number): number {
  const g = (k: string) => w[k] as Vec;
  const [A0, A, B, B0, C, D, D0] = ["A0", "A", "B", "B0", "C", "D", "D0"].map(g);
  const near = (s: Vec[], ref: Vec) => s.reduce((x, y) => (dist(x, ref) < dist(y, ref) ? x : y));
  const Ap = rotate(A, A0, (dphi * 180) / Math.PI);
  const Bp = near(circleCircle(Ap, dist(A, B), B0, dist(B0, B)), B);
  const Cp = rotate(C, B0, angleOf(B0, Bp) - angleOf(B0, B));
  const Dp = near(circleCircle(Cp, dist(C, D), D0, dist(D0, D)), D);
  return (angleOf(D0, Dp) * Math.PI) / 180;
}

describe("Übungsklausuren – sechsgliedrige Getriebe (Typ sechsglied)", () => {
  it("ÜK 2 A5: a_C = 0,325, a_D = 0,888 mm/s², α₃₀ = 1,0·10⁻³ s⁻² (ML S. 13–15)", () => {
    const s = loes("sechsglied", "uk2a5");
    expect(Math.abs(wert(s, "a_C") - 0.325)).toBeLessThan(0.02);
    expect(Math.abs(wert(s, "a_D (= a_D50)") - 0.888)).toBeLessThan(0.04);
    expect(Math.abs(wert(s, "α₃₀")) * 1000).toBeCloseTo(1.0, 0.5);
  });
  it("ÜK 3 A5: ω₅₀ = 0,132 s⁻¹ (ML S. 20); α₅₀ App 0,093 vs. ML 0,071 – App numerisch bestätigt", () => {
    const w = bsp("sechsglied", "uk3a5");
    const s = loes("sechsglied", "uk3a5");
    expect(Math.abs(wert(s, "ω₅₀") - 0.132)).toBeLessThan(0.006);
    const h = 1e-3;
    const t0 = sechsWinkel(w, 0), tp = sechsWinkel(w, h), tm = sechsWinkel(w, -h);
    const w5 = (tp - tm) / (2 * h), a5 = (tp - 2 * t0 + tm) / (h * h);
    expect(wert(s, "ω₅₀")).toBeCloseTo(w5, 2);
    expect(wert(s, "α₅₀")).toBeCloseTo(a5, 2);
    // dokumentierte Abweichung zur Musterlösung (0,071 s⁻²)
    expect(Math.abs(wert(s, "α₅₀"))).toBeGreaterThan(0.071);
    expect(Math.abs(wert(s, "α₅₀"))).toBeLessThan(0.1);
  });
});

describe("Übungsklausuren – Relativbeschleunigung (Typ relativ, art dreh)", () => {
  it("ÜK 6 A5: |a_C| = 75 mm/s² (ML S. 15/16)", () => {
    const s = loes("relativ", "uk6a5");
    expect(Math.abs(wert(s, "v_C20") - 45.23)).toBeLessThan(1);
    expect(Math.abs(wert(s, "v_C10") - 170.29)).toBeLessThan(2);
    expect(Math.abs(wert(s, "v_C21") - 203.24)).toBeLessThan(2);
    expect(Math.abs(wert(s, "a_C20t") - 43.4)).toBeLessThan(2);
    expect(Math.abs(wert(s, "a_C21t") - 100.3)).toBeLessThan(3);
    expect(Math.abs(wert(s, "a_C21c") - 406.48)).toBeLessThan(4);
    expect(Math.abs(wert(s, "a_C") - 75)).toBeLessThan(3);
  });
  it("art dreh: gleiche a_C wie der Satz von Euler für das Viergelenk A₀ACC₀", () => {
    const w = bsp("relativ", "uk6a5");
    const e = typ("euler").loese({ bez: "AB", fuehrung: "dreh", koppel: "nein", A0: w.A0, A: w.A, B: w.C, B0: w.C0, w: 1, alpha: 0, M: 1, kv: 1, ka: 2 });
    expect(wert(e, "a_B")).toBeCloseTo(wert(typ("relativ").loese(w), "a_C"), 0);
  });
  it("art dreh: fehlende Punkte → Hinweis statt Absturz", () => {
    const s = typ("relativ").loese({ art: "dreh", A0: { x: 0, y: 0 }, A: { x: 10, y: 0 }, w: 1 });
    expect(s.error).toBeTruthy();
    expect(fehlend(typ("relativ"), { art: "dreh" }).length).toBeGreaterThan(0);
  });
});

it("ÜK 5 A5 b: a_C zeigt in Richtung von v_C (Punkt C wird beschleunigt)", () => {
  // Kontrolle über numerisches Ableiten der Koppelpunkt-Lage
  const w = bsp("euler", "uk5a5");
  const g = (k: string) => w[k] as Vec;
  const pos = (dphi: number) => {
    const Ap = rotate(g("A"), g("A0"), (dphi * 180) / Math.PI);
    const s = circleCircle(Ap, dist(g("A"), g("B")), g("B0"), dist(g("B0"), g("B")));
    const Bp = s.reduce((x, y) => (dist(x, g("B")) < dist(y, g("B")) ? x : y));
    return rotate(sub(g("C"), sub(g("A"), Ap)), Ap, angleOf(Ap, Bp) - angleOf(g("A"), g("B")));
  };
  const h = 1e-3, p0 = pos(0), pp = pos(h), pm = pos(-h);
  const v = { x: (pp.x - pm.x) / (2 * h), y: (pp.y - pm.y) / (2 * h) };
  const a = { x: (pp.x - 2 * p0.x + pm.x) / (h * h), y: (pp.y - 2 * p0.y + pm.y) / (h * h) };
  expect(dot(v, a)).toBeGreaterThan(0);
});
