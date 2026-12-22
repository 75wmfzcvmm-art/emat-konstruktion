import type { Kapitel } from "../types";
import { freiheitsgradTyp } from "./freiheitsgrad";
import { grashofTyp } from "./grashof";
import { schubTyp } from "./schub";

export const kapitel: Kapitel = {
  id: "grundlagen",
  nr: 0,
  titel: "Getriebesystematik",
  text: "Laufgrad F zählen (Übung 1, Klausur A 1) und Umlauffähigkeit nach GRASHOF einordnen (Übung 2, A 2.1).",
  typen: [freiheitsgradTyp, grashofTyp, schubTyp],
};
