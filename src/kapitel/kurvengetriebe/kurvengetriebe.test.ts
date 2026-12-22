import { describe, it, expect } from "vitest";
import { kapitel } from "./index";
import { FUNKTIONEN, kennwerte, mitWendepunkt, type FunktionId } from "./funktionen";
import { bewegung, tabelle } from "./bewegung";
import { loeseUebertragung } from "./uebertragung";
import { loeseHebel, loeseStoessel, keil, bereich, mueBei, imBereich } from "./flocke";
import { loeseKurvenscheibe } from "./kurvenscheibe";
import { dist, angleOf } from "../../geometry/vec";
import type { Werte } from "../types";

const zahlAus = (s: string) => parseFloat(s.replace(/[^\d,.\-−]/g, " ").trim().split(/\s+/)[0].replace("−", "-").replace(",", "."));
const wert = (sol: { werte?: { name: string; wert: string }[] }, name: string) => {
  const w = sol.werte?.find((x) => x.name === name);
  if (!w) throw new Error("Wert fehlt: " + name);
  return w.wert;
};
const bsp = (typ: string, id: string): Werte => kapitel.typen.find((t) => t.id === typ)!.beispiele.find((b) => b.id === id)!.werte;

describe("Normierte Übergangsfunktionen (Hilfsblatt, U11 Folie 18)", () => {
  it("Randwerte f(0) = 0, f(1) = 1, f'(0) = f'(1) = 0", () => {
    for (const u of Object.values(FUNKTIONEN)) {
      expect(u.f(0)).toBeCloseTo(0, 9);
      expect(u.f(1)).toBeCloseTo(1, 9);
      expect(u.f(0.5)).toBeCloseTo(0.5, 9);
      expect(Math.abs(u.f1(0))).toBeLessThan(1e-9);
      expect(Math.abs(u.f1(1))).toBeLessThan(1e-9);
    }
  });
  it("Ableitungen passen zu f (numerisch)", () => {
    const h = 1e-5;
    for (const u of Object.values(FUNKTIONEN)) {
      for (const z of [0.07, 0.2, 0.31, 0.45, 0.6, 0.77, 0.93]) {
        expect((u.f(z + h) - u.f(z - h)) / (2 * h)).toBeCloseTo(u.f1(z), 4);
        expect((u.f1(z + h) - u.f1(z - h)) / (2 * h)).toBeCloseTo(u.f2(z), 3);
        if (u.id !== "parabel") expect((u.f2(z + h) - u.f2(z - h)) / (2 * h)).toBeCloseTo(u.f3(z), 2);
      }
    }
  });
  it("Kennwerte wie auf dem Hilfsblatt", () => {
    for (const id of Object.keys(FUNKTIONEN) as FunktionId[]) {
      const u = FUNKTIONEN[id];
      const k = kennwerte(u);
      expect(Math.abs(k.cv - u.hilfsblatt.cv)).toBeLessThan(0.006);
      expect(Math.abs(k.ca - u.hilfsblatt.ca)).toBeLessThan(0.006);
      if (Number.isFinite(u.hilfsblatt.cr)) expect(Math.abs(k.cr - u.hilfsblatt.cr) / u.hilfsblatt.cr).toBeLessThan(0.002);
      else expect(k.cr).toBe(Infinity);
    }
  });
  it("CM,dyn der geneigten Sinuslinie = 8,16 (V9 Folie 46)", () => {
    expect(kennwerte(FUNKTIONEN.gsinus).cmdyn).toBeCloseTo(8.16, 2);
  });
  it("Wendepunktverschiebung: f(λ) = λ, stetig in f und f'", () => {
    const u = mitWendepunkt(FUNKTIONEN.p345, 0.35);
    expect(u.f(0.35)).toBeCloseTo(0.35, 9);
    expect(u.f(1)).toBeCloseTo(1, 9);
    expect(u.f(0.35 - 1e-7)).toBeCloseTo(u.f(0.35 + 1e-7), 5);
    expect(u.f1(0.35 - 1e-7)).toBeCloseTo(u.f1(0.35 + 1e-7), 4);
  });
});

describe("A 7.1 (U11 Folie 23, 30–32)", () => {
  const sol = loeseUebertragung(bsp("uebertragung", "a71"));
  it("löst ohne Fehler", () => expect(sol.error).toBeUndefined());
  it("Koeffizienten A, B, C", () => {
    const r = sol.steps.flatMap((s) => s.rechnung ?? []).join("\n");
    expect(r).toContain("1,4468·10⁻⁸ 1/°⁴");
    expect(r).toContain("-4,3403·10⁻⁶ 1/°³");
    expect(r).toContain("3,4722·10⁻⁴ 1/°²");
  });
  it("Kennwerte Cv = 1,875, Ca = 5,77, Cr = 60", () => {
    const [cv] = wert(sol, "Cv Anstieg / Abstieg").split(" / ").map(zahlAus);
    const [ca] = wert(sol, "Ca Anstieg / Abstieg").split(" / ").map(zahlAus);
    const [cr] = wert(sol, "Cr Anstieg / Abstieg").split(" / ").map(zahlAus);
    expect(cv).toBeCloseTo(1.875, 3);
    expect(Math.abs(ca - 5.77)).toBeLessThan(0.01);
    expect(cr).toBeCloseTo(60, 2);
  });
  it("Maximalwerte (Übung rechnet mit Ca = 5,77 → Toleranz 0,2 %)", () => {
    const chk = (name: string, soll: number) => expect(Math.abs(zahlAus(wert(sol, name)) - soll) / soll).toBeLessThan(0.002);
    chk("max ψ̇ Anstieg", 9.82);
    chk("max ψ̇ Abstieg", 19.635);
    chk("max ψ̈ Anstieg", 151.06);
    chk("max ψ̈ Abstieg", 604.24);
    chk("max Ruck Anstieg", 7853.98);
    chk("max Ruck Abstieg", 62831.85);
  });
  it("Symmetrie erkannt", () => {
    const st = sol.steps.find((s) => s.chip === "Symmetrie")!;
    expect(st.text.join(" ")).toContain("Erfüllt");
  });
});

describe("A 7.10 a – Wertetabelle (U12 Folie 30)", () => {
  const b = bewegung(40, 90, 120, 60, 90, "p345", "p23");
  it("Hubanstieg", () => {
    const t = tabelle(b, 0.2, false);
    const soll: [number, number, number, number][] = [[0, 0, 0, 0], [0.2, 0.058, 18, 2.32], [0.4, 0.317, 36, 12.68], [0.5, 0.5, 45, 20], [0.6, 0.683, 54, 27.32], [0.8, 0.942, 72, 37.68], [1, 1, 90, 40]];
    expect(t.length).toBe(7);
    soll.forEach(([z, fz, phi, s], i) => {
      expect(t[i].z).toBeCloseTo(z, 9);
      expect(Math.abs(t[i].fz - fz)).toBeLessThan(0.0006);
      expect(t[i].phi).toBeCloseTo(phi, 6);
      // Übung rundet f auf 3 Stellen und multipliziert dann (0,317·40 = 12,68 statt 12,70) → 0,02 mm Toleranz
      expect(Math.abs(t[i].y - s)).toBeLessThan(0.021);
    });
  });
  it("Hubabstieg mit 1 − f (2-3-Polynom)", () => {
    const t = tabelle(b, 0.2, true);
    const soll: [number, number, number][] = [[1, 210, 40], [0.896, 222, 35.84], [0.648, 234, 25.92], [0.5, 240, 20], [0.352, 246, 14.08], [0.104, 258, 4.16], [0, 270, 0]];
    soll.forEach(([fz, phi, s], i) => {
      expect(t[i].fz).toBeCloseTo(fz, 3);
      expect(t[i].phi).toBeCloseTo(phi, 6);
      expect(t[i].y).toBeCloseTo(s, 2);
    });
  });
  it("Beispiel A 7.10 a löst", () => expect(loeseUebertragung(bsp("uebertragung", "a710a")).error).toBeUndefined());
});

describe("A 7.4 – Vergleich geneigte Sinuslinie / 3-4-5", () => {
  const sol = loeseUebertragung(bsp("uebertragung", "a74"));
  it("Koeffizienten der geneigten Sinuslinie (U11 Folie 37)", () => {
    const r = sol.steps.flatMap((s) => s.rechnung ?? []).join("\n");
    expect(r).toContain("A = sH/φP1 = 40 mm/90°");
    expect(r).toContain("D = 2π/φP1 = 360°/90° = 4,000");
  });
  it("3-4-5 hat das kleinere Cv = CM,stat", () => {
    const st = sol.steps.find((s) => s.chip === "Vergleich")!;
    expect(st.text[0]).toContain("3-4-5");
  });
});

describe("A 7.6 – Flocke Rollenhebel (U12 Folie 19, 21, 23)", () => {
  const w = bsp("flocke-hebel", "a76");
  const sol = loeseHebel(w);
  it("löst ohne Fehler", () => expect(sol.error).toBeUndefined());
  it("Cv = 1,875 und Vektorlänge 37,5 mm", () => {
    expect(zahlAus(wert(sol, "Cv Anstieg / Abstieg"))).toBeCloseTo(1.875, 3);
    expect(wert(sol, "Vektorlänge ṽBW / ṽBW̄")).toBe("37,5 mm / 37,5 mm");
  });
  it("ψG ≈ 35° (Musterlösung abgelesen)", () => {
    const pg = zahlAus(wert(sol, "ψG"));
    expect(Math.abs(pg - 35)).toBeLessThan(1);
  });
  it("A0 liegt 110 mm von B0, im Bereich unterhalb von W (F-Kurvengetriebe), μ ≥ 60°", () => {
    const A0 = sol.results.find((r) => r.label.letter === "A")!.p;
    const B0 = w.B0 as { x: number; y: number };
    expect(dist(A0, B0)).toBeCloseTo(110, 6);
    expect(A0.y).toBeLessThan(179 - 60);
    const mu = wert(sol, "μW / μW̄").split(" / ").map(zahlAus);
    expect(Math.min(...mu)).toBeGreaterThanOrEqual(60 - 0.05);
    expect(Math.abs(Math.min(...mu) - 60)).toBeLessThan(0.1); // A0 liegt auf dem Rand
  });
  it("Spitze des Bereichs 37,5·tan 60° = 64,95 mm unter W", () => {
    const st = sol.steps.find((s) => s.title.startsWith("Zulässiger Bereich"))!;
    expect(st.text.join(" ")).toContain("65,0 mm");
  });
  it("Cv gegeben statt v: gleiche Geschwindigkeit 75 mm/s", () => {
    const s2 = loeseHebel({ ...w, vgabe: "cv", cvAn: 1.875, cvAb: 1.875 });
    expect(s2.steps[0].rechnung![0]).toContain("= 75,0 mm/s");
  });
});

describe("A 7.8 – Flocke Stößel (U12 Folie 28)", () => {
  const w = bsp("flocke-stoessel", "a78");
  const sol = loeseStoessel(w);
  it("löst ohne Fehler", () => expect(sol.error).toBeUndefined());
  it("Mv = 0,48 und Vektorlängen 38,2 / 19,1 mm", () => {
    expect(sol.steps[0].rechnung!.join(" ")).toContain("0,48 mmz/(mm/s)");
    expect(wert(sol, "Vektorlänge ṽzAn / ṽzAb")).toBe("38,2 mm / 19,1 mm");
  });
  it("rmax ≈ 58 mm, A0 zentrisch unter BA", () => {
    expect(Math.abs(zahlAus(wert(sol, "rmax")) - 58)).toBeLessThan(0.6);
    const A0 = sol.results.find((r) => r.label.letter === "A")!.p;
    expect(A0.x).toBeCloseTo(144.4, 6);
    expect(A0.y).toBeLessThan(93.6);
  });
  it("P-Kurvengetriebe: A0 oberhalb von BB, gleiches rmax", () => {
    const s2 = loeseStoessel({ ...w, typ: "P" });
    const A0 = s2.results.find((r) => r.label.letter === "A")!.p;
    expect(A0.y).toBeGreaterThan(133.6);
    expect(Math.abs(zahlAus(wert(s2, "rmax")) - 58)).toBeLessThan(0.6);
  });
});

describe("Flocke: Invarianten", () => {
  it("Jeder Punkt im Bereich hat μ ≥ μmin an beiden Spitzen", () => {
    const W = { x: 0, y: 0 };
    const keile = [
      keil({ W, vdir: { x: 0, y: 1 }, lz: 38, achse: { x: 0, y: -1 } }, 1, 45),
      keil({ W, vdir: { x: 0, y: -1 }, lz: 19, achse: { x: 0, y: -1 } }, 1, 45),
    ];
    const poly = bereich(keile, W);
    expect(poly.length).toBeGreaterThanOrEqual(3);
    for (let x = -100; x <= 100; x += 7) for (let y = -150; y <= 0; y += 7) {
      const p = { x, y };
      if (imBereich(poly, p)) for (const k of keile) expect(mueBei(k, p)).toBeGreaterThanOrEqual(45 - 1e-6);
    }
    // gedrehter Vektor zeigt bei ω gegen den Uhrzeigersinn nach links (wie VzAn auf Folie 28)
    expect(keile[0].T.x).toBeCloseTo(-38, 9);
    expect(keile[1].T.x).toBeCloseTo(19, 9);
  });
});

describe("A 7.10 b – Rollenmittelpunktsbahn und Arbeitskurve (U12 Folie 32–35)", () => {
  const w = bsp("kurvenscheibe", "a710");
  const sol = loeseKurvenscheibe(w);
  const A0 = w.A0 as { x: number; y: number };
  it("löst ohne Fehler, höchstens 24 Schritte", () => {
    expect(sol.error).toBeUndefined();
    expect(sol.steps.length).toBeLessThanOrEqual(24);
  });
  it("sG = 61,25 mm, Radius obere Rast ≈ 101,4 mm", () => {
    expect(wert(sol, "sG")).toBe("61,25 mm");
    expect(Math.abs(zahlAus(wert(sol, "rmax (obere Rast)")) - 101.4)).toBeLessThan(0.05);
  });
  it("B⁰ links der Senkrechten durch A0, B^45 rechts oben (Umkehrung im Uhrzeigersinn)", () => {
    const B0 = sol.results.find((r) => r.label.letter === "B" && r.label.sup === "0")!.p;
    expect(B0.x).toBeCloseTo(A0.x - 5.5, 6);
    const B45 = sol.results.find((r) => r.label.sup === "45")!.p;
    expect(B45.x).toBeGreaterThan(A0.x);
    expect(B45.y).toBeGreaterThan(A0.y);
    expect(dist(A0, B45)).toBeCloseTo(Math.hypot(5.5, Math.sqrt(61.5 ** 2 - 5.5 ** 2) + 20), 6);
  });
  it("Jeder Punkt hat den Abstand √(e² + (sG + s)²) von A0", () => {
    const b = bewegung(40, 90, 120, 60, 90, "p345", "p23");
    for (const r of [...tabelle(b, 0.2, false), ...tabelle(b, 0.2, true)]) {
      const p = sol.results.find((q) => q.label.sup === r.phi.toFixed(0));
      if (!p) continue;
      expect(dist(A0, p.p)).toBeCloseTo(Math.hypot(5.5, Math.sqrt(61.5 ** 2 - 5.5 ** 2) + r.y), 6);
    }
  });
  it("Arbeitskurve liegt überall rR = 20 mm innerhalb von kB", () => {
    const kB = (sol.steps.find((s) => s.title.startsWith("Rollenmittelpunktsbahn"))!.shapes[0] as { pts: { x: number; y: number }[] }).pts;
    const ak = (sol.steps[sol.steps.length - 1].shapes[0] as { pts: { x: number; y: number }[] }).pts;
    ak.forEach((p, i) => {
      expect(dist(p, kB[i])).toBeCloseTo(20, 6);
      expect(dist(A0, p)).toBeLessThan(dist(A0, kB[i]));
    });
    // Mindestabstand Arbeitskurve – kB ≈ rR (keine Spitze)
    for (let i = 0; i < kB.length; i += 37) {
      const m = Math.min(...ak.map((q) => dist(q, kB[i])));
      expect(m).toBeGreaterThan(19.5);
    }
    expect(angleOf(A0, kB[0])).toBeGreaterThan(90);
  });
});

describe("Alle Beispiele", () => {
  for (const t of kapitel.typen) for (const b of t.beispiele) {
    it(`${t.id}/${b.id} löst ohne Fehler`, () => {
      const s = t.loese(b.werte);
      expect(s.error).toBeUndefined();
      expect(s.steps.length).toBeGreaterThan(2);
      for (const st of s.steps) {
        expect(st.title.length).toBeGreaterThan(0);
        expect(st.rezept).toBeUndefined();
      }
    });
  }
  it("Fehleingaben liefern error statt Ausnahme", () => {
    expect(loeseUebertragung({ hub: 0 }).error).toBeDefined();
    expect(loeseHebel({}).error).toBeDefined();
    expect(loeseStoessel({ BA: { x: 0, y: 0 }, BB: { x: 0, y: 0 } }).error).toBeDefined();
    expect(loeseKurvenscheibe({ A0: { x: 0, y: 0 }, rG: 5, e: 6 }).error).toBeDefined();
  });
});
