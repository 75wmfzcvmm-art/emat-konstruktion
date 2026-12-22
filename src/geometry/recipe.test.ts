import { describe, expect, it } from "vitest";
import { solveTask, solveZweischlag, bisectorRadius, pretty } from "./recipe";
import { circleCircle, homography, rigidTransfer, circumcenter } from "./primitives";
import { v, dist, rotate, angleOf, type Vec } from "./vec";

const close = (a: Vec, b: Vec, tol = 1e-6) => {
  expect(a.x).toBeCloseTo(b.x, Math.round(-Math.log10(tol)));
  expect(a.y).toBeCloseTo(b.y, Math.round(-Math.log10(tol)));
};

/** Ein bekanntes Viergelenk A0 A B B0, Kurbel dreht, Lagen per Zweischlag ausgerechnet. */
function fourBar(phis: number[]) {
  const A0 = v(0, 0), B0 = v(80, 5);
  const a = 30, b = 70, c = 55; // A0A, AB, B0B
  return phis.map((phi) => {
    const A = rotate(v(a, 0), A0, phi);
    const [B] = circleCircle(A, b, B0, c); // linker Schnittpunkt (oben)
    return { A0, B0, A, B, a, b, c };
  });
}

describe("Grundbausteine", () => {
  it("Umkreismittelpunkt hat gleichen Abstand zu allen drei Punkten", () => {
    const m = circumcenter(v(0, 0), v(40, 10), v(15, 35))!;
    expect(dist(m, v(0, 0))).toBeCloseTo(dist(m, v(40, 10)), 9);
    expect(dist(m, v(0, 0))).toBeCloseTo(dist(m, v(15, 35)), 9);
  });
  it("Übertragung hin und zurück ergibt den Ausgangspunkt", () => {
    const p = v(1, 2), q = v(30, 8), p2 = v(-20, 40), q2 = rotate(q, p, 70);
    const q2s = { x: q2.x - p.x + p2.x, y: q2.y - p.y + p2.y };
    const x = v(12, -9);
    const y = rigidTransfer(p, q, p2, q2s, x);
    close(rigidTransfer(p2, q2s, p, q, y), x);
    expect(dist(p2, y)).toBeCloseTo(dist(p, x), 9);
  });
  it("Zirkelöffnung der Mittelsenkrechten ist größer als die halbe Strecke", () => {
    for (const d of [3, 10, 47, 120]) expect(bisectorRadius(d)).toBeGreaterThan(d / 2);
  });
  it("Homographie bildet die vier Ecken exakt ab und entzerrt dazwischen", () => {
    const src = [v(100, 80), v(900, 120), v(950, 1300), v(60, 1250)];
    const dst = [v(0, 297), v(210, 297), v(210, 0), v(0, 0)];
    const H = homography(src, dst);
    src.forEach((s, i) => close(H(s), dst[i], 1e-6));
  });
  it("Beschriftungen mit Indizes", () => {
    expect(pretty({ letter: "A", sub: "0,2", sup: "1" })).toBe("A₀‚₂¹");
  });
});

describe("Drei allgemeine Gliedlagen (A 3.1a): Gestellgelenke aus Koppellagen", () => {
  it("findet A0 und B0 des Viergelenks wieder", () => {
    const lagen = fourBar([20, 65, 110]);
    for (const key of ["A", "B"] as const) {
      const sol = solveTask({
        searched: { letter: key, idx: "0" },
        planes: ["Gestell 0", "Glied"],
        bezug: { kind: "gestell" },
        known: { name: { letter: key }, points: lagen.map((l) => l[key]), fixed: false },
        refLage: 0,
        finish: { kind: "kreis" },
      });
      expect(sol.error).toBeUndefined();
      close(sol.results[0].p, key === "A" ? lagen[0].A0 : lagen[0].B0);
      expect(pretty(sol.results[0].label)).toBe(key === "A" ? "A₀" : "B₀");
    }
  });
  it("meldet drei Punkte auf einer Geraden", () => {
    const sol = solveTask({
      searched: { letter: "A", idx: "0" }, planes: ["0", "1"], bezug: { kind: "gestell" },
      known: { name: { letter: "A" }, points: [v(0, 0), v(10, 0), v(20, 0)], fixed: false },
      refLage: 0, finish: { kind: "kreis" },
    });
    expect(sol.error).toMatch(/Geraden/);
  });
});

describe("Drei Punkte einer Übertragungsfunktion (A 3.1b): Gelenk B auf der Schwinge", () => {
  it("findet B1 aus den Kurbelpunkten und den Schwingwinkeln ψ", () => {
    const phis = [10, 50, 95];
    const lagen = fourBar(phis);
    const psi = lagen.map((l) => angleOf(l.B0, l.B));
    const sol = solveTask({
      searched: { letter: "B" },
      planes: ["Koppel 2", "Schwinge 3"],
      bezug: { kind: "dreh", center: lagen[0].B0, centerName: { letter: "B", idx: "0" }, angles: psi.map((p) => p - psi[0]) },
      known: { name: { letter: "A" }, points: lagen.map((l) => l.A), fixed: false },
      refLage: 0,
      finish: { kind: "kreis" },
      alleLagen: true,
    });
    expect(sol.error).toBeUndefined();
    close(sol.results[0].p, lagen[0].B);
    close(sol.results[1].p, lagen[1].B);
    close(sol.results[2].p, lagen[2].B);
    expect(sol.lengths[0].mm).toBeCloseTo(70, 6); // Koppel AB
    expect(sol.lengths[1].mm).toBeCloseTo(55, 6); // Schwinge B0B
  });
});

describe("Gestellgelenke gegeben, Koppelgelenk gesucht (A 3.9)", () => {
  it("findet A1 auf der Koppel aus A0 und drei Koppellagen", () => {
    const lagen = fourBar([0, 40, 85]);
    // Koppel-Merkpunkte: B und ein Punkt K fest auf der Koppel (nicht A, damit wirklich übertragen wird)
    const K = lagen.map((l) => rigidTransfer(lagen[0].A, lagen[0].B, l.A, l.B, v(40, 45)));
    const sol = solveTask({
      searched: { letter: "A" },
      planes: ["Kurbel 1", "Koppel 2"],
      bezug: { kind: "ebene", marks: lagen.map((l, j) => ({ p: l.B, q: K[j] })), pName: { letter: "B" }, qName: { letter: "K" } },
      known: { name: { letter: "A", idx: "0" }, points: lagen.map((l) => l.A0), fixed: true },
      refLage: 0,
      finish: { kind: "kreis" },
      alleLagen: true,
    });
    expect(sol.error).toBeUndefined();
    close(sol.results[0].p, lagen[0].A);
    close(sol.results[2].p, lagen[2].A);
    expect(pretty(sol.results[0].label)).toBe("A₁");
    // übertragene Punkte heißen A0,2^1 und A0,3^1
    const labels = sol.steps.flatMap((s) => s.shapes).flatMap((s) => (s.t === "point" && s.label ? [pretty(s.label)] : []));
    expect(labels).toContain("A₀‚₂¹");
    expect(labels).toContain("A₀‚₃¹");
  });
});

describe("A 3.2 Fensterscharnier (Musterlösung: B0B = 97 mm, AB = 64 mm)", () => {
  it("findet B3 auf der Geraden durch B0 unter 140°", () => {
    const B0 = v(160, 0);
    const sol = solveTask({
      searched: { letter: "B" },
      planes: ["Schieber 3", "Schwinge 1"],
      bezug: { kind: "dreh", center: B0, centerName: { letter: "B", idx: "0" }, angles: [0, 140 - 180] },
      known: { name: { letter: "A" }, points: [v(0, 0), v(75, 0)], fixed: false },
      refLage: 1,
      lagenNr: [1, 3],
      finish: { kind: "gerade", p: B0, pName: { letter: "B", idx: "0" }, angle: 140 },
    });
    expect(sol.error).toBeUndefined();
    const B3 = sol.results[0].p;
    expect(dist(B0, B3)).toBeCloseTo(96.8, 0);
    expect(Math.abs(dist(B0, B3) - 97)).toBeLessThan(1);
    expect(Math.abs(dist(v(75, 0), B3) - 64)).toBeLessThan(1.5);
    expect(pretty(sol.results[0].label)).toBe("B₃");
  });
});

describe("Klausur F16, Aufgabe 3: Kurbel A0F dreht mathematisch negativ um je 100°", () => {
  it("F liegt in allen Lagen gleich weit von A0 und von J entfernt", () => {
    const A0 = v(0, 0);
    // erfundener, aber zulässiger Fuß-Gelenkpunkt J in drei Lagen
    const J = [v(40, -60), v(10, -75), v(-25, -62)];
    const sol = solveTask({
      searched: { letter: "F" },
      planes: ["Kurbel A0F", "Glied FJ"],
      bezug: { kind: "dreh", center: A0, centerName: { letter: "A", idx: "0" }, angles: [0, -100, -200] },
      known: { name: { letter: "J" }, points: J, fixed: false },
      refLage: 0,
      finish: { kind: "kreis" },
      alleLagen: true,
    });
    expect(sol.error).toBeUndefined();
    const F = sol.results.map((r) => r.p);
    const rA = F.map((f) => dist(A0, f));
    const rJ = F.map((f, j) => dist(J[j], f));
    expect(rA[1]).toBeCloseTo(rA[0], 6);
    expect(rA[2]).toBeCloseTo(rA[0], 6);
    expect(rJ[1]).toBeCloseTo(rJ[0], 6);
    expect(rJ[2]).toBeCloseTo(rJ[0], 6);
    // F2 ist F1 um -100° gedreht
    close(F[1], rotate(F[0], A0, -100));
  });
});

describe("Zweischlag (Klausur 3b): G aus lFG = 53 mm und lH0G = 44 mm", () => {
  it("liefert in jeder Lage die richtigen Abstände und bleibt auf einem Ast", () => {
    const H0 = v(30, 10);
    const F = [v(-12, 5), v(-5, 14), v(2, 8)];
    const sol = solveZweischlag({
      searched: { letter: "G" },
      a: { name: { letter: "F" }, points: F, fixed: false, len: 53 },
      b: { name: { letter: "H", idx: "0" }, points: [H0], fixed: true, len: 44 },
      seite: 1,
    });
    expect(sol.error).toBeUndefined();
    sol.results.forEach((r, j) => {
      expect(dist(r.p, F[j])).toBeCloseTo(53, 6);
      expect(dist(r.p, H0)).toBeCloseTo(44, 6);
      expect(r.p.y).toBeGreaterThan(10); // oberer Ast wie in der Skizze
    });
  });
});

describe("Zweischlag mit Länge je Lage (ÜK 3, 2a: Hublänge C₀D)", () => {
  it("nimmt in jeder Lage die eigene Länge", () => {
    const C0 = v(0, 100);
    const K = [v(10, 0), v(-20, 20), v(-35, 50)];
    const sol = solveZweischlag({
      searched: { letter: "D" },
      a: { name: { letter: "C", idx: "0" }, points: [C0], fixed: true, len: 84, lens: [84, 68, 62] },
      b: { name: { letter: "K" }, points: K, fixed: false, len: 85 },
      seite: 1,
    });
    expect(sol.error).toBeUndefined();
    [84, 68, 62].forEach((l, j) => {
      expect(dist(sol.results[j].p, C0)).toBeCloseTo(l, 6);
      expect(dist(sol.results[j].p, K[j])).toBeCloseTo(85, 6);
    });
    expect(sol.steps[0].text[0]).toMatch(/84,0 mm \(Lage 1\), 68,0 mm \(Lage 2\), 62,0 mm \(Lage 3\)/);
  });
});
