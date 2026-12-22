/**
 * Gemeinsame Schnittstelle aller Kapitel.
 *
 * Ein Kapitel (z. B. Totlagensynthese) besteht aus Aufgabentypen. Jeder Aufgabentyp sagt,
 * welche Eingaben er braucht (Felder), und erzeugt aus den Eingaben eine Lösung als Folge
 * von Schritten. Jeder Schritt zeigt Formen (Punkte, Linien, Pfeile ...) und Werkzeuge
 * (Geodreieck, Zirkel, Lineal) auf einem sauberen Nachbau der Aufgabe, dazu Text und ggf.
 * Rechenzeilen.
 *
 * Koordinaten: Papier-Millimeter, x nach rechts, y nach OBEN, Ursprung beliebig
 * (bei Foto-Eingabe: linke untere Blattecke).
 */
import type { Vec } from "../geometry/vec";
import type { Solution } from "../geometry/recipe";

export type { Vec } from "../geometry/vec";
export type { Solution, Step, Shape, Tool, Label, Result, Role } from "../geometry/recipe";

export type Feld =
  /** Punkt auf dem Blatt in mm. Kann im Foto angetippt oder als Zahlen eingegeben werden. */
  | { key: string; kind: "punkt"; label: string; hint?: string }
  /** Zahl mit Einheit, z. B. Länge in mm, Winkel in Grad, Drehzahl in 1/min. */
  | { key: string; kind: "zahl"; label: string; einheit?: string; hint?: string; standard?: number }
  /** Auswahl, z. B. Drehrichtung oder Variante. */
  | { key: string; kind: "wahl"; label: string; hint?: string; optionen: { wert: string; text: string }[]; standard: string };

export type Wert = Vec | number | string | undefined;
export type Werte = Record<string, Wert>;

export type Beispiel = {
  id: string;
  titel: string;
  /** Woher die Zahlen stammen und was die Musterlösung sagt. */
  text: string;
  werte: Werte;
};

export type Aufgabentyp = {
  id: string;
  titel: string;
  /** Ein Satz: wofür, mit Aufgabennummern aus Übung/Klausur. */
  text: string;
  /** Felder; dürfen von bereits gewählten Werten abhängen (z. B. Variante). */
  felder: (w: Werte) => Feld[];
  /** Muss für jede vollständige Eingabe eine Lösung liefern; bei unlösbarer Eingabe error setzen statt zu werfen. */
  loese: (w: Werte) => Solution;
  beispiele: Beispiel[];
};

export type Kapitel = {
  id: string;
  nr: number;
  titel: string;
  /** Kurz: was man in diesem Kapitel kann. */
  text: string;
  typen: Aufgabentyp[];
};

// ---------- kleine Helfer ----------

export const istPunkt = (w: Wert): w is Vec => typeof w === "object" && w !== null && "x" in w;
export const zahl = (w: Werte, k: string, std = 0): number => (typeof w[k] === "number" ? (w[k] as number) : std);
export const punkt = (w: Werte, k: string): Vec | undefined => (istPunkt(w[k]) ? (w[k] as Vec) : undefined);
export const wahl = (w: Werte, k: string, std: string): string => (typeof w[k] === "string" ? (w[k] as string) : std);

/** Standardwerte aller Felder (zahl.standard, wahl.standard). */
export function startWerte(t: Aufgabentyp): Werte {
  const w: Werte = {};
  for (let i = 0; i < 3; i++) {
    for (const f of t.felder(w)) {
      if (f.kind === "zahl" && f.standard !== undefined && w[f.key] === undefined) w[f.key] = f.standard;
      if (f.kind === "wahl" && w[f.key] === undefined) w[f.key] = f.standard;
    }
  }
  return w;
}

/** Felder, für die noch nichts eingegeben ist. */
export function fehlend(t: Aufgabentyp, w: Werte): Feld[] {
  return t.felder(w).filter((f) => w[f.key] === undefined || (typeof w[f.key] === "number" && !Number.isFinite(w[f.key] as number)));
}
