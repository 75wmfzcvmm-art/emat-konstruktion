import { describe, it, expect } from "vitest";
import { type Vec, sub, len, dist, cross, dot, angleOf, rotate, scale, add, norm, perp } from "../../geometry/vec";
import { circleCircle } from "../../geometry/primitives";
import { kapitel } from "./index";
import { eulerDyade, P } from "./euler";
import { kurbelschleife, schubkurbelRelativ } from "./relativ";
import { pt } from "./plan";
import { startWerte, fehlend, type Werte } from "../types";

const typ = (id: string) => kapitel.typen.find((t) => t.id === id)!;
const bsp = (t: string, b: string) => typ(t).beispiele.find((x) => x.id === b)!.werte;
const wert = (s: { werte?: { name: string; wert: string }[] }, n: string) => {
  const w = s.werte!.find((x) => x.name === n);
  if (!w) throw new Error(`Wert ${n} fehlt`);
  return Number(w.wert.replace(/[^0-9,\-]/g, "").replace(",", "."));
};

// Punkte von den Aufgabenblättern (PDF-Vektorpfade, Gelenkmittelpunkte in pt)
const A61 = { A0: P(pt(233.85, 580.2), "A", "0"), A: P(pt(307.7, 537.8), "A"), B: P(pt(446.8, 635.25), "B"), C: P(pt(411.5, 537.8), "C") };
const A64 = {
  A0: P(pt(255.3, 601.4), "A", "0"), A: P(pt(198.35, 601.4), "A"), B: P(pt(94.45, 497.3), "B"), B0: P(pt(168.2, 455.0), "B", "0"),
  C: P(pt(139.65, 503.9), "C"), D: P(pt(363.0, 464.65), "D"), D0: P(pt(392.9, 494.85), "D", "0"),
};
const F16 = { A0: P(pt(246.2, 358.2, 841.92), "A", "0"), F: P(pt(262.2, 390.6, 841.92), "F"), G: P(pt(328.2, 275.4, 841.92), "G"), H0: P(pt(346.7, 382.7, 841.92), "H", "0") };

// ---------- unabhängige Kontrolle: Lage als Funktion des Kurbelwinkels, numerisch zweimal ableiten ----------

/** Viergelenk: B(φ) als Kreisschnitt, Ast nahe der gezeichneten Lage. */
function viergelenkB(A0: Vec, A: Vec, B: Vec, B0: Vec, dphi: number): Vec {
  const Ap = rotate(A, A0, (dphi * 180) / Math.PI);
  const s = circleCircle(Ap, dist(A, B), B0, dist(B0, B));
  return s.reduce((x, y) => (dist(x, B) < dist(y, B) ? x : y));
}
function schubB(A0: Vec, A: Vec, B: Vec, dphi: number): Vec {
  const Ap = rotate(A, A0, (dphi * 180) / Math.PI);
  const l = dist(A, B), dy = B.y - Ap.y;
  const dx = Math.sqrt(l * l - dy * dy) * Math.sign(B.x - A.x);
  return { x: Ap.x + dx, y: B.y };
}
/** Ableitungen nach der Zeit bei konstantem ω: v = ω·dX/dφ, a = ω²·d²X/dφ². */
function ableiten(f: (d: number) => Vec, w: number, h = 1e-4) {
  const p = f(h), m = f(-h), o = f(0);
  return { v: scale(sub(p, m), w / (2 * h)), a: scale(add(sub(p, o), sub(m, o)), (w * w) / (h * h)) };
}
const winkel = (f: (d: number) => number, w: number, h = 1e-4) => ({
  w: ((f(h) - f(-h)) / (2 * h)) * w,
  a: ((f(h) - 2 * f(0) + f(-h)) / (h * h)) * w * w,
});

describe("Satz von Euler – Golden-Tests gegen die Musterlösung", () => {
  it("A 6.1 Schubkurbel (U9 Folien 12–14): v_BA 63,5, ω₂₀ 1,06, a_BAt 28, α₂₀ 0,47, a_C 152", () => {
    // Quelle: U9.pdf Folie 12 (v_BA, ω₂₀), Folie 13 (a_BAt, α₂₀), Folie 14 (a_C); Punkte Aufgaben_U9.pdf S. 1
    const s = typ("euler").loese(bsp("euler", "a61"));
    expect(s.error).toBeUndefined();
    // Toleranz: ±2 mm Zeichnung × Maßstab (Mv 1:1, Ma 1:2)
    expect(Math.abs(wert(s, "v_BA") - 63.5)).toBeLessThan(2);
    expect(Math.abs(Math.abs(wert(s, "ω₂₀")) - 1.06)).toBeLessThan(0.04);
    expect(Math.abs(wert(s, "a_C") - 152)).toBeLessThan(4);
    // a_BAt: Musterlösung 28 mm/s², hier ≈ 25,7 mm/s² (1,2 mm Zeichnung bei Ma 1:2) → α₂₀ 0,43 statt 0,47
    expect(Math.abs(Math.abs(wert(s, "α₂₀")) - 0.47)).toBeLessThan(4 / 59.9 + 0.005);
  });

  it("A 6.4a Scheibenwischer (U9 Folien 18–19): |ω₃₀| = 2,42 s⁻¹, |α₃₀| = 12,17 s⁻²", () => {
    // Quelle: U9.pdf Folie 18 (ω₃₀ = 72,5/30), Folie 19 (α₃₀ = 365/30); Punkte Aufgaben_U9.pdf S. 2
    const s = typ("euler").loese(bsp("euler", "a64a"));
    expect(s.error).toBeUndefined();
    // v_B 72,5 mm/s ± 2 mm·2,5 → ω ± 0,17;  a_Bt 365 ± 2 mm·5 → α ± 0,33
    expect(Math.abs(Math.abs(wert(s, "ω₃₀")) - 2.42)).toBeLessThan(0.17);
    expect(Math.abs(Math.abs(wert(s, "α₃₀")) - 12.17)).toBeLessThan(0.34);
  });

  it("A 6.4 b/c (U9 Folien 22, 26): |a_C| = 275 mm/s², |a_D| = 220 mm/s²", () => {
    // Quelle: U9.pdf Folie 22/23 (|a_C| = 275 mm/s²), Folie 26 (|a_D| = 220 mm/s²)
    const s = typ("sechsglied").loese(bsp("sechsglied", "a64"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(wert(s, "a_C") - 275)).toBeLessThan(10);
    expect(Math.abs(wert(s, "a_D (= a_D50)") - 220)).toBeLessThan(10); // App: ≈ 225,8
    expect(Math.abs(Math.abs(wert(s, "ω₃₀")) - 2.42)).toBeLessThan(0.17);
  });

  it("Probeklausur F16 Aufg. 4c (Klausurhinweise Folien 26–27): α_H₀HG = 0,48 rad/s², Tabelle", () => {
    // Quelle: Klausurhinweise.pdf Folie 26 (v_F, v_G, v_GF, α = 0,48) und Folie 27 (Tabelle); Punkte KL_EMAT_F16.pdf S. 10
    const s = typ("euler").loese(bsp("euler", "f16"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(Math.abs(wert(s, "α₅₀")) - 0.48)).toBeLessThan(0.03);
    const d = eulerDyade({ P0: F16.A0, P: F16.F, Q: F16.G, fuehr: { art: "dreh", Q0: F16.H0 }, n1: "1", n2: "4", n3: "5", w1: 1, a1: 0, m: 1, kv: 0.5, ka: 0.25 });
    // Musterlösung: v_F 13, v_G 17,5, v_GF 6 mm/s (Mv 2:1 → ±1 mm/s)
    expect(Math.abs(len(d.vP) - 13)).toBeLessThan(1);
    expect(Math.abs(len(d.vQ) - 17.5)).toBeLessThan(1);
    expect(Math.abs(len(d.vQP) - 6)).toBeLessThan(1);
    // a_Fn = 13 mm/s² (52 mm bei Ma 4:1), a_Gt = 18,5 mm/s² (74 mm), a_GFt = 30,5 mm/s² (122 mm), Toleranz ±2 mm Zeichnung
    expect(Math.abs(len(d.aP) - 13)).toBeLessThan(0.5);
    expect(Math.abs(len(d.aQt) - 18.5)).toBeLessThan(0.6);
    expect(Math.abs(len(d.aQPt) - 30.5)).toBeLessThan(1.5);
    // a_Gn: Musterlösung 8,27 mit v_G = 17,5; mit v_G ±1 mm/s schwankt v_G²/GH₀ um ±1 mm/s²
    const aGn = (len(d.vQ) ** 2) / dist(F16.G.p, F16.H0.p);
    expect(Math.abs(aGn - 8.27)).toBeLessThan(1.2);
  });
});

describe("Relativbeschleunigung – Golden-Tests", () => {
  it("A 6.11 Kurbelschleife (U10 Folien 10–11): |a_A30| = 24 mm/s², |ω₃₀| = 0,45 s⁻¹, |α₃₀| = 0,22 s⁻²", () => {
    // Quelle: U10.pdf Folie 10 (|a_A30| = 24 mm/s²), Folie 11 (ω₃₀ = 0,45, α₃₀ = 0,22); Punkte Aufgaben_U10.pdf S. 2
    const s = typ("relativ").loese(bsp("relativ", "a611"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(wert(s, "a_A30") - 24)).toBeLessThan(2); // Ma 1:1, ±2 mm
    expect(Math.abs(Math.abs(wert(s, "ω₃₀ = ω₂₀")) - 0.45)).toBeLessThan(0.03);
    expect(Math.abs(Math.abs(wert(s, "α₃₀")) - 0.22)).toBeLessThan(0.03);
  });

  it("A 6.1 nach Übung 10 (U10 Folie 16): |a_B30| = 148 mm/s²", () => {
    // Quelle: U10.pdf Folie 16 (|a_B30| = 148 mm/s²); Punkte Aufgaben_U10.pdf S. 1
    const s = typ("relativ").loese(bsp("relativ", "a61rel"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(wert(s, "a_B30") - 148)).toBeLessThan(8); // 1 mm bei Ma 1:8; App ≈ 144,8
  });
});

describe("Invarianten: Plan = numerisch abgeleitete Bewegung", () => {
  it("Viergelenk A 6.4: v_B, a_B, ω₂₀, α₃₀ stimmen mit zweifacher Ableitung überein", () => {
    const { A0, A, B, B0 } = A64;
    const d = eulerDyade({ P0: A0, P: A, Q: B, fuehr: { art: "dreh", Q0: B0 }, n1: "1", n2: "2", n3: "3", w1: -5, a1: 0, m: 1, kv: 2.5, ka: 5 });
    const r = ableiten((h) => viergelenkB(A0.p, A.p, B.p, B0.p, h), -5);
    expect(dist(d.vQ, r.v)).toBeLessThan(1e-3);
    expect(dist(d.aQ, r.a)).toBeLessThan(0.05);
    const th = winkel((h) => (angleOf(B0.p, viergelenkB(A0.p, A.p, B.p, B0.p, h)) * Math.PI) / 180, -5);
    expect(d.w3).toBeCloseTo(th.w, 4);
    expect(d.a3).toBeCloseTo(th.a, 2);
    // Geschwindigkeit steht senkrecht auf B₀B, Normalanteil zeigt zur Mitte
    expect(Math.abs(dot(d.vQ, sub(B.p, B0.p)))).toBeLessThan(1e-6);
  });

  it("Schubkurbel A 6.1: Euler und Relativbeschleunigung liefern dasselbe a_B, a_B liegt auf der Führung", () => {
    const { A0, A, B } = A61;
    const d = eulerDyade({ P0: A0, P: A, Q: B, fuehr: { art: "schub", winkel: 0 }, n1: "1", n2: "2", n3: "3", w1: 2, a1: 0, m: 1, kv: 1, ka: 2 });
    const r = schubkurbelRelativ({ A0, A, B, winkel: 0, w1: 2, a1: 0, m: 1, kv: 2, ka: 8 });
    expect(dist(d.aQ, r.aRes)).toBeLessThan(1e-6);
    expect(Math.abs(d.aQ.y)).toBeLessThan(1e-9);
    const num = ableiten((h) => schubB(A0.p, A.p, B.p, h), 2);
    expect(dist(d.aQ, num.a)).toBeLessThan(0.05);
    // Coriolis steht senkrecht auf v_B31
    expect(Math.abs(dot(r.aCor, r.vRel))).toBeLessThan(1e-6);
  });

  it("Sechsglied A 6.4c: a_D aus zwei Euler-Schritten = Ableitung der Kette", () => {
    const { A0, A, B, B0, C, D, D0 } = A64;
    const lage = (h: number) => {
      const Bh = viergelenkB(A0.p, A.p, B.p, B0.p, h);
      const turn = angleOf(B0.p, Bh) - angleOf(B0.p, B.p);
      const Ch = rotate(C.p, B0.p, turn);
      const s = circleCircle(Ch, dist(C.p, D.p), D0.p, dist(D0.p, D.p));
      return s.reduce((x, y) => (dist(x, D.p) < dist(y, D.p) ? x : y));
    };
    const r = ableiten(lage, -5);
    const s = typ("sechsglied").loese(bsp("sechsglied", "a64"));
    expect(Math.abs(wert(s, "a_D (= a_D50)") - len(r.a))).toBeLessThan(0.2);
  });

  it("Kurbelschleife A 6.11: a_A30 = Beschleunigung des Kulissenpunkts unter A", () => {
    const A0 = P(pt(360.35, 545.55), "A", "0"), A = P(pt(409.5, 517.35), "A"), S = P(pt(316.1, 678.8), "S"), B0 = P(pt(360.35, 744.45), "B", "0");
    const r = kurbelschleife({ A0, A, S, B0, w1: 2, a1: 0, m: 1, kv: 0.5, ka: 1 });
    // Schleife: Gerade mit festem Abstand e von B₀. Winkel der Schleife θ(φ) aus der Bedingung, dass A(φ) auf ihr liegt.
    const u0 = norm(sub(S.p, A.p));
    const e = cross(u0, sub(B0.p, A.p)); // vorzeichenbehafteter Abstand
    const theta = (h: number) => {
      const Ah = rotate(A.p, A0.p, (h * 180) / Math.PI);
      const q = sub(Ah, B0.p);
      // gesucht: Richtung u mit cross(u, B0 - Ah) = e
      const base = Math.atan2(u0.y, u0.x);
      let t = base;
      for (let i = 0; i < 50; i++) {
        const u = { x: Math.cos(t), y: Math.sin(t) };
        const g = cross(u, scale(q, -1)) - e;
        const dg = cross(perp(u), scale(q, -1));
        t -= g / dg;
      }
      return t;
    };
    const th = winkel(theta, 2, 1e-4);
    expect(r.w3).toBeCloseTo(th.w, 4);
    expect(r.a3).toBeCloseTo(th.a, 3);
    const rA = sub(A.p, B0.p);
    const aA30 = add(scale(rA, -th.w * th.w), scale(perp(rA), th.a));
    expect(dist(r.aRes, aA30)).toBeLessThan(0.01);
    // A liegt auf der Mittellinie: Abstand zu beiden Schleifenwänden (Aufgaben_U10.pdf S. 2, Pfade 75/76) fast gleich
    const wand = (p: Vec, q: Vec) => Math.abs(cross(norm(sub(q, p)), sub(A.p, p)));
    const w1 = wand(pt(303.85, 671.7), pt(431.4, 450.8)), w2 = wand(pt(328.4, 685.85), pt(455.9, 465.0));
    expect(Math.abs(w1 - w2)).toBeLessThan(0.2);
    expect(Math.abs(cross(norm(sub(S.p, A.p)), sub(pt(303.85, 671.7), A.p)) + cross(norm(sub(S.p, A.p)), sub(pt(328.4, 685.85), A.p)))).toBeLessThan(0.3);
  });

  it("Burmester: Dreieck der Beschleunigungsspitzen ähnlich zu B₀BC (A 6.4b)", () => {
    const { A0, A, B, B0, C } = A64;
    const d = eulerDyade({ P0: A0, P: A, Q: B, fuehr: { art: "dreh", Q0: B0 }, n1: "1", n2: "2", n3: "3", w1: -5, a1: 0, m: 1, kv: 2.5, ka: 5 });
    const s = typ("sechsglied").loese(bsp("sechsglied", "a64"));
    const aC = wert(s, "a_C");
    expect(aC / len(d.aQ)).toBeCloseTo(dist(B0.p, C.p) / dist(B0.p, B.p), 2);
  });
});

describe("Schnittstelle und Robustheit", () => {
  it("alle Beispiele lösbar, Schritte vollständig, Zahlen endlich", () => {
    for (const t of kapitel.typen)
      for (const b of t.beispiele) {
        const s = t.loese(b.werte);
        expect(s.error, `${t.id}/${b.id}`).toBeUndefined();
        expect(s.steps.length).toBeGreaterThan(5);
        expect(fehlend(t, b.werte as Werte)).toEqual([]);
        for (const st of s.steps) {
          expect(st.title.length).toBeGreaterThan(0);
          expect(st.text.length).toBeGreaterThan(0);
          expect(st.rezept).toBeUndefined();
          for (const sh of st.shapes) {
            const pts = sh.t === "point" ? [sh.p] : sh.t === "seg" || sh.t === "arrow" ? [sh.a, sh.b] : [];
            for (const p of pts) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
          }
          for (const z of [...st.text, ...(st.rechnung ?? [])]) {
            expect(z).not.toMatch(/NaN|undefined|Infinity/);
            expect(z).not.toMatch(/\d\.\d/); // deutsches Komma
          }
        }
      }
  });

  it("Pfeillängen im Plan = Betrag / Maßstab", () => {
    const s = typ("euler").loese(bsp("euler", "a64a"));
    const arrows = s.steps.flatMap((st) => st.shapes).filter((x) => x.t === "arrow" && x.label?.sub === "An");
    expect(arrows.length).toBe(1);
    const a = arrows[0] as { a: Vec; b: Vec };
    // a_An = ω²·A₀A = 25 · 20,09 mm = 502 mm/s² → bei Ma 1:5 ≈ 100 mm
    expect(dist(a.a, a.b)).toBeCloseTo((25 * dist(A64.A0.p, A64.A.p)) / 5, 6);
  });

  it("unvollständige oder entartete Eingaben → error statt Absturz", () => {
    for (const t of kapitel.typen) {
      const s = t.loese(startWerte(t));
      expect(s.error).toBeTruthy();
    }
    const w = { ...bsp("euler", "a64a"), A: bsp("euler", "a64a").A0 };
    expect(typ("euler").loese(w).error).toBeTruthy();
    const w2 = { ...bsp("euler", "a64a"), ka: 0 };
    expect(typ("euler").loese(w2).error).toBeTruthy();
    // Strecklage: WL von a_BAt und a_Bt parallel → Fehlermeldung
    const gestreckt = { ...bsp("euler", "a64a"), A0: { x: 0, y: 0 }, A: { x: 20, y: 0 }, B: { x: 60, y: 0 }, B0: { x: 60, y: 30 } };
    const g = typ("euler").loese(gestreckt);
    expect(g.error ?? "").toBe(""); // B₀B ⊥ AB ist lösbar
    const tot = { ...bsp("euler", "a64a"), A0: { x: 0, y: 0 }, A: { x: 20, y: 0 }, B: { x: 60, y: 0 }, B0: { x: 90, y: 0 } };
    expect(typ("euler").loese(tot).error).toMatch(/parallel/);
  });
});
