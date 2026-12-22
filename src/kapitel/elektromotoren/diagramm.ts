/** Kleine Diagramm-Bausteine (poly/text/point) in Zeichen-mm, y nach oben. */
import type { Shape, Vec } from "../types";
import { z } from "./zahl";

export const P = (x: number, y: number): Vec => ({ x, y });

/** Achsenkreuz mit Pfeilspitzen und Beschriftung. */
export function achsen(o: Vec, breite: number, hoehe: number, xText: string, yText: string): Shape[] {
  const xe = P(o.x + breite, o.y), ye = P(o.x, o.y + hoehe);
  return [
    { t: "poly", pts: [o, xe], role: "help" },
    { t: "poly", pts: [P(xe.x - 3, xe.y + 1.5), xe, P(xe.x - 3, xe.y - 1.5)], role: "help" },
    { t: "poly", pts: [o, ye], role: "help" },
    { t: "poly", pts: [P(ye.x - 1.5, ye.y - 3), ye, P(ye.x + 1.5, ye.y - 3)], role: "help" },
    { t: "text", p: P(xe.x - 2, xe.y - 5), text: xText, role: "help", size: 0.5 },
    { t: "text", p: P(ye.x, ye.y + 4), text: yText, role: "help", size: 0.5 },
  ];
}

/** Teilstrich mit Zahl unter der x-Achse. */
export const xMarke = (x: number, y0: number, text: string): Shape[] => [
  { t: "poly", pts: [P(x, y0 - 1.2), P(x, y0 + 1.2)], role: "help" },
  { t: "text", p: P(x, y0 - 4), text, role: "help", size: 0.42 },
];

/** Teilstrich mit Zahl links der y-Achse. */
export const yMarke = (x0: number, y: number, text: string): Shape[] => [
  { t: "poly", pts: [P(x0 - 1.2, y), P(x0 + 1.2, y)], role: "help" },
  { t: "text", p: P(x0 - 2.5 - text.length * 1.1, y), text, role: "help", size: 0.42 },
];

/** Bruchzeichen „//“ auf einer Linie (unterbrochene Zeitachse). */
export const bruch = (x: number, y: number): Shape[] => [
  { t: "poly", pts: [P(x - 2, y - 2), P(x, y + 2)], role: "help" },
  { t: "poly", pts: [P(x, y - 2), P(x + 2, y + 2)], role: "help" },
];

/** Zahl für Achsbeschriftungen. */
export const zk = (x: number) => z(x, 3);
