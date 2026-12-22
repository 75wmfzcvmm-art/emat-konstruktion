import { type Vec, add, sub, scale, cross, dist, mid, norm, perp, rotate, angleOf, len } from "./vec";

export type Line = { p: Vec; d: Vec }; // Punkt + Richtung (normiert)

export function lineThrough(a: Vec, b: Vec): Line {
  return { p: a, d: norm(sub(b, a)) };
}

export function lineAtAngle(p: Vec, angleDeg: number): Line {
  const r = (angleDeg * Math.PI) / 180;
  return { p, d: { x: Math.cos(r), y: Math.sin(r) } };
}

/** Mittelsenkrechte der Strecke ab. */
export function bisector(a: Vec, b: Vec): Line {
  return { p: mid(a, b), d: norm(perp(sub(b, a))) };
}

/** Schnittpunkt zweier Geraden, null wenn (fast) parallel. */
export function intersect(l1: Line, l2: Line): Vec | null {
  const den = cross(l1.d, l2.d);
  if (Math.abs(den) < 1e-9) return null;
  const t = cross(sub(l2.p, l1.p), l2.d) / den;
  return add(l1.p, scale(l1.d, t));
}

/** Umkreismittelpunkt, null wenn die Punkte (fast) auf einer Geraden liegen. */
export function circumcenter(a: Vec, b: Vec, c: Vec): Vec | null {
  return intersect(bisector(a, b), bisector(b, c));
}

/** Schnittpunkte zweier Kreise. Reihenfolge: erst der Punkt links von c1→c2, dann rechts. */
export function circleCircle(c1: Vec, r1: number, c2: Vec, r2: number): Vec[] {
  const d = dist(c1, c2);
  if (d < 1e-9 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const u = norm(sub(c2, c1));
  const base = add(c1, scale(u, a));
  const n = perp(u);
  if (h < 1e-9) return [base];
  return [add(base, scale(n, h)), add(base, scale(n, -h))];
}

/**
 * Starre Bewegung, die die Strecke (p, q) auf (p2, q2) abbildet (Längen müssen gleich sein),
 * angewendet auf x. Das ist die "Dreieckskonstruktion" bzw. das Transparentpapier.
 */
export function rigidTransfer(p: Vec, q: Vec, p2: Vec, q2: Vec, x: Vec): Vec {
  const turn = angleOf(p2, q2) - angleOf(p, q);
  return add(p2, sub(rotate(x, p, turn), p));
}

/** Drehwinkel der starren Bewegung (p,q) → (p2,q2) in Grad. */
export function transferTurn(p: Vec, q: Vec, p2: Vec, q2: Vec): number {
  return angleOf(p2, q2) - angleOf(p, q);
}

/** Liegt x links (positiv) oder rechts (negativ) der gerichteten Strecke a→b? */
export function side(a: Vec, b: Vec, x: Vec): number {
  return cross(sub(b, a), sub(x, a));
}

/** Projektiver Abbildung (Homographie) aus 4 Punktpaaren: src[i] → dst[i]. */
export function homography(src: Vec[], dst: Vec[]): (p: Vec) => Vec {
  // Gleichungssystem 8x8 für h11..h32 (h33 = 1)
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i];
    const { x: u, y: w } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -w * x, -w * y]);
    b.push(w);
  }
  const h = solve(A, b);
  return (p: Vec) => {
    const den = h[6] * p.x + h[7] * p.y + 1;
    return { x: (h[0] * p.x + h[1] * p.y + h[2]) / den, y: (h[3] * p.x + h[4] * p.y + h[5]) / den };
  };
}

/** Gauß-Elimination mit Spaltenpivotisierung. */
export function solve(A: number[][], b: number[]): number[] {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) throw new Error("Gleichungssystem nicht lösbar");
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

export { len };
