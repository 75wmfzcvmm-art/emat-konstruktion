import type { Kapitel } from "../types";
import { uebertragung } from "./uebertragung";
import { flockeHebel, flockeStoessel } from "./flocke";
import { kurvenscheibe } from "./kurvenscheibe";

export const kapitel: Kapitel = {
  id: "kurvengetriebe",
  nr: 5,
  titel: "Kurvengetriebe",
  text: "Übertragungsfunktion Rast in Rast mit normierten Übergangsfunktionen (Tabellen, Kennwerte, Maximalwerte), Verfahren von Flocke für den Kurvenscheibendrehpunkt A0 und Konstruktion von Rollenmittelpunktsbahn und Arbeitskurve.",
  typen: [uebertragung, flockeHebel, flockeStoessel, kurvenscheibe],
};
