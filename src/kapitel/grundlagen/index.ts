import type { Kapitel } from "../types";
import { freiheitsgradTyp } from "./freiheitsgrad";
import { grashofTyp } from "./grashof";
import { schubTyp } from "./schub";
import { lagenanalyseTyp } from "./lagenanalyse";
import { ergaenzenTyp } from "./ergaenzen";

export const kapitel: Kapitel = {
  id: "grundlagen",
  nr: 0,
  titel: "Getriebesystematik",
  text: "Laufgrad F zählen (Übung 1, Klausur A 1), Umlauffähigkeit nach GRASHOF (Übung 2, A 2.1) und rechnerische Lagenanalyse eines Zweischlags (A 2.2, Übungsklausuren).",
  typen: [freiheitsgradTyp, ergaenzenTyp, grashofTyp, schubTyp, lagenanalyseTyp],
};
