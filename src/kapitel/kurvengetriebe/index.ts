import type { Kapitel } from "../types";
import { uebertragung } from "./uebertragung";
import { flockeHebel, flockeStoessel } from "./flocke";
import { kurvenscheibe } from "./kurvenscheibe";
import { bereichTyp } from "./bereich";

export const kapitel: Kapitel = {
  id: "kurvengetriebe",
  nr: 5,
  titel: "Kurvengetriebe",
  text: "Übertragungsfunktion Rast in Rast und einzelne Bereiche (Koeffizientenvergleich) mit normierten Übergangsfunktionen (Tabellen, Kennwerte, Maximalwerte), Verfahren von Flocke für den Kurvenscheibendrehpunkt A0 und Konstruktion von Rollenmittelpunktsbahn und Arbeitskurve.",
  typen: [uebertragung, bereichTyp, flockeHebel, flockeStoessel, kurvenscheibe],
};
