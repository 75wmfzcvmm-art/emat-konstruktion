/**
 * Kapitel 3: Geschwindigkeiten (EMAT, 7. und 8. Übung, Probeklausur F16 Aufgabe 4a/b).
 */
import type { Kapitel } from "../types";
import { gedreht } from "./gedreht";
import { euler } from "./euler";
import { uebersetzung } from "./uebersetzung";
import { relativ } from "./relativ";

export const kapitel: Kapitel = {
  id: "geschwindigkeiten",
  nr: 3,
  titel: "Geschwindigkeiten",
  text: "Momentanpole und Relativpole finden, Geschwindigkeiten mit gedrehten Geschwindigkeiten und dem Satz von Euler konstruieren, Übersetzungsverhältnisse aus Relativpolen ablesen, Satz der Relativgeschwindigkeiten.",
  typen: [gedreht, euler, uebersetzung, relativ],
};
