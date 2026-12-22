/**
 * Rechenkern der Totlagenanalyse und -synthese (EMAT, 5./6. Übung, V04/V05).
 *
 * Bezeichnungen wie in der Übung:
 *  - Ba / Aa: äußere Totlage (Kurbel und Koppel in Strecklage), A0Ba = l2 + l1
 *  - Bi / Ai: innere Totlage (Decklage), A0Bi = l2 − l1
 *  - φH: Kurbelhubwinkel, immer mathematisch positiv an der Kurbel von Aa nach Ai
 *  - φ̄H = φH − 180°: Winkel bei A0 von A0Ba nach A0Bi (Umfangswinkel über der Sehne BaBi)
 *  - ψH: Schwingwinkel in B0 zwischen Ba und Bi
 *  - e: Lot von A0 auf die Gerade BaBi
 * Alle Koordinaten in Papier-mm, y nach oben.
 */
import { type Vec, add, sub, scale, dist, angleOf, rotate, wrap180, len, norm, cross, dot, mid, v, rad, deg } from "../../geometry/vec";
import { circleCircle, circumcenter } from "../../geometry/primitives";

export const dirVec = (a: number): Vec => ({ x: Math.cos(rad(a)), y: Math.sin(rad(a)) });
/** Winkel auf [0, 360) normieren. */
export const wrap360 = (a: number): number => ((a % 360) + 360) % 360;

// ---------- Zeitverhältnis ----------

/**
 * φH aus dem Zeitverhältnis r = t(Ba→Bi) / t(Bi→Ba) (Folie 12, 5. Übung).
 * Kurbel dreht mathematisch positiv: φH / (360° − φH) = r. Negativ: (360° − φH) / φH = r.
 */
export function phiHausZeit(r: number, positiv: boolean): number {
  return positiv ? (360 * r) / (1 + r) : 360 / (1 + r);
}

// ---------- Totlagen eines gegebenen Getriebes ----------

export type Totlagen = { Aa: Vec; Ba: Vec; Ai: Vec; Bi: Vec; phiH: number; psiH: number };

/** φH aus den Totlagen: Winkel an A0 von A0Aa (Richtung Ba) nach A0Ai (Gegenrichtung von Bi), mathematisch positiv. */
export function phiHaus(A0: Vec, Ba: Vec, Bi: Vec): number {
  return wrap360(angleOf(A0, sub(A0, sub(Bi, A0))) - angleOf(A0, Ba));
}

/**
 * Totlagen einer Kurbelschwinge: Ba = Kreis(A0, l2+l1) ∩ Kreis(B0, l3), Bi = Kreis(A0, l2−l1) ∩ Kreis(B0, l3).
 * seite = +1: B liegt links der Richtung A0→B0 (in der üblichen Zeichnung „oberhalb“), −1 rechts.
 */
export function totlagen(A0: Vec, B0: Vec, l1: number, l2: number, l3: number, seite: 1 | -1): Totlagen | null {
  if (!(l1 > 0 && l2 > l1)) return null;
  const pick = (c: Vec[]) => (c.length === 0 ? null : c.length === 1 ? c[0] : seite > 0 ? c[0] : c[1]);
  const Ba = pick(circleCircle(A0, l2 + l1, B0, l3));
  const Bi = pick(circleCircle(A0, l2 - l1, B0, l3));
  if (!Ba || !Bi) return null;
  const Aa = add(A0, scale(norm(sub(Ba, A0)), l1));
  const Ai = add(A0, scale(norm(sub(A0, Bi)), l1));
  return { Aa, Ba, Ai, Bi, phiH: phiHaus(A0, Ba, Bi), psiH: wrap180(angleOf(B0, Bi) - angleOf(B0, Ba)) };
}

/** Umlauffähigkeit der Kurbel (Grashof, kürzestes Glied = Kurbel). */
export function kurbelLaeuftUm(l1: number, l2: number, l3: number, l4: number): boolean {
  const ls = [l1, l2, l3, l4];
  const mn = Math.min(...ls), mx = Math.max(...ls);
  return Math.abs(mn - l1) < 1e-9 && mn + mx <= l1 + l2 + l3 + l4 - mn - mx + 1e-9;
}

/**
 * Übertragungswinkel μ (spitzer Winkel zwischen Koppel und Schwinge) in den beiden Gestelllagen der Kurbel
 * (Kurbel zeigt zu B0 = innen, von B0 weg = außen). μmin ist der kleinere (6. Übung, Folie 6).
 */
export function uebertragung(l1: number, l2: number, l3: number, l4: number): { innen: number; aussen: number; min: number } | null {
  const mu = (d: number) => {
    const c = (l2 * l2 + l3 * l3 - d * d) / (2 * l2 * l3);
    if (Math.abs(c) > 1 + 1e-12) return NaN;
    const g = deg(Math.acos(Math.max(-1, Math.min(1, c))));
    return Math.min(g, 180 - g);
  };
  const innen = mu(Math.abs(l4 - l1)), aussen = mu(l4 + l1);
  if (!Number.isFinite(innen) || !Number.isFinite(aussen)) return null;
  return { innen, aussen, min: Math.min(innen, aussen) };
}

/** Stellung B zum Kurbelwinkel (Gestelllage): A auf der Gestellgeraden, B per Kreisschnitt. */
export function gestelllage(A0: Vec, B0: Vec, l1: number, l2: number, l3: number, seite: 1 | -1, innen: boolean): { A: Vec; B: Vec } | null {
  const u = norm(sub(B0, A0));
  const A = add(A0, scale(u, innen ? l1 : -l1));
  const c = circleCircle(A, l2, B0, l3);
  if (c.length === 0) return null;
  // Seite bezogen auf die Gestellgerade
  const B = c.find((p) => Math.sign(cross(u, sub(p, A0))) === seite) ?? c[0];
  return { A, B };
}

// ---------- Nullstellen ----------

/** Alle Nullstellen von f auf [a, b] (Abtasten + Bisektion). */
export function nullstellen(f: (t: number) => number, a: number, b: number, n = 3000): number[] {
  const out: number[] = [];
  let t0 = a, f0 = f(a);
  for (let k = 1; k <= n; k++) {
    const t1 = a + ((b - a) * k) / n;
    const f1 = f(t1);
    if (Number.isFinite(f0) && Number.isFinite(f1)) {
      if (f0 === 0) out.push(t0);
      else if (f0 * f1 < 0) {
        let lo = t0, hi = t1, flo = f0;
        for (let i = 0; i < 80; i++) {
          const m = (lo + hi) / 2, fm = f(m);
          if (!Number.isFinite(fm)) break;
          if (fm * flo > 0) { lo = m; flo = fm; } else hi = m;
        }
        out.push((lo + hi) / 2);
      }
    }
    t0 = t1; f0 = f1;
  }
  return out;
}

// ---------- Klassische Totlagensynthese (Grundvorgabe sH bzw. Ba, Bi und φH) ----------

export type Klassisch = {
  Ba: Vec; Bi: Vec; Bm: Vec;
  /** Einheitsvektoren des KOS: x von Ba nach Bi, y 90° gegen den Uhrzeigersinn. */
  ex: Vec; ey: Vec; s: number; phib: number;
  /** Kreis kA0 (mögliche Lagen von A0). null bei φ̄H = 0 (dann liegt A0 auf der Geraden BaBi). */
  kA0: { M: Vec; r: number } | null;
  /** Kreis kAa (mögliche Lagen von Aa), geht durch Ba und Bm. */
  kAa: { M: Vec; r: number } | null;
  /** Kreis kĀ (Punkt Ā auf BaA0 mit BaĀ = l1), geht durch Ba und Bm. */
  kAq: { M: Vec; r: number } | null;
  /** A0 als Funktion des Bahnparameters u ∈ (0, 1). */
  A0: (u: number) => Vec;
  uMax: number;
};

export function klassisch(Ba: Vec, Bi: Vec, phiH: number): Klassisch {
  const s = dist(Ba, Bi);
  const ex = norm(sub(Bi, Ba));
  const ey = { x: -ex.y, y: ex.x };
  const L = (x: number, y: number) => add(Ba, add(scale(ex, x), scale(ey, y)));
  const phib = wrap180(phiH - 180);
  const Bm = mid(Ba, Bi);
  if (Math.abs(phib) < 1e-9) {
    return {
      Ba, Bi, Bm, ex, ey, s, phib: 0, kA0: null, kAa: null, kAq: null,
      // A0 auf der Verlängerung über Bi hinaus; u ∈ (0,1) → Abstand von Bi bis 20·sH
      A0: (u) => L(s + (20 * s * u) / (1 - u + 1e-12), 0),
      uMax: 1,
    };
  }
  const t = rad(phib);
  const MA0 = L(s / 2, (s / 2) / Math.tan(t));
  const rA0 = (s / 2) / Math.abs(Math.sin(t));
  const MAa = L(s / 4, (s / 4) / Math.tan(t / 2));
  const MAq = L(s / 4, -(s / 4) * Math.tan(t / 2));
  // A0 auf dem gültigen Bogen: Strahl von Ba unter dem Winkel β (lokal) schneidet kA0.
  const yM = (s / 2) / Math.tan(t);
  const sg = phib > 0 ? 1 : -1;
  const gam = Math.atan2(yM, s / 2);
  const bTop = Math.atan2(yM + sg * rA0, s / 2); // Scheitel des Bogens (dort ist l1 = 0)
  const A0 = (u: number) => {
    const b = u * bTop;
    const r = 2 * rA0 * Math.cos(b - gam);
    return L(r * Math.cos(b), r * Math.sin(b));
  };
  return {
    Ba, Bi, Bm, ex, ey, s, phib,
    kA0: { M: MA0, r: rA0 },
    kAa: { M: MAa, r: dist(MAa, Ba) },
    kAq: { M: MAq, r: dist(MAq, Ba) },
    A0, uMax: 1,
  };
}

export type Getriebe = { A0: Vec; Aa: Vec; Ai: Vec; Ba: Vec; Bi: Vec; l1: number; l2: number; e: number; Aq: Vec };

/** Getriebe zu einer Lage von A0 (Ba, Bi fest). */
export function getriebeAus(A0: Vec, Ba: Vec, Bi: Vec): Getriebe {
  const da = dist(A0, Ba), di = dist(A0, Bi);
  const l1 = (da - di) / 2, l2 = (da + di) / 2;
  const ua = norm(sub(A0, Ba));
  const ex = norm(sub(Bi, Ba));
  return {
    A0, Ba, Bi, l1, l2,
    Aa: add(Ba, scale(ua, l2)),
    Ai: add(A0, scale(norm(sub(A0, Bi)), l1)),
    Aq: add(Ba, scale(ua, l1)),
    e: Math.abs(cross(ex, sub(A0, Ba))),
  };
}

export type Bedingung = { art: "e" | "l1" | "l2" | "l4" | "yAmin" | "yA0"; wert: number; B0?: Vec };

function bedWert(g: Getriebe, b: Bedingung): number {
  switch (b.art) {
    case "e": return g.e;
    case "l1": return g.l1;
    case "l2": return g.l2;
    case "l4": return b.B0 ? dist(g.A0, b.B0) : NaN;
    case "yAmin": return g.A0.y - g.l1;
    case "yA0": return g.A0.y;
  }
}

/** Alle Lagen von A0 auf dem gültigen Bogen, die die Zusatzbedingung erfüllen. */
export function klassischLoesen(k: Klassisch, b: Bedingung): Getriebe[] {
  const f = (u: number) => bedWert(getriebeAus(k.A0(u), k.Ba, k.Bi), b) - b.wert;
  const us = nullstellen(f, 1e-6, k.uMax - 1e-6, 4000);
  return us
    .map((u) => getriebeAus(k.A0(u), k.Ba, k.Bi))
    .filter((g) => g.l1 > 1e-6 && (!b.B0 || gleicheSeite(g.A0, b.B0, k.Ba, k.Bi)));
}

/** B_a und B_i liegen auf derselben Seite der Gestellgeraden A₀B₀ (sonst wechselt das Getriebe die Einbaulage). */
export function gleicheSeite(A0: Vec, B0: Vec, Ba: Vec, Bi: Vec): boolean {
  return cross(sub(B0, A0), sub(Ba, A0)) * cross(sub(B0, A0), sub(Bi, A0)) >= 0;
}

// ---------- Alt'sche Totlagensynthese (Grundvorgabe l4, ψH, φH) ----------

export type AltLage = { phia: number; l1: number; l2: number; l3: number; Aa: Vec; Ba: Vec; Bi: Vec; Ai: Vec; Bq: Vec };

/**
 * Getriebe zum Kurbelwinkel φa (mathematisch positiv von A0→B0 zur Kurbel in der äußeren Totlage).
 * s = +1: die Schwinge dreht von Ba nach Bi gegen den Uhrzeigersinn um B0, −1 im Uhrzeigersinn.
 */
export function altLage(A0: Vec, B0: Vec, phiH: number, psiH: number, s: 1 | -1, phia: number): AltLage | null {
  const g = angleOf(A0, B0);
  const th = g + phia;
  const phib = phiH - 180;
  const u = dirVec(th), w = dirVec(th + phib);
  const psi = s * Math.abs(psiH);
  const c = rotate(A0, B0, psi); // Bild von A0 bei der Drehung um B0
  const ru = dirVec(th + psi);
  const den = cross(w, ru);
  if (Math.abs(den) < 1e-12) return null;
  const rho = -cross(w, sub(c, A0)) / den;
  if (!(rho > 0)) return null;
  const Ba = add(A0, scale(u, rho));
  const Bi = rotate(Ba, B0, psi);
  const sig = dot(w, sub(Bi, A0));
  if (!(sig > 0 && sig < rho)) return null;
  const l1 = (rho - sig) / 2, l2 = (rho + sig) / 2;
  // gleiche Einbaulage: B_a und B_i auf derselben Seite der Gestellgeraden
  if (cross(sub(B0, A0), sub(Ba, A0)) * cross(sub(B0, A0), sub(Bi, A0)) < 0) return null;
  return {
    phia, l1, l2, l3: dist(B0, Ba),
    Aa: add(A0, scale(u, l1)), Ba, Bi,
    Ai: add(A0, scale(w, -l1)),
    Bq: add(A0, scale(u, l2)),
  };
}

export type AltKreise = { R: Vec; MAa: Vec; rAa: number; MBa: Vec; rBa: number; H: Vec; MBq: Vec; rBq: number };

/**
 * Hilfskreise der Alt'schen Konstruktion, numerisch aus drei gültigen Lagen bestimmt:
 * kAa (Lagen von Aa) = Thaleskreis über A0R, kBa (Lagen von Ba) durch A0 und R,
 * kB̄ (Punkt B̄ mit A0B̄ = l2) = Thaleskreis über A0H.
 */
export function altKreise(A0: Vec, B0: Vec, phiH: number, psiH: number, s: 1 | -1, phias: number[]): AltKreise | null {
  const L = phias.map((p) => altLage(A0, B0, phiH, psiH, s, p)).filter((x): x is AltLage => !!x);
  if (L.length < 2) return null;
  const a = L[0], b = L[L.length - 1];
  const MAa = circumcenter(A0, a.Aa, b.Aa);
  const MBq = circumcenter(A0, a.Bq, b.Bq);
  if (!MAa || !MBq || L.length < 3) return null;
  const m = L[Math.floor(L.length / 2)];
  const MBa = circumcenter(a.Ba, m.Ba, b.Ba);
  if (!MBa) return null;
  const R = sub(scale(MAa, 2), A0);
  const H = sub(scale(MBq, 2), A0);
  return { R, MAa, rAa: dist(MAa, A0), MBa, rBa: dist(MBa, a.Ba), H, MBq, rBq: dist(MBq, A0) };
}

/** Gültiger Bereich von φa (Abtasten in 0,1°-Schritten), als Liste zusammenhängender Intervalle. */
export function altBereich(A0: Vec, B0: Vec, phiH: number, psiH: number, s: 1 | -1): [number, number][] {
  const out: [number, number][] = [];
  let start: number | null = null, last = 0;
  for (let k = -1800; k <= 1800; k++) {
    const p = k / 10;
    const ok = !!altLage(A0, B0, phiH, psiH, s, p);
    if (ok && start === null) start = p;
    if (!ok && start !== null) { out.push([start, last]); start = null; }
    if (ok) last = p;
  }
  if (start !== null) out.push([start, last]);
  return out;
}

export type AltBedingung = { art: "phia" | "l1" | "l2" | "l3" | "mu"; wert: number };

/** Alle Lösungen der Alt'schen Synthese zur Zusatzbedingung. "mu": φa mit größtem μmin. */
export function altLoesen(A0: Vec, B0: Vec, phiH: number, psiH: number, s: 1 | -1, b: AltBedingung): AltLage[] {
  const l4 = dist(A0, B0);
  if (b.art === "phia") {
    const x = altLage(A0, B0, phiH, psiH, s, b.wert);
    return x ? [x] : [];
  }
  const ber = altBereich(A0, B0, phiH, psiH, s);
  if (b.art === "mu") {
    let best: AltLage | null = null, bm = -1;
    for (const [lo, hi] of ber)
      for (let p = lo; p <= hi + 1e-9; p += 0.05) {
        const x = altLage(A0, B0, phiH, psiH, s, p);
        const m = x && uebertragung(x.l1, x.l2, x.l3, l4);
        if (x && m && m.min > bm) { bm = m.min; best = x; }
      }
    return best ? [best] : [];
  }
  const key = b.art;
  const out: AltLage[] = [];
  for (const [lo, hi] of ber) {
    const f = (p: number) => {
      const x = altLage(A0, B0, phiH, psiH, s, p);
      return x ? x[key] - b.wert : NaN;
    };
    for (const p of nullstellen(f, lo, hi, Math.max(50, Math.round((hi - lo) * 20)))) {
      const x = altLage(A0, B0, phiH, psiH, s, p);
      if (x) out.push(x);
    }
  }
  return out;
}

// ---------- Schubkurbel rechnerisch (A 4.2) ----------

export type Schub = { betaA: number; betaI: number; sa: number; si: number; sH: number; phiH: number };

/** Versetzte Schubkurbel: sin βa = e/(l2+l1), sin βi = e/(l2−l1), φH = 180° + βi − βa, sH = sa − si. */
export function schubkurbel(l1: number, l2: number, e: number): Schub | null {
  if (!(l1 > 0 && l2 - l1 > Math.abs(e))) return null;
  const betaA = deg(Math.asin(e / (l2 + l1)));
  const betaI = deg(Math.asin(e / (l2 - l1)));
  const sa = Math.sqrt((l1 + l2) ** 2 - e * e);
  const si = Math.sqrt((l2 - l1) ** 2 - e * e);
  return { betaA, betaI, sa, si, sH: sa - si, phiH: 180 + betaI - betaA };
}

// ---------- Rechnerische Totlagensynthese aus zwei Totlagen eines Schwingenpunktes ----------

/** Aus den Abständen n1, n2 des Kurbeldrehpunktes zu den Totlagen: Koppel = (n1+n2)/2, Kurbel = (n1−n2)/2. */
export function ausZweiTotlagen(D0: Vec, C1: Vec, C2: Vec): { n1: number; n2: number; koppel: number; kurbel: number } {
  const n1 = dist(D0, C1), n2 = dist(D0, C2);
  return { n1, n2, koppel: (n1 + n2) / 2, kurbel: Math.abs(n1 - n2) / 2 };
}

export { len, v };
