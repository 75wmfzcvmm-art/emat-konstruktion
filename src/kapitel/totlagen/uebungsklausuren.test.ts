/**
 * Golden-Tests gegen die Musterlösungen der 8 Übungsklausuren (Dezember-Download,
 * Lernmaterial/Übungsklausuren/ML_Übungsklausur_N_EMAT.pdf). Punkte vom Lösungsblatt abgemessen,
 * Toleranzen ≈ Zeichengenauigkeit (0,5–1,5 mm auf dem Blatt, umgerechnet über den Maßstab).
 */
import { describe, expect, test } from "vitest";
import { kapitel } from "./index";
import { dist, v } from "../../geometry/vec";
import { klassisch, klassischLoesen, phiHausZeit } from "./geo";
import { formelnRechnen } from "./formeln";
import type { Solution } from "../types";

const typ = (id: string) => kapitel.typen.find((t) => t.id === id)!;
const lös = (t: string, b: string): Solution => {
  const bsp = typ(t).beispiele.find((x) => x.id === b);
  if (!bsp) throw new Error("Beispiel fehlt: " + b);
  return typ(t).loese(bsp.werte);
};
const wert = (s: Solution, name: string) => {
  const e = s.werte!.find((x) => x.name === name);
  if (!e) throw new Error("fehlt: " + name);
  return parseFloat(e.wert.replace("−", "-").replace(",", "."));
};
const nahe = (ist: number, soll: number, tol: number) => expect(Math.abs(ist - soll)).toBeLessThanOrEqual(tol);

describe("Übungsklausuren – Totlagen", () => {
  // ML_ÜK1 S. 4 (A 2a/b): φH = 160°, l1 = 26,5 mm, l2 = 72 mm; ÜK1 A 3: A0 = (−15|72,5); μmin = 39,6° (mit l1 = 26,5, l4 = 74)
  test("ÜK 1, A 2", () => {
    const s = lös("klassisch", "uk1-2");
    expect(s.error).toBeUndefined();
    expect(wert(s, "φ_H")).toBeCloseTo(160, 2);
    nahe(wert(s, "l₁"), 26.5, 0.7);
    nahe(wert(s, "l₂"), 72, 0.7);
    nahe(wert(s, "l₄"), 74, 0.5);
    nahe(wert(s, "μ_min"), 39.6, 1);
    const A0 = s.results[0].p;
    nahe(A0.x, -15, 0.5);
    expect(A0.y).toBeCloseTo(72.5, 6);
  });

  // ML_ÜK2 S. 4/5 (A 2a/b): φH ≈ 192°, xA0 = −780, yA0 = −90, l2 = 858 mm (M 1:6), μmin = 37,5°.
  // A0 liegt dort, wo sich l1 entlang k_A0 kaum ändert → 1 mm Ablesefehler an l1 verschiebt A0 um mehrere mm:
  // App −795/−108 mm, l2 = 875 mm (≈ 3 mm auf dem Blatt). Toleranz daher 3,5 mm Papier = 21 mm.
  test("ÜK 2, A 2", () => {
    const s = lös("klassisch", "uk2-2");
    expect(wert(s, "φ_H")).toBeCloseTo(192, 0);
    nahe(wert(s, "l₂"), 858, 21);
    const A0 = s.results[0].p;
    nahe(A0.x * 6, -780, 21);
    nahe(A0.y * 6, -90, 21);
    nahe(wert(s, "l₄"), 804, 6);
    nahe(wert(s, "μ_min"), 37.5, 1);
  });

  // ML_ÜK3 S. 11/12 (A 3 b/c, M 3:1): ψH = 41°, φH = 150°, l5 = 9 mm, l4 = 43 mm, E0A0 = 27 mm
  test("ÜK 3, A 3", () => {
    const s = lös("klassisch", "uk3-3c");
    expect(wert(s, "φ_H")).toBeCloseTo(150, 2);
    nahe(wert(s, "l₁"), 9, 0.5);
    nahe(wert(s, "l₂"), 43, 1);
    nahe(wert(s, "l₄"), 27, 0.5);
    // A0 (= E0) liegt auf der Bauraum-Oberkante
    expect(s.results[0].p.y).toBeCloseTo(148, 6);
  });

  // ML_ÜK4 S. 13 (A 4a/b): φH = 195°, ψH = 40° (abgelesen). Die Zeichnung der ML ergibt nachgemessen ψH ≈ 37,4°;
  // die App liefert 37,2° → Toleranz 3,5°. B0 der ML-Zeichnung ≈ 69,0 mm rechts von A0 auf gleicher Höhe.
  test("ÜK 4, A 4", () => {
    const s = lös("abtrieb", "uk4-4");
    expect(s.error).toBeUndefined();
    nahe(wert(s, "φ_H"), 195, 0.2);
    nahe(wert(s, "ψ_H"), 40, 3.5);
    nahe(wert(s, "e"), 11, 0.05);
    const B0 = s.results.find((r) => r.label.letter === "A" && r.label.sub === "0")!.p;
    nahe(B0.x, 69, 1.5);
    nahe(B0.y, 0, 1.5);
  });

  // ML_ÜK5 S. 14 (A 4b): φH = 180°, ψH = 66°, e = 0
  test("ÜK 5, A 4 b", () => {
    const s = lös("abtrieb", "uk5-4b");
    expect(wert(s, "φ_H")).toBeCloseTo(180, 3);
    nahe(wert(s, "ψ_H"), 66, 1);
    expect(wert(s, "e")).toBeCloseTo(0, 3);
    expect(wert(s, "l₁")).toBeCloseTo(wert(s, "s_H") / 2, 0);
  });

  // ML_ÜK5 S. 15/16 (A 4c/d): l1 + l2 = 126, l2 − l1 = 69 → l1 = 28,5 mm, l2 = 97,5 mm, φH = 218°, tR/tH = 1,54
  test("ÜK 5, A 4 c/d", () => {
    const s = lös("abtrieb", "uk5-4c");
    nahe(wert(s, "l₁"), 28.5, 1);
    nahe(wert(s, "l₂"), 97.5, 1.5);
    nahe(wert(s, "φ_H"), 218, 2);
    nahe(wert(s, "t(a→i) / t(i→a)"), 1.54, 0.05);
  });

  // ML_ÜK6 S. 7/8 (A 3a): sH = 41,04 mm, φH = 220°, A = 0,14, βa = 21°, l1 = 16,5 mm, l2 = 39,35 mm
  test("ÜK 6, A 3 a", () => {
    const s = lös("formeln", "uk6-3a");
    expect(wert(s, "s_H")).toBeCloseTo(41.04, 2);
    expect(wert(s, "φ_H")).toBeCloseTo(220, 2);
    expect(wert(s, "A")).toBeCloseTo(0.14, 2);
    nahe(wert(s, "β_a"), 21, 0.05);
    nahe(wert(s, "l₁"), 16.5, 0.05);
    nahe(wert(s, "l₂"), 39.35, 0.02);
  });

  // ML_ÜK7 S. 7 (A 3c, M 1:10): keine Zahlen; Zeichnung: D0 ≈ (−76,4|10,6), Da ≈ (−55,7|8,3) mm auf dem Blatt
  test("ÜK 7, A 3 c", () => {
    const s = lös("klassisch", "uk7-3c");
    const A0 = s.results[0].p, Aa = s.results[1].p;
    expect(dist(A0, v(-76.38, 10.58))).toBeLessThan(1);
    expect(dist(Aa, v(-55.74, 8.29))).toBeLessThan(1);
    expect(wert(s, "e")).toBeCloseTo(300, 3);
  });

  // ML_ÜK7 S. 9 (A 4b/c): φH = 172,010°, max μmin = 36° bei φa = 30° (Diagramm)
  test("ÜK 7, A 4 b/c", () => {
    expect(phiHausZeit(0.915, true)).toBeCloseTo(172.01, 2);
    const s = lös("alt", "uk7-4c");
    nahe(wert(s, "μ_min"), 36, 1);
    nahe(wert(s, "φ_a"), 30, 2);
  });

  // ML_ÜK7 S. 10 (A 4d/f, M 1:10): l_A0A = 170, l_B0B = 320, l_AB = 430, l_A0B0 = 533 mm; skaliert ×1,375 → 233,75 / 591,25 / 732,88.
  // Die ML-Zeichnung selbst ergibt nachgemessen 166 / 313 / 434 / 530 mm; App: 171 / 303 / 434 / 530 mm.
  // l_B0B weicht damit um 17 mm (1,7 mm auf dem Blatt) von der ML ab, der Skalierfaktor wird 1,45 statt 1,375.
  test("ÜK 7, A 4 d/f", () => {
    const s = lös("alt", "uk7-4d");
    nahe(wert(s, "l₁"), 170, 6);
    nahe(wert(s, "l₂"), 430, 8);
    nahe(wert(s, "l₃"), 320, 18);
    nahe(wert(s, "l₄"), 533, 5);
    const f = lös("alt", "uk7-4f");
    // skaliert: Verhältnisse stimmen, absolute Werte über l3 verschoben
    expect(wert(f, "skaliert l₁") / wert(f, "skaliert l₂")).toBeCloseTo(233.75 / 591.25, 1);
    nahe(wert(f, "skaliert l₁"), 233.75, 18);
  });

  // ML_ÜK8 S. 4/5 (A 2a): φ10 = 70,27°; 98,69°, n1;2 = 48,45; 35,24 mm, Längen 41,79 und 6,55 mm (ML: Bezeichnungen vertauscht)
  test("ÜK 8, A 2 a", () => {
    const s = lös("rechnerisch", "uk8-2a");
    nahe(wert(s, "n₁"), 48.45, 0.11);
    nahe(wert(s, "n₂"), 35.24, 0.01);
    nahe(wert(s, "l_DC (Koppel)"), 41.79, 0.01);
    nahe(wert(s, "l_D0D (Kurbel)"), 6.55, 0.01);
    // ML: 70,27°; 98,69° – App rundet 70,275° auf 70,28°
    expect(s.steps[0].rechnung!.join(" ")).toMatch(/70,2[78]°; 98,(69|70)°/);
  });
});

describe("Invarianten der neuen Aufgabentypen", () => {
  // Formeln I–IV müssen dasselbe Getriebe liefern wie die klassische Konstruktion mit e
  test("Formeln I–IV = klassische Konstruktion", () => {
    for (const [sH, e, phiH] of [[41.04, 20, 220], [50, 10, 160], [80, 30, 200], [60, 5, 150], [41.04, 20, 140]] as const) {
      const R = formelnRechnen(sH, e, phiH)!;
      const K = klassisch(v(0, 0), v(sH, 0), phiH);
      const g = klassischLoesen(K, { art: "e", wert: e });
      expect(g.some((x) => Math.abs(x.l1 - R.l1) < 1e-3 && Math.abs(x.l2 - R.l2) < 1e-3)).toBe(true);
      expect((R.l1 + R.l2) * Math.sin((R.betaA * Math.PI) / 180)).toBeCloseTo(e, 6);
    }
  });
  test("Abtrieb: B liegt auf beiden Kreisen", () => {
    const s = lös("abtrieb", "uk5-4c");
    const [Ba, Bi] = [s.results[0].p, s.results[1].p];
    expect(dist(Ba, v(0, 0))).toBeCloseTo(76, 6);
    expect(dist(Bi, v(0, 0))).toBeCloseTo(76, 6);
    expect(dist(Ba, v(-21.5, 137.9))).toBeCloseTo(104, 6);
    expect(dist(Bi, v(-37.4, 60.2))).toBeCloseTo(104, 6);
  });
  test("Abtrieb: unlösbare Eingabe liefert error", () => {
    const s = typ("abtrieb").loese({ B0: v(0, 0), l3: 10, art: "punkte", Ca: v(500, 0), Ci: v(600, 0), rho: 5, seite: "links", uebertrag: "nein", weiter: "nur" });
    expect(s.error).toBeTruthy();
  });
});
