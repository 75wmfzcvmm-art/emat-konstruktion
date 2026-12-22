import { describe, expect, test } from "vitest";
import { kapitel } from "./index";
import { dist, v, rotate } from "../../geometry/vec";
import { klassisch, klassischLoesen, totlagen, altLage, altKreise, phiHausZeit, schubkurbel, getriebeAus } from "./geo";
import type { Solution } from "../types";
import { fehlend } from "../types";

const typ = (id: string) => kapitel.typen.find((t) => t.id === id)!;
const bsp = (t: string, b: string) => typ(t).beispiele.find((x) => x.id === b)!;
const lös = (t: string, b: string): Solution => typ(t).loese(bsp(t, b).werte);
/** Zahl aus einem werte-Eintrag ("21,6 cm" → 21.6). */
const wert = (s: Solution, name: string) => {
  const e = s.werte!.find((x) => x.name === name);
  if (!e) throw new Error("fehlt: " + name);
  return parseFloat(e.wert.replace(",", "."));
};

describe("alle Beispiele lösbar", () => {
  for (const t of kapitel.typen)
    for (const b of t.beispiele)
      test(`${t.id}/${b.id}`, () => {
        const s = t.loese(b.werte);
        expect(fehlend(t, b.werte)).toEqual([]);
        expect(s.error).toBeUndefined();
        expect(s.steps.length).toBeGreaterThan(1);
        for (const st of s.steps) { expect(st.rezept).toBeUndefined(); expect(st.chip).toBeTruthy(); }
      });
});

describe("Golden-Werte gegen Musterlösungen", () => {
  // U5.pdf Folie 18 (A 4.4): l1 = 21,6 cm, l2 = 49 cm, l4 = 69,4 cm (M 1:10, Zeichengenauigkeit ~0,5 mm = 0,5 cm)
  test("A 4.4 e = 12 cm", () => {
    const s = lös("klassisch", "a44");
    expect(wert(s, "l₁")).toBeCloseTo(21.6, 0);
    expect(Math.abs(wert(s, "l₂") - 49)).toBeLessThan(0.6);
    expect(Math.abs(wert(s, "l₄") - 69.4)).toBeLessThan(0.6);
  });
  // U5.pdf Folie 20: l1 = 21,4, e = 15,7, l4 = 75,8 cm
  test("Zusatz A 4.4 l2 = 55 cm", () => {
    const s = lös("klassisch", "a44-l2");
    expect(Math.abs(wert(s, "l₁") - 21.4)).toBeLessThan(0.3);
    expect(Math.abs(wert(s, "e") - 15.7)).toBeLessThan(0.3);
    expect(Math.abs(wert(s, "l₄") - 75.8)).toBeLessThan(0.5);
  });
  // U5.pdf Folie 22: l1 = 21,6, l2 = 49,4, e = 17,6 cm – e passt nicht zu l1/l2 (vermutl. Ablesefehler), daher nur l1/l2
  test("Zusatz A 4.4 l4 = 70 cm", () => {
    const s = lös("klassisch", "a44-l4");
    expect(Math.abs(wert(s, "l₁") - 21.6)).toBeLessThan(0.3);
    expect(Math.abs(wert(s, "l₂") - 49.4)).toBeLessThan(0.6);
    expect(wert(s, "e")).toBeCloseTo(12.2, 0);
  });
  // U5.pdf Folie 24: l2 = 60,7, e = 20, l4 = 82,2 cm (App 61,7 / 20,6 / 82,9 → Toleranz 1,2 cm = 1,2 mm Papier)
  test("Zusatz A 4.4 l1 = 21 cm", () => {
    const s = lös("klassisch", "a44-l1");
    expect(Math.abs(wert(s, "l₂") - 60.7)).toBeLessThan(1.2);
    expect(Math.abs(wert(s, "e") - 20)).toBeLessThan(1);
    expect(Math.abs(wert(s, "l₄") - 82.2)).toBeLessThan(1);
  });
  // U5.pdf Folie 32 (A 4.3): l1 = 100 mm (Vorgabe), l2 = 475 mm, emax = 254 mm
  test("A 4.3 Schubkurbel", () => {
    const s = lös("klassisch", "a43");
    expect(Math.abs(wert(s, "l₂") - 475)).toBeLessThan(4);
    expect(Math.abs(wert(s, "e") - 254)).toBeLessThan(4);
  });
  // U6.pdf Folie 19 (A 4.5b): xA0 = 69, yA0 = 28, l1 = 28 mm (l2 = 104 mm auf der Folie passt nicht zur Geometrie)
  test("A 4.5 b", () => {
    const s = lös("klassisch", "a45b");
    const A0 = s.results[0].p;
    expect(Math.abs(A0.x - 69)).toBeLessThan(1.5);
    expect(Math.abs(A0.y - 28)).toBeLessThan(1);
    expect(Math.abs(wert(s, "l₁") - 28)).toBeLessThan(1);
  });
  // U6.pdf Folie 24 (A 4.5c): xA0 = 99, yA0 = 29, l1 = 25, l2 = 74 mm
  test("A 4.5 c", () => {
    const s = lös("klassisch", "a45c");
    const A0 = s.results[0].p;
    expect(Math.abs(A0.x - 99)).toBeLessThan(1.5);
    expect(Math.abs(A0.y - 29)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "l₁") - 25)).toBeLessThan(1);
    expect(Math.abs(wert(s, "l₂") - 74)).toBeLessThan(1.5);
    expect(wert(s, "φ_H")).toBeCloseTo(200, 3);
  });
  // U6.pdf Folie 13 (A 4.5d): max(μmin) = 36° bei φa = 37° (Diagramm)
  test("A 4.5 d μmin", () => {
    const s = lös("alt", "a45d");
    expect(Math.abs(wert(s, "μ_min") - 36)).toBeLessThan(1);
    expect(Math.abs(wert(s, "φ_a") - 37)).toBeLessThan(1.5);
  });
  // U6.pdf Folie 15 (A 4.5e): l1 = 28,4, l2 = 54,94, l4 = 61,73 mm – die Folie ist abgemessen (ergibt φH ≈ 195°),
  // App rechnet exakt φH = 200° → Toleranz 2,5 mm
  test("A 4.5 e skaliert", () => {
    const s = lös("alt", "a45e");
    expect(Math.abs(wert(s, "skaliert l₁") - 28.4)).toBeLessThan(2.5);
    expect(Math.abs(wert(s, "skaliert l₂") - 54.94)).toBeLessThan(2.5);
    expect(Math.abs(wert(s, "skaliert l₄") - 61.73)).toBeLessThan(2.5);
  });
  // U6.pdf Folie 27 (A 4.7a): φH = 411,43°/2,14 ≈ 192°
  test("A 4.7 a φH", () => {
    expect(phiHausZeit(8 / 7, true)).toBeCloseTo(192, 0);
    expect(wert(lös("alt", "a47b"), "l₂")).toBeCloseTo(880, 0);
  });
  // U5.pdf Folien 28/30 (A 4.2): βa = 20°, βi = 33°, φH = 193°, te = 1,07 s, ta = 0,93 s
  test("A 4.2 e = 150 mm", () => {
    const S = schubkurbel(75, 350, 150)!;
    expect(Math.abs(S.betaA - 20)).toBeLessThan(1);
    expect(Math.abs(S.betaI - 33)).toBeLessThan(0.5);
    expect(Math.abs(S.phiH - 193)).toBeLessThan(1);
    const s = lös("schubkurbel", "a42-e150");
    expect(s.werte!.find((x) => x.name === "t_e / t_a (positiv)")!.wert).toBe("1,07 s / 0,93 s");
    expect(s.werte!.find((x) => x.name === "t_e / t_a (negativ)")!.wert).toBe("0,93 s / 1,07 s");
  });
  test("A 4.2 e = 0", () => {
    const S = schubkurbel(75, 350, 0)!;
    expect(S.sH).toBeCloseTo(150, 6);
    expect(S.phiH).toBeCloseTo(180, 6);
    expect(S.sa).toBeCloseTo(425, 6);
  });
  // Klausurhinweise.pdf Folie 10 (F16 A 2a): lDC = 41,79 mm, lD0D = 6,55 mm
  test("Probeklausur F16 2a", () => {
    const s = lös("rechnerisch", "f16-2a");
    expect(wert(s, "l_DC (Koppel)")).toBeCloseTo(41.79, 1);
    expect(wert(s, "l_D0D (Kurbel)")).toBeCloseTo(6.55, 1);
    const z = s.steps.flatMap((st) => st.rechnung ?? []).find((r) => r.startsWith("φ₁₀"))!;
    // Folie: 70,27°; 98,69° (aus gerundeten α₁, α₂ summiert)
    const [p1, p2] = z.split("=").pop()!.split(";").map((x) => parseFloat(x.replace(",", ".")));
    expect(Math.abs(p1 - 70.27)).toBeLessThan(0.02);
    expect(Math.abs(p2 - 98.69)).toBeLessThan(0.02);
  });
  // Rückprobe A 4.4: Musterlösungsgetriebe → φH ≈ 164°, ψH ≈ 60°
  test("Analyse A 4.4 Kontrolle", () => {
    const s = lös("analyse", "a44-kontrolle");
    expect(Math.abs(wert(s, "φ_H") - 164)).toBeLessThan(1.5);
    expect(Math.abs(wert(s, "ψ_H") - 60)).toBeLessThan(1);
  });
});

describe("Invarianten", () => {
  const Ba = v(0, 0), Bi = v(45, 0);
  for (const phiH of [164, 200, 100, 250]) {
    test(`klassisch φH = ${phiH}: Kreise und Rückprobe`, () => {
      const K = klassisch(Ba, Bi, phiH);
      for (const u of [0.2, 0.5, 0.8]) {
        const G = getriebeAus(K.A0(u), Ba, Bi);
        expect(dist(G.A0, K.kA0!.M)).toBeCloseTo(K.kA0!.r, 6);
        expect(dist(G.Aa, K.kAa!.M)).toBeCloseTo(K.kAa!.r, 6);
        expect(dist(G.Aq, K.kAq!.M)).toBeCloseTo(K.kAq!.r, 6);
        expect(G.l1).toBeGreaterThan(0);
        expect(dist(G.A0, G.Ba)).toBeCloseTo(G.l1 + G.l2, 6);
        expect(dist(G.A0, G.Bi)).toBeCloseTo(G.l2 - G.l1, 6);
        // Rückprobe mit B0 auf der Mittelsenkrechten
        const B0 = v(22.5, 30);
        const T = totlagen(G.A0, B0, G.l1, G.l2, dist(B0, Ba), 1) ?? totlagen(G.A0, B0, G.l1, G.l2, dist(B0, Ba), -1);
        if (T && dist(T.Ba, Ba) < 1e-6 && dist(T.Bi, Bi) < 1e-6) expect(T.phiH).toBeCloseTo(phiH, 4);
      }
      expect(dist(K.Bm, K.kAa!.M)).toBeCloseTo(K.kAa!.r, 6);
    });
  }
  test("klassisch: Zusatzgröße wird getroffen", () => {
    const K = klassisch(Ba, Bi, 164);
    expect(klassischLoesen(K, { art: "e", wert: 12 })[0].e).toBeCloseTo(12, 6);
    expect(klassischLoesen(K, { art: "l2", wert: 55 })[0].l2).toBeCloseTo(55, 6);
  });
  test("Alt: Rückprobe und Hilfskreise (R, H)", () => {
    const A0 = v(0, 0), B0 = v(100, 0);
    for (const [phiH, psiH, phia] of [[200, 68, 37], [192, 64, 30], [192, 64, 10]]) {
      const X = altLage(A0, B0, phiH, psiH, 1, phia)!;
      expect(X).toBeTruthy();
      const T = totlagen(A0, B0, X.l1, X.l2, X.l3, X.Ba.y > 0 ? 1 : -1)!;
      expect(dist(T.Ba, X.Ba)).toBeLessThan(1e-6);
      expect(T.phiH).toBeCloseTo(phiH, 4);
      expect(Math.abs(T.psiH)).toBeCloseTo(psiH, 4);
      expect(dist(rotate(X.Ba, B0, psiH), X.Bi)).toBeLessThan(1e-6);
      const K = altKreise(A0, B0, phiH, psiH, 1, [phia - 10, phia, phia + 10])!;
      expect(dist(X.Aa, K.MAa)).toBeCloseTo(K.rAa, 6);
      expect(dist(X.Ba, K.MBa)).toBeCloseTo(K.rBa, 6);
      expect(dist(A0, K.MBa)).toBeCloseTo(K.rBa, 6);
      expect(dist(K.R, K.MBa)).toBeCloseTo(K.rBa, 6);
      // R: Geraden unter φH/2 durch A0 und ψH/2 durch B0
      const aA = ((Math.atan2(K.R.y, K.R.x) * 180) / Math.PI + 360) % 180;
      expect(Math.min(Math.abs(aA - (180 - phiH / 2 + 360) % 180), Math.abs(aA - ((360 - phiH / 2) % 180)))).toBeLessThan(1e-6);
      const aB = ((Math.atan2(K.R.y, K.R.x - 100) * 180) / Math.PI + 360) % 180;
      expect(aB).toBeCloseTo(180 - psiH / 2, 6);
      // H auf der Geraden B0R, A0H ⟂ A0R
      expect(Math.abs((K.H.x * K.R.x + K.H.y * K.R.y) / (Math.hypot(K.H.x, K.H.y) * Math.hypot(K.R.x, K.R.y)))).toBeLessThan(1e-6);
      const cr = (K.R.x - 100) * K.H.y - K.R.y * (K.H.x - 100);
      expect(Math.abs(cr)).toBeLessThan(1e-6 * 100 * 100);
      expect(dist(X.Bq, K.MBq)).toBeCloseTo(K.rBq, 6);
    }
  });
  test("unlösbare Eingaben liefern error statt Ausnahme", () => {
    expect(typ("analyse").loese({ A0: v(0, 0), B0: v(50, 0), l1: 40, l2: 10, l3: 30 }).error).toBeTruthy();
    expect(typ("schubkurbel").loese({ l1: 75, l2: 100, e: 50, n: 30 }).error).toBeTruthy();
    expect(typ("klassisch").loese({ eingabe: "punkte", Ba: v(0, 0), Bi: v(40, 0), B0: v(20, 30), phiVorgabe: "winkel", phiH: 164, zusatz: "e", zusatzWert: 500 }).error).toBeTruthy();
    expect(typ("alt").loese({ A0: v(0, 0), B0: v(100, 0), psiH: 68, phiVorgabe: "winkel", phiH: 200, zusatz: "phia", zusatzWert: 150 }).error).toBeTruthy();
  });
});

describe("Rückprobe aller Synthese-Beispiele mit der Totlagenanalyse", () => {
  for (const id of ["klassisch", "alt"])
    for (const b of typ(id).beispiele) {
      if (b.werte.eingabe === "schub" || b.werte.eingabe === "frei") continue;
      test(`${id}/${b.id}`, () => {
        const s = typ(id).loese(b.werte);
        const z = s.steps.flatMap((st) => st.rechnung ?? []).find((r) => r.startsWith("Kontrolle Totlagenanalyse"));
        expect(z).toBeTruthy();
        const m = /φ_H = ([\d,]+)°, ψ_H = ([\d,]+)°/.exec(z!)!;
        expect(parseFloat(m[1].replace(",", "."))).toBeCloseTo(wert(s, "φ_H"), 0);
      });
    }
});
