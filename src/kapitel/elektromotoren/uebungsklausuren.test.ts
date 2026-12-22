/** Golden-Tests gegen die Musterlösungen der Übungsklausuren 3–8 (Elektromotoren). */
import { describe, expect, it } from "vitest";
import { a81 } from "./a81";
import { drehtisch } from "./drehtisch";
import { getriebeStufen, traegheit, motorwahl } from "./antrieb";
import type { Aufgabentyp, Solution } from "../types";
import { startWerte } from "../types";

function num(sol: Solution, name: string): number {
  const e = sol.werte?.find((w) => w.name === name);
  if (!e) throw new Error(`Wert ${name} fehlt`);
  const SUP: Record<string, string> = { "⁻": "-", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const m = e.wert.replace(/^−/, "-").match(/^(-?[\d,]+)(?:·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/);
  if (!m) throw new Error(`Wert ${name} nicht lesbar: ${e.wert}`);
  const ex = m[2] ? Number(m[2].split("").map((c) => SUP[c]).join("")) : 0;
  return Number(m[1].replace(",", ".")) * 10 ** ex;
}
const txt = (sol: Solution, name: string) => sol.werte!.find((w) => w.name === name)!.wert;
const bsp = (t: Aufgabentyp, id: string) => t.loese(t.beispiele.find((b) => b.id === id)!.werte);

describe("ÜK 5, A 2: Lastdaten aus dem Drehzahlprofil", () => {
  // ML_Übungsklausur_5 S. 5–6
  const s = bsp(a81, "uk5-a2");
  it("M_L = 0,105 Nm, M_eff = 0,398 Nm", () => {
    expect(s.error).toBeUndefined();
    expect(num(s, "M_L (Beschleunigen)")).toBeCloseTo(0.105, 3);
    expect(txt(s, "M₁ / M₂ / M₃ / M₄")).toBe("0,505 / 0,4 / 0,295 / 0 Nm");
    expect(num(s, "M_eff (Abtrieb)")).toBeCloseTo(0.398, 3);
  });
  it("Ersatzwert M_L = 0,2 Nm → M_eff = 0,4 Nm (Rechnung von Hand nachgeprüft)", () => {
    const M = [0.6, 0.4, 0.2, 0], t = [2, 56, 2, 1];
    expect(Math.sqrt(M.reduce((a, m, k) => a + m * m * t[k], 0) / 61)).toBeCloseTo(0.4, 2);
  });
  it("hört nach den Lastdaten auf (keine Motor- oder Getriebedaten nötig) und zeigt die Kennlinienskizze", () => {
    expect(s.werte!.some((w) => w.name === "n_mot")).toBe(false);
    expect(s.steps.at(-1)!.chip).toBe("c) Skizze");
  });
});

describe("ÜK 8, A 5: Drehtisch", () => {
  // ML_Übungsklausur_8 S. 15–17
  const s = bsp(drehtisch, "uk8-a5");
  it("Golden Musterlösung", () => {
    expect(txt(s, "A / B / C")).toBe("16,875 °/s⁵ / −84,38 °/s⁴ / 112,5 °/s³");
    expect(num(s, "max φ̇")).toBeCloseTo(84.6, 1);
    expect(Math.abs(num(s, "max φ̈") - 129.83)).toBeLessThan(0.02);
    expect(num(s, "M_max (Drehplatte)")).toBeCloseTo(11.1, 1);
    expect(num(s, "i_Get")).toBe(11);
    expect(num(s, "φ̇_Mot")).toBeCloseTo(16.24, 2);
    expect(num(s, "φ̈_Mot")).toBeCloseTo(24.92, 2);
    expect(num(s, "M_neu")).toBeCloseTo(1.121, 3);
    expect(num(s, "U_benötigt")).toBeCloseTo(286.7, 1);
  });
});

describe("ÜK 3, A 7 b: zweistufiges Getriebe", () => {
  // ML_Übungsklausur_3 S. 27: M_an = 21,7 mNm, n_an = 2160 min⁻¹
  const s = bsp(getriebeStufen, "uk3-a7");
  it("Golden Musterlösung", () => {
    expect(num(s, "M_an")).toBeCloseTo(21.7, 1);
    expect(num(s, "n_an")).toBe(2160);
  });
  it("einstufig: Leistungsbilanz P_an·η = P_ab", () => {
    const w = { ...startWerte(getriebeStufen), stufen: "1", i1: 5, eta1: 90 };
    const r = getriebeStufen.loese(w);
    expect(num(r, "M_an") / 1000 * num(r, "n_an") * 0.9).toBeCloseTo(0.5 * 60, 1);
  });
});

describe("ÜK 6, A 7 b–d: reduzierte Trägheit, Moment, Leistung, neue Übersetzung", () => {
  // ML_Übungsklausur_6 S. 20–21
  const s = bsp(traegheit, "uk6-a7");
  it("Golden Musterlösung", () => {
    expect(num(s, "J_red")).toBeCloseTo(0.051, 3);
    expect(num(s, "J_ges")).toBeCloseTo(0.0515, 4);
    expect(num(s, "M_max")).toBeCloseTo(51.5, 1);
    // ML 10,786 kW (mit gerundetem M = 51,5 Nm); ungerundet 10,79 kW
    expect(Math.abs(num(s, "P_max") - 10.786)).toBeLessThan(0.01);
    expect(num(s, "i_neu,1")).toBeCloseTo(550.9, 1);
    // ML 9,07; exakt 9,078
    expect(Math.abs(num(s, "i_neu,2") - 9.07)).toBeLessThan(0.015);
  });
  it("Probe: beide Übersetzungen ergeben genau M_neu", () => {
    for (const i of [num(s, "i_neu,1"), num(s, "i_neu,2")]) {
      const aNeu = (1000 * i) / 7;
      expect((5e-4 + 2.5 / (i * i)) * aNeu).toBeCloseTo(40, 0);
    }
  });
  it("Seiltrommel (ÜK 4, A 6 a): J_red enthält m·D_T²/(4·i_G²)", () => {
    const r = traegheit.loese({ JM: 0, J1: 0, J23: 0, i12: 1, Jab: 0, iG: 10, m: 100, DT: 0.4, alpha: 1, nM: 1000, Mneu: 0 });
    expect(num(r, "J_red")).toBeCloseTo((100 * 0.16) / 400, 4);
  });
});

describe("Motorwahl aus der Tabelle", () => {
  it("ÜK 4, A 6 b: Motor 3", () => {
    // ML_Übungsklausur_4 S. 18
    expect(txt(bsp(motorwahl, "uk4-a6"), "Wahl")).toBe("Motor 3");
  });
  it("ÜK 7, A 8 b: Motor 4", () => {
    // ML_Übungsklausur_7 S. 23
    const s = bsp(motorwahl, "uk7-a8");
    expect(txt(s, "Wahl")).toBe("Motor 4");
    expect(txt(s, "geeignet")).toBe("Motor 4");
  });
  it("Standardwerte lösbar", () => {
    for (const t of [getriebeStufen, traegheit, motorwahl]) expect(t.loese(startWerte(t)).error).toBeUndefined();
  });
});
