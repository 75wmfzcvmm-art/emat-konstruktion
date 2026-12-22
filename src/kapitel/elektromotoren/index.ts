/** Kapitel 6: Elektromotoren und Antriebsauslegung (Vorlesung 11/12, Übung 13, Probeklausur F16 A5, Übungsklausuren 3–8). */
import type { Kapitel } from "../types";
import { a81 } from "./a81";
import { drehtisch } from "./drehtisch";
import { katalog } from "./katalog";
import { getriebeStufen, traegheit, motorwahl } from "./antrieb";

export const kapitel: Kapitel = {
  id: "elektromotoren",
  nr: 6,
  titel: "Elektromotoren und Antriebsauslegung",
  text: "Lastmomente aus dem Bewegungsprofil, Umrechnung über das Getriebe, Arbeitspunkt auf der Motorkennlinie, Strom, Spannung und Wirkungsgrad – Schritt für Schritt mit Zahlen.",
  typen: [a81, drehtisch, katalog, getriebeStufen, traegheit, motorwahl],
};
