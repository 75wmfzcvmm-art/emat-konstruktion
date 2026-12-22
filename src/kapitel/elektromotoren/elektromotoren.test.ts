import { describe, expect, it } from "vitest";
import { kapitel } from "./index";
import { a81 } from "./a81";
import { drehtisch } from "./drehtisch";
import { katalog } from "./katalog";
import { z } from "./zahl";
import { startWerte, type Aufgabentyp, type Solution } from "../types";

/** Zahl aus einem werte-Eintrag ("9,29·10⁻³ Nm" → 0.00929). */
function num(sol: Solution, name: string): number {
  const e = sol.werte?.find((w) => w.name === name);
  if (!e) throw new Error(`Wert ${name} fehlt`);
  const SUP: Record<string, string> = { "⁻": "-", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const m = e.wert.replace(/^−/, "-").match(/^(-?[\d,]+)(?:·10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+))?/);
  if (!m) throw new Error(`Wert ${name} nicht lesbar: ${e.wert}`);
  const ex = m[2] ? Number(m[2].split("").map((c) => SUP[c]).join("")) : 0;
  return Number(m[1].replace(",", ".")) * 10 ** ex;
}
const bsp = (t: Aufgabentyp, id: string) => t.loese(t.beispiele.find((b) => b.id === id)!.werte);

describe("Zahlformat", () => {
  it("schreibt wie die Folien", () => {
    expect(z(0.0092935)).toBe("9,29·10⁻³");
    expect(z(0.1885)).toBe("0,189");
    expect(z(5340, 4)).toBe("5340");
    expect(z(461000)).toBe("461·10³");
    expect(z(-0.112)).toBe("−0,112");
    expect(z(0.3)).toBe("0,3");
    expect(z(5.2)).toBe("5,2");
    expect(z(1.00001)).toBe("1");
    expect(z(0)).toBe("0");
  });
});

describe("A 8.1 Lastzyklus → Getriebe → Kennlinie", () => {
  // Quelle: U13.pdf Folie 20 (a, b), Folie 24 (c, d), Folie 28 (e), Folie 30 (f, g)
  const s = bsp(a81, "a81-uebung");
  it("Golden Musterlösung", () => {
    expect(s.error).toBeUndefined();
    expect(num(s, "M_L (Beschleunigen)")).toBeCloseTo(0.188, 3);
    expect(num(s, "M_eff (Abtrieb)")).toBeCloseTo(0.301, 3);
    expect(num(s, "n_mot")).toBe(5340);
    expect(num(s, "M_mot,max")).toBeCloseTo(9.3e-3, 4);
    expect(num(s, "M_mot,eff")).toBeCloseTo(5.73e-3, 5);
    expect(num(s, "P_max")).toBeCloseTo(5.2, 1);
    // Folie rechnet mit gerundetem 9,3·10⁻³ Nm → 9627; ungerundet ≈ 9624
    expect(Math.abs(num(s, "n₀,theor") - 9627)).toBeLessThan(6);
    expect(num(s, "I (Arbeitspunkt)")).toBeCloseTo(0.85, 2);
    expect(num(s, "U (Arbeitspunkt)")).toBeCloseTo(11, 0);
    expect(Math.abs(num(s, "η Motor") - 56)).toBeLessThan(1);
    expect(s.werte!.find((w) => w.name === "Getriebe geeignet")!.wert).toBe("ja");
    expect(s.werte!.find((w) => w.name === "Drehzahlkonstante ausreichend")!.wert).toBe("ja");
    expect(s.werte!.find((w) => w.name === "Verstärker reicht")!.wert).toBe("ja");
  });
  it("direkter Arbeitspunkt gibt dieselbe Kennlinie wie die Folie", () => {
    const d = bsp(a81, "a81-direkt");
    expect(d.error).toBeUndefined();
    expect(num(d, "n₀,theor")).toBeCloseTo(9627, 0); // 5340 + 461·10³ · 9,3·10⁻³
    expect(num(d, "U (Arbeitspunkt)")).toBeCloseTo(11.0, 1);
    expect(num(d, "I (Arbeitspunkt)")).toBeCloseTo(0.85, 2);
  });
  it("Invarianten: Arbeitspunkt liegt auf der Kennlinie, M_eff zwischen min und max", () => {
    const st = s.steps.find((x) => x.chip === "e) Kennlinie")!;
    const pts = st.shapes.filter((x) => x.t === "point") as { t: "point"; p: { x: number; y: number }; label?: { letter: string } }[];
    const n0 = pts.find((p) => p.label?.letter === "n")!.p, MH = pts.find((p) => p.label?.letter === "M")!.p, ap = pts.find((p) => p.label?.letter === "AP")!.p;
    const cross = (MH.x - n0.x) * (ap.y - n0.y) - (MH.y - n0.y) * (ap.x - n0.x);
    expect(Math.abs(cross)).toBeLessThan(1e-6);
    expect(num(s, "M_eff (Abtrieb)")).toBeLessThan(0.488);
    expect(num(s, "M_eff (Abtrieb)")).toBeGreaterThan(0.3 * Math.sqrt(58 / 60.5));
  });
  it("ungleiche Rampen und Fehler", () => {
    const u = a81.loese({ ...a81.beispiele[0].werte, t3: 61, t4: 61.5 });
    expect(u.error).toBeUndefined();
    expect(num(u, "M_L (Bremsen)")).toBeCloseTo(0.03 * 2 * Math.PI / 2, 4);
    expect(a81.loese({ ...a81.beispiele[0].werte, t2: 0.5 }).error).toBeTruthy();
    expect(a81.loese({ ...a81.beispiele[0].werte, eta: 0 }).error).toBeTruthy();
    expect(a81.loese({ ...a81.beispiele[0].werte, kn: 0 }).error).toBeTruthy();
  });
  it("kleine Werte mit Zehnerpotenz (nicht zu 0 gerundet)", () => {
    const c = s.steps.find((x) => x.chip === "c) Getriebe")!;
    expect(c.rechnung!.join("\n")).toContain("9,3·10⁻³ Nm");
    expect(c.rechnung!.join("\n")).toContain("5,73·10⁻³ Nm");
  });
  it("schnelles Bremsen: |M₃| wird maßgebend", () => {
    // ausgedachte Variante: Bremsrampe nur 0,2 s → M₃ = 0,3 − 0,03·2π/0,2 ≈ −0,642 Nm
    const b = a81.loese({ ...a81.beispiele[0].werte, t3: 59.2, t4: 59.7 });
    expect(b.error).toBeUndefined();
    const c = b.steps.find((x) => x.chip === "c) Getriebe")!;
    expect(c.rechnung!.join(" ")).toContain("|M₃|");
    expect(num(b, "M_mot,max")).toBeCloseTo((0.03 * 2 * Math.PI / 0.2 - 0.3) / (89 * 0.59), 4);
  });
  it("Rechenzeilen sind fürs Handy umgebrochen", () => {
    for (const t of kapitel.typen) for (const b of t.beispiele) for (const st of t.loese(b.werte).steps)
      for (const l of st.rechnung ?? []) expect(l.length, l).toBeLessThanOrEqual(90);
  });
  it("Verstärker zu schwach wird erkannt", () => {
    const v = a81.loese({ ...a81.beispiele[0].werte, Umax: 10, Imax: 0.5 });
    expect(v.werte!.find((w) => w.name === "Verstärker reicht")!.wert).toBe("nein");
    expect(v.werte!.find((w) => w.name === "Drehzahlkonstante ausreichend")!.wert).toBe("nein");
  });
});

describe("Probeklausur F16 A5 Drehtisch", () => {
  // Quelle: Klausurhinweise.pdf Folien 30, 31, 32, 34, 36 (Lösung zu KL_EMAT_F16 Aufgabe 5)
  const s = bsp(drehtisch, "f16-a5");
  it("Golden Musterlösung", () => {
    expect(s.error).toBeUndefined();
    const abc = s.werte!.find((w) => w.name === "A / B / C")!.wert;
    expect(abc).toContain("16,875");
    expect(abc).toContain("−84,38");
    expect(abc).toContain("112,5");
    expect(num(s, "max φ̇")).toBeCloseTo(84.6, 1);
    expect(num(s, "max φ̈")).toBeCloseTo(129.83, 1);
    expect(num(s, "M_max (Drehplatte)")).toBeCloseTo(11.1, 1);
    expect(num(s, "i_Get")).toBe(11);
    expect(num(s, "φ̇_Mot")).toBeCloseTo(16.24, 2);
    expect(num(s, "φ̈_Mot")).toBeCloseTo(24.92, 2);
    expect(num(s, "M_neu")).toBeCloseTo(1.121, 2);
    expect(num(s, "k_n")).toBeCloseTo(13.681, 3);
    expect(Math.abs(num(s, "U_benötigt") - 286.7)).toBeLessThan(0.3);
  });
  it("Invariante: Polynom erfüllt Randbedingungen; aufgerundetes i hält das Motormoment ein", () => {
    const h = 90, T = 2, A = 6 * h / T ** 5, B = -15 * h / T ** 4, C = 10 * h / T ** 3;
    const phi = (t: number) => A * t ** 5 + B * t ** 4 + C * t ** 3;
    const v = (t: number) => 5 * A * t ** 4 + 4 * B * t ** 3 + 3 * C * t ** 2;
    const a = (t: number) => 20 * A * t ** 3 + 12 * B * t ** 2 + 6 * C * t;
    expect(phi(T)).toBeCloseTo(90, 9);
    expect(v(T)).toBeCloseTo(0, 9);
    expect(a(T)).toBeCloseTo(0, 9);
    expect(num(s, "M_neu")).toBeLessThanOrEqual(1.2);
  });
  it("Ersatzwerte-Beispiel und Fehler", () => {
    const e = bsp(drehtisch, "f16-a5-ersatz");
    expect(e.error).toBeUndefined();
    expect(num(e, "M_max (Drehplatte)")).toBeCloseTo(4.9 * 150 * Math.PI / 180, 1); // 12,8 Nm
    expect(num(e, "i_Get")).toBe(12); // 12,83/(1,2·0,9) = 11,88 → 12
    expect(drehtisch.loese({ ...drehtisch.beispiele[0].werte, T: 0 }).error).toBeTruthy();
  });
});

describe("Katalogdaten (V11)", () => {
  // Quelle: V11.pdf Folien 17–19, Katalogdatenberechnung.xlsx (Motor 1)
  it("Golden Motor 1", () => {
    const s = bsp(katalog, "v11-motor1");
    expect(num(s, "U_ind")).toBeCloseTo(47.4, 1);
    expect(num(s, "M_V,mech")).toBeCloseTo(15.59, 2);
    expect(num(s, "ω₀")).toBeCloseTo(1057.7, 0);
    expect(num(s, "P_V,mech")).toBeCloseTo(16.5, 1);
    expect(num(s, "P_V,el")).toBeCloseTo(16.5, 1);
    expect(num(s, "P_Nenn,el")).toBeCloseTo(189.6, 1);
    expect(num(s, "η")).toBeCloseTo(82.6, 1);
    expect(num(s, "T_mech")).toBeCloseTo(5.18, 2);
  });
  it("xlsx Motoren 2–4", () => {
    // Katalogdatenberechnung.xlsx Zeilen 24 (η) und 26 (T_mech)
    const soll: Record<string, [number, number]> = { "xlsx-motor2": [86.99, 5.171], "xlsx-motor3": [90.51, 4.814], "xlsx-motor4": [91.87, 4.593] };
    for (const [id, [eta, T]] of Object.entries(soll)) {
      const s = bsp(katalog, id);
      expect(Math.abs(num(s, "η") - eta)).toBeLessThan(0.1);
      expect(Math.abs(num(s, "T_mech") - T)).toBeLessThan(0.01);
    }
  });
});

describe("Kapitel allgemein", () => {
  it("Metadaten", () => {
    expect(kapitel.id).toBe("elektromotoren");
    expect(kapitel.nr).toBe(6);
  });
  it("alle Beispiele und Startwerte lösbar, keine NaN und keine zu 0 kollabierten Werte", () => {
    for (const t of kapitel.typen) {
      const runs = [...t.beispiele.map((b) => b.werte), startWerte(t)];
      for (const w of runs) {
        const s = t.loese(w);
        expect(s.error, t.id).toBeUndefined();
        expect(s.steps.length).toBeGreaterThan(2);
        for (const st of s.steps) {
          for (const line of st.rechnung ?? []) {
            expect(line, line).not.toMatch(/NaN|Infinity|undefined|–/);
          }
          for (const sh of st.shapes) {
            const pts = sh.t === "poly" ? sh.pts : sh.t === "point" || sh.t === "text" ? [sh.p] : [];
            for (const p of pts) expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
          }
        }
        for (const v of s.werte ?? []) expect(v.wert).not.toMatch(/NaN|Infinity/);
      }
    }
  });
});
