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

describe("Gegenprobe Klausur F16 Aufgabe 3", () => {
  it("die aus 3a/3b konstruierten Schwingenwinkel passen zu den Ersatzwerten ψ12 = 6°, ψ13 = −27°", async () => {
    const { angleOf, wrap180 } = await import("../geometry/vec");
    const [, , , b] = beispiele();
    const G = loese(b).results.map((r) => r.p);
    const H0 = b.punkte["zb.0"]!;
    const psi12 = wrap180(angleOf(H0, G[1]) - angleOf(H0, G[0]));
    const psi13 = wrap180(angleOf(H0, G[2]) - angleOf(H0, G[0]));
    // Ergebnis 8,7° / −23,8°. Die Ersatzwerte der Klausur sind gerundet, und die Kurbel ist nur 17 mm lang,
    // kleine Ablesefehler wirken sich stark aus. Die anderen Deutungen (Drehsinn positiv, anderer Ast)
    // liegen 30° und mehr daneben.
    expect(Math.abs(psi12 - 6)).toBeLessThan(4);
    expect(Math.abs(psi13 + 27)).toBeLessThan(4);
  });
});
