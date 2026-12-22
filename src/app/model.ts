/** Eingabemodell einer Aufgabe (so, wie man sie im Formular ausfüllt) und Umwandlung in den Löser. */
import { type Vec, rotate } from "../geometry/vec";
import { type Name, type Task, type ZweischlagTask, type Solution, solveTask, solveZweischlag, pretty } from "../geometry/recipe";

export type Art = "kreis" | "gerade" | "zweischlag";
export type BezugArt = "gestell" | "dreh" | "ebene";

export type Draft = {
  id: string;
  titel: string;
  art: Art;
  gesucht: Name;
  ebenen: [string, string];
  bezug: BezugArt;
  /** Drehpunkt des Bezugsglieds */
  zentrum: Name;
  /** Winkel: relative Winkel zwischen den Lagen */
  winkel: { modus: "folge" | "ab1"; w12: number; w2x: number; sinn: 1 | -1 };
  merk: [Name, Name];
  bekannt: { name: Name; fest: boolean };
  bezugslage: number; // 0-basiert
  lagenNr: number[]; // z. B. [1,2,3] oder [1,3]
  gerade: { punkt: Name; winkel: number };
  alleLagen: boolean;
  /** lens (optional): eigene Länge je Lage, z. B. Hublängen eines Zylinders; sonst gilt len in allen Lagen. */
  zweischlag: {
    a: { name: Name; fest: boolean; len: number; lens?: number[] };
    b: { name: Name; fest: boolean; len: number; lens?: number[] };
    seite: 1 | -1;
    lagen: number;
  };
  massstab: string; // nur zur Anzeige, z. B. "1:1"
  punkte: Record<string, Vec | undefined>;
  geaendert: number;
};

export type PointSlot = { key: string; label: string; hint: string };

const nm = (letter: string, idx?: string): Name => ({ letter, idx });
export const nameStr = (n: Name) => pretty({ letter: n.letter, sub: n.idx });
const lab = (n: Name, nr: number | null) => pretty({ letter: n.letter, sub: nr == null ? n.idx : n.idx ? `${n.idx},${nr}` : `${nr}` });

export function lagenZahl(d: Draft): number {
  if (d.art === "zweischlag") return d.zweischlag.lagen;
  return d.art === "gerade" ? 2 : 3;
}

export function neuerEntwurf(art: Art): Draft {
  const n = art === "gerade" ? 2 : 3;
  return {
    id: Math.random().toString(36).slice(2, 10),
    titel: art === "zweischlag" ? "Punkt aus zwei Längen" : "Neue Lagensynthese",
    art,
    gesucht: nm("A", "0"),
    ebenen: ["Gestell 0", "Glied 1"],
    bezug: "gestell",
    zentrum: nm("B", "0"),
    winkel: { modus: "folge", w12: 30, w2x: 30, sinn: 1 },
    merk: [nm("P"), nm("Q")],
    bekannt: { name: nm("A"), fest: false },
    bezugslage: 0,
    lagenNr: n === 2 ? [1, 3] : [1, 2, 3],
    gerade: { punkt: nm("B", "0"), winkel: 90 },
    alleLagen: false,
    zweischlag: { a: { name: nm("F"), fest: false, len: 50 }, b: { name: nm("H", "0"), fest: true, len: 40 }, seite: 1, lagen: 3 },
    massstab: "1:1",
    punkte: {},
    geaendert: Date.now(),
  };
}

/** Welche Punkte muss man für diese Aufgabe eingeben? */
export function punktSlots(d: Draft): PointSlot[] {
  const n = lagenZahl(d);
  const slots: PointSlot[] = [];
  const nr = (j: number) => d.lagenNr[j] ?? j + 1;
  if (d.art === "zweischlag") {
    for (const [key, o] of [["za", d.zweischlag.a], ["zb", d.zweischlag.b]] as const) {
      if (o.fest) slots.push({ key: `${key}.0`, label: nameStr(o.name), hint: "fester Punkt" });
      else for (let j = 0; j < n; j++) slots.push({ key: `${key}.${j}`, label: lab(o.name, j + 1), hint: `Lage ${j + 1}` });
    }
    return slots;
  }
  if (d.bekannt.fest) slots.push({ key: "k.0", label: nameStr(d.bekannt.name), hint: "fester Punkt (Gestell)" });
  else for (let j = 0; j < n; j++) slots.push({ key: `k.${j}`, label: lab(d.bekannt.name, nr(j)), hint: `Lage ${nr(j)}` });
  if (d.bezug === "dreh") slots.push({ key: "z", label: nameStr(d.zentrum), hint: "Drehpunkt des Bezugsglieds" });
  if (d.bezug === "ebene")
    for (let j = 0; j < n; j++) {
      slots.push({ key: `p.${j}`, label: lab(d.merk[0], nr(j)), hint: `Merkpunkt 1, Lage ${nr(j)}` });
      slots.push({ key: `q.${j}`, label: lab(d.merk[1], nr(j)), hint: `Merkpunkt 2, Lage ${nr(j)}` });
    }
  if (d.art === "gerade" && !(d.bezug === "dreh" && sameName(d.gerade.punkt, d.zentrum)))
    slots.push({ key: "g", label: nameStr(d.gerade.punkt), hint: "Punkt auf der vorgegebenen Geraden" });
  return slots;
}

const sameName = (a: Name, b: Name) => a.letter === b.letter && (a.idx ?? "") === (b.idx ?? "");

/** Relative Winkel → Drehwinkel jeder Lage gegenüber Lage 1 (vorzeichenbehaftet). */
export function lagenWinkel(d: Draft): number[] {
  const s = d.winkel.sinn;
  const n = lagenZahl(d);
  if (n === 2) return [0, s * d.winkel.w12];
  const w3 = d.winkel.modus === "folge" ? d.winkel.w12 + d.winkel.w2x : d.winkel.w2x;
  return [0, s * d.winkel.w12, s * w3];
}

export function fehlendePunkte(d: Draft): PointSlot[] {
  return punktSlots(d).filter((s) => !d.punkte[s.key]);
}

export function loese(d: Draft): Solution {
  const miss = fehlendePunkte(d);
  if (miss.length) return { steps: [], results: [], lengths: [], error: `Es fehlen noch Punkte: ${miss.map((m) => m.label).join(", ")}` };
  const P = (k: string) => d.punkte[k]!;
  const n = lagenZahl(d);
  const range = [...Array(n).keys()];
  try {
    if (d.art === "zweischlag") {
      const z = d.zweischlag;
      const t: ZweischlagTask = {
        searched: d.gesucht,
        a: { name: z.a.name, fixed: z.a.fest, len: z.a.len, lens: z.a.lens, points: z.a.fest ? [P("za.0")] : range.map((j) => P(`za.${j}`)) },
        b: { name: z.b.name, fixed: z.b.fest, len: z.b.len, lens: z.b.lens, points: z.b.fest ? [P("zb.0")] : range.map((j) => P(`zb.${j}`)) },
        seite: z.seite,
      };
      return solveZweischlag(t);
    }
    const known = d.bekannt.fest ? range.map(() => P("k.0")) : range.map((j) => P(`k.${j}`));
    const zentrum = d.bezug === "dreh" ? P("z") : undefined;
    const t: Task = {
      searched: d.gesucht,
      planes: d.ebenen,
      bezug:
        d.bezug === "gestell" ? { kind: "gestell" }
          : d.bezug === "dreh" ? { kind: "dreh", center: zentrum!, centerName: d.zentrum, angles: lagenWinkel(d) }
            : { kind: "ebene", marks: range.map((j) => ({ p: P(`p.${j}`), q: P(`q.${j}`) })), pName: d.merk[0], qName: d.merk[1] },
      known: { name: d.bekannt.name, points: known, fixed: d.bekannt.fest },
      refLage: Math.min(d.bezugslage, n - 1),
      lagenNr: d.lagenNr.slice(0, n),
      finish:
        d.art === "kreis" ? { kind: "kreis" }
          : { kind: "gerade", p: d.punkte["g"] ?? zentrum!, pName: d.gerade.punkt, angle: d.gerade.winkel },
      alleLagen: d.alleLagen,
    };
    return solveTask(t);
  } catch (e) {
    return { steps: [], results: [], lengths: [], error: String(e) };
  }
}

// ---------- Beispiele ----------

export function beispiele(): Draft[] {
  const a32: Draft = {
    ...neuerEntwurf("gerade"),
    id: "bsp-a32",
    titel: "Beispiel A 3.2 a) Fensterscharnier",
    gesucht: nm("B"),
    ebenen: ["Schieber 3 (Gelenk A)", "Schwinge 1 (B0B)"],
    bezug: "dreh",
    zentrum: nm("B", "0"),
    winkel: { modus: "folge", w12: 40, w2x: 0, sinn: -1 }, // φ: 180° → 140°
    bekannt: { name: nm("A"), fest: false },
    bezugslage: 1,
    lagenNr: [1, 3],
    gerade: { punkt: nm("B", "0"), winkel: 140 },
    punkte: { "k.0": { x: 0, y: 0 }, "k.1": { x: 75, y: 0 }, z: { x: 160, y: 0 } },
  };
  // A 3.1a-artig: drei Koppellagen eines Viergelenks (Zahlen ausgedacht)
  const a31 = {
    ...neuerEntwurf("kreis"),
    id: "bsp-a31",
    titel: "Übungsbeispiel: A0 aus drei Koppellagen (wie A 3.1a)",
    gesucht: nm("A", "0"),
    ebenen: ["Gestell 0", "Kurbel 1"] as [string, string],
    bekannt: { name: nm("A"), fest: false },
    punkte: { "k.0": { x: 58.2, y: 60.3 }, "k.1": { x: 82.7, y: 77.2 }, "k.2": { x: 110.2, y: 78.4 } },
  };
  // Klausur F16 Aufgabe 3, Lösungsblatt S. 6 (Koordinaten aus dem PDF ausgemessen, Ursprung unten links, M 1:1)
  const K = {
    A0: { x: 69.8, y: 159.5 }, H0: { x: 118.4, y: 147.1 },
    J1: { x: 142.6, y: 100.4 }, J2: { x: 104.8, y: 96.7 }, J3: { x: 93.9, y: 101.1 },
    I1: { x: 188.6, y: 111.3 }, I2: { x: 148.2, y: 115.8 }, I3: { x: 140.5, y: 93.1 },
  };
  const kl3: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-kl3a",
    titel: "Klausur F16, Aufgabe 3a: Gelenk F",
    gesucht: nm("F"),
    ebenen: ["Kurbel A0F", "Glied FJ"],
    bezug: "dreh",
    zentrum: nm("A", "0"),
    winkel: { modus: "folge", w12: 100, w2x: 100, sinn: -1 },
    bekannt: { name: nm("J"), fest: false },
    alleLagen: true,
    punkte: { z: K.A0, "k.0": K.J1, "k.1": K.J2, "k.2": K.J3 },
  };
  const F = loese(kl3).results.map((r) => r.p);
  const kl3b: Draft = {
    ...neuerEntwurf("zweischlag"),
    id: "bsp-kl3b",
    titel: "Klausur F16, Aufgabe 3b: Gelenk G",
    gesucht: nm("G"),
    zweischlag: { a: { name: nm("F"), fest: false, len: 53 }, b: { name: nm("H", "0"), fest: true, len: 44 }, seite: 1, lagen: 3 },
    punkte: F.length === 3 ? { "za.0": F[0], "za.1": F[1], "za.2": F[2], "zb.0": K.H0 } : {},
  };
  const kl3c: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-kl3c",
    titel: "Klausur F16, Aufgabe 3c: Gelenk H (mit ψ₁₂ = 6°, ψ₁₃ = −27°)",
    gesucht: nm("H"),
    ebenen: ["Schwinge H0GH", "Glied HI"],
    bezug: "dreh",
    zentrum: nm("H", "0"),
    winkel: { modus: "ab1", w12: 6, w2x: -27, sinn: 1 },
    bekannt: { name: nm("I"), fest: false },
    punkte: { z: K.H0, "k.0": K.I1, "k.1": K.I2, "k.2": K.I3 },
  };
  return [a32, a31, kl3, kl3b, kl3c, ...uebungsklausuren()];
}

/**
 * Lagensynthese-Aufgaben der 8 Übungsklausuren (Dezember-Download, mit Musterlösung).
 * Punkte aus den Musterlösungsblättern ausgemessen (Papier-mm, Ursprung unten links, y nach oben;
 * Vektorgrafik über page.get_drawings(), Rasterbilder über Kreisanpassung an die Pixel).
 * Übungsklausur 8, Aufgabe 3 ist dieselbe Aufgabe wie Klausur F16, Aufgabe 3 (bsp-kl3a … c).
 * Übungsklausuren 5 und 6 haben keine Lagensynthese.
 */
function uebungsklausuren(): Draft[] {
  // ÜK 1, Aufgabe 7b (ML S. 12, M 1:1): Schwinge B0B in Lage 2 und 3 gleich ("2 = 3"), 45° im Uhrzeigersinn (Linien abgelesen 44,6°, die Musterlösung dreht A₂, A₃ um 45°) gegenüber Lage 1
  const uk1: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk1-7b",
    titel: "Übungsklausur 1, Aufgabe 7 b: Gelenk B auf der Schwinge B₀B",
    gesucht: nm("B"),
    ebenen: ["Koppel AB", "Schwinge B0B"],
    bezug: "dreh",
    zentrum: nm("B", "0"),
    winkel: { modus: "ab1", w12: 45, w2x: 45, sinn: -1 },
    bekannt: { name: nm("A"), fest: false },
    alleLagen: true,
    punkte: { z: { x: 148.0, y: 78.0 }, "k.0": { x: 123.6, y: 126.5 }, "k.1": { x: 159.3, y: 150.7 }, "k.2": { x: 138.2, y: 176.4 } },
  };
  // ÜK 2, Aufgabe 7a (ML S. 19, M 1:10, Blatt quer): B auf der Schwinge B0C (b), Bezugslage 2, Winkel aus C1, C2, C3
  const uk2: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk2-7a",
    titel: "Übungsklausur 2, Aufgabe 7 a: Gelenk B₂ (Dachfenster, M 1:10)",
    gesucht: nm("B"),
    ebenen: ["Koppel a (AB)", "Schwinge b (B0B, fest mit B0C)"],
    bezug: "dreh",
    zentrum: nm("B", "0"),
    winkel: { modus: "folge", w12: 41.3, w2x: 61.0, sinn: -1 },
    bekannt: { name: nm("A"), fest: false },
    bezugslage: 1,
    massstab: "1:10",
    punkte: { z: { x: 128.7, y: 137.5 }, "k.0": { x: 162.7, y: 42.3 }, "k.1": { x: 130.7, y: 49.5 }, "k.2": { x: 131.6, y: 74.9 } },
  };
  // ÜK 3, Aufgabe 2a (ML S. 7, M 1:1, Rasterbild): erst D aus Hublänge C0D und lKD = 85 mm, dann B über Gestellwechsel
  const K3a = [{ x: 96.03, y: 79.46 }, { x: 52.93, y: 118.46 }, { x: 36.2, y: 164.81 }];
  const uk3d: Draft = {
    ...neuerEntwurf("zweischlag"),
    id: "bsp-uk3-2a-d",
    titel: "Übungsklausur 3, Aufgabe 2 a (1): Gelenk D aus Hublänge und l_KD",
    gesucht: nm("D"),
    zweischlag: { a: { name: nm("C", "0"), fest: true, len: 84, lens: [84, 68, 62] }, b: { name: nm("K"), fest: false, len: 85 }, seite: 1, lagen: 3 },
    punkte: { "za.0": { x: 80.34, y: 242.28 }, "zb.0": K3a[0], "zb.1": K3a[1], "zb.2": K3a[2] },
  };
  const D = loese(uk3d).results.map((r) => r.p);
  const uk3b: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk3-2a-b",
    titel: "Übungsklausur 3, Aufgabe 2 a (2): Gelenk B₁ (Gestellwechsel, Bezug KD)",
    gesucht: nm("B"),
    ebenen: ["Koppel KDB", "Schwinge B0B"],
    bezug: "ebene",
    merk: [nm("K"), nm("D")],
    bekannt: { name: nm("B", "0"), fest: true },
    punkte: D.length === 3
      ? { "k.0": { x: 180.31, y: 177.26 }, "p.0": K3a[0], "q.0": D[0], "p.1": K3a[1], "q.1": D[1], "p.2": K3a[2], "q.2": D[2] }
      : {},
  };
  // ÜK 3, Aufgabe 2b (ML S. 9, M 1:1): Schwinge A0A dreht im Uhrzeigersinn, φ12 ≈ 9°, φ23 ≈ 8° (aus der Zeichnung abgelesen)
  const uk3a: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk3-2b",
    titel: "Übungsklausur 3, Aufgabe 2 b: Gelenk A₁ auf der Schwinge A₀A",
    gesucht: nm("A"),
    ebenen: ["Koppel AK", "Schwinge A0A"],
    bezug: "dreh",
    zentrum: nm("A", "0"),
    winkel: { modus: "folge", w12: 9, w2x: 8, sinn: -1 },
    bekannt: { name: nm("K"), fest: false },
    punkte: { z: { x: 161.05, y: 207.46 }, "k.0": { x: 96.38, y: 83.97 }, "k.1": { x: 53.07, y: 123.15 }, "k.2": { x: 36.29, y: 169.75 } },
  };
  // ÜK 4, Aufgabe 3 (Aufgabenblatt S. 9, M 1:16, Rasterbild; das Bild in der Musterlösung ist auf 90 % verkleinert).
  // Glied 2 dreht um A0: Δψ12 = −11,9°, Δψ23 = −25,4°; Glied 4 dreht um B0: Δφ12 = +109,5°, Δφ23 = +58,1°.
  const B0 = { x: 119.44, y: 192.3 }, B1 = { x: 139.6, y: 192.6 }, C1 = { x: 177.9, y: 192.6 };
  const phi = [0, 109.5, 167.6];
  const Bj = phi.map((f) => rotate(B1, B0, f)), Cj = phi.map((f) => rotate(C1, B0, f));
  const uk4a: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk4-3a",
    titel: "Übungsklausur 4, Aufgabe 3 a: Gelenk A₃ (Garagentor, M 1:16)",
    gesucht: nm("A"),
    ebenen: ["Glied 2 (A0A)", "Koppel 3 (AB)"],
    bezug: "dreh",
    zentrum: nm("A", "0"),
    winkel: { modus: "folge", w12: 11.9, w2x: 25.4, sinn: -1 },
    bekannt: { name: nm("B"), fest: false },
    bezugslage: 2,
    alleLagen: true,
    massstab: "1:16",
    punkte: { z: { x: 57.48, y: 193.14 }, "k.0": Bj[0], "k.1": Bj[1], "k.2": Bj[2] },
  };
  const rA = loese(uk4a).results; // Reihenfolge: A3, A1, A2
  const Aj = rA.length === 3 ? [rA[1].p, rA[2].p, rA[0].p] : [];
  const Ej = [{ x: 61.1, y: 189.9 }, { x: 60.8, y: 136.3 }, { x: 60.8, y: 85.8 }];
  const uk4b: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk4-3b",
    titel: "Übungsklausur 4, Aufgabe 3 b: Gelenk D₃ am Torblatt (Gestellwechsel, M 1:16)",
    gesucht: nm("D"),
    ebenen: ["Glied 2 (A0AD)", "Torblatt 6 (C, E)"],
    bezug: "ebene",
    merk: [nm("C"), nm("E")],
    bekannt: { name: nm("A"), fest: false },
    bezugslage: 2,
    massstab: "1:16",
    punkte: Aj.length === 3
      ? Object.fromEntries([0, 1, 2].flatMap((j) => [[`k.${j}`, Aj[j]], [`p.${j}`, Cj[j]], [`q.${j}`, Ej[j]]]))
      : {},
  };
  // ÜK 7, Aufgabe 3a (ML S. 6, Rasterbild ohne Maßstab): Gestellgelenke des Glasspeisers aus drei Koppellagen
  const uk7a: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk7-3a-a0",
    titel: "Übungsklausur 7, Aufgabe 3 a: Gestellgelenk A₀ (Glasspeiser)",
    gesucht: nm("A", "0"),
    ebenen: ["Gestell", "Schwinge A0A"],
    bekannt: { name: nm("A"), fest: false },
    punkte: { "k.0": { x: 98.12, y: 162.28 }, "k.1": { x: 129.08, y: 160.25 }, "k.2": { x: 154.87, y: 177.46 } },
  };
  const uk7b: Draft = {
    ...neuerEntwurf("kreis"),
    id: "bsp-uk7-3a-b0",
    titel: "Übungsklausur 7, Aufgabe 3 a: Gestellgelenk B₀ (Glasspeiser)",
    gesucht: nm("B", "0"),
    ebenen: ["Gestell", "Schwinge B0B"],
    bekannt: { name: nm("B"), fest: false },
    punkte: { "k.0": { x: 114.81, y: 168.88 }, "k.1": { x: 146.7, y: 161.88 }, "k.2": { x: 155.75, y: 195.13 } },
  };
  return [uk1, uk2, uk3d, uk3b, uk3a, uk4a, uk4b, uk7a, uk7b];
}

/** Untertitel für die Beispiele der Übungsklausuren (Quelle + Musterlösung). */
export const BEISPIEL_HINWEIS: Record<string, string> = {
  "bsp-uk1-7b": "Punkte vom Lösungsblatt der Übungsklausur 1. Musterlösung: AB = 58 mm, B₀B = 65 mm (die Zeichnung der Musterlösung selbst ergibt ca. 66 mm / 66 mm)",
  "bsp-uk2-7a": "Punkte vom Lösungsblatt der Übungsklausur 2. Musterlösung: l_a = AB = 900 mm, l_b = B₀B = 310 mm",
  "bsp-uk3-2a-d": "Punkte vom Lösungsblatt der Übungsklausur 3. Hublängen 84 / 68 / 62 mm, l_KD = 85 mm",
  "bsp-uk3-2a-b": "Punkte vom Lösungsblatt der Übungsklausur 3. Musterlösung: l₂ = B₀B = 54 mm, l_DB = 18,5 mm",
  "bsp-uk3-2b": "Punkte vom Lösungsblatt der Übungsklausur 3. Musterlösung: l₁ = A₀A = 55,6 mm, l_AK = 83 mm",
  "bsp-uk4-3a": "Punkte vom Lösungsblatt der Übungsklausur 4. Musterlösung: A₀A = 45 mm (720 mm), AB = 39,5 mm (632 mm)",
  "bsp-uk4-3b": "Punkte vom Lösungsblatt der Übungsklausur 4. Musterlösung: AD = 20 mm (320 mm), DC = 57 mm (912 mm), ∢DCE = 8°",
  "bsp-uk7-3a-a0": "Punkte vom Lösungsblatt der Übungsklausur 7 (ohne Maßstab). Musterlösung: A₀ wie eingezeichnet",
  "bsp-uk7-3a-b0": "Punkte vom Lösungsblatt der Übungsklausur 7 (ohne Maßstab). Musterlösung: B₀ wie eingezeichnet",
};
