import { fmt } from "../../geometry/vec";

/** Zahl mit deutschem Komma, nachlaufende Nullen nach dem Komma bleiben (wie in der Übung). */
export const f = (x: number, d = 2): string => (Number.isFinite(x) ? fmt(x, d) : "∞");
/** Winkel: ganze Grad ohne Nachkommastelle, sonst eine. */
export const g = (x: number): string => (Math.abs(x - Math.round(x)) < 1e-6 ? fmt(Math.round(x), 0) : fmt(x, 1)) + "°";
export const mm = (x: number, d = 1): string => `${fmt(x, d)} mm`;

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
export const hoch = (n: number): string => String(n).split("").map((c) => SUP[c] ?? c).join("");

/** Wissenschaftliche Schreibweise wie in der Übung: 1,4468·10⁻⁸. */
export function sci(x: number, d = 4): string {
  if (x === 0) return "0";
  const e = Math.floor(Math.log10(Math.abs(x)));
  if (e >= -2 && e <= 3) return fmt(x, d);
  const m = x / 10 ** e;
  return `${fmt(m, d)}·10${hoch(e)}`;
}

export const rad = (deg: number) => (deg * Math.PI) / 180;
