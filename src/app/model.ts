/** Eingabemodell einer Aufgabe (so, wie man sie im Formular ausfüllt) und Umwandlung in den Löser. */
import type { Vec } from "../geometry/vec";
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
  zweischlag: { a: { name: Name; fest: boolean; len: number }; b: { name: Name; fest: boolean; len: number }; seite: 1 | -1; lagen: number };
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
        a: { name: z.a.name, fixed: z.a.fest, len: z.a.len, points: z.a.fest ? [P("za.0")] : range.map((j) => P(`za.${j}`)) },
        b: { name: z.b.name, fixed: z.b.fest, len: z.b.len, points: z.b.fest ? [P("zb.0")] : range.map((j) => P(`zb.${j}`)) },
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
  return [a32, a31, kl3, kl3b, kl3c];
}
