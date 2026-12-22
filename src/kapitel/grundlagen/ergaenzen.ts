/**
 * Laufgrad rückwärts: Wie viele Glieder n und Gelenke g braucht ein ebenes Getriebe, damit F erreicht wird,
 * wenn jedes Gelenk f = 1 hat und g = n + k gilt? (Übungsklausur 4, Aufgabe 1 a)
 *   F = 3·(n − 1) − 3·g + Σf = 3·(n − 1) − 2·g   (Σf = g)
 *   g = n + k  →  F = n − 3 − 2k  →  n = F + 3 + 2k
 */
import type { Aufgabentyp, Werte, Solution } from "../types";
import { zahl } from "../types";

export function ergaenzen(F: number, k: number) {
  const n = F + 3 + 2 * k;
  return { n, g: n + k };
}

export function loeseErgaenzen(w: Werte): Solution {
  const F = zahl(w, "F"), k = zahl(w, "k"), nv = zahl(w, "nv"), gv = zahl(w, "gv");
  const leer: Solution = { steps: [], results: [], lengths: [] };
  if (![F, k, nv, gv].every((x) => Number.isInteger(x))) return { ...leer, error: "F, k und die Anzahlen müssen ganze Zahlen sein." };
  const { n, g } = ergaenzen(F, k);
  if (n < 2 || g < 1) return { ...leer, error: `Mit F = ${F} und g = n + ${k} käme n = ${n} heraus – das ist kein Getriebe.` };
  const rest = nv > 0 || gv > 0;
  const steps: Solution["steps"] = [
    {
      chip: "Rechnung",
      title: "Formel ansetzen, Σf = g einsetzen",
      text: ["Jedes Gelenk hat f = 1, also ist die Summe der Gelenkfreiheitsgrade gleich der Anzahl der Gelenke."],
      rechnung: [
        `F = 3·(n − 1) − 3·g + Σfᵢ = ${F}`,
        "Σfᵢ = g",
        `⇔ 3·(n − 1) − 3·g + g = ${F}`,
        `⇔ 3·n − 2·g = ${F + 3}`,
      ],
      shapes: [], tools: [], focus: [],
    },
    {
      chip: "Rechnung",
      title: `g = n ${k >= 0 ? "+" : "−"} ${Math.abs(k)} einsetzen`,
      text: ["Die Zusatzbedingung aus der Aufgabe einsetzen und nach n auflösen."],
      rechnung: [
        `g = n ${k >= 0 ? "+" : "−"} ${Math.abs(k)}`,
        `⇔ 3·n − 2·(n ${k >= 0 ? "+" : "−"} ${Math.abs(k)}) = ${F + 3}`,
        `⇔ n = ${F + 3} ${k >= 0 ? "+" : "−"} ${Math.abs(2 * k)} = ${n}`,
        `⇒ g = ${g}`,
        `Probe: F = 3·(${n} − 1) − 3·${g} + ${g} = ${3 * (n - 1) - 2 * g}`,
      ],
      shapes: [], tools: [], focus: [],
    },
  ];
  if (rest) {
    steps.push({
      chip: "Ergänzen",
      title: "Fehlende Glieder und Gelenke",
      text: [
        "Zähle im gezeichneten Teil Glieder (Gestell mit) und Gelenke und ziehe sie ab.",
        "Ergänze dann die fehlenden Glieder so, dass jedes neue Gelenk genau zwei Glieder verbindet (kein Doppelgelenk) und kein neues Gestellgelenk entsteht – falls die Aufgabe das so vorgibt.",
      ],
      rechnung: [`fehlende Glieder: ${n} − ${nv} = ${n - nv}`, `fehlende Gelenke: ${g} − ${gv} = ${g - gv}`],
      shapes: [], tools: [], focus: [],
    });
  }
  return {
    steps, results: [], lengths: [],
    werte: [
      { name: "n", wert: `${n}` }, { name: "g", wert: `${g}` },
      ...(rest ? [{ name: "fehlende Glieder", wert: `${n - nv}` }, { name: "fehlende Gelenke", wert: `${g - gv}` }] : []),
    ],
  };
}

export const ergaenzenTyp: Aufgabentyp = {
  id: "laufgrad-ergaenzen",
  titel: "Laufgrad rückwärts: n und g gesucht",
  text: "Wie viele Glieder und Gelenke braucht das Getriebe für F = 1, wenn g = n + k ist? – Übungsklausur 4, Aufgabe 1 a.",
  felder: () => [
    { key: "F", kind: "zahl", label: "Laufgrad F (Soll)", standard: 1 },
    { key: "k", kind: "zahl", label: "g ist um k größer als n: k", hint: "„g ist um 2 höher als n“ → k = 2" },
    { key: "nv", kind: "zahl", label: "schon gezeichnete Glieder (mit Gestell)", standard: 0, hint: "0 = nicht abziehen" },
    { key: "gv", kind: "zahl", label: "schon gezeichnete Gelenke", standard: 0, hint: "0 = nicht abziehen" },
  ],
  loese: loeseErgaenzen,
  beispiele: [
    {
      id: "uk4-1a",
      titel: "Übungsklausur 4, Aufgabe 1 a",
      text: "F = 1, jedes Gelenk f = 1, g = n + 2. Musterlösung: 3·n − 2·g = 4, n = 8, g = 10. Die gezeichnete Hälfte selbst auszählen und in die beiden letzten Felder eintragen, um die fehlenden Glieder/Gelenke zu bekommen.",
      werte: { F: 1, k: 2, nv: 0, gv: 0 },
    },
  ],
};
