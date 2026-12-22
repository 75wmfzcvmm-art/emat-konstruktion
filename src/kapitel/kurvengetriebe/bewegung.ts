/** Rast-in-Rast-Bewegung: Bereiche P1 – R2 – N3 – R4 mit normierten Übergangsfunktionen. */
import type { Vec } from "../../geometry/vec";
import type { Shape } from "../../geometry/recipe";
import { FUNKTIONEN, mitWendepunkt, zWerte, type FunktionId, type Uebergang } from "./funktionen";
import { f, g } from "./hilfen";

export type Bewegung = {
  /** Hub ψH in Grad (Hebel) bzw. sH in mm (Stößel). */
  hub: number;
  pP: number; pR2: number; pN: number; pR4: number;
  an: Uebergang; ab: Uebergang;
  lan: number; lab: number;
};

export function bewegung(hub: number, pP: number, pR2: number, pN: number, pR4: number, fan: FunktionId, fab: FunktionId, lan = 0.5, lab = 0.5): Bewegung {
  return { hub, pP, pR2, pN, pR4, an: mitWendepunkt(FUNKTIONEN[fan], lan), ab: mitWendepunkt(FUNKTIONEN[fab], lab), lan, lab };
}

/** Beginn des Hubabstiegs (Punkt Ā). */
export const phiAbar = (b: Bewegung) => b.pP + b.pR2;
export const periode = (b: Bewegung) => b.pP + b.pR2 + b.pN + b.pR4;

/** Abtriebsgröße y(φ) (φ in Grad). */
export function yVon(b: Bewegung, phi: number): number {
  const T = periode(b);
  const p = phi >= 0 && phi <= T ? phi : ((phi % T) + T) % T;
  if (p <= b.pP) return b.hub * b.an.f(p / b.pP);
  if (p <= phiAbar(b)) return b.hub;
  if (p <= phiAbar(b) + b.pN) return b.hub * (1 - b.ab.f((p - phiAbar(b)) / b.pN));
  return 0;
}

export type Zeile = { z: number; fz: number; phi: number; y: number; f1: number; f2: number; f3: number };

/** Wertetabelle Hubanstieg (ab = false) bzw. Hubabstieg (ab = true). Beim Abstieg steht in fz schon 1 − f(z̄). */
export function tabelle(b: Bewegung, dz: number, ab: boolean): Zeile[] {
  const u = ab ? b.ab : b.an;
  const lam = ab ? b.lab : b.lan;
  return zWerte(dz, lam).map((z) => {
    const fz = ab ? 1 - u.f(z) : u.f(z);
    const phi = ab ? phiAbar(b) + z * b.pN : z * b.pP;
    const sg = ab ? -1 : 1;
    return { z, fz, phi, y: b.hub * fz, f1: sg * u.f1(z), f2: sg * u.f2(z), f3: sg * u.f3(z) };
  });
}

export const zeileText = (r: Zeile, einheit: string, mitAbl: boolean, ab: boolean): string => {
  const zn = ab ? "z̄" : "z";
  const fn = ab ? "f̄" : "f";
  const y = einheit === "°" ? `${f(r.y, 2)}°` : `${f(r.y, 2)} mm`;
  let s = `${zn} = ${f(r.z, 2)}:  ${fn} = ${f(r.fz, 3)}  →  φ = ${g(r.phi)},  ${einheit === "°" ? "ψ" : "s"} = ${y}`;
  if (mitAbl) s += `   (${fn}' = ${f(r.f1, 3)}, ${fn}'' = ${f(r.f2, 3)}, ${fn}''' = ${f(r.f3, 2)})`;
  return s;
};

// ---------- Diagramm ----------

/** Zeichenkoordinaten des Übertragungsdiagramms: 0,4 mm je Grad, Hub = 50 mm hoch. */
export const DX = 0.4;
export const DY = 50;
export const P = (b: Bewegung, phi: number, y: number): Vec => ({ x: phi * DX, y: (y / b.hub) * DY });

export function achsen(b: Bewegung, einheit: string): Shape[] {
  const T = periode(b);
  const xe = T * DX + 12;
  const yn = einheit === "°" ? "ψ" : "s";
  const out: Shape[] = [
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: xe, y: 0 }, role: "given" },
    { t: "arrow", a: { x: 0, y: 0 }, b: { x: 0, y: DY + 14 }, role: "given" },
    { t: "text", p: { x: xe + 5, y: -1 }, text: "φ", role: "given" },
    { t: "text", p: { x: -5, y: DY + 14 }, text: yn, role: "given" },
    { t: "seg", a: { x: 0, y: DY }, b: { x: T * DX, y: DY }, role: "help", dashed: true },
    { t: "text", p: { x: -9, y: DY }, text: einheit === "°" ? g(b.hub) : `${f(b.hub, 0)} mm`, role: "given", size: 0.6 },
  ];
  const marks = [0, b.pP, phiAbar(b), phiAbar(b) + b.pN, T];
  for (const m of marks) {
    out.push({ t: "seg", a: { x: m * DX, y: 0 }, b: { x: m * DX, y: DY + 4 }, role: "help", dashed: true });
    out.push({ t: "text", p: { x: m * DX, y: -4 }, text: g(m), role: "given", size: 0.55 });
  }
  return out;
}

/** Kurve y(φ) über eine Periode als Linienzug. */
export function kurve(b: Bewegung): Vec[] {
  const T = periode(b);
  const pts: Vec[] = [];
  const n = 360;
  for (let i = 0; i <= n; i++) {
    const phi = (i / n) * T;
    pts.push(P(b, phi, yVon(b, phi)));
  }
  return pts;
}
