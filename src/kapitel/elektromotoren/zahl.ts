/**
 * Zahlformat wie auf den Übungsfolien: deutsches Komma, signifikante Stellen,
 * sehr kleine/große Werte mit Zehnerpotenz in Dreierschritten (9,30·10⁻³, 461·10³).
 */
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const hoch = (n: number) => String(n).split("").map((c) => SUP[c] ?? c).join("");

/** Feste Nachkommastellen, Nullen am Ende weg (0,300 → 0,3), Minus als „−“. */
function fest(x: number, d: number): string {
  let s = x.toFixed(Math.max(0, d));
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  if (/^-0$/.test(s)) s = "0";
  return s.replace(".", ",").replace(/^-/, "−");
}

/** Zahl mit `sig` signifikanten Stellen, z. B. z(0.0092935) = "9,29·10⁻³", z(5340) = "5340". */
export function z(x: number, sig = 3): string {
  if (!Number.isFinite(x)) return "–";
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e < 5) return fest(x, sig - 1 - e);
  const e3 = Math.floor(e / 3) * 3;
  const m = x / 10 ** e3;
  const em = Math.floor(Math.log10(Math.abs(m)));
  return `${fest(m, sig - 1 - em)}·10${hoch(e3)}`;
}

/** Zahl mit Einheit. */
export const zu = (x: number, einheit: string, sig = 3) => `${z(x, sig)} ${einheit}`;

/**
 * Lange Rechenzeilen fürs Handy umbrechen: „a = b = c“ wird zu „a“, „= b“, „= c“,
 * „x  →  y“ zu „x“, „→ y“. Kurze Zeilen bleiben, wie sie sind.
 */
export function umbrechen(zeilen: string[] | undefined, max = 44): string[] | undefined {
  if (!zeilen) return zeilen;
  const out: string[] = [];
  for (const zeile of zeilen) {
    if (zeile.length <= max) { out.push(zeile); continue; }
    zeile.split(/\s+→\s+/).forEach((teil, k) => {
      const pre = k === 0 ? "" : "→ ";
      if (teil.length + pre.length <= max) { out.push(pre + teil); return; }
      const st = teil.split(" = ");
      out.push(pre + st[0]);
      for (const s of st.slice(1)) out.push("   = " + s);
    });
  }
  return out;
}
