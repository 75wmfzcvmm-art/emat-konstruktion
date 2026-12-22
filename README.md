# EMAT Konstruktion

Lern-App für die zeichnerischen Aufgaben in **Elektromechanische Antriebstechnik** (Getriebetechnik).
Du fotografierst das Lösungsblatt, tippst die gegebenen Punkte an, und die App zeigt dir Schritt für Schritt,
wo du **Geodreieck, Zirkel und Lineal** ansetzt, auf einem sauberen Nachbau der Aufgabe mit allen Maßen in mm.

Kapitel (jeweils mit Beispielen aus Übung und Probeklausur, getestet gegen die Musterlösungen):

| Nr | Kapitel | Inhalt |
|---|---|---|
| 0 | Getriebesystematik | Freiheitsgrad, Grashof, Schubkurbel/Schleife |
| 1 | Lagensynthese | Zwei-/Dreilagensynthese, Zweischlag (Rezept siehe unten) |
| 2 | Totlagen | Totlagenanalyse, klassische und Alt'sche Synthese, Schubkurbel rechnerisch |
| 3 | Geschwindigkeiten | Momentanpol, gedrehte Geschwindigkeiten, Satz von Euler, Übersetzung über Relativpole |
| 4 | Beschleunigungen | Satz von Euler, Sechsglied, Relativbeschleunigung mit Coriolis |
| 5 | Kurvengetriebe | Übertragungsfunktionen und Kennwerte, Flocke, Rollenmittelpunktsbahn |
| 6 | Elektromotoren | Motorauswahl aus dem Lastzyklus, Drehtisch, Katalogdaten |

Jedes Kapitel liegt in `src/kapitel/<id>/` und erfüllt die Schnittstelle in `src/kapitel/types.ts`.

Lagensynthese nach dem Rezept aus der 3./4. Übung:

1. gesuchtes Gelenk bestimmen
2. Ebenen bestimmen, die das Gelenk verbindet
3. Bezugsebene wählen (Gestell, Drehglied mit Winkeln, Koppel über zwei Merkpunkte)
4. Punkte in die Bezugsebene übertragen (kinematische Umkehrung, Dreieckskonstruktion oder Transparentpapier)
5. Kreismittelpunkt: Mittelsenkrechten schneiden (oder Mittelsenkrechte ∩ vorgegebene Gerade)

Zusätzlich gibt es den **Zweischlag** (Punkt aus zwei Gliedlängen).

- Ohne KI und ohne Server: Die Rechnung läuft komplett auf dem Gerät, Fotos verlassen das Handy nicht.
- Foto-Eingabe: Die vier Blattecken antippen, dann wird die Perspektive herausgerechnet und die Punkte haben echte Millimeter.
- Geprüft an A 3.2 (Musterlösung B₀B = 97 mm, AB = 64 mm; App: 96,8 / 63,2 mm) und an der Probeklausur F16, Aufgabe 3
  (aus a/b konstruierte Schwingenwinkel 8,7° / −23,8°, Ersatzwerte der Klausur 6° / −27°).

## Entwickeln

```bash
npm install
npm run dev     # http://localhost:5173/emat-konstruktion/
npm test        # alle Kapitel-Tests
npm run build
```

## Veröffentlichen

Push auf `main` → GitHub Actions testet, baut und veröffentlicht auf GitHub Pages
(Settings → Pages → Source: „GitHub Actions“).
