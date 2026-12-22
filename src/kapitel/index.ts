/** Sammelt alle Kapitel-Module unter src/kapitel/<id>/index.ts automatisch ein. */
import type { Kapitel } from "./types";

const mods = import.meta.glob<{ kapitel: Kapitel }>("./*/index.ts", { eager: true });

export const KAPITEL: Kapitel[] = Object.values(mods)
  .map((m) => m.kapitel)
  .filter(Boolean)
  .sort((a, b) => a.nr - b.nr);

export function findeTyp(kap: string, typ: string) {
  const k = KAPITEL.find((x) => x.id === kap);
  return { k, t: k?.typen.find((x) => x.id === typ) };
}
