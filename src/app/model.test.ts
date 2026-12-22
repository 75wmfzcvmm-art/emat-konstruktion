import { describe, expect, it } from "vitest";
import { beispiele, loese } from "./model";
import { dist } from "../geometry/vec";

describe("Beispiele", () => {
  it("alle Beispiele lassen sich ohne Fehler lösen", () => {
    for (const d of beispiele()) {
      const sol = loese(d);
      expect(sol.error, d.titel).toBeUndefined();
      expect(sol.steps.length).toBeGreaterThan(3);
    }
  });
  it("Klausur 3a/3b: F gleich weit von A0, G hat 53 mm zu F und 44 mm zu H0", () => {
    const [, , a, b] = beispiele();
    const F = loese(a).results.map((r) => r.p);
    const A0 = a.punkte.z!;
    expect(dist(F[1], A0)).toBeCloseTo(dist(F[0], A0), 6);
    const G = loese(b).results.map((r) => r.p);
    G.forEach((g, j) => { expect(dist(g, F[j])).toBeCloseTo(53, 6); expect(dist(g, b.punkte["zb.0"]!)).toBeCloseTo(44, 6); });
  });
});
