import type { Kapitel } from "../types";
import { analyse } from "./analyse";
import { klassischTyp } from "./klassisch";
import { altTyp } from "./alt";
import { schubTyp } from "./schub";
import { rechnerischTyp } from "./rechnerisch";
import { abtriebTyp } from "./abtrieb";
import { formelnTyp } from "./formeln";

export const kapitel: Kapitel = {
  id: "totlagen",
  nr: 2,
  titel: "Totlagenanalyse und -synthese",
  text: "Totlagen B_a/B_i, Hubwinkel φ_H, Schwingwinkel ψ_H und Zeitverhältnis bestimmen; Kurbelschwinge und Schubkurbel aus den Totlagen konstruieren (klassisch und nach Alt) und rechnen (5./6. Übung, A 4.2–4.7, Probeklausur A 2, Übungsklausuren 1–8).",
  typen: [analyse, klassischTyp, altTyp, schubTyp, rechnerischTyp, abtriebTyp, formelnTyp],
};
