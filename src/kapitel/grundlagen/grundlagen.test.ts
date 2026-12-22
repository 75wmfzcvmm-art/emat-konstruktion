import { describe, it, expect } from "vitest";
import { kapitel } from "./index";
import { freiheitsgrad, loeseFreiheitsgrad } from "./freiheitsgrad";
import { grashof, loeseGrashof, stellung } from "./grashof";
import { schubEinordnung, loeseSchub } from "./schub";
import { startWerte, fehlend } from "../types";
import { dist } from "../../geometry/vec";

const fg = (n: number, g1: number, o: Partial<Parameters<typeof freiheitsgrad>[0]> = {}) =>
  freiheitsgrad({ raeumlich: false, n, g1, gd: 0, g2: 0, g3: 0, p: 0, s: 0, fid: 0, ...o });

describe("Freiheitsgrad (Golden)", () => {
  // U01 Folie 39: Viergelenk
  it("Viergelenk F = 1", () => expect(fg(4, 4).F).toBe(1));
  // U01 Folie 40: Rolle, 3 Dreh + 1 Roll-Gleit, f_id = 1
  it("Rolle mit f_id: F = 1, ohne f_id fälschlich 2", () => {
    expect(fg(4, 3, { g2: 1, fid: 1 }).F).toBe(1);
    expect(fg(4, 3, { g2: 1 }).F).toBe(2);
    expect(fg(4, 3, { g2: 1 }).sumF).toBe(5);
  });
  // U01 Folie 45: A 1.3a n=6, g=7
  it("A 1.3a F = 1", () => expect(fg(6, 7).F).toBe(1));
  // U01 Folie 46: A 1.3b n=6, g=8, p=2 (B und B0 doppelt)
  it("A 1.3b F = 1, g = 8", () => {
    const r = fg(6, 4, { gd: 2, p: 2 });
    expect(r.g).toBe(8); expect(r.sumF).toBe(8); expect(r.F).toBe(1);
  });
  // U01 Folie 49 / 52: A 1.3d, A 1.3g
  it("A 1.3d und g F = 1", () => { expect(fg(10, 13).F).toBe(1); expect(fg(12, 16).F).toBe(1); });
  // V02 Folie 7 und 12
  it("V02: 5-gliedrig F = 2, 8-gliedrig F = 1", () => { expect(fg(5, 5).F).toBe(2); expect(fg(8, 10).F).toBe(1); });
  // Klausurhinweise Folie 7: Strandbeest n = 14, g = 19, F = 1
  it("Strandbeest n = 14, g = 19, F = 1", () => {
    const r = fg(14, 7, { gd: 6 });
    expect(r.g).toBe(19); expect(r.F).toBe(1);
  });
  // V01 Folie 43/44: Delta F = 3, Hexapod F = 6
  it("räumlich: Delta 3, Hexapod 6", () => {
    expect(fg(11, 3, { raeumlich: true, g3: 12, fid: 6 }).F).toBe(3);
    expect(fg(14, 0, { raeumlich: true, g2: 18 }).F).toBe(6);
  });
  it("Lösung zeigt Rechnung und Ergebnis", () => {
    const s = loeseFreiheitsgrad({ bauform: "eben", n: 14, g1: 7, gd: 6, g2: 0, p: 0, s: 0, fid: 0 });
    expect(s.error).toBeUndefined();
    expect(s.werte?.find((x) => x.name === "F")?.wert).toBe("1");
    expect(s.steps.at(-1)!.rechnung!.at(-1)).toBe("F = 39 − 57 + 19 = 1");
  });
  it("Unsinn → error", () => {
    expect(loeseFreiheitsgrad({ n: 4.5, g1: 4 }).error).toBeTruthy();
    expect(loeseFreiheitsgrad({ n: 1, g1: 0 }).error).toBeTruthy();
  });
});

describe("Grashof Viergelenk (Golden, U2 A 2.1)", () => {
  // U2 Folie 11
  it("12/38/30/25 Kurbelschwinge umlauffähig", () => {
    const g = grashof([12, 38, 30, 25]); expect(g.lauf).toBe("umlauffähig"); expect(g.bezeichnung).toBe("Kurbelschwinge");
  });
  // U2 Folie 14
  it("15/20/25/10 Doppelkurbel durchschlagfähig", () => {
    const g = grashof([15, 20, 25, 10]); expect(g.lauf).toBe("durchschlagfähig"); expect(g.bezeichnung).toMatch(/^Doppelkurbel/);
  });
  // U2 Folie 12
  it("21/25/25/31 Doppelinnenschwinge", () => {
    const g = grashof([21, 25, 25, 31]); expect(g.lauf).toBe("totalschwingfähig"); expect(g.bezeichnung).toBe("Doppelinnenschwinge");
  });
  // U2 Folie 15
  it("19/30/15/21 Doppelaußenschwinge", () => {
    const g = grashof([19, 30, 15, 21]); expect(g.lauf).toBe("totalschwingfähig"); expect(g.bezeichnung).toBe("Doppelaußenschwinge");
  });
  it("kürzeste Koppel → Doppelschwinge", () => expect(grashof([30, 10, 30, 25]).bezeichnung).toMatch(/^Doppelschwinge/));
  // V02 Folie 20: Parallelkurbel 1. und 2. Art
  it("Parallelkurbel bei l1 = l3, l2 = l4", () => {
    for (const l of [[10, 30, 10, 30], [30, 10, 30, 10], [10, 10, 10, 10]] as [number, number, number, number][]) {
      const g = grashof(l); expect(g.lauf).toBe("durchschlagfähig"); expect(g.bezeichnung).toMatch(/^Parallel/);
    }
  });
  it("Gleichstand ohne Parallelität: Gestell bevorzugt", () => { const g = grashof([10, 20, 20, 10]); expect(g.bezeichnung).toMatch(/^Doppelkurbel/); expect(g.erklaerung.join(" ")).toMatch(/nicht eindeutig/); });
  it("Gleitkomma-Gleichheit wird erkannt", () => expect(grashof([0.1 + 0.2, 0.5, 0.6, 0.2]).lauf).toBe("durchschlagfähig"));

  it("Skizze: B hat die richtigen Abstände (alle Beispiele)", () => {
    for (const b of kapitel.typen.find((t) => t.id === "grashof")!.beispiele) {
      const l = [b.werte.l1, b.werte.l2, b.werte.l3, b.werte.l4] as [number, number, number, number];
      const st = stellung(l, 2, 60)!;
      expect(st).toBeTruthy();
      expect(dist(st.A0, st.A)).toBeCloseTo(2 * l[0], 6);
      expect(dist(st.A, st.B)).toBeCloseTo(2 * l[1], 6);
      expect(dist(st.B0, st.B)).toBeCloseTo(2 * l[2], 6);
    }
  });
  it("totalschwingfähig: φ wird verschoben, falls nötig", () => {
    // Doppelaußenschwinge: A0A kann nicht in Richtung B0 zeigen
    const st = stellung([19, 30, 15, 21], 1, 0)!;
    expect(Math.abs(st.phi)).toBeGreaterThan(40);
  });
  it("unmögliche Längen → error", () => expect(loeseGrashof({ l1: 10, l2: 10, l3: 10, l4: 40 }).error).toBeTruthy());
});

describe("Schubgelenk (Golden, U2 A 2.1)", () => {
  // U2 Folie 11: 12 + 5 < 20
  it("Schubkurbel", () => { const r = schubEinordnung("schubkurbel", 12, 20, 5); expect(r.lauf).toBe("umlauffähig"); expect(r.bezeichnung).toBe("Schubkurbel"); });
  // U2 Folie 14: 12 + 2 < 20
  it("Kurbelschleife", () => { const r = schubEinordnung("schleife", 20, 12, 2); expect(r.lauf).toBe("umlauffähig"); expect(r.bezeichnung).toBe("Kurbelschleife"); });
  // U2 Folie 12: 20 + 10 > 25
  it("Schwingschleife", () => { const r = schubEinordnung("schleife", 20, 25, 10); expect(r.lauf).toBe("totalschwingfähig"); expect(r.bezeichnung).toBe("Schwingschleife"); });
  it("Gleichheit = durchschlagfähig", () => expect(schubEinordnung("schubkurbel", 15, 20, 5).lauf).toBe("durchschlagfähig"));
  it("Schubkurbel-Skizze: B auf Schubachse und |AB| = l2", () => {
    const s = loeseSchub({ bauform: "schubkurbel", l1: 12, l2: 20, e: 5, phi: 60 });
    expect(s.error).toBeUndefined();
    const B = s.results[0].p;
    const lAB = s.lengths.find((x) => x.name.startsWith("AB"))!.mm;
    const lA = s.lengths.find((x) => x.name.startsWith("A₀A"))!.mm;
    const f = lA / 12;
    expect(B.y).toBeCloseTo(-5 * f, 6);
    expect(lAB).toBeCloseTo(20 * f, 6);
  });
  it("Schleifen-Skizze: Tangente steht senkrecht auf B₀T, |B₀T| = e", () => {
    const s = loeseSchub({ bauform: "schleife", l1: 20, l4: 25, e: 10, phi: 60 });
    expect(s.error).toBeUndefined();
    const f = s.lengths[0].mm / 20;
    const T = s.results[0].p;
    const B0 = { x: 25 * f, y: 0 };
    expect(dist(T, B0)).toBeCloseTo(10 * f, 6);
  });
  it("2 Schubgelenke", () => {
    expect(loeseSchub({ bauform: "zweischub", eps: 50 }).werte![0].wert).toBe("umlauffähig");
    expect(loeseSchub({ bauform: "zweischub", eps: 0 }).werte![0].wert).not.toBe("umlauffähig");
  });
});

describe("Kapitel-Schnittstelle", () => {
  it("alle Beispiele lösbar, Felder vollständig", () => {
    expect(kapitel.id).toBe("grundlagen");
    for (const t of kapitel.typen) {
      expect(t.beispiele.length).toBeGreaterThan(0);
      for (const b of t.beispiele) {
        const w = { ...startWerte(t), ...b.werte };
        expect(fehlend(t, w)).toEqual([]);
        const s = t.loese(w);
        expect(s.error, `${t.id}/${b.id}`).toBeUndefined();
        expect(s.steps.length).toBeGreaterThan(0);
        for (const st of s.steps) for (const sh of st.shapes) if (sh.t === "point") expect(Number.isFinite(sh.p.x + sh.p.y)).toBe(true);
      }
    }
  });
});

// ---------------- Lagenanalyse (Hilfsblatt 3) ----------------
import { zweischlagDDD, zweischlagDSD, loeseLagenanalyse, lagenanalyseTyp } from "./lagenanalyse";
import { ergaenzen, loeseErgaenzen } from "./ergaenzen";

const bspW = (id: string) => lagenanalyseTyp.beispiele.find((b) => b.id === id)!.werte;
const wert = (s: ReturnType<typeof loeseLagenanalyse>, name: string) => {
  const x = s.werte!.find((w) => w.name === name);
  if (!x) throw new Error(`Wert ${name} fehlt: ${s.werte!.map((w) => w.name).join(", ")}`);
  return parseFloat(x.wert.replace(",", "."));
};
const allText = (s: ReturnType<typeof loeseLagenanalyse>) => s.steps.flatMap((st) => [st.title, ...st.text, ...(st.rechnung ?? [])]).join("\n");

describe("Lagenanalyse DDD (Golden)", () => {
  // ML Übungsklausur 1, S. 5: C_β = −66,6; t = −9,38 / −0,9; β = 192,2° / 276,03°
  it("ÜK 1, 3 a: φ_A* = 276,03°", () => {
    const r = zweischlagDDD({ x: -67.5, y: 0 }, { x: -15, y: 72.5 }, 72, 26.5, "beta")!;
    expect(r.C).toBeCloseTo(-66.6, 1);
    expect(r.loesungen[0].t!).toBeCloseTo(-9.38, 1);
    expect(r.loesungen[1].t!).toBeCloseTo(-0.9, 1);
    expect(r.loesungen[0].winkel).toBeCloseTo(192.2, 1);
    expect(r.loesungen[1].winkel).toBeCloseTo(276.03, 1);
    const s = loeseLagenanalyse(bspW("uk1-3a"));
    expect(s.error).toBeUndefined();
    expect(wert(s, "β (gewählt)")).toBeCloseTo(276.03, 1);
    expect(allText(s)).toMatch(/-167,8\d° → 192,1\d°/);
    // Kosinussatz-Weg: 270° − 35,9° + 41,9° = 276°
    expect(allText(s)).toMatch(/δ₂ = arccos.*= 41,9\d°/);
  });
  // ML Übungsklausur 2, S. 7: C_β = −48,2, t = 2,25 / −0,94, β = 132,1° (gerundetes C), G = (−760 | 767,4)
  it("ÜK 2, 3 a Teil 1: δ₂ = 132,1°, G", () => {
    const s = loeseLagenanalyse(bspW("uk2-3a"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(wert(s, "β (gewählt)") - 132.1)).toBeLessThan(0.2);
    expect(Math.abs(wert(s, "x_G") - -760)).toBeLessThan(2);
    expect(Math.abs(wert(s, "y_G") - 767.4)).toBeLessThan(2);
    // mit dem gerundeten C der Musterlösung genau 132,1°
    const r = zweischlagDDD({ x: -301, y: 53 }, { x: -166, y: 110 }, 535, 565, "beta")!;
    expect(r.C).toBeCloseTo(-48.2, 1);
    expect(r.loesungen[0].t!).toBeCloseTo(2.25, 2);
    expect(r.loesungen[1].t!).toBeCloseTo(-0.94, 2);
    expect(r.loesungen[0].winkel).toBeCloseTo(132.1, 1);
    expect(r.loesungen[1].winkel).toBeCloseTo(273.5, 0);
  });
  // ML Übungsklausur 5, S. 10/11: A = (45,7 | 46,35), B = (51,61 | 37,08), K = (85,4 | 122,64)
  it("ÜK 5, 3 a: Koppelpunkt K", () => {
    const s = loeseLagenanalyse(bspW("uk5-3a"));
    expect(s.error).toBeUndefined();
    expect(wert(s, "x_B")).toBeCloseTo(51.61, 1);
    expect(wert(s, "y_B")).toBeCloseTo(37.08, 1);
    expect(wert(s, "x_K")).toBeCloseTo(85.4, 1);
    expect(wert(s, "y_K")).toBeCloseTo(122.64, 1);
  });
  // ML Übungsklausur 7, S. 4: β₁ + β₂ = 109,603° + 36,569°, C = (−42,597 | 105,936)
  it("ÜK 7, 2 a: Gelenkpunkt C", () => {
    const s = loeseLagenanalyse(bspW("uk7-2a"));
    expect(s.error).toBeUndefined();
    expect(wert(s, "α")).toBeCloseTo(109.603 + 36.569, 1);
    expect(wert(s, "x_C")).toBeCloseTo(-42.597, 1);
    expect(wert(s, "y_C")).toBeCloseTo(105.936, 1);
  });
  // ML Übungsklausur 8, S. 5: C_α = 56,25 / 46,25; t = 0,7038 / 0,4324 und 1,1646 / 0,3224; φ₁₀ = 70,28° / 98,70°
  it("ÜK 8, 2 a: φ₁₀ in beiden Totlagen, C", () => {
    const r1 = zweischlagDDD({ x: 0, y: 0 }, { x: 30, y: 49 }, 18, 40, "alpha")!;
    expect(r1.C).toBeCloseTo(56.25, 1);
    expect(r1.loesungen[0].t!).toBeCloseTo(0.7038, 3);
    expect(r1.loesungen[1].t!).toBeCloseTo(0.4324, 3);
    const s1 = loeseLagenanalyse(bspW("uk8-2a-t1"));
    expect(wert(s1, "α (gewählt)")).toBeCloseTo(70.28, 1);
    expect(wert(s1, "α (andere Lösung)")).toBeCloseTo(46.77, 1);
    expect(wert(s1, "x_C")).toBeCloseTo(-0.13, 1);
    expect(wert(s1, "y_C")).toBeCloseTo(27.0, 1);
    const r2 = zweischlagDDD({ x: 0, y: 0 }, { x: 21, y: 50 }, 18, 40, "alpha")!;
    expect(r2.C).toBeCloseTo(46.25, 1);
    expect(r2.loesungen[0].t!).toBeCloseTo(1.1646, 3);
    expect(r2.loesungen[1].t!).toBeCloseTo(0.3224, 3);
    const s2 = loeseLagenanalyse(bspW("uk8-2a-t2"));
    expect(wert(s2, "α (gewählt)")).toBeCloseTo(98.70, 1);
    expect(wert(s2, "x_C")).toBeCloseTo(-12.96, 1);
    expect(wert(s2, "y_C")).toBeCloseTo(23.68, 1);
    // n₁, n₂ (Totlagensynthese der ML): |CD₀| = 48,35 (ML schreibt 48,45) und 35,24
    const n = (x: number, y: number) => Math.hypot(x + 45, y - 9);
    expect(n(wert(s1, "x_C"), wert(s1, "y_C"))).toBeCloseTo(48.35, 1);
    expect(n(wert(s2, "x_C"), wert(s2, "y_C"))).toBeCloseTo(35.24, 1);
  });
  // U2 Folie 34–38: C_α = −100,36, t = 1,0021 / −3,8824, δ = 90,14°, B = (172,30 | 469,99) bzw. (172,48 | 470,03), K = (73,2 | 273,2)
  it("A 2.2 a: B und K", () => {
    const s = loeseLagenanalyse(bspW("a22a"));
    expect(s.error).toBeUndefined();
    expect(wert(s, "C_α")).toBeCloseTo(-100.36, 1);
    expect(wert(s, "α (gewählt)")).toBeCloseTo(90.14, 1);
    expect(wert(s, "α (andere Lösung)")).toBeCloseTo(360 - 151.11, 1);
    expect(Math.abs(wert(s, "x_B") - 172.4)).toBeLessThan(0.15);
    expect(wert(s, "y_B")).toBeCloseTo(470.0, 0);
    expect(wert(s, "β")).toBeCloseTo(109.94, 1); // Kosinussatz-Weg ψ
    expect(Math.abs(wert(s, "x_K") - 73.2)).toBeLessThan(0.5);
    expect(Math.abs(wert(s, "y_K") - 273.2)).toBeLessThan(0.5);
  });
  it("Kreise schneiden sich wirklich: |P1P2| = a, |P3P2| = l in beiden Lösungen", () => {
    const P1 = { x: 3, y: -7 }, P3 = { x: 40, y: 22 };
    for (const g of ["alpha", "beta"] as const) {
      const r = zweischlagDDD(P1, P3, 30, 25, g)!;
      for (const L of r.loesungen) {
        expect(dist(P1, L.P2)).toBeCloseTo(30, 6);
        expect(dist(P3, L.P2)).toBeCloseTo(25, 6);
      }
      expect(r.loesungen[0].seite * r.loesungen[1].seite).toBe(-1);
    }
  });
  it("links/rechts tauscht die Lösung", () => {
    const w = { ...bspW("uk1-3a") };
    const re = wert(loeseLagenanalyse(w), "β (gewählt)");
    const li = wert(loeseLagenanalyse({ ...w, lage: "links" }), "β (gewählt)");
    expect(re).toBeCloseTo(276.03, 1);
    expect(li).toBeCloseTo(192.18, 1);
  });
  it("Nenner A + C = 0 → 180° ohne Infinity", () => {
    // P1 = (0,0), P3 = (−20, 0), a = l = 10: einzige Lösung α = 180° (gestreckt)
    const s = loeseLagenanalyse({ ansatz: "ddd", namen: "P1|P2|P3|Q0", p1art: "punkt", x1: 0, y1: 0, x3: -20, y3: 0, a: 10, l: 10, gesucht: "alpha", lage: "links", kp: "nein" });
    expect(s.error).toBeUndefined();
    expect(allText(s)).not.toMatch(/Infinity|NaN/);
    expect(wert(s, "α (gewählt)")).toBeCloseTo(180, 3);
  });
  it("nicht montierbar → error", () => {
    expect(loeseLagenanalyse({ ...bspW("uk1-3a"), a: 10 }).error).toBeTruthy();
  });
});

describe("Lagenanalyse DSD (Golden)", () => {
  // U2 Folie 29–31: A = 366,8, B = −100, a = −160, t = 1,1841 / −2,1513, δ = 99,64°, s = 344,88, B = (513,32 | 157,76), K = (74,4 | 273,90)
  it("A 2.2 b: Kurbelschleife", () => {
    const r = zweischlagDSD({ x: 173.205, y: 100 }, { x: 540, y: 0 }, -160)!;
    expect(r.loesungen[0].t!).toBeCloseTo(1.1841, 3);
    expect(r.loesungen[1].t!).toBeCloseTo(-2.1513, 3);
    expect(r.loesungen[0].b).toBeCloseTo(344.88, 1);
    expect(r.loesungen[1].b).toBeCloseTo(-344.88, 1);
    const s = loeseLagenanalyse(bspW("a22b"));
    expect(s.error).toBeUndefined();
    expect(wert(s, "α (gewählt)")).toBeCloseTo(99.64, 1);
    expect(wert(s, "s = b")).toBeCloseTo(344.88, 1);
    expect(wert(s, "x_B")).toBeCloseTo(513.32, 0);
    expect(wert(s, "y_B")).toBeCloseTo(157.76, 0);
    expect(wert(s, "x_K")).toBeCloseTo(74.4, 0);
    expect(wert(s, "y_K")).toBeCloseTo(273.9, 0);
  });
  // ML Übungsklausur 2, S. 8: t = 0,57 / −2,17, δ₃ = 59,4° (gerundet) bzw. 229,5°; ϑ = 30,6° / Kosinussatz 30,4°
  it("ÜK 2, 3 a Teil 2: δ₃ und ϑ", () => {
    const s = loeseLagenanalyse(bspW("uk2-3a-dsd"));
    expect(s.error).toBeUndefined();
    const d3 = wert(s, "α (gewählt)");
    expect(Math.abs(d3 - 59.4)).toBeLessThan(0.3);
    expect(Math.abs(90 - d3 - 30.4)).toBeLessThan(0.1);
    expect(Math.abs(wert(s, "α (andere Lösung)") - 229.5)).toBeLessThan(0.3);
    const r = zweischlagDSD({ x: -760, y: 767.4 }, { x: 170, y: 105 }, -100)!;
    expect(r.loesungen[0].t!).toBeCloseTo(0.57, 2);
    expect(r.loesungen[1].t!).toBeCloseTo(-2.17, 1);
  });
  it("Fußpunkt: P3J ⊥ Schubgerade, |P3J| = |a|", () => {
    const P1 = { x: 0, y: 0 }, P3 = { x: 50, y: 20 };
    const r = zweischlagDSD(P1, P3, 12)!;
    for (const L of r.loesungen) {
      expect(dist(P3, L.J)).toBeCloseTo(12, 6);
      const u = { x: L.J.x - P1.x, y: L.J.y - P1.y }, q = { x: P3.x - L.J.x, y: P3.y - L.J.y };
      expect(u.x * q.x + u.y * q.y).toBeCloseTo(0, 6);
      expect(Math.abs(L.b)).toBeCloseTo(dist(P1, L.J), 6);
    }
  });
});

describe("Laufgrad rückwärts (Golden, ÜK 4 A 1 a)", () => {
  // ML Übungsklausur 4, S. 3: n = 8, g = 10
  it("F = 1, g = n + 2 → n = 8, g = 10", () => {
    expect(ergaenzen(1, 2)).toEqual({ n: 8, g: 10 });
    expect(fg(8, 10).F).toBe(1);
    const s = loeseErgaenzen({ F: 1, k: 2, nv: 5, gv: 6 });
    expect(s.werte!.find((x) => x.name === "fehlende Glieder")!.wert).toBe("3");
  });
});

describe("Laufgrad Übungsklausuren (Golden)", () => {
  // ML ÜK 1 S. 3, ÜK 2 S. 2, ÜK 3 S. 2, ÜK 5 S. 2, ÜK 7 S. 3, ÜK 8 S. 3
  it("F wie in den Musterlösungen", () => {
    const t = kapitel.typen.find((x) => x.id === "freiheitsgrad")!;
    const soll: Record<string, string> = { "uk1-1d": "1", "uk2-1d": "1", "uk3-1d": "1", "uk5-1": "1", "uk7-1d": "4", "uk8-1": "1" };
    for (const [id, F] of Object.entries(soll)) {
      const s = t.loese(t.beispiele.find((b) => b.id === id)!.werte);
      expect(s.werte!.find((x) => x.name === "F")!.wert, id).toBe(F);
    }
    expect(fg(9, 12, { g2: 1, p: 3, fid: 1 }).g).toBe(13);
  });
  // ML ÜK 7 S. 2: 22 + 18 = 40 ≤ 44 → umlauffähig
  it("ÜK 7, 1 b: umlauffähig", () => expect(schubEinordnung("schleife", 22, 44, 18).lauf).toBe("umlauffähig"));
});
