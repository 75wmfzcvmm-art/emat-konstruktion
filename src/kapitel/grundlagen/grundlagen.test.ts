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
    for (const b of kapitel.typen[1].beispiele) {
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
