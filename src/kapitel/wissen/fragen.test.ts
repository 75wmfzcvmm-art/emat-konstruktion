import { describe, expect, test } from "vitest";
import { KARTEN } from "./fragen";

const THEMEN = [
  "Getriebesystematik", "Lagensynthese", "Totlagen", "Geschwindigkeiten",
  "Beschleunigungen", "Kurvengetriebe", "Elektromotoren", "Konstruktionsprozess",
];

describe("Wissenskarten", () => {
  test("es gibt Karten", () => {
    expect(KARTEN.length).toBeGreaterThan(40);
  });

  test("ids sind eindeutig", () => {
    const ids = KARTEN.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("alle Felder sind nicht leer", () => {
    for (const k of KARTEN) {
      for (const feld of ["id", "thema", "frage", "antwort", "quelle"] as const) {
        expect(typeof k[feld], `${k.id}.${feld}`).toBe("string");
        expect(k[feld].trim().length, `${k.id}.${feld}`).toBeGreaterThan(0);
      }
    }
  });

  test("thema stammt aus der festen Liste", () => {
    const erlaubt = new Set<string>(THEMEN);
    for (const k of KARTEN) expect(erlaubt.has(k.thema), `${k.id}: ${k.thema}`).toBe(true);
  });

  test("keine doppelten Fragen", () => {
    const fragen = KARTEN.map((k) => k.frage.trim().toLowerCase());
    expect(new Set(fragen).size).toBe(fragen.length);
  });

  test("jede Quelle nennt eine Fundstelle", () => {
    const muster =
      /Übungsklausur \d|Probeklausur F16|Klausurhinweise|Übung \d+|Übungsumdruck|Vorlesungsumdruck|Hilfsblatt/;
    for (const k of KARTEN) expect(k.quelle, k.id).toMatch(muster);
  });
});
