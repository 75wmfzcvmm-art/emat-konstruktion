/** Golden-Tests gegen die Musterlösungen der Übungsklausuren 1–7 (Dezember-Download) und das IGMR-Hilfsblatt. */
import { describe, it, expect } from "vitest";
import { kapitel } from "./index";
import { FUNKTIONEN } from "./funktionen";
import { loeseBereich } from "./bereich";
import { loeseHebel, loeseStoessel, imBereich } from "./flocke";
import { dist } from "../../geometry/vec";
import type { Solution, Werte } from "../types";

const zahl = (s: string) => parseFloat(s.replace("−", "-").replace(/[^\d,.\-]/g, " ").trim().split(/\s+/)[0].replace(",", "."));
const SUP: Record<string, string> = { "⁻": "-", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
/** Auch "1,1038·10⁻⁷ mm/°⁵". */
const zahlSci = (s: string) => {
  const m = s.replace("−", "-").match(/^(-?[\d,]+)(?:·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/);
  if (!m) throw new Error("nicht lesbar: " + s);
  return Number(m[1].replace(",", ".")) * 10 ** (m[2] ? Number(m[2].split("").map((c) => SUP[c]).join("")) : 0);
};
const wert = (sol: Solution, name: string) => {
  const w = sol.werte?.find((x) => x.name.normalize("NFC") === name.normalize("NFC"));
  if (!w) throw new Error("Wert fehlt: " + name);
  return w.wert;
};
const bsp = (typ: string, id: string): Werte => kapitel.typen.find((t) => t.id === typ)!.beispiele.find((b) => b.id === id)!.werte;

describe("Hilfsblatt 1.2: modifiziertes Beschleunigungstrapez (stückweise Formeln)", () => {
  // Hilfsblätter IGMR.pdf, S. 3, Bild 1.7: f1, f2, f5, f6 wie abgedruckt
  const pi = Math.PI, k = 2 / (pi + 2);
  const hb = (z: number) => {
    if (z <= 1 / 8) return k * (z - Math.sin(4 * pi * z) / (4 * pi));
    if (z <= 3 / 8) return (1 / (pi + 2)) * (4 * pi * z * z + (2 - pi) * z + (pi * pi - 8) / (16 * pi));
    if (z <= 5 / 8) return k * ((pi + 1) * z - pi / 4 + Math.sin(4 * pi * z) / (4 * pi));
    if (z <= 7 / 8) return (1 / (pi + 2)) * (-4 * pi * z * z + (7 * pi + 2) * z - (33 / 16) * pi + 1 / (2 * pi));
    return k * (z - 1 - Math.sin(4 * pi * z) / (4 * pi)) + 1;
  };
  it("Code = Hilfsblatt in allen sechs Abschnitten", () => {
    for (const z of [0.05, 0.1, 0.2, 0.3, 0.37, 0.45, 0.55, 0.6, 0.7, 0.85, 0.9, 0.97]) expect(FUNKTIONEN.mbt.f(z)).toBeCloseTo(hb(z), 6);
  });
});

describe("Bereich: Koeffizientenvergleich und größte Geschwindigkeit", () => {
  it("ÜK 1, A 6 c: 283 mm/s (Anstieg) und 189 mm/s (Abstieg)", () => {
    // ML_Übungsklausur_1 S. 10
    expect(zahl(wert(loeseBereich(bsp("bereich", "uk1-a6-an")), "max ṡ"))).toBeCloseTo(283, 0);
    expect(zahl(wert(loeseBereich(bsp("bereich", "uk1-a6-ab")), "max ṡ"))).toBeCloseTo(189.4, 0);
  });
  it("ÜK 1, A 6 b: A = sH/γP1, C = −sH/(2π), D = 2π/γP1, B = E = 0", () => {
    const s = loeseBereich(bsp("bereich", "uk1-a6-an"));
    expect(zahl(wert(s, "A (Bogenmaß)"))).toBeCloseTo(75 / ((245 * Math.PI) / 180), 3);
    expect(zahl(wert(s, "C (Bogenmaß)"))).toBeCloseTo(-75 / (2 * Math.PI), 3);
    expect(zahl(wert(s, "D (Bogenmaß)"))).toBeCloseTo(360 / 245, 3);
    expect(zahl(wert(s, "B (Bogenmaß)"))).toBe(0);
  });
  it("ÜK 2, A 6 b/c: A = 6 sH/γP1⁵ …, max|v| = 5,04 mm/s", () => {
    // ML_Übungsklausur_2 S. 16–18 (Musterlösung rechnet mit Cv = 1,875, App mit Hilfsblattwert 1,88)
    const s = loeseBereich(bsp("bereich", "uk2-a6"));
    const g = (8 * Math.PI) / 15;
    expect(zahlSci(wert(s, "A (Bogenmaß)"))).toBeCloseTo((6 * 150) / g ** 5, 3);
    expect(zahlSci(wert(s, "B (Bogenmaß)"))).toBeCloseTo((-15 * 150) / g ** 4, 3);
    expect(zahlSci(wert(s, "C (Bogenmaß)"))).toBeCloseTo((10 * 150) / g ** 3, 3);
    expect(Math.abs(zahl(wert(s, "max ṡ")) - 5.04)).toBeLessThan(0.02);
  });
  it("ÜK 3, A 6 b: vB,max,an = 100 mm/s, vB,max,ab = 164,25 mm/s", () => {
    // ML_Übungsklausur_3 S. 24
    const an = loeseBereich(bsp("bereich", "uk3-a6-an"));
    expect(zahl(wert(an, "max ψ̇"))).toBeCloseTo(2, 4);
    expect(zahl(wert(an, "vB,max"))).toBeCloseTo(100, 2);
    const ab = loeseBereich(bsp("bereich", "uk3-a6-ab"));
    expect(zahl(wert(ab, "Cv"))).toBeCloseTo(2.19, 3);
    expect(zahl(wert(ab, "max ψ̇"))).toBeCloseTo(3.285, 3);
    expect(zahl(wert(ab, "vB,max"))).toBeCloseTo(164.25, 2);
  });
  it("ÜK 4, A 5 c: vkonst = 4,5 mm/s", () => {
    // ML_Übungsklausur_4 S. 15
    expect(zahl(wert(loeseBereich(bsp("bereich", "uk4-a5")), "max ṡ"))).toBeCloseTo(4.5, 3);
  });
  it("ÜK 6, A 6 e: A = −0,2507, B = 1,0392, C = −1,1487, F = ψH", () => {
    // ML_Übungsklausur_6 S. 19
    const s = loeseBereich(bsp("bereich", "uk6-a6e"));
    expect(zahl(wert(s, "A (Bogenmaß)"))).toBeCloseTo(-0.2507, 4);
    expect(zahl(wert(s, "B (Bogenmaß)"))).toBeCloseTo(1.0392, 4);
    expect(zahl(wert(s, "C (Bogenmaß)"))).toBeCloseTo(-1.1487, 4);
    expect(zahl(wert(s, "D (Bogenmaß)"))).toBe(0);
    expect(zahl(wert(s, "F (Bogenmaß)"))).toBeCloseTo(Math.PI / 6, 4);
  });
  it("ÜK 7, A 7 c/d: max|ṡ| = 1938,9 mm/s, Ca = 5,77", () => {
    // ML_Übungsklausur_7 S. 20
    const s = loeseBereich(bsp("bereich", "uk7-a7c"));
    expect(zahl(wert(s, "max ṡ"))).toBeCloseTo(1938.9, 0);
    expect(zahl(wert(s, "Ca"))).toBeCloseTo(5.77, 3);
  });
  it("ÜK 7, A 7 b: Steigung Bereich II = 80/190 mm/°", () => {
    const s = loeseBereich(bsp("bereich", "uk7-a7b"));
    expect(zahl(wert(s, "A (Gradmaß)"))).toBeCloseTo(80 / 190, 4);
    expect(zahl(wert(s, "B (Gradmaß)"))).toBeCloseTo(20, 4);
  });
  it("Invarianten: Koeffizienten erfüllen die Randbedingungen (Polynom, Abstieg mit Startwert)", () => {
    const s = loeseBereich({ abtrieb: "stoessel", richtung: "ab", fkt: "p345", hub: 30, y0: 10, pB: 80, phi0: 0, lam: 0.5, antrieb: "omega", omega: 1 });
    const c = ["A", "B", "C", "D", "E", "F"].map((n) => zahlSci(wert(s, `${n} (Gradmaß)`)));
    const y = (p: number) => c.reduce((acc, k, i) => acc + k * p ** (5 - i), 0);
    expect(y(0)).toBeCloseTo(40, 6);
    expect(Math.abs(y(80) - 10)).toBeLessThan(0.05);
    expect(Math.abs(y(40) - 25)).toBeLessThan(0.05);
  });
  it("ÜK 7, A 7 b, Bereiche I und III: Polynom erfüllt die Randbedingungen der Musterlösung", () => {
    // ML_Übungsklausur_7 S. 19
    for (const [id, L, ya, va, ye, ve] of [["uk7-a7b-I", 30, 0, 0, 20, 80 / 190], ["uk7-a7b-III", 30, 100, 80 / 190, 120, 0]] as const) {
      const s = loeseBereich(bsp("bereich", id));
      expect(s.error).toBeUndefined();
      const c = ["A", "B", "C", "D", "E", "F"].map((n) => zahlSci(wert(s, `${n} (Gradmaß)`)));
      const y = (p: number) => c.reduce((acc, k, i) => acc + k * p ** (5 - i), 0);
      const y1 = (p: number) => c.slice(0, 5).reduce((acc, k, i) => acc + (5 - i) * k * p ** (4 - i), 0);
      const y2 = (p: number) => c.slice(0, 4).reduce((acc, k, i) => acc + (5 - i) * (4 - i) * k * p ** (3 - i), 0);
      expect(y(0)).toBeCloseTo(ya, 3);
      expect(y1(0)).toBeCloseTo(va, 3);
      expect(y2(0)).toBeCloseTo(0, 3);
      expect(Math.abs(y(L) - ye)).toBeLessThan(0.02);
      expect(Math.abs(y1(L) - ve)).toBeLessThan(0.002);
      expect(Math.abs(y2(L))).toBeLessThan(1e-3);
    }
  });
  it("Alle Beispiele lösbar", () => {
    for (const b of kapitel.typen.find((t) => t.id === "bereich")!.beispiele) expect(loeseBereich(b.werte).error).toBeUndefined();
  });
});

describe("Flocke mit Werten aus den Übungsklausuren", () => {
  it("ÜK 3, A 6 c: A0B0 = 122 mm, rG = 88 mm, ψG = 39°, F-Kurvengetriebe", () => {
    // ML_Übungsklausur_3 S. 25; Punkte aus der Zeichnung ausgemessen (±1 mm)
    const s = loeseHebel(bsp("flocke-hebel", "uk3-a6c"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(zahl(wert(s, "A0B0")) - 122)).toBeLessThan(1.5);
    expect(Math.abs(zahl(wert(s, "rG")) - 88)).toBeLessThan(1.5);
    expect(Math.abs(zahl(wert(s, "ψG")) - 39)).toBeLessThan(1.5);
    expect(wert(s, "A0 im zulässigen Bereich")).toBe("ja");
    // Vektorlängen 66,67 mm / 109,5 mm
    expect(wert(s, "Vektorlänge ṽBW / ṽBW̄")).toBe("66,7 mm / 109,5 mm");
    // μ ≥ 45° in beiden Wendepunkten
    const [m1, m2] = wert(s, "μW / μW̄").split("/").map(zahl);
    expect(m1).toBeGreaterThanOrEqual(45);
    expect(m2).toBeGreaterThanOrEqual(45);
  });
  it("ÜK 5, A 6 f: Vektoren 50 mm, Spitze des P-Bereichs 86,6 mm rechts von W", () => {
    // ML_Übungsklausur_5 S. 24 (gemessen ≈ 87 mm); 50 mm · tan 60° = 86,6 mm
    const w = bsp("flocke-stoessel", "uk5-a6f");
    const s = loeseStoessel(w);
    expect(wert(s, "Vektorlänge ṽzAn / ṽzAb")).toBe("50,0 mm / 50,0 mm");
    const A0 = s.results.find((r) => r.label.letter === "A")!.p;
    const W = s.results.find((r) => r.label.letter === "W")!.p;
    expect(dist(A0, W)).toBeCloseTo(50 * Math.tan(Math.PI / 3), 1);
    expect(A0.x).toBeGreaterThan(W.x);
  });
  it("ÜK 2, A 6 d (pendelnd): ṽW = 56 mm, Spitze des F-Bereichs bei (87,0 | 103,4) wie gemessen", () => {
    // ML_Übungsklausur_2 S. 18: Spitze des F-Bereichs 15,5 mm links der Stößelachse, 15,9 mm unter A
    const s = loeseStoessel(bsp("flocke-stoessel", "uk2-a6d"));
    expect(wert(s, "Vektorlänge ṽzAn / ṽzAb")).toBe("56,0 mm / 56,0 mm");
    const bereich = s.steps.filter((st) => st.title.startsWith("Zulässiger Bereich"))[0];
    const poly = bereich.shapes.find((x) => x.t === "poly")!;
    const ecken = poly.t === "poly" ? poly.pts : [];
    const nah = ecken.reduce((b, p) => (dist(p, { x: 87, y: 103.4 }) < dist(b, { x: 87, y: 103.4 }) ? p : b));
    expect(dist(nah, { x: 87, y: 103.4 })).toBeLessThan(1.5);
  });
  it("ÜK 1, A 6 d (pendelnd, e = 5 mm): Bereichsspitze wie Musterlösung; sG kleiner als 38 mm (dokumentierte Abweichung)", () => {
    // ML_Übungsklausur_1 S. 11: Spitze des F-Bereichs gemessen bei (105,3 | 134,1); A0 mit sG = rG = 38 mm
    const s = loeseStoessel(bsp("flocke-stoessel", "uk1-a6d"));
    const bereich = s.steps.filter((st) => st.title.startsWith("Zulässiger Bereich"))[0];
    const poly = bereich.shapes.find((x) => x.t === "poly")!;
    const ecken = poly.t === "poly" ? poly.pts : [];
    const nah = ecken.reduce((b, p) => (dist(p, { x: 105.3, y: 134.1 }) < dist(b, { x: 105.3, y: 134.1 }) ? p : b));
    expect(dist(nah, { x: 105.3, y: 134.1 })).toBeLessThan(2);
    const sG = zahl(wert(s, "sG"));
    expect(sG).toBeGreaterThan(30);
    expect(sG).toBeLessThan(38);
    // A0 der Musterlösung (e = 5 mm links, sG = 38 mm unter A*) liegt ebenfalls im zulässigen Bereich
    const BA = bsp("flocke-stoessel", "uk1-a6d").BA as { x: number; y: number };
    expect(imBereich(ecken, { x: BA.x - 5, y: BA.y - 38 })).toBe(true);
  });
  it("ÜK 4, A 5 d: mit dem Mv der Musterlösung (1 mmz : 0,1 mm/s ≙ ω = 0,04 s⁻¹) rG = 193 mm; mit richtigem Mv ≈ 6 mm", () => {
    // ML_Übungsklausur_4 S. 16
    const w = bsp("flocke-stoessel", "uk4-a5d");
    const ml = loeseStoessel({ ...w, antrieb: "omega", omega: 0.04 });
    expect(wert(ml, "Vektorlänge ṽzAn / ṽzAb")).toBe("45,0 mm / 45,0 mm");
    expect(Math.abs(zahl(wert(ml, "rG")) - 193)).toBeLessThan(3);
    const richtig = loeseStoessel(w);
    expect(zahl(wert(richtig, "rG"))).toBeCloseTo((4.5 / (2 * Math.PI * 0.2)) * Math.tan(Math.PI / 3), 0);
  });
  it("Invariante pendelnd: A0 erfüllt μ ≥ μmin auch in den Rastlagen", () => {
    const w = bsp("flocke-stoessel", "uk1-a6d");
    const s = loeseStoessel(w);
    const A0 = s.results.find((r) => r.label.letter === "A")!.p;
    const BA = w.BA as { x: number; y: number }, BB = w.BB as { x: number; y: number };
    for (const B of [BA, BB]) {
      // Winkel zwischen Stößelachse (senkrecht) und B → A0 muss ≤ 90° − μmin = 30° sein
      const a = (Math.atan2(Math.abs(A0.x - B.x), Math.abs(A0.y - B.y)) * 180) / Math.PI;
      expect(a).toBeLessThanOrEqual(30 + 1e-6);
    }
  });
});
