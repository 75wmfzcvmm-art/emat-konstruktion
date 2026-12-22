/**
 * Golden-Tests gegen die Musterlösungen der Übungsklausuren (Dezember-Download, ML_Übungsklausur_N_EMAT.pdf).
 */
import { describe, it, expect } from "vitest";
import { type Vec, rotate, dist, angleOf } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";
import { kapitel } from "./index";
import { relativ, relativV } from "./relativ";
import { fehlend } from "../types";

const typ = (id: string) => kapitel.typen.find((t) => t.id === id)!;
const bsp = (t: string, b: string) => typ(t).beispiele.find((x) => x.id === b)!.werte;
const wert = (s: { werte?: { name: string; wert: string }[] }, n: string) => {
  const w = s.werte!.find((x) => x.name === n);
  if (!w) throw new Error(`Wert ${n} fehlt: ${s.werte!.map((x) => x.name).join(", ")}`);
  return Number(w.wert.replace(/[^0-9,\-−]/g, "").replace("−", "-").replace(",", "."));
};
const loes = (t: string, b: string) => {
  const s = typ(t).loese(bsp(t, b));
  expect(s.error).toBeUndefined();
  return s;
};

describe("Satz der Relativgeschwindigkeiten (Typ relativ)", () => {
  it("ÜK 1 A4 Lage W: v_B = 78 mm/s, γ̇ = 8,08 s⁻¹ (ML S. 7)", () => {
    const s = loes("relativ", "uk1a4w");
    expect(Math.abs(wert(s, "v_B30") - 78)).toBeLessThan(2);
    expect(Math.abs(wert(s, "i · ω") - 8.08)).toBeLessThan(0.2);
  });
  it("ÜK 1 A4 Lage W̄: v_B = 52 mm/s, γ̇ = 5,39 s⁻¹ (ML S. 7)", () => {
    const s = loes("relativ", "uk1a4wq");
    expect(Math.abs(wert(s, "v_B30") - 52)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "i · ω") - 5.39)).toBeLessThan(0.15);
  });
  it("ÜK 7 A5a: i₂₀/₁₀ = −0,75 (ML S. 12/13); v_K1 App 78,8 vs. ML 84,0 (ML in sich nicht stimmig)", () => {
    const s = loes("relativ", "uk7a5");
    expect(wert(s, "ω₂₀")).toBeCloseTo(-0.75, 1);
    expect(wert(s, "v_K20")).toBeGreaterThan(75);
    expect(wert(s, "v_K20")).toBeLessThan(85);
  });
  it("ÜK 3 A4c: v_K50 = 274,8, v_K35 = 223, v_K30 = 473 mm/s (ML S. 16/17)", () => {
    const s = loes("relativ", "uk3a4c");
    expect(Math.abs(wert(s, "v_K50") - 274.84)).toBeLessThan(3);
    expect(Math.abs(wert(s, "v_K35") - 223)).toBeLessThan(8);
    expect(Math.abs(wert(s, "v_K30") - 473)).toBeLessThan(8);
    expect(s.lengths.find((l) => l.name === "Pfeil v_K50")!.mm).toBeCloseTo(68.71, 0);
  });
  it("Viergelenk: v_B30 stimmt mit numerischer Ableitung überein", () => {
    const w = bsp("relativ", "uk1a4w");
    const [A0, A, B, B0] = ["A0", "A", "B", "B0"].map((k) => w[k] as Vec);
    const Bphi = (d: number) => {
      const Ap = rotate(A, A0, (d * 180) / Math.PI);
      return circleCircle(Ap, dist(A, B), B0, dist(B0, B)).reduce((x, y) => (dist(x, B) < dist(y, B) ? x : y));
    };
    const h = 1e-5;
    const dpsi = ((angleOf(B0, Bphi(h)) - angleOf(B0, Bphi(-h))) * Math.PI) / 180 / (2 * h);
    const s = relativ.loese(w);
    expect(wert(s, "ω₃₀")).toBeCloseTo(2 * dpsi, 3);
  });
  it("Kern: Relativ + Führung = Absolut, und Fehler bei kollinearen Polen", () => {
    // Pole Pⱼ₀, Pᵢⱼ, Pᵢ₀ liegen nach Aronhold-Kennedy auf einer Geraden
    const r = relativV({ x: 10, y: 0 }, { x: 0, y: 0 }, 1, { x: 5, y: 5 }, { x: 20, y: 20 }, 1);
    if (typeof r === "string") throw new Error(r);
    expect(r.vi.x).toBeCloseTo(r.vj.x + r.vij.x, 9);
    expect(r.wij).toBeCloseTo(r.wi - 1, 9);
    expect(typeof relativV({ x: 10, y: 0 }, { x: 0, y: 0 }, 1, { x: 20, y: 0 }, { x: 30, y: 0 }, 1)).toBe("string");
    expect(relativ.loese({ form: "pole" }).error).toBeTruthy();
    expect(fehlend(relativ, { form: "viergelenk" }).length).toBeGreaterThan(0);
  });
});

describe("Gedrehte Geschwindigkeiten – Übungsklausuren", () => {
  it("ÜK 6 A4b: ϑ₂₀ = 19,5° (tan ϑ₂₀ = |ω₂₀| bei M = Mv = 1:1, ML S. 11)", () => {
    const s = loes("gedreht", "uk6a4");
    const th = (Math.atan(Math.abs(wert(s, "ω₂₀"))) * 180) / Math.PI;
    expect(Math.abs(th - 19.5)).toBeLessThan(1);
  });
});
