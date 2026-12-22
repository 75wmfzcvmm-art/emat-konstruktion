/**
 * Normierte Übergangsfunktionen für Rast-in-Rast-Bewegungen (Hilfsblatt 1/2 der 11. Übung EMAT).
 * f(z) mit z = φ/φP ∈ [0, 1], f(0) = 0, f(1) = 1. Abstieg: f̄(z̄) = 1 − f(z̄).
 */

export type FunktionId = "parabel" | "p23" | "p345" | "p4567" | "sinus" | "gsinus" | "mbt";

export type Uebergang = {
  id: FunktionId;
  name: string;
  /** Formel wie auf dem Hilfsblatt. */
  formel: string;
  /** Ableitungen als Formeltext (normiert). */
  ableitungen: string[];
  f: (z: number) => number;
  f1: (z: number) => number;
  f2: (z: number) => number;
  f3: (z: number) => number;
  /** Beschleunigungssprung am Rand / in der Mitte → Ruckkennwert unendlich. */
  ruckUnendlich: boolean;
  /** Kennwerte laut Hilfsblatt (gerundet), zur Kontrolle. */
  hilfsblatt: { cv: number; ca: number; cr: number };
};

const PI = Math.PI;

// Modifiziertes Beschleunigungstrapez: f'' = a·sin(4πz) bis 1/8, = a bis 3/8, = a·cos(4π(z−3/8)) bis 5/8, symmetrisch.
const K = 4 * PI;
const A_MBT = 0.5 / (1 / (2 * K) + 1 / 16); // ≈ 4,888
const mbtHalf = (z: number): [number, number, number, number] => {
  const a = A_MBT;
  const f1a = a / K, fa = (a / K) * (1 / 8 - 1 / K);
  const f1b = f1a + a / 4, fb = fa + f1a / 4 + a / 32;
  if (z <= 1 / 8) return [(a / K) * (z - Math.sin(K * z) / K), (a / K) * (1 - Math.cos(K * z)), a * Math.sin(K * z), a * K * Math.cos(K * z)];
  if (z <= 3 / 8) { const u = z - 1 / 8; return [fa + f1a * u + (a / 2) * u * u, f1a + a * u, a, 0]; }
  const u = z - 3 / 8;
  return [fb + f1b * u + (a / (K * K)) * (1 - Math.cos(K * u)), f1b + (a / K) * Math.sin(K * u), a * Math.cos(K * u), -a * K * Math.sin(K * u)];
};
const mbt = (z: number): [number, number, number, number] => {
  if (z <= 0.5) return mbtHalf(z);
  const [f, f1, f2, f3] = mbtHalf(1 - z);
  return [1 - f, f1, -f2, f3];
};

export const FUNKTIONEN: Record<FunktionId, Uebergang> = {
  parabel: {
    id: "parabel", name: "Quadratische Parabel",
    formel: "f(z) = 2z² (0 ≤ z ≤ 0,5);  f(z) = −1 + 4z − 2z² (0,5 ≤ z ≤ 1)",
    ableitungen: ["f'(z) = 4z bzw. 4 − 4z", "f''(z) = 4 bzw. −4", "f'''(z) = 0 (Sprünge in f'' → Ruck unendlich)"],
    f: (z) => (z <= 0.5 ? 2 * z * z : -1 + 4 * z - 2 * z * z),
    f1: (z) => (z <= 0.5 ? 4 * z : 4 - 4 * z),
    f2: (z) => (z < 0.5 ? 4 : z > 0.5 ? -4 : 0),
    f3: () => 0,
    ruckUnendlich: true,
    hilfsblatt: { cv: 2, ca: 4, cr: Infinity },
  },
  p23: {
    id: "p23", name: "2-3-Polynom",
    formel: "f(z) = 3z² − 2z³",
    ableitungen: ["f'(z) = 6z − 6z²", "f''(z) = 6 − 12z", "f'''(z) = −12 (Sprung in f'' am Rand → Ruck unendlich)"],
    f: (z) => 3 * z * z - 2 * z ** 3,
    f1: (z) => 6 * z - 6 * z * z,
    f2: (z) => 6 - 12 * z,
    f3: () => -12,
    ruckUnendlich: true,
    hilfsblatt: { cv: 1.5, ca: 6, cr: Infinity },
  },
  p345: {
    id: "p345", name: "3-4-5-Polynom (Polynom 5. Grades)",
    formel: "f(z) = 6z⁵ − 15z⁴ + 10z³",
    ableitungen: ["f'(z) = 30z⁴ − 60z³ + 30z²", "f''(z) = 120z³ − 180z² + 60z", "f'''(z) = 360z² − 360z + 60"],
    f: (z) => 6 * z ** 5 - 15 * z ** 4 + 10 * z ** 3,
    f1: (z) => 30 * z ** 4 - 60 * z ** 3 + 30 * z * z,
    f2: (z) => 120 * z ** 3 - 180 * z * z + 60 * z,
    f3: (z) => 360 * z * z - 360 * z + 60,
    ruckUnendlich: false,
    hilfsblatt: { cv: 1.88, ca: 5.77, cr: 60 },
  },
  p4567: {
    id: "p4567", name: "4-5-6-7-Polynom",
    formel: "f(z) = −20z⁷ + 70z⁶ − 84z⁵ + 35z⁴",
    ableitungen: ["f'(z) = −140z⁶ + 420z⁵ − 420z⁴ + 140z³", "f''(z) = −840z⁵ + 2100z⁴ − 1680z³ + 420z²", "f'''(z) = −4200z⁴ + 8400z³ − 5040z² + 840z"],
    f: (z) => -20 * z ** 7 + 70 * z ** 6 - 84 * z ** 5 + 35 * z ** 4,
    f1: (z) => -140 * z ** 6 + 420 * z ** 5 - 420 * z ** 4 + 140 * z ** 3,
    f2: (z) => -840 * z ** 5 + 2100 * z ** 4 - 1680 * z ** 3 + 420 * z * z,
    f3: (z) => -4200 * z ** 4 + 8400 * z ** 3 - 5040 * z * z + 840 * z,
    ruckUnendlich: false,
    hilfsblatt: { cv: 2.19, ca: 7.51, cr: 52.5 },
  },
  sinus: {
    id: "sinus", name: "Sinuslinie",
    formel: "f(z) = ½·[1 − cos(πz)]",
    ableitungen: ["f'(z) = (π/2)·sin(πz)", "f''(z) = (π²/2)·cos(πz)", "f'''(z) = −(π³/2)·sin(πz) (Sprung in f'' am Rand → Ruck unendlich)"],
    f: (z) => 0.5 * (1 - Math.cos(PI * z)),
    f1: (z) => (PI / 2) * Math.sin(PI * z),
    f2: (z) => ((PI * PI) / 2) * Math.cos(PI * z),
    f3: (z) => -((PI ** 3) / 2) * Math.sin(PI * z),
    ruckUnendlich: true,
    hilfsblatt: { cv: 1.57, ca: 4.93, cr: Infinity },
  },
  gsinus: {
    id: "gsinus", name: "Geneigte Sinuslinie",
    formel: "f(z) = z − sin(2πz)/(2π)",
    ableitungen: ["f'(z) = 1 − cos(2πz)", "f''(z) = 2π·sin(2πz)", "f'''(z) = 4π²·cos(2πz)"],
    f: (z) => z - Math.sin(2 * PI * z) / (2 * PI),
    f1: (z) => 1 - Math.cos(2 * PI * z),
    f2: (z) => 2 * PI * Math.sin(2 * PI * z),
    f3: (z) => 4 * PI * PI * Math.cos(2 * PI * z),
    ruckUnendlich: false,
    hilfsblatt: { cv: 2, ca: 6.28, cr: 39.48 },
  },
  mbt: {
    id: "mbt", name: "Modifiziertes Beschleunigungstrapez",
    formel: "f''(z) = Ca·sin(4πz) (bis 1/8), Ca (bis 3/8), Ca·cos(4π(z − 3/8)) (bis 5/8), … punktsymmetrisch, Ca ≈ 4,89",
    ableitungen: ["f'(z), f(z): stückweise integriert", "f''(z): Trapez mit Sinus-Flanken", "f'''(z) = ±4π·Ca in den Flanken"],
    f: (z) => mbt(z)[0],
    f1: (z) => mbt(z)[1],
    f2: (z) => mbt(z)[2],
    f3: (z) => mbt(z)[3],
    ruckUnendlich: false,
    hilfsblatt: { cv: 2, ca: 4.89, cr: 61.5 },
  },
};

export const FUNKTION_OPTIONEN = (Object.keys(FUNKTIONEN) as FunktionId[]).map((id) => ({ wert: id, text: FUNKTIONEN[id].name }));

/** Übergangsfunktion mit Wendepunktverschiebung nach λ (U11, Folie 34). λ = 0,5: unverändert. */
export function mitWendepunkt(u: Uebergang, lambda: number): Uebergang {
  if (Math.abs(lambda - 0.5) < 1e-9) return u;
  const l = lambda;
  const g = (z: number): [number, number, number, number] => {
    if (z <= l) {
      const zb = z / (2 * l);
      return [2 * l * u.f(zb), u.f1(zb), u.f2(zb) / (2 * l), u.f3(zb) / (2 * l) ** 2];
    }
    const zb = 0.5 + (z - l) / (2 * (1 - l));
    return [l + 2 * (1 - l) * (u.f(zb) - 0.5), u.f1(zb), u.f2(zb) / (2 * (1 - l)), u.f3(zb) / (4 * (1 - l) ** 2)];
  };
  return {
    ...u,
    name: `${u.name}, Wendepunkt bei λ = ${String(l).replace(".", ",")}`,
    f: (z) => g(z)[0],
    f1: (z) => g(z)[1],
    f2: (z) => g(z)[2],
    f3: (z) => g(z)[3],
  };
}

export type Kennwerte = { cv: number; ca: number; cr: number; cmdyn: number; zv: number; za: number; zr: number };

/** Kennwerte der normierten Übergangsfunktion: Cv = max|f'|, Ca = max|f''|, Cr = max|f'''| (Ränder geprüft), CM,dyn = max|f'·f''|. */
export function kennwerte(u: Uebergang): Kennwerte {
  const N = 4000;
  let cv = 0, ca = 0, cr = 0, cm = 0, zv = 0, za = 0, zr = 0;
  for (let i = 0; i <= N; i++) {
    const z = i / N;
    const a = Math.abs(u.f1(z)), b = Math.abs(u.f2(z)), c = Math.abs(u.f3(z)), d = Math.abs(u.f1(z) * u.f2(z));
    if (a > cv + 1e-12) { cv = a; zv = z; }
    if (b > ca + 1e-12) { ca = b; za = z; }
    if (c > cr + 1e-12) { cr = c; zr = z; }
    if (d > cm) cm = d;
  }
  // Randwerte: Beschleunigung in der Rast ist 0. Springt f'' am Rand (f''(0) ≠ 0 bzw. f''(1) ≠ 0) oder in der Mitte → Ruck unendlich.
  if (u.ruckUnendlich || Math.abs(u.f2(0)) > 1e-6 || Math.abs(u.f2(1)) > 1e-6) cr = Infinity;
  return { cv, ca, cr, cmdyn: cm, zv, za, zr };
}

/** z-Werte der Tabelle: 0, Δz, 2Δz, … 1, dazu der Wendepunkt λ. */
export function zWerte(dz: number, lambda = 0.5): number[] {
  const out: number[] = [];
  const n = Math.max(1, Math.round(1 / dz));
  for (let i = 0; i <= n; i++) out.push(Math.min(1, i * (1 / n)));
  if (!out.some((z) => Math.abs(z - lambda) < 1e-9)) out.push(lambda);
  return out.sort((a, b) => a - b);
}
