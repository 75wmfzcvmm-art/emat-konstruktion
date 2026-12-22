import { describe, it, expect } from "vitest";
import { kapitel } from "./index";
import { gedreht, OELPUMPE, GARAGENTOR, STRANDBEEST } from "./gedreht";
import { euler, H01 } from "./euler";
import { uebersetzung, WISCHER_ZWISCHEN, WISCHER_PARK, F16_VG } from "./uebersetzung";
import { massstab, kurbelSchritt, Bau, P, ausV, rot90, type Massstab } from "./kern";
import type { Solution, Werte, Aufgabentyp } from "../types";
import { startWerte, fehlend } from "../types";
import { dot, sub, len, cross, dist } from "../../geometry/vec";

/** Zahl aus einem Wert-Text wie "72,2 mm/s" oder "−0,441". */
function num(sol: Solution, name: string): number {
  const w = sol.werte?.find((x) => x.name === name);
  if (!w) throw new Error(`Wert ${name} fehlt: ${JSON.stringify(sol.werte)}`);
  const m = w.wert.replace("−", "-").match(/-?\d+(,\d+)?/);
  return Number(m![0].replace(",", "."));
}
const res = (sol: Solution, letter: string, sub?: string) => sol.results.find((r) => r.label.letter === letter && r.label.sub === sub)?.p;
const lenOf = (sol: Solution, name: string) => sol.lengths.find((l) => l.name === name)?.mm;
const bsp = (t: Aufgabentyp, id: string): Werte => ({ ...startWerte(t), ...t.beispiele.find((b) => b.id === id)!.werte });

describe("Kapitel Geschwindigkeiten – Grundsätzliches", () => {
  it("hat vier Aufgabentypen, alle Beispiele lösbar und vollständig", () => {
    expect(kapitel.typen.map((t) => t.id)).toEqual(["gedreht", "euler", "uebersetzung", "relativ"]);
    for (const t of kapitel.typen)
      for (const b of t.beispiele) {
        const w = bsp(t, b.id);
        expect(fehlend(t, w), `${t.id}/${b.id}`).toEqual([]);
        const s = t.loese(w);
        expect(s.error, `${t.id}/${b.id}`).toBeUndefined();
        expect(s.steps.length).toBeGreaterThan(2);
        for (const st of s.steps) {
          expect(st.rezept).toBeUndefined();
          for (const sh of st.shapes) {
            const pts = sh.t === "point" ? [sh.p] : sh.t === "arrow" || sh.t === "seg" ? [sh.a, sh.b] : [];
            for (const p of pts) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
          }
        }
      }
  });

  it("dreht gedrehte Geschwindigkeiten im Drehsinn des Antriebs: ṽ eines Kurbelpunktes zeigt zum Drehpunkt (ω > 0 und ω < 0)", () => {
    for (const om of [1, -1, 2.5, -0.7]) {
      const M = massstab("mw", 1, om, 1) as Massstab;
      const b = new Bau(M, [{ x: 0, y: 0 }, { x: 30, y: 10 }]);
      const g = kurbelSchritt(b, P({ x: 0, y: 0 }, "A", "0"), P({ x: 30, y: 10 }, "A"), om, "ω", "Kurbel", { v: true, g: true });
      // Mv = M/ω: Spitze genau im Drehpunkt
      expect(dist(g.tip, { x: 0, y: 0 })).toBeLessThan(1e-9);
      // v senkrecht auf der Kurbel, Drehsinn wie ω
      expect(Math.abs(dot(g.v, { x: 30, y: 10 }))).toBeLessThan(1e-9);
      expect(Math.sign(cross({ x: 30, y: 10 }, g.v))).toBe(Math.sign(om));
    }
  });

  it("rot90 und Zurückdrehen sind invers", () => {
    const a = { x: 3, y: -4 };
    for (const s of [1, -1]) {
      const r = rot90(rot90(a, s), -s);
      expect(r.x).toBeCloseTo(3);
      expect(r.y).toBeCloseTo(-4);
    }
    const M = massstab("frei", 1, 1, 0.5) as Massstab;
    const g = ausV(M, P({ x: 0, y: 0 }, "A"), { x: 10, y: 0 });
    expect(len(g.d)).toBeCloseTo(5);
    expect(g.g.y).toBeCloseTo(5); // +90°
  });
});

describe("Euler: KL-GTI-H01 5. Aufgabe", () => {
  // Quelle: Aufgaben_U8 S. 4 (Aufgabe), Lösung U8 Folie 14 (v_A = 60, v_B = 68, v_C = 72 mm/s),
  // Folie 16 (v_K = 100 mm/s), Folie 18 (P20C = 72 mm, ω20 = +1 s⁻¹).
  const s = euler.loese(bsp(euler, "h01"));
  it("Golden: v_A, v_B, v_C, v_K, ω20", () => {
    expect(s.error).toBeUndefined();
    // v_A: Musterlösung rechnet mit A0A = 40 mm, auf dem Blatt sind es 39,1 mm
    expect(Math.abs(num(s, "vA") - 60)).toBeLessThan(2);
    expect(Math.abs(num(s, "vB") - 68)).toBeLessThan(1.5);
    expect(Math.abs(num(s, "vC") - 72)).toBeLessThan(3);
    expect(Math.abs(num(s, "vK") - 100)).toBeLessThan(4);
    expect(Math.abs(num(s, "ω₂₀") - 1)).toBeLessThan(0.08);
  });
  it("Golden: P20C ≈ 72 mm, P20 liegt auf A0A", () => {
    const P20 = res(s, "P", "20")!;
    expect(Math.abs(dist(P20, H01.C) - 72)).toBeLessThan(4);
    expect(Math.abs(cross(sub(H01.A, H01.A0), sub(P20, H01.A0))) / len(sub(H01.A, H01.A0))).toBeLessThan(1e-6);
  });
  it("Invariante: v_C steht senkrecht auf P20C", () => {
    const P20 = res(s, "P", "20")!;
    const step = s.steps.find((st) => st.title.startsWith("vC") || st.title.startsWith("vC") || st.chip === "Satz von Euler")!;
    const arrow = step.shapes.find((sh) => sh.t === "arrow" && sh.role === "velocity")!;
    if (arrow.t !== "arrow") throw new Error();
    expect(Math.abs(dot(sub(arrow.b, arrow.a), sub(H01.C, P20))) / len(sub(arrow.b, arrow.a)) / dist(H01.C, P20)).toBeLessThan(1e-6);
  });
});

describe("Gedrehte Geschwindigkeiten", () => {
  it("A 5.12 Garagentor – Golden: v_E10 = 78 mm, v_E50 = 46 mm, v_E51 = 38 mm (Pfeillängen, U8 Folie 23)", () => {
    // Quelle: Aufgaben_U7 S. 3 (maßstäbliche Skizze), Lösung U8 Folie 23 (Tabelle „Länge in Zeichnung“), U7 Folie 28
    const s = gedreht.loese(bsp(gedreht, "a512"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(lenOf(s, "ṽE (Pfeil)")! - 46)).toBeLessThan(2);
    const vE10 = s.werte!.find((w) => w.name.startsWith("vE10"))!.wert;
    const vE51 = s.werte!.find((w) => w.name.startsWith("vE51"))!.wert;
    const pfeil = (t: string) => Number(t.match(/Pfeil (-?\d+,\d)/)![1].replace(",", "."));
    expect(Math.abs(pfeil(vE10) - 78)).toBeLessThan(1);
    expect(Math.abs(pfeil(vE51) - 38)).toBeLessThan(3);
    // Echte Geschwindigkeit bei M 1:20, |ω10| = 1 s⁻¹: v_E = 20 · Pfeil
    expect(num(s, "vE") / (lenOf(s, "ṽE (Pfeil)")!)).toBeCloseTo(20, 1);
  });

  it("A 5.12 – Drehsinn: bei ω10 < 0 zeigen ṽ_A und ṽ_C nach A0, ṽ_B in Richtung P20 (U7 Folie 28)", () => {
    const s = gedreht.loese(bsp(gedreht, "a512"));
    const arrows = s.steps.flatMap((st) => st.shapes).filter((sh) => sh.t === "arrow" && sh.dashed);
    const find = (sub: string) => arrows.find((a) => a.t === "arrow" && a.label?.sub === sub)!;
    for (const k of ["A", "C"]) {
      const a = find(k);
      if (a.t !== "arrow") throw new Error();
      expect(dist(a.b, GARAGENTOR.A0)).toBeLessThan(1e-6);
    }
    const P20 = res(s, "P", "20")!;
    const aB = find("B");
    if (aB.t !== "arrow") throw new Error();
    expect(dot(sub(aB.b, aB.a), sub(P20, GARAGENTOR.B))).toBeGreaterThan(0);
  });

  it("A 5.7 Ölpumpe – Invarianten (Musterlösung U7 Folie 13/17/21 nur qualitativ)", () => {
    const s = gedreht.loese(bsp(gedreht, "a57"));
    expect(s.error).toBeUndefined();
    const P50 = res(s, "P", "50")!, K = res(s, "K")!;
    const { B, B0, C, C0 } = OELPUMPE;
    // P50 auf B0B und C0C
    expect(Math.abs(cross(sub(B, B0), sub(P50, B0))) / len(sub(B, B0))).toBeLessThan(1e-6);
    expect(Math.abs(cross(sub(C, C0), sub(P50, C0))) / len(sub(C, C0))).toBeLessThan(1e-6);
    // qualitativ wie auf der Folie: P50 oberhalb von B, links von B; K rechts von B0 auf der Verlängerung von CB
    expect(P50.y).toBeGreaterThan(B.y);
    expect(P50.x).toBeLessThan(B.x);
    expect(K.x).toBeGreaterThan(B0.x);
    expect(Math.abs(cross(sub(B, C), sub(K, C))) / len(sub(B, C))).toBeLessThan(1e-6);
    // K hat senkrechte Bahntangente: echter Pfeil v_K senkrecht
    const vK = s.steps.flatMap((st) => st.shapes).find((sh) => sh.t === "arrow" && !sh.dashed && sh.label?.sub === "K" && sh.role === "velocity");
    if (!vK || vK.t !== "arrow") throw new Error("v_K fehlt");
    expect(Math.abs(vK.b.x - vK.a.x)).toBeLessThan(1e-6);
    expect(len(sub(vK.b, vK.a))).toBeGreaterThan(5);
    // Euler-Kontrolle liefert dieselben Pfeile wie die gedrehten Geschwindigkeiten (Satz von Euler, U7 Folie 21)
    const euler = s.steps.filter((st) => st.chip === "Satz von Euler");
    expect(euler.length).toBe(3);
    const back = s.steps.find((st) => st.title.startsWith("Zurückdrehen"))!;
    for (const st of euler) {
      const ve = st.shapes.filter((sh) => sh.t === "arrow" && sh.role === "velocity").at(-1)!;
      if (ve.t !== "arrow") throw new Error();
      const ref = back.shapes.find((sh) => sh.t === "arrow" && !sh.dashed && sh.label?.sub === (ve.label?.sub ?? ""));
      expect(ref, `Pfeil v${ve.label?.sub}`).toBeDefined();
      if (ref!.t !== "arrow") throw new Error();
      expect(dist(ref!.b, ve.b)).toBeLessThan(1e-6);
    }
  });

  it("F16 4a Strandbeest – |v_K| klein (Musterlösung 1,3 mm/s, K liegt nahe am Pol des Fußes)", () => {
    // Quelle: KL_EMAT_F16 S. 10, Lösung Klausurhinweise Folie 22: |v_K1| = 1,3 mm/s.
    // Mit den ausgemessenen Punkten ergibt sich ≈ 0,3 mm/s; eine Streuung der Punkte um 0,25 mm
    // ergibt 0,26 … 1,6 mm/s (Monte-Carlo-Abschätzung), deshalb nur eine grobe Schranke.
    const s = gedreht.loese(bsp(gedreht, "f16"));
    expect(s.error).toBeUndefined();
    expect(num(s, "vA")).toBeCloseTo(13.0, 0); // A0A = 13 mm, ω = 1 s⁻¹
    expect(lenOf(s, "vA (Pfeil)")).toBeCloseTo(26, 0); // Mv 2:1 → ṽ_A reicht von A über A0 bis etwa F
    expect(num(s, "vK")).toBeLessThan(2);
    expect(num(s, "vE")).toBeGreaterThan(10);
    void STRANDBEEST;
  });

  it("Viergelenk mit Bahntangente: K auf AB, v_K waagerecht", () => {
    const s = gedreht.loese(bsp(gedreht, "vg"));
    expect(s.error).toBeUndefined();
    const K = res(s, "K")!;
    const { A, B } = GARAGENTOR;
    expect(Math.abs(cross(sub(B, A), sub(K, A))) / len(sub(B, A))).toBeLessThan(1e-6);
    const vK = s.steps.flatMap((st) => st.shapes).find((sh) => sh.t === "arrow" && !sh.dashed && sh.label?.sub === "K" && sh.role === "velocity");
    if (!vK || vK.t !== "arrow") throw new Error("v_K fehlt");
    expect(Math.abs(vK.b.y - vK.a.y)).toBeLessThan(1e-6);
  });

  it("Sonderfall: parallele Polstrahlen → Fehlermeldung statt Absturz", () => {
    // Parallelkurbel: A0A ∥ B0B und AB ∥ A0B0 → P20 im Unendlichen, K mit Bahntangente nicht bestimmbar
    const w: Werte = {
      ...startWerte(gedreht), bauform: "viergelenk",
      A0: { x: 0, y: 0 }, A: { x: 10, y: 20 }, B0: { x: 60, y: 0 }, B: { x: 70, y: 20 },
      kwahl: "tangente", beta: 90, omega: 1, mv: "mw", m: 1,
    };
    const s = gedreht.loese(w);
    expect(s.error).toBeTruthy();
    // ṽ_B lässt sich trotzdem konstruieren (gleich ṽ_A bei reiner Schiebung)
    expect(s.steps.length).toBeGreaterThan(2);
  });

  it("Sonderfall: Strecklage A, C, B auf einer Geraden → error statt Absturz", () => {
    const s = euler.loese({ ...bsp(euler, "h01"), A: { x: 80, y: 170 }, C: { x: 120, y: 170 }, B: { x: 170, y: 170 } });
    expect(s.error).toBeTruthy();
  });

  it("Sonderfall: ω = 0 oder fehlender Punkt → error", () => {
    expect(gedreht.loese({ ...bsp(gedreht, "a57"), omega: 0 }).error).toBeTruthy();
    const w = bsp(gedreht, "a57");
    delete w.C0;
    expect(gedreht.loese(w).error).toBeTruthy();
  });
});

describe("Übersetzungsverhältnis über Relativpole", () => {
  it("A 5.3 Zwischenlage – Golden: 0,61 / −0,43 / −1,36 (U8 Folie 9)", () => {
    // Quelle: Aufgaben_U8 S. 1 obere Skizze (M 1:5), Lösung U8 Folie 9.
    // Die Strecken der Musterlösung sind etwa 8 % länger als auf dem Blatt; verglichen werden die Verhältnisse.
    const s = uebersetzung.loese(bsp(uebersetzung, "a53z"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(num(s, "i₃₀/₁₀") - 0.61)).toBeLessThan(0.03);
    expect(Math.abs(num(s, "i₅₀/₁₀") - -0.43)).toBeLessThan(0.03);
    expect(Math.abs(num(s, "i₃₀/₅₀") - -1.36)).toBeLessThan(0.05);
    // n = 60 min⁻¹ → ω10 = 2π s⁻¹
    expect(num(s, "ω₁₀")).toBeCloseTo(6.283, 2);
    expect(num(s, "ω₃₀")).toBeCloseTo(num(s, "i₃₀/₁₀") * 6.283, 1);
    void WISCHER_ZWISCHEN;
  });

  it("A 5.3 Parklage – Golden: 0 / 0 / −1,51 (U8 Folie 11)", () => {
    const s = uebersetzung.loese(bsp(uebersetzung, "a53p"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(num(s, "i₃₀/₁₀"))).toBeLessThan(0.01);
    expect(Math.abs(num(s, "i₅₀/₁₀"))).toBeLessThan(0.01);
    expect(Math.abs(num(s, "i₃₀/₅₀") - -1.51)).toBeLessThan(0.06);
    void WISCHER_PARK;
  });

  it("F16 4b – Golden: i30/10 = 0,296 (Klausurhinweise Folie 23)", () => {
    const s = uebersetzung.loese(bsp(uebersetzung, "f16b"));
    expect(s.error).toBeUndefined();
    expect(Math.abs(num(s, "i₃₀/₁₀") - 0.296)).toBeLessThan(0.01);
    // P31 liegt auf A0B0 und AB
    const P31 = res(s, "P", "31")!;
    const { A0, A, B, B0 } = F16_VG;
    expect(Math.abs(cross(sub(B0, A0), sub(P31, A0))) / len(sub(B0, A0))).toBeLessThan(1e-6);
    expect(Math.abs(cross(sub(B, A), sub(P31, A))) / len(sub(B, A))).toBeLessThan(1e-6);
  });

  it("Invariante: Verhältnis stimmt mit numerischer Differentiation des Viergelenks überein", () => {
    // Viergelenk A0(0,0), l1 = 20, l2 = 60, l3 = 45, A0B0 = 50; Kurbelwinkel 70°
    const l1 = 20, l2 = 60, l3 = 45, A0 = { x: 0, y: 0 }, B0 = { x: 50, y: 0 };
    const B = (phi: number) => {
      const A = { x: l1 * Math.cos(phi), y: l1 * Math.sin(phi) };
      const d = dist(A, B0), a = (l2 * l2 - l3 * l3 + d * d) / (2 * d), h = Math.sqrt(l2 * l2 - a * a);
      const u = { x: (B0.x - A.x) / d, y: (B0.y - A.y) / d };
      return { A, B: { x: A.x + a * u.x - h * u.y, y: A.y + a * u.y + h * u.x } };
    };
    const phi = (70 * Math.PI) / 180, e = 1e-6;
    const psi = (p: number) => Math.atan2(B(p).B.y, B(p).B.x - 50);
    const iNum = (psi(phi + e) - psi(phi - e)) / (2 * e);
    const { A, B: Bp } = B(phi);
    const s = uebersetzung.loese({ ...startWerte(uebersetzung), form: "viergelenk", A0, A, B: Bp, B0, n: 0, m: 1 });
    expect(num(s, "i₃₀/₁₀")).toBeCloseTo(iNum, 2);
  });
});
