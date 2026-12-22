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

// ---------- Übungsklausuren 1–8 (Dezember-Download): Golden-Tests gegen die Musterlösungen ----------
import { angleOf, wrap180 } from "../geometry/vec";
import { solveTask } from "../geometry/recipe";
const bsp = (id: string) => {
  const d = beispiele().find((b) => b.id === id);
  if (!d) throw new Error(id);
  return d;
};
const len = (d: ReturnType<typeof bsp>, i: number) => loese(d).lengths[i].mm;

describe("Übungsklausuren: Lagensynthese", () => {
  it("alle neuen Beispiele haben ids bsp-uk… und Untertitel", async () => {
    const { BEISPIEL_HINWEIS } = await import("./model");
    const uk = beispiele().filter((b) => b.id.startsWith("bsp-uk"));
    expect(uk.length).toBe(9);
    uk.forEach((b) => expect(BEISPIEL_HINWEIS[b.id], b.id).toBeTruthy());
  });

  // ML_Übungsklausur_1, S. 12: Konstruktionspunkte A₂¹ (104,5|137,5), A₃¹ (71,4|140,7), B₁ (81,6|75,9).
  // Text der ML: AB = 58 mm, B₀B = 65 mm – die eigene Zeichnung der ML ergibt aber AB ≈ 65,8 mm, B₀B ≈ 66,4 mm.
  it("ÜK 1, 7b: B₁ wie in der Zeichnung der Musterlösung", () => {
    const d = bsp("bsp-uk1-7b");
    const s = loese(d);
    const B1 = s.results[0].p;
    expect(dist(B1, { x: 81.6, y: 75.9 })).toBeLessThan(1.5);
    expect(Math.abs(len(d, 1) - 66.4)).toBeLessThan(1.5); // B₀B (Zeichnung der ML)
    expect(Math.abs(len(d, 0) - 65.8)).toBeLessThan(1.5); // AB (Zeichnung der ML)
    // B₂ = B₃, weil die Schwinge in Lage 2 und 3 gleich steht
    expect(dist(s.results[1].p, s.results[2].p)).toBeLessThan(1e-9);
  });

  // ML_Übungsklausur_2, S. 19 (M 1:10): B₂ (97,8|133,4), l_a = 900 mm, l_b = 310 mm
  it("ÜK 2, 7a: B₂, l_a = 900 mm, l_b = 310 mm", () => {
    const d = bsp("bsp-uk2-7a");
    const B2 = loese(d).results[0].p;
    expect(dist(B2, { x: 97.8, y: 133.4 })).toBeLessThan(1);
    expect(Math.abs(len(d, 0) * 10 - 900)).toBeLessThan(15);
    expect(Math.abs(len(d, 1) * 10 - 310)).toBeLessThan(10);
  });

  // ML_Übungsklausur_3, S. 7: D₁ (109,0|163,4), D₂ (110,2|181,0), D₃ (116,5|192,1); B₁ (127,7|164,8); l₂ = 54 mm, l_DB = 18,5 mm
  it("ÜK 3, 2a: D aus Hublängen 84/68/62 mm und l_KD = 85 mm", () => {
    const D = loese(bsp("bsp-uk3-2a-d")).results.map((r) => r.p);
    [{ x: 109.0, y: 163.4 }, { x: 110.2, y: 181.0 }, { x: 116.5, y: 192.1 }].forEach((m, j) => expect(dist(D[j], m)).toBeLessThan(0.6));
  });
  it("ÜK 3, 2a: B₁ über den Gestellwechsel (Kette aus konstruiertem D: empfindlich)", () => {
    const d = bsp("bsp-uk3-2a-b");
    const s = loese(d);
    // Die Kette aus 0,3 mm Abweichung in D ergibt ca. 2 mm in B₁ (B₀ liegt weit außerhalb von KD).
    expect(dist(s.results[0].p, { x: 127.7, y: 164.8 })).toBeLessThan(2.5);
    expect(Math.abs(len(d, 0) - 54)).toBeLessThan(2.5);
  });
  it("ÜK 3, 2a: mit den D-Punkten der Musterlösung trifft B₁ genau (B₀,₂¹ und B₀,₃¹ wie im Blatt)", () => {
    const K = [{ x: 96.03, y: 79.46 }, { x: 52.93, y: 118.46 }, { x: 36.2, y: 164.81 }];
    const D = [{ x: 109.01, y: 163.39 }, { x: 110.18, y: 180.96 }, { x: 116.46, y: 192.1 }];
    const s = solveTask({
      searched: { letter: "B" }, planes: ["KDB", "B0B"],
      bezug: { kind: "ebene", marks: K.map((k, j) => ({ p: k, q: D[j] })), pName: { letter: "K" }, qName: { letter: "D" } },
      known: { name: { letter: "B", idx: "0" }, points: [0, 1, 2].map(() => ({ x: 180.31, y: 177.26 })), fixed: true },
      refLage: 0, finish: { kind: "kreis" },
    });
    const B1 = s.results[0].p;
    expect(dist(B1, { x: 127.74, y: 164.84 })).toBeLessThan(0.5);
    expect(Math.abs(dist(B1, { x: 180.31, y: 177.26 }) - 54)).toBeLessThan(0.5); // l₂
    expect(Math.abs(dist(B1, D[0]) - 18.5)).toBeLessThan(0.7); // l_DB
  });

  // ML_Übungsklausur_3, S. 9: K₂¹ (67,6|107,4), K₃¹ (52,9|134,7), gezeichnetes A₁ (133,0|158,9), l₁ = 55,6 mm, l_AK = 83 mm.
  // Der Umkreismittelpunkt der ML-Punkte K₁, K₂¹, K₃¹ liegt aber bei (135,4|161,4) – dort landet auch die App.
  it("ÜK 3, 2b: A₁ = Umkreismittelpunkt der übertragenen Punkte der Musterlösung", () => {
    const d = bsp("bsp-uk3-2b");
    const s = loese(d);
    expect(dist(s.results[0].p, { x: 135.4, y: 161.4 })).toBeLessThan(0.6);
    expect(dist(s.results[0].p, { x: 133.0, y: 158.9 })).toBeLessThan(4); // gezeichnetes A₁ der ML
    const labels = s.steps.flatMap((st) => st.shapes).flatMap((sh) => (sh.t === "point" && sh.label ? [sh] : []));
    const k21 = labels.find((sh) => sh.t === "point" && sh.label?.sub === "2" && sh.label?.sup === "1");
    expect(k21 && k21.t === "point" && dist(k21.p, { x: 67.57, y: 107.4 })).toBeLessThan(0.6);
  });

  // ML_Übungsklausur_4, S. 9/10 (M 1:16): A₀A = 45 mm (720 mm), AB = 39,5 mm (632 mm); AD = 20 mm, DC = 57 mm, ∢DCE = 8°
  it("ÜK 4, 3a: A₃, A₀A ≈ 45 mm und AB ≈ 39,5 mm", () => {
    const d = bsp("bsp-uk4-3a");
    expect(Math.abs(len(d, 1) - 45)).toBeLessThan(1.5); // A₀A
    expect(Math.abs(len(d, 0) - 39.5)).toBeLessThan(1.5); // AB
  });
  it("ÜK 4, 3b: D₃ am Torblatt, AD ≈ 20 mm, DC ≈ 57 mm, ∢DCE ≈ 8°", () => {
    const d = bsp("bsp-uk4-3b");
    const D3 = loese(d).results[0].p;
    const C3 = d.punkte["p.2"]!, E3 = d.punkte["q.2"]!;
    expect(Math.abs(len(d, 0) - 20)).toBeLessThan(1.5);
    expect(Math.abs(dist(D3, C3) - 57)).toBeLessThan(2);
    const w = Math.abs(wrap180(angleOf(C3, D3) - angleOf(C3, E3)));
    expect(Math.abs(w - 8)).toBeLessThan(2.5);
  });

  // ML_Übungsklausur_7, S. 6 (ohne Maßstab): eingezeichnete Gestellgelenke A₀ (116,6|203,9), B₀ (135,8|182,2)
  it("ÜK 7, 3a: Gestellgelenke A₀ und B₀ des Glasspeisers", () => {
    const A0 = loese(bsp("bsp-uk7-3a-a0")).results[0].p;
    const B0 = loese(bsp("bsp-uk7-3a-b0")).results[0].p;
    expect(dist(A0, { x: 116.6, y: 203.9 })).toBeLessThan(3.5); // ML von Hand gezeichnet, ca. 3 mm daneben
    expect(dist(B0, { x: 135.8, y: 182.2 })).toBeLessThan(2);
  });

  // ML_Übungsklausur_8, S. 7: dieselbe Aufgabe wie Klausur F16 A3 (gleiches Blatt: A₀H₀ = 50,3 mm in beiden). F₁ (75,8|142,2).
  // Die G- und H-Punkte der ML auf S. 8/9 passen nicht zu l_FG = 53 mm / l_H0G = 44 mm (dort gemessen ca. 64 / 52 mm),
  // darum hier nur F₁ als Golden-Wert.
  it("ÜK 8, 3a: F₁ der Musterlösung (Beispiel bsp-kl3a)", () => {
    const F = loese(bsp("bsp-kl3a")).results.map((r) => r.p);
    expect(dist(F[0], { x: 75.8, y: 142.2 })).toBeLessThan(1.5);
  });
});
