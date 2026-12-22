/**
 * Wissens-, Begründungs- und Ankreuzfragen aus den 8 Übungsklausuren (mit Musterlösung),
 * der Probeklausur F16 mit Klausurhinweisen, Übung 1 (A 1.2) und – wo die Klausuren dieselbe
 * Frage stellen – aus den Übungen 2, 11 und 12 sowie dem Übungsumdruck (A 1.1).
 * Antworten sinngemäß aus den Musterlösungen. Wo keine Musterlösung vorliegt, ist die Antwort
 * aus Vorlesungsumdruck, Hilfsblättern oder Übungsfolien belegt und in `quelle` so gekennzeichnet
 * („Antwort aus …“).
 *
 * Hinweis: Kein index.ts in diesem Ordner – sonst hielte die App ihn für ein Kapitel.
 */
export type Karte = { id: string; thema: string; frage: string; antwort: string; quelle: string };

export const KARTEN: Karte[] = [
  // ───────────────────────── Getriebesystematik: Begriffe ─────────────────────────
  {
    id: "gs-getriebe-definition",
    thema: "Getriebesystematik",
    frage: "Was ist ein Getriebe (Definition nach VDI 2127)?",
    antwort:
      "Eine mechanische Einrichtung zum Übertragen (Wandeln oder Umformen) von Bewegungen oder Kräften oder zum Führen von Punkten eines Körpers auf bestimmten Bahnen.\nEs besteht aus beweglich miteinander verbundenen Gliedern; ihre gegenseitige Bewegungsmöglichkeit bestimmen die Gelenke. Ein Getriebe hat wenigstens drei gegeneinander bewegliche Glieder.",
    quelle: "Übung 1, Folie 14 (Antwort aus Übungsfolie)",
  },
  {
    id: "gs-bauformen",
    thema: "Getriebesystematik",
    frage: "Nach welchen Bauformen lassen sich Getriebe unterscheiden? Nenne sie mit dem Merkmal zur Unterscheidung.",
    antwort:
      "1. Ebene Getriebe: alle Drehachsen sind parallel (senkrecht zur Bewegungsebene), alle Schubachsen liegen senkrecht dazu, also in der Ebene.\n2. Sphärische Getriebe: alle Drehachsen schneiden sich in einem Punkt (Schubachsen liegen auf einer Kugel).\n3. Räumliche Getriebe: mindestens zwei Drehachsen liegen windschief zueinander (ML Übungsklausur 4: „alle Drehachsen windschief“).",
    quelle: "Übungsklausur 4, A 1 b; Übungsklausur 7, A 1 a; Übung 1, Folie 16",
  },
  {
    id: "gs-bauform-eben-begruenden",
    thema: "Getriebesystematik",
    frage: "Welche Bauform hat ein Getriebe aus Kurbelschwinge, Umlaufrädergetriebe und Kurvengetriebe mit Stößel (Übungsklausur 1) bzw. das Dachfenstergetriebe (Übungsklausur 2)? Begründe.",
    antwort:
      "Ebene Bauform.\nBegründung: Alle Drehachsen sind parallel, und die Schubachse liegt senkrecht zu den Drehachsen.",
    quelle: "Übungsklausur 1, A 1 a; Übungsklausur 2, A 1 a",
  },
  {
    id: "gs-funktionen",
    thema: "Getriebesystematik",
    frage: "Nach welchen Funktionen lassen sich Getriebe unterscheiden, und worin besteht der Unterschied?",
    antwort:
      "Übertragungsgetriebe: übertragen Bewegungen, Kräfte und Momente vom Antrieb auf den Abtrieb, mit oder ohne Änderung der Bewegungsform. An- und Abtrieb sind im Gestell gelagert.\nFührungsgetriebe: positionieren und orientieren Glieder. Der Abtrieb ist nicht im Gestell gelagert (1-D-Führung: ein Gliedpunkt; 2-D: Position und Orientierung in der Ebene; 3-D: im Raum).",
    quelle: "Übungsklausur 6, A 1 b; Übung 1, Folie 17",
  },
  {
    id: "gs-fuehrung-oder-uebertragung",
    thema: "Getriebesystematik",
    frage: "Woran entscheidest du, ob ein Führungs- oder ein Übertragungsgetriebe vorliegt? Wie begründest du das in der Klausur?",
    antwort:
      "Prüfe, ob das Abtriebsglied im Gestell gelagert ist.\nÜbertragungsgetriebe: Das Abtriebsglied ist im Gestell gelagert, es kommt auf die Übertragungsfunktion an. Beispiel Dachfenster (ÜK 2): „Das Dachfenster ist im Gestell gelagert.“ Beispiel ÜK 1: In den Endlagen soll Rast sein und der Stößel soll gleichmäßig laufen, also ist eine Abtriebsbewegung vorgegeben.\nFührungsgetriebe: Die Bewegung eines nicht im Gestell gelagerten Gliedes ist vorgegeben. Beispiele: Strandbeest (ÜK 8/F16) und Lehnsessel (ÜK 3: Fußstütze und Rückenlehne sind nicht im Gestell gelagert).",
    quelle:
      "Übungsklausur 1, A 1 e; Übungsklausur 2, A 1 e; Übungsklausur 3, A 1 a; Übungsklausur 8, A 1 c; Probeklausur F16, A 1 c; Klausurhinweise, Folie 7",
  },
  {
    id: "gs-beispiele-fuehrung-uebertragung",
    thema: "Getriebesystematik",
    frage: "Nenne je ein Beispiel für ein Übertragungsgetriebe und ein Führungsgetriebe.",
    antwort:
      "Führungsgetriebe: Kofferraumklappe, Nadelführungsgetriebe o. Ä.\nÜbertragungsgetriebe: Ventiltrieb, Messanzeige o. Ä.",
    quelle: "Übungsklausur 7, A 1 c",
  },
  {
    id: "gs-klassifizieren-kriterien",
    thema: "Getriebesystematik",
    frage: "Nach welchen drei Kriterien „klassifizierst“ du ein Getriebe in der Klausur, und welche Ausprägungen gibt es?",
    antwort:
      "Art (Hauptbauelement): Kurbelgetriebe, Kurvengetriebe, Rädergetriebe, Zugmittelgetriebe, Schrittgetriebe oder kombiniert (z. B. Koppel-Kurvengetriebe).\nBauform: eben, sphärisch oder räumlich.\nFunktion: Übertragungs- oder Führungsgetriebe.\nWeitere Gliederungskriterien: Übertragung gleichmäßig (i = konst.) oder ungleichmäßig (i = f(Antriebsgröße)); Anzahl der Glieder (3-, 4-, 5-, 6-gliedrig …).",
    quelle: "Übungsklausur 3, A 1 a; Übungsklausur 5, A 1 c; Übung 1, Folie 18 und 22",
  },
  {
    id: "gs-lehnsessel",
    thema: "Getriebesystematik",
    frage: "Klassifiziere das Getriebe eines Lehnsessels mit Fußstütze (nur Stäbe und Drehgelenke, Sitz/Lehne/Fußstütze werden bewegt) nach Art, Bauform und Funktion und begründe.",
    antwort:
      "Art: Kurbelgetriebe – es gibt nur Kurbel- und Koppelelemente.\nBauform: eben – alle Drehachsen der Gelenke sind parallel.\nFunktion: Führungsgetriebe – der Abtrieb (Lage von Fußstütze und Rückenlehne) ist nicht im Gestell gelagert.",
    quelle: "Übungsklausur 3, A 1 a",
  },
  {
    id: "gs-klassifizieren-bilder-uk5",
    thema: "Getriebesystematik",
    frage:
      "Klassifiziere nach Art, Bauform und Funktion:\n(1) Malteserkreuz: Scheibe mit Schlitzen, die von einem Bolzen am Treibrad weitergedreht wird.\n(2) Kurbelgetriebe, dessen Gestelllager an zwei zueinander senkrechten Wänden sitzen.\n(3) Hebel mit Feder, dessen Rolle unten auf einer Kurvenscheibe läuft und über eine Stange einen Arm bewegt.\n(4) Bügel, der um eine schräge Achse schwingt; alle Achsen schneiden sich in einem Punkt.",
    antwort:
      "(1) Schrittgetriebe – eben – Übertragungsgetriebe\n(2) Kurbelgetriebe – räumlich – Übertragungsgetriebe\n(3) kombiniertes Koppel-Kurvengetriebe – eben – Übertragungsgetriebe\n(4) Kurbelgetriebe – sphärisch – Übertragungsgetriebe",
    quelle: "Übungsklausur 5, A 1 c (Bilder hier beschrieben)",
  },
  {
    id: "gs-a12-bauform-bilder",
    thema: "Getriebesystematik",
    frage:
      "Übung 1, A 1.2 – Ankreuzen: eben, sphärisch oder räumlich?\n(1) Knickarm-Industrieroboter\n(2) Viergelenk, alle Gelenkachsen parallel\n(3) Mechanismus auf einer Kugelschale\n(4) Schneckengetriebe (Schnecke und Schneckenrad)\n(5) Hubarm eines Kompaktladers\n(6) Kreuzgelenk (Kardangelenk) im Gehäuse",
    antwort:
      "(1) räumlich – Achsen windschief\n(2) eben – alle Achsen parallel\n(3) sphärisch – Achsen schneiden sich in einem Punkt\n(4) räumlich – Achsen windschief\n(5) eben – alle Achsen parallel\n(6) sphärisch – Achsen schneiden sich in einem Punkt",
    quelle: "Übung 1, A 1.2 (Lösung Folien 32–33, Bilder hier beschrieben)",
  },
  {
    id: "gs-pkw-eben",
    thema: "Getriebesystematik",
    frage: "Nenne Beispiele für ebene Getriebe im Pkw und jeweils das Hauptbauelement.",
    antwort:
      "Kolben im Verbrennungsmotor (Kurbelgetriebe), Ventilsteuerung (Kurvengetriebe), Motorhaubenscharnier (Kurbelgetriebe), Scheibenwischer (Kurbelgetriebe), Fensterheber (Zugmittelgetriebe).",
    quelle: "Übung 1, Zusatzaufgabe zu A 1.2, Folien 34–35",
  },
  {
    id: "gs-pkw-sphaerisch",
    thema: "Getriebesystematik",
    frage: "Nenne Beispiele für sphärische Getriebe im Pkw und jeweils das Hauptbauelement.",
    antwort:
      "Differential (Rädergetriebe), Kreuzgelenke in der Lenksäule (Kurbelgetriebe), Gleichlaufgelenke in den Antriebsachsen (Kurvengetriebe).",
    quelle: "Übung 1, Zusatzaufgabe zu A 1.2, Folien 34–35",
  },
  {
    id: "gs-pkw-raeumlich",
    thema: "Getriebesystematik",
    frage: "Nenne Beispiele für räumliche Getriebe im Pkw und jeweils das Hauptbauelement.",
    antwort:
      "Radaufhängung (Kurbelgetriebe), Schaltmechanismus (Kurbelgetriebe), Lenkgetriebe und Lenksäule (Kurbel-Rädergetriebe).",
    quelle: "Übung 1, Zusatzaufgabe zu A 1.2, Folien 34–35",
  },
  {
    id: "gs-darstellungen",
    thema: "Getriebesystematik",
    frage: "Welche Darstellungsarten von Getrieben gibt es, nach Detaillierungsgrad geordnet?",
    antwort:
      "Kinematische Kette → Strukturbild → kinematisches Schema → technische Zeichnung (Detaillierungsgrad nimmt zu).",
    quelle: "Übung 1, Folie 23 (Antwort aus Übungsfolie; vgl. Übungsklausur 1, A 1 b: Strukturbilder)",
  },
  // ───────────────────────── Getriebesystematik: Gliedbezeichnungen ─────────────────────────
  {
    id: "gs-glied-kurbel",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist eine Kurbel (Buchstabe K)?",
    antwort: "Ein im Gestell gelagertes Glied mit zwei Drehgelenken, das relativ zum Gestell umlaufen kann.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glied-schwinge",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist eine Schwinge (Buchstabe S)?",
    antwort: "Ein im Gestell gelagertes Glied mit zwei Drehgelenken, das relativ zum Gestell nur schwingen kann.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glied-koppel",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist eine Koppel (Buchstabe P)?",
    antwort: "Jedes Glied, das nicht im Gestell gelagert ist.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glied-schleife",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist eine Schleife (Buchstabe L)?",
    antwort: "Ein im Gestell drehbar gelagertes Glied, das über ein Schubgelenk mit seinem Nachbarglied verbunden ist.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glied-schieber",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist ein Schieber (Buchstabe I)?",
    antwort: "Ein im Gestell schiebend gelagertes Glied, das über ein Drehgelenk mit seinem Nachbarglied verbunden ist.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glied-kreuzschieber",
    thema: "Getriebesystematik",
    frage: "Gliedbezeichnung nach VDI 2127: Was ist ein Kreuzschieber (Buchstabe Z)?",
    antwort: "Ein im Gestell schiebend gelagertes Glied, das über ein Schubgelenk mit seinem Nachbarglied verbunden ist.",
    quelle: "Übungsklausur 8, A 1 a; Probeklausur F16, A 1 a; Übung 1, Folie 27",
  },
  {
    id: "gs-glieder-funktion",
    thema: "Getriebesystematik",
    frage: "Wie heißen die Glieder nach ihrer Funktion im Übertragungsgetriebe und im Führungsgetriebe (z. B. für „Führungsglieder F“ und „Abtriebsglieder A“ kennzeichnen)?",
    antwort:
      "Übertragungsgetriebe: Antriebsglied (wird direkt motorisch oder von Hand bewegt), Abtriebsglied (seine Bewegung bestimmt die Funktion), Übertragungsglieder (dazwischen), Gestellglied.\nFührungsgetriebe: führende Glieder (angetrieben), geführte Glieder (ihre Position bestimmt die Funktion), Koppelglieder/Koppeln (dazwischen).\nDas Gestell ist das feste Bezugsglied mit dem gestellfesten x-y-Koordinatensystem.",
    quelle: "Übungsklausur 8, A 1 c; Probeklausur F16, A 1 c; Übung 1, Folien 25–26 (Antwort aus Übungsfolien)",
  },
  {
    id: "gs-gelenk",
    thema: "Getriebesystematik",
    frage: "Was ist ein Gelenk, und welche Gelenkarten kommen in den Strukturbildern vor?",
    antwort:
      "Ein Gelenk verbindet zwei Glieder und besteht aus einem Elementenpaar mit zueinander passenden Formen.\nArten: Drehgelenk (D), Schubgelenk (S), Drehschubgelenk, Kurvengelenk (K), Wälzgelenk (W); außerdem Kugel-, Kardan- und Schraubgelenk sowie Reibrad.\nDie relative Beweglichkeit wird durch Formschluss (Form des Elementenpaars) oder Kraftschluss (äußere Kräfte) aufrechterhalten.",
    quelle: "Übungsklausur 1, A 1 b (Lösungsblatt D/S/W/K); Übung 1, Folien 28–29; Vorlesungsumdruck Kap. 1.3 (Antwort aus Folien/Umdruck)",
  },
  // ───────────────────────── Getriebesystematik: Laufgrad ─────────────────────────
  {
    id: "lg-definition",
    thema: "Getriebesystematik",
    frage: "Was sagt der Laufgrad (Getriebefreiheitsgrad) eines Getriebes aus?",
    antwort:
      "Er ist die Anzahl der relativen Bewegungen, die man verhindern müsste, um alle Glieder des Getriebes bewegungsunfähig zu machen.\nIm Allgemeinen ist er die Anzahl der Glieder, die unabhängig voneinander angetrieben werden müssen, damit Zwanglauf entsteht (F = 2 → 2 Motoren).",
    quelle: "Übungsklausur 3, A 1 c; Übung 1, Folie 37",
  },
  {
    id: "lg-formel",
    thema: "Getriebesystematik",
    frage: "Wie lautet die Laufgradgleichung für ebene Getriebe? Erkläre die Parameter und wie der Laufgrad zustande kommt.",
    antwort:
      "F = 3·(n − 1) − 3·g + Σf_i\nn = Anzahl der Glieder, g = Anzahl der Gelenke, Σf_i = Summe der Gelenkfreiheitsgrade.\n• Jedes der n Glieder außer dem Gestell hat zunächst 3 Freiheitsgrade: 3·(n − 1).\n• Jedes Gelenk verbindet zwei Glieder und nimmt zunächst 3 Freiheitsgrade weg: −3·g.\n• Jedes Gelenk gibt mit seinen f_i Freiheitsgraden Beweglichkeit zurück: +Σf_i.\nDie Gleichung gilt für ebene und sphärische Getriebe.",
    quelle: "Übungsklausur 1, A 1 c; Übungsklausur 2, A 1 c; Übungsklausur 3, A 1 c; Übungsklausur 5, A 1 b; Übung 1, Folie 39",
  },
  {
    id: "lg-abhaengigkeit",
    thema: "Getriebesystematik",
    frage: "Wovon hängt der Laufgrad ab und wovon nicht?",
    antwort:
      "Er hängt ab von der Anzahl der Glieder, der Anzahl der Gelenke, der Summe der Gelenkfreiheiten f = Σf_i und damit von der Getriebestruktur.\nEr hängt nicht ab von den Getriebeabmessungen, der Funktion der Glieder und (im Prinzip) von der Art der Gelenke.",
    quelle: "Übung 1, Folie 38 (Antwort aus Übungsfolie)",
  },
  {
    id: "lg-sonderfaelle",
    thema: "Getriebesystematik",
    frage: "Welche Korrekturen kennt die vollständige Laufgradgleichung (identische Freiheitsgrade, passive Bindungen, Räderpaare)?",
    antwort:
      "F = 3·(n − 1) − 3·g + Σf_i + p + Σs_j − Σf_id\n• p: Räderpaare im Eingriff bilden passive Bindungen (Wälzgelenk f = 1, die Achsabstände sind fest). Roll-Gleit-Gelenke haben f = 2.\n• s_j: weitere passive Bindungen durch besondere Gelenkachsenlagen, besondere Gliedabmessungen oder überflüssige Starrheitsbedingungen; sie werden addiert.\n• f_id: identische Freiheitsgrade (z. B. eine Rolle, die sich drehen kann, ohne die übrigen Glieder zu bewegen); sie werden abgezogen.",
    quelle: "Übung 1, Folien 40–42 (Antwort aus Übungsfolien)",
  },
  {
    id: "lg-doppelte-gelenke",
    thema: "Getriebesystematik",
    frage: "Worauf musst du beim Zählen der Gelenke achten, wenn an einer Stelle mehr als zwei Glieder angelenkt sind oder Glieder starr verbunden sind?",
    antwort:
      "Ein Gelenk verbindet immer genau zwei Glieder. Treffen an einer Stelle drei Glieder zusammen, zählt das Gelenk doppelt (Beispiel: B verbindet 2–3 und 2–4).\nStarr verbundene Teile bilden ein Glied. Ein Gelenk, das wegen der starren Verbindung schon in einem anderen Teilgetriebe vorkommt, darf nicht doppelt gezählt werden.",
    quelle: "Klausurhinweise, Folie 38; Übung 1, A 1.3 b; Übungsklausur 1, A 1 d (Hinweis)",
  },
  {
    id: "lg-glieder-ergaenzen",
    thema: "Getriebesystematik",
    frage: "Mit wie vielen Gliedern n und Gelenken g hat ein ebenes Getriebe den Laufgrad F = 1, wenn jedes Gelenk f = 1 hat und g = n + 2 gilt?",
    antwort:
      "Mit f_i = 1 gilt Σf_i = g, also 3·(n − 1) − 3·g + g = 1 ⇔ 3·n − 2·g = 4.\nMit g = n + 2: 3·n − 2·(n + 2) = 4 ⇒ n = 8, g = 10.",
    quelle: "Übungsklausur 4, A 1 a",
  },
  // ───────────────────────── Getriebesystematik: Umlauffähigkeit ─────────────────────────
  {
    id: "um-begriffe",
    thema: "Getriebesystematik",
    frage: "Was bedeuten umlauffähig, totalschwingfähig und durchschlagfähig?",
    antwort:
      "Umlauffähig: Ein Glied kann relativ zu allen anderen beliebig oft umlaufen (2 Bewegungsbereiche).\nTotalschwingfähig: Alle Glieder können relativ zueinander nur schwingen (1 Bewegungsbereich).\nDurchschlagfähig: In mindestens einer Stellung (Verzweigungslage) sind bei vorgegebener Bewegung eines Gliedes zwei verschiedene Bewegungen der anderen Glieder möglich.",
    quelle: "Übung 2, Folien 4 und 9 (Antwort aus Übungsfolien; vgl. Übungsklausur 3, A 3 a; Übungsklausur 7, A 1 b)",
  },
  {
    id: "um-grashof",
    thema: "Getriebesystematik",
    frage: "Wie prüfst du mit der Regel von Grashof die Umlauffähigkeit (Viergelenk bzw. Schubkurbel)? Welches Glied läuft um?",
    antwort:
      "4 Drehgelenke: umlauffähig, wenn l_min + l_max < l′ + l″; gleich → durchschlagfähig; größer → totalschwingfähig.\n3 Drehgelenke + 1 Schubgelenk: umlauffähig, wenn l_min + e < l′ (e = Exzentrizität); gleich → durchschlagfähig; größer → totalschwingfähig.\n2 Dreh- + 2 Schubgelenke: für ε ≠ 0 immer umlauffähig.\nDas kürzeste Glied l_min läuft um. ÜK 3: l_AB = 11 mm ist am kürzesten, 11 + 53 < 32 + 53 → Glied AB ist umlauffähig. ÜK 7: l_min + e = 22 mm + 18 mm = 40 mm ≤ 44 mm = l′ → umlauffähig.",
    quelle: "Übungsklausur 3, A 3 a; Übungsklausur 7, A 1 b; Übung 2, Folie 9",
  },
  // ───────────────────────── Konstruktionsprozess ─────────────────────────
  {
    id: "kp-arbeitsschritte",
    thema: "Konstruktionsprozess",
    frage: "Nenne die 4 Arbeitsschritte bei der Entwicklung eines Getriebes von der Problemstellung bis zur Realisierung und was jeweils getan wird.",
    antwort:
      "1. Planen (Aufgabenstellung): Bewegungsaufgabe und Randbedingungen festlegen (z. B. Bauraum, Antriebskonzept elektrisch/hydraulisch/pneumatisch) → Anforderungsliste.\n2. Konzipieren (Struktursynthese): Struktur festlegen, also Art und Anzahl der Glieder und Gelenke; Prinziplösung auswählen.\n3. Entwerfen (Maßsynthese): kinematische Abmessungen festlegen (z. B. Lagen- und Totlagensynthese).\n4. Ausarbeiten (Bemessen und Gestalten): belastungs-, fertigungs- und montagegerecht auslegen, ergonomisch gestalten, Festigkeitsnachweis.\nDer Prozess ist iterativ: Zwischenergebnisse werden bewertet und Schritte wiederholt.",
    quelle:
      "Übungsumdruck, A 1.1; Übungsklausur 1, A 1 f; Übungsklausur 2, A 1 f; Vorlesungsumdruck Kap. 1.6 (Antwort zu A 1.1 aus Umdruck)",
  },
  {
    id: "kp-bauraum",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt wird der maximale Bauraum aufgestellt? Begründe.",
    antwort:
      "Planen (Aufgabenstellung): Es ist eine Anforderung. Der verfügbare Bauraum wird vorab in der Anforderungsliste festgelegt, also in der 1. Phase der Produktentwicklung.",
    quelle: "Übungsklausur 1, A 1 f; Übungsklausur 2, A 1 f",
  },
  {
    id: "kp-lagensynthese",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt werden Lagen- und Totlagensynthese durchgeführt? Begründe.",
    antwort: "Entwerfen (Maßsynthese): Dabei werden die kinematischen Abmessungen festgelegt.",
    quelle: "Übungsklausur 1, A 1 f",
  },
  {
    id: "kp-laenge-schwinge",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt wird die Länge einer Schwinge bestimmt? Begründe.",
    antwort: "Entwerfen (Maßsynthese): Dabei wird die kinematische Länge des Gliedes festgelegt.",
    quelle: "Übungsklausur 2, A 1 f",
  },
  {
    id: "kp-breite-kurvenscheibe",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt wird die Breite der Kurvenscheibe berechnet? Begründe.",
    antwort: "Ausarbeiten (Bemessen und Gestalten): Die Breite der Kurvenscheibe wird beim Festigkeitsnachweis berechnet.",
    quelle: "Übungsklausur 1, A 1 f",
  },
  {
    id: "kp-schichtung",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt wird die Schichtung der Getriebeglieder festgelegt? Begründe.",
    antwort:
      "Ausarbeiten (Bemessen und Gestalten): Die Schichtung beeinflusst die Bewegung des Getriebes nicht, muss aber in der Festigkeitsberechnung berücksichtigt werden.",
    quelle: "Übungsklausur 2, A 1 f",
  },
  {
    id: "kp-alternative-teilgetriebe",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt werden alternative Teilgetriebe aufgestellt? Begründe.",
    antwort:
      "Konzipieren (Struktursynthese): Alternative Teilgetriebe bieten eventuell andere Strukturen bzw. Lösungskonzepte für das Getriebe.",
    quelle: "Übungsklausur 1, A 1 f",
  },
  {
    id: "kp-gasdruckfeder",
    thema: "Konstruktionsprozess",
    frage: "In welchem Arbeitsschritt wird die Gasdruckfeder (Dachfenster) ausgewählt? Begründe.",
    antwort:
      "Beide Antworten sind richtig, wenn begründet:\n• Entwerfen (Maßsynthese): Die Auswahl legt den Maximalhub der Feder fest.\n• Ausarbeiten (Bemessen und Gestalten): Die Gasdruckfeder beeinflusst die Bewegung des Fensters nicht, die Auswahl hat aber Folgen für die Krafteinleitung.",
    quelle: "Übungsklausur 2, A 1 f",
  },
  {
    id: "kp-analyse-synthese",
    thema: "Konstruktionsprozess",
    frage: "Was versteht man unter Getriebesystematik, Getriebeanalyse und Getriebesynthese?",
    antwort:
      "Getriebesystematik: Methoden zur Klassifizierung von Getrieben.\nGetriebeanalyse: Untersuchung von Getrieben hinsichtlich ihrer Bewegung (Kinematik) oder der wirkenden Kräfte (Kinetostatik).\nGetriebesynthese: Entwicklung von Getrieben aus bekannten Aufbauelementen für vorgegebene Forderungen. Sie gliedert sich in Struktursynthese (Getriebestruktur), Maßsynthese (kinematische Abmessungen) und konstruktive Gestaltung.",
    quelle: "Übung 1, Folie 15 (Antwort aus Übungsfolie)",
  },
  // ───────────────────────── Lagensynthese ─────────────────────────
  {
    id: "ls-max-lagen",
    thema: "Lagensynthese",
    frage: "Wie viele Lagen eines Getriebegliedes kann man für ein viergliedriges Getriebe vorgeben, wenn vorher keine Gelenkpositionen festgelegt sind? Begründe.",
    antwort:
      "Höchstens 5 Lagen.\nBegründung: Je Gelenkpaar ergibt sich ein Gleichungssystem mit 10 Gleichungen (x und y) und 10 Unbekannten: x, y des Mittelpunkts (Gestellgelenk), x, y des Kreispunkts im bewegten Glied, Radius sowie die 5 Lagen des Verbindungsgliedes.\nOder: Die 4-Lagensynthese liefert Kreis- und Mittelpunktkurven für zugeordnete Koppel- und Gestellgelenke. Bei 5 Lagen bringt man je 2 Mittelpunkt- und 2 Kreispunktkurven aus jeweils 4 der 5 Lagen zum Schnitt. Das ergibt exakte Lösungen für das viergliedrige Getriebe.",
    quelle: "Übungsklausur 1, A 7 a",
  },
  {
    id: "ls-vorgehen-dreilagen",
    thema: "Lagensynthese",
    frage: "Wie gehst du bei der Dreilagensynthese vor, wenn ein fehlendes Gelenk (z. B. B oder A) gesucht ist?",
    antwort:
      "1. Gesuchtes Gelenk benennen (z. B. B).\n2. Die beiden Ebenen nennen, die es verbindet (z. B. DB und B0B).\n3. Bezugsebene wählen: die Ebene, deren drei relative Lagen bekannt sind (z. B. KD bzw. A0A). Fehlt dafür ein Punkt, ihn zuerst bestimmen (z. B. D als Schnitt zweier Kreise aus Hublängen und Länge KD).\n4. Den bekannten Punkt der anderen Ebene (z. B. B0 oder K) in die Bezugsebene übertragen (Lagen 2 und 3 nach Lage 1 zurückdrehen).\n5. Kreismittelpunktskonstruktion: Mittelsenkrechte der übertragenen Punkte schneiden → gesuchtes Gelenk. Dann die Längen abmessen.",
    quelle: "Übungsklausur 3, A 2 a und b (ML „Vorgehen“); Klausurhinweise, Folie 39",
  },
  {
    id: "ls-varianten-klausur",
    thema: "Lagensynthese",
    frage: "In welchen Varianten kommt die Dreilagensynthese laut Klausurhinweisen vor, und welches Hilfsmittel wird gestellt?",
    antwort:
      "Dreilagensynthese für drei allgemeine Gliedlagen, für drei Punkte einer Koppelkurve und für drei Punkte einer Übertragungsfunktion.\nTransparentpapier wird bei Bedarf in der Klausur gestellt. Auch Transparentblätter werden bewertet.",
    quelle: "Klausurhinweise, Folie 39; Übungsklausur 8, A 3 (Hinweis); Probeklausur F16, A 3",
  },
  // ───────────────────────── Totlagen ─────────────────────────
  {
    id: "tl-totlagen-definition",
    thema: "Totlagen",
    frage: "Wann befindet sich eine Kurbelschwinge in der äußeren bzw. inneren Totlage?",
    antwort:
      "Die Schwinge kehrt um, wenn B den größten bzw. kleinsten Abstand vom Kurbeldrehpunkt A_0 hat. Dann liegen Kurbel und Koppel in einer Linie.\nÄußere Totlage B_a: Strecklage, A_0B_a = l_1 + l_2.\nInnere Totlage B_i: Decklage, A_0B_i = l_2 − l_1.",
    quelle: "Vorlesungsumdruck Kap. 3.2, S. 207 (Antwort aus Umdruck; vgl. Übungsklausur 1, A 2 b „Deck- bzw. Strecklage“)",
  },
  {
    id: "tl-zeitverhaeltnis",
    thema: "Totlagen",
    frage: "Welche Bewegung (Hin- oder Rückweg) dauert bei konstanter Antriebswinkelgeschwindigkeit länger? Wie hängt das Zeitverhältnis mit φ_H zusammen?",
    antwort:
      "Bei konstantem ω verhalten sich die Zeiten wie die zugehörigen Kurbeldrehwinkel: t_R/t_H = φ_H/(360° − φ_H), wobei φ_H der Kurbelwinkel des betrachteten Weges ist.\nIst t_rück/t_hin = 1, sind beide Bewegungen gleich lang (φ_H = 180°).\nIst der Kurbelwinkel für den Rückweg C_a → C_i größer als 180°, dauert der Rückweg länger. ML ÜK 5: t_R/t_H = 1,54.",
    quelle: "Übungsklausur 5, A 4 a und d",
  },
  {
    id: "tl-ue-winkel-definition",
    thema: "Totlagen",
    frage: "Wie ist der Übertragungswinkel μ einer Kurbelschwinge definiert, und wo tritt μ_min auf?",
    antwort:
      "μ ist der spitze Winkel zwischen der Koppelgeraden AB und der Schwingengeraden B_0B (Antrieb an der Kurbel), also höchstens 90°.\nμ_min tritt in einer der beiden Gestelllagen der Kurbel auf (Kurbel in Deck- bzw. Strecklage mit dem Gestell):\nμ_min = arccos((l_2² + l_3² − (l_4 ± l_1)²)/(2·l_2·l_3)).\nNach dem Hilfsblatt liegt μ_min bei φ_H > 180° in der inneren, bei φ_H < 180° in der äußeren Gestelllage.",
    quelle: "Übungsklausur 1, A 2 b; Übungsklausur 2, A 2 b; Hilfsblatt 7 (Lage von μmin aus Hilfsblatt)",
  },
  {
    id: "tl-uebertragungsguenstig",
    thema: "Totlagen",
    frage: "Wie legst du mit der Alt'schen Totlagensynthese das übertragungsgünstigste Getriebe aus?",
    antwort:
      "Aus der Kurventafel (Hilfsblatt 7 bzw. dem Diagramm der Aufgabe) liest du zum Wertepaar φ_{H}, ψ_H ab:\n• an den ausgezogenen Kurven den größtmöglichen Minimalwert max μ_{min},\n• an den gestrichelten Kurven den Kurbelwinkel φ_A in der äußeren Totlage.\nDann konstruierst du die Kreise k_Aa und k_Ba. A_a und B_a sind die Schnittpunkte des freien Schenkels von φ_A (an A_0B_0 angetragen) mit diesen Kreisen.\nVorsicht: Nahe der Geraden φ_H = 180° + ψ_H versagt die Konstruktion (Sonderfall).\nZur Bestimmung von φ_H vorher eine kleine Skizze machen.",
    quelle: "Übungsklausur 7, A 4 c und d (ML nur Zahlenwerte); Verfahren aus Hilfsblatt 7; Klausurhinweise, Folie 40",
  },
  {
    id: "tl-skalieren",
    thema: "Totlagen",
    frage: "Ein fertig ausgelegtes Getriebe soll eine andere Schwingenlänge bekommen (z. B. B_0B = 440 mm statt 320 mm), A_0 darf auf der Gestellgeraden verschoben werden. Wie erhältst du die neuen Längen?",
    antwort:
      "Alle Längen mit demselben Faktor ähnlich vergrößern: k = 440/320 = 1,375. Winkel, φ_{H}, ψ_H und μ_min bleiben gleich.\nl_A0A,neu = 1,375 · 170 mm = 233,75 mm\nl_AB,neu = 1,375 · 430 mm = 591,25 mm\nl_A0B0,neu = 1,375 · 533 mm = 732,88 mm",
    quelle: "Übungsklausur 7, A 4 f",
  },
  {
    id: "tl-zweischlag",
    thema: "Totlagen",
    frage: "Ein Viergelenk (aus der Lagensynthese) soll nur einen Teil seiner Koppelkurve durchlaufen, d. h. der Schwingwinkel ist vorgegeben. Wie musst du die Struktur ändern, damit das bei konstanter Antriebsdrehzahl geht?",
    antwort:
      "Einen zusätzlichen Zweischlag vorschalten, der eine umlaufende Bewegung in eine Schwingbewegung übersetzt. Er wird mit der Totlagensynthese ausgelegt, z. B. Kurbel D_0D mit Koppel an der Schwinge A_0A.",
    quelle: "Übungsklausur 7, A 3 b",
  },
  {
    id: "tl-vereinzelung-totlagen",
    thema: "Totlagen",
    frage: "Eine Vereinzelungsscheibe (gelagert in B_0) nimmt Kugeln aus dem Sammelbehälter auf und legt sie aufs Band. Das Koppelgelenk B liegt gegenüber der Aussparung der Scheibe. In welcher Totlage wird aufgenommen, in welcher abgelegt?",
    antwort: "Aufnehmen in der inneren Totlage, Ablegen in der äußeren Totlage.",
    quelle: "Übungsklausur 7, A 4 a (Bild hier beschrieben)",
  },
  // ───────────────────────── Geschwindigkeiten ─────────────────────────
  {
    id: "gw-verfahren",
    thema: "Geschwindigkeiten",
    frage: "Welche Verfahren zur Geschwindigkeitsermittlung nennen die Klausurhinweise?",
    antwort:
      "Hilfsfigur zur Bestimmung der Momentan- und Relativpole, Satz von Euler, Satz der Relativgeschwindigkeiten, Satz von Mehmke, Satz von Burmester. In den Übungsklausuren kommen außerdem das Verfahren der gedrehten Geschwindigkeiten und die ϑ-Linie vor.",
    quelle: "Klausurhinweise, Folie 41; Übungsklausur 4, A 2; Übungsklausur 6, A 4",
  },
  // ───────────────────────── Beschleunigungen ─────────────────────────
  {
    id: "bs-beschleunigt-oder-gebremst",
    thema: "Beschleunigungen",
    frage: "Wie erkennst du, ob ein Punkt C beschleunigt oder abgebremst wird? Begründe.",
    antwort:
      "Vergleiche die Richtung von a_C mit der von v_C: Zeigt die Beschleunigung (ihr Anteil in Bahnrichtung) in Richtung von v_{C}, wird C beschleunigt, sonst abgebremst.\nML ÜK 5: Die Richtung von v_C ist gleich der von a_{C}, also wird C beschleunigt.",
    quelle: "Übungsklausur 5, A 5 b",
  },
  {
    id: "bs-tangential-null",
    thema: "Beschleunigungen",
    frage: "Warum hat der Kurbelpunkt A bei konstanter Antriebswinkelgeschwindigkeit nur eine Normalbeschleunigung?",
    antwort:
      "a_A = a_An + a_At mit |a_An| = ω_10² · A_0A (zeigt von A nach A_0) und a_At = α_10 · A_0A.\nBei ω_10 = konst. ist α_10 = 0, also a_At = 0. ÜK 1: |a_An| = 2² · 26,5 = 106 mm/s².",
    quelle: "Übungsklausur 1, A 5 b",
  },
  {
    id: "bs-klausur",
    thema: "Beschleunigungen",
    frage: "Welche Verfahren für Beschleunigungen sind klausurrelevant, und was wird außer der Zeichnung bewertet?",
    antwort:
      "Satz von Euler und Satz der Relativbeschleunigungen. Die Tabelle zur Ermittlung der Beschleunigungen wird bewertet: Grundgleichung, Betrag als Formel, Richtung, Wert, Länge in der Zeichnung. Also vollständig ausfüllen.",
    quelle: "Klausurhinweise, Folie 41; Übungsklausur 8, A 4 c; Probeklausur F16, A 4 c",
  },
  // ───────────────────────── Kurvengetriebe ─────────────────────────
  {
    id: "kg-zwanglaufsicherung",
    thema: "Kurvengetriebe",
    frage: "Ein Kurvengetriebe ist ohne Feder und ohne Nut gezeichnet, die Rolle liegt nur auf. Warum erfüllt es so seinen Zweck nicht? Nach welchen beiden Prinzipien kannst du es abändern? Nenne je ein konstruktives Beispiel.",
    antwort:
      "Die Zwanglaufsicherung fehlt.\nPrinzipien: Kraftschluss oder Formschluss.\nBeispiele: Federelement (Kraftschluss), Nutkurve (Formschluss).",
    quelle: "Übungsklausur 7, A 7 a",
  },
  {
    id: "kg-federkraft",
    thema: "Kurvengetriebe",
    frage: "Eine Rolle wird von einer Feder gegen die Kurvenscheibe gedrückt. Welche Art der kraftschlüssigen Zwanglaufsicherung liegt vor, und warum begrenzt sie die Betriebsdrehzahl?",
    antwort:
      "Zwanglaufsicherung durch Federkraft.\nIn beiden Übergangsbereichen entstehen durch die Beschleunigungen Trägheitskräfte. Ab einer bestimmten Beschleunigung ist die Federkraft kleiner als die Trägheitskraft, und die Rolle hebt von der Kurvenscheibe ab. Dann ist die Funktion nicht mehr gewährleistet.",
    quelle: "Übungsklausur 5, A 6 b und c",
  },
  {
    id: "kg-nutkurve",
    thema: "Kurvengetriebe",
    frage: "Eine Kurvenscheibe hat eine geschlossene Nut, deren Bahn sich überkreuzt (Schleife); darin läuft die Rolle eines Hebels. Wie heißt das Getriebe, welche Zwanglaufsicherung liegt vor, und welche Besonderheit hat es?",
    antwort:
      "Bezeichnung: Nutkurvengetriebe.\nZwanglaufsicherung: formschlüssig.\nBesonderheit: Die gesamte Übertragungsfunktion ist erst nach zwei Umdrehungen der Kurvenscheibe durchlaufen.",
    quelle: "Übungsklausur 6, A 6 a (Bild hier beschrieben)",
  },
  {
    id: "kg-aufbau-rollenstoessel",
    thema: "Kurvengetriebe",
    frage: "Eine Kurvenscheibe (Drehpunkt A_0) treibt über eine Rolle B einen gerade geführten Stößel (Nadelbarre) an; die Stößelachse geht nicht durch A_0. Nenne den Aufbau unter Berücksichtigung der Dreh- und Schubachsen.",
    antwort: "Kurvenscheibe mit Rollenstößel, exzentrisch (die Schubachse des Stößels ist gegenüber dem Drehpunkt A_0 versetzt).",
    quelle: "Übungsklausur 5, A 6 a (Bild hier beschrieben)",
  },
  {
    id: "kg-tellerstoessel",
    thema: "Kurvengetriebe",
    frage: "Eine Kurvenscheibe (Drehpunkt A_0) drückt direkt auf die ebene Fläche eines gerade geführten Stößels, ohne Rolle (Bindemaschine). Wie heißt das Kurvengetriebe?",
    antwort: "Kurvengetriebe mit Tellerstößel (Glieder: Kurvenscheibe 1, Stößel 2, Gestell 3;0; Antrieb φ, Abtrieb s).",
    quelle: "Übungsklausur 4, A 5 a (Bild hier beschrieben)",
  },
  {
    id: "kg-exzentrizitaet-null",
    thema: "Kurvengetriebe",
    frage: "Wann ist die Exzentrizität einer Schleife bzw. eines Stößels null?",
    antwort: "e = 0, wenn die Stößelachse (Schubachse) durch den Drehpunkt geht.",
    quelle: "Übungsklausur 2, A 6 a",
  },
  {
    id: "kg-f-p",
    thema: "Kurvengetriebe",
    frage: "Was unterscheidet ein F-Kurvengetriebe (Zentrifugal) von einem P-Kurvengetriebe (Zentripetal)? Woran erkennst du den Typ?",
    antwort:
      "Entscheidend ist, wohin sich der Eingriffsgliedpunkt B beim Hubanstieg bewegt:\n• vom Kurvenscheibendrehpunkt A_0 weg → F-Kurvengetriebe (Zentrifugal),\n• zu A_0 hin → P-Kurvengetriebe (Zentripetal).\nML ÜK 2: Zentripetal, weil sich der Rollenmittelpunkt beim Hubanstieg auf den Drehpunkt der Schleife zubewegt (im Ersatzgetriebe auf den Drehpunkt der Kurvenscheibe). Bei Gestellwechsel die relative Drehrichtung beachten.\nDer Grundkreisradius r_G des P-Kurvengetriebes ist stets größer als der des F-Kurvengetriebes.",
    quelle: "Übungsklausur 2, A 6 e; Übungsklausur 3, A 6 c; Vorlesungsumdruck Kap. 4.1.4, S. 260",
  },
  {
    id: "kg-arbeitsschritte",
    thema: "Kurvengetriebe",
    frage: "Nenne die vier Arbeitsschritte zur Auslegung eines Kurvengetriebes.",
    antwort:
      "1. Bewegungsaufgabe formulieren\n2. Übergangsfunktionen festlegen\n3. Kinematische Hauptabmessungen bestimmen\n4. Führungs- und Arbeitskurve der Kurvenscheibe ermitteln (laut Klausurhinweisen in der schriftlichen Klausur nicht relevant)",
    quelle: "Übungsklausur 6, A 6 b; Klausurhinweise, Folie 42",
  },
  {
    id: "kg-klausurthemen",
    thema: "Kurvengetriebe",
    frage: "Was ist laut Klausurhinweisen beim Thema Kurvengetriebe klausurrelevant, was nicht?",
    antwort:
      "Relevant: Kurvengetriebetyp, (normierte) Übergangsfunktion aufstellen, Kennwerte der normierten Übertragungsfunktion (C_{v}, C_{a}, C_{Mstat}, C_Mdyn …), Symmetrie einer Übergangsfunktion, Wendepunktverschiebung, Geschwindigkeiten ermitteln, Näherungsverfahren von Flocke.\nNicht relevant für die schriftliche Klausur: Ermittlung der Führungs- und Arbeitskurve.",
    quelle: "Klausurhinweise, Folie 42",
  },
  {
    id: "kg-stoss-ruckfrei",
    thema: "Kurvengetriebe",
    frage: "Die Übergangsfunktionen sollen stoß- und ruckfrei sowie symmetrisch sein. Welche Übergangsfunktionen kommen in Frage? Begründe.",
    antwort:
      "Polynome vom Grad ≥ 5 (z. B. 3-4-5-Polynom), die geneigte Sinuslinie und das modifizierte Beschleunigungstrapez.\nBegründung: Die Übergangsfunktionen 0. und 1. Ordnung haben an den Bereichsgrenzen (z_i = 0 und am Ende von φ_P bzw. φ_N) waagerechte Tangenten, also f′ = 0 und f″ = 0. Damit springen weder Geschwindigkeit (stoßfrei) noch Beschleunigung (ruckfrei). Stoßfrei = kein Geschwindigkeitssprung, ruckfrei = kein Beschleunigungssprung.",
    quelle: "Übungsklausur 5, A 6 e (Begründung sinngemäß; die ML spricht von „Maxima“ der Funktionen 0. und 1. Ordnung an den Bereichsgrenzen)",
  },
  {
    id: "kg-symmetrie",
    thema: "Kurvengetriebe",
    frage: "Ist die Hubanstiegsfunktion (z. B. Polynom 5. Grades für Rast-in-Rast) symmetrisch? Wie prüfst du das?",
    antwort:
      "Ja. Die Übergangsfunktionen auf Hilfsblatt 1 (3-4-5-Polynom, geneigte Sinuslinie …) sind zentralsymmetrisch zum Wendepunkt W.\nProbe mit der Symmetriebedingung f(1 − z) = 1 − f(z): einsetzen, Polynome ausschreiben (Pascal'sches Dreieck für (1 − z)^k), nach Exponenten sortieren, zusammenfassen. Stimmen beide Seiten überein, ist die Funktion symmetrisch.\nFür symmetrische Funktionen liegt das Maximum von f′ bei z = 0,5.",
    quelle: "Übung 11, A 7.1 b; Hilfsblatt 1 und 2; Klausurhinweise, Folie 42 (Antwort aus Übungsfolien/Hilfsblatt)",
  },
  {
    id: "kg-hubabstieg-einfach",
    thema: "Kurvengetriebe",
    frage: "Wie lassen sich die Werte der Hubabstiegsfunktion auf möglichst einfache Weise berechnen, wenn im Abstieg dieselbe Übergangsfunktion verwendet wird?",
    antwort:
      "Den Hubanstieg spiegeln: ψ(φ) = ψ_H · (1 − f(z)) mit z = φ/φ_{N}, also z. B. für das 3-4-5-Polynom ψ = ψ_H · (1 − 6z⁵ + 15z⁴ − 10z³).\nBei gleichen Übergangsfunktionen in Huban- und Hubabstieg gilt f_ab(z) = f_an(1 − z).",
    quelle: "Übung 11, A 7.1 c (Folie 28); Hilfsblatt 2 (Antwort aus Übungsfolie/Hilfsblatt)",
  },
  {
    id: "kg-wendepunktverschiebung",
    thema: "Kurvengetriebe",
    frage: "Wie erhältst du eine nicht symmetrische Übergangsfunktion (z. B. Wendepunkt bei λ = 0,75)?",
    antwort:
      "Durch Wendepunktverschiebung: Die symmetrische Grundfunktion wird in zwei Bereiche geteilt.\nBereich I (0 ≤ z ≤ λ): z̄ = z/(2λ), f(z) = 2λ · f(z̄)\nBereich II (λ ≤ z ≤ 1): z̄ = 0,5 + (z − λ)/(2(1 − λ)), f(z) = λ + 2(1 − λ)·(f(z̄) − 0,5)\nIn beiden Bereichen gilt f′(z) = f′(z̄): C_v bleibt gleich. f″ wird durch 2λ bzw. 2(1 − λ) geteilt: C_a wächst um den Faktor 1/(2λ) bzw. 1/(2(1 − λ)). Für unsymmetrische Funktionen gilt f(z) = 1 − f(1 − z) nicht mehr.",
    quelle: "Übungsklausur 3, A 6 c (λ = 0,75); Hilfsblatt 2; Klausurhinweise, Folie 42 (Antwort aus Hilfsblatt)",
  },
  {
    id: "kg-kennwerte-definition",
    thema: "Kurvengetriebe",
    frage: "Wie sind die kinematischen Kennwerte C_{v}, C_{a}, C_r definiert?",
    antwort:
      "C_v = (x_P/y_H) · (1/ẋ) · max|ẏ| = max|f′(z)|\nC_a = (x_P²/y_H) · (1/ẋ²) · max|ÿ| = max|f″(z)|\nC_r = (x_P³/y_H) · (1/ẋ³) · max|y⃛| = max|f‴(z)|\nAnwendung z. B.: max|ṡ| = C_v · s_H/φ_P · ω.",
    quelle: "Hilfsblatt 2 „Kinematische Kennwerte“; Übungsklausur 1, A 6 c; Übungsklausur 7, A 7 c (Antwort aus Hilfsblatt)",
  },
  {
    id: "kg-kennwerte-bedeutung",
    thema: "Kurvengetriebe",
    frage: "Auf welche Eigenschaften des Getriebes kannst du aus den Kennwerten schließen (z. B. aus dem Beschleunigungskennwert C_a)?",
    antwort:
      "C_a: Einfluss der Trägheitskräfte auf das Antriebsmoment. Kleineres C_a bedeutet geringere Massenkräfte und -momente (ML ÜK 7: C_a = 5,77 für das Polynom 5. Grades).\nC_v = C_Mstat kleiner: geringeres Antriebsmoment bei statischer Last (Feder-, Schwer-, Nutzkraft).\nC_r kleiner: geringere Neigung zur Schwingungsanregung.\nC_Mdyn = max|f′·f″| kleiner: geringeres Antriebsmoment infolge abtriebsseitiger Trägheitskräfte.",
    quelle: "Übungsklausur 7, A 7 d (Aussage zu Ca); übrige Kennwerte aus Vorlesungsumdruck Tabelle 4.1-1, S. 258",
  },
  {
    id: "kg-kennwerte-werte",
    thema: "Kurvengetriebe",
    frage: "Welche Kennwerte C_v und C_a haben die wichtigsten normierten Übergangsfunktionen (Hilfsblatt 1)?",
    antwort:
      "Quadratische Parabel: C_v = 2, C_a = 4 (C_r = ∞)\n2-3-Polynom: C_v = 1,5, C_a = 6 (C_r = ∞)\n3-4-5-Polynom: C_v = 1,88, C_a = 5,77, C_r = 60\n4-5-6-7-Polynom: C_v = 2,19, C_a = 7,51, C_r = 52,5\nGeneigte Sinuslinie: C_v = 2, C_a = 2π ≈ 6,28, C_r = 4π²\nModifiziertes Beschleunigungstrapez: C_v = 2, C_a = 4,89, C_r = 61,5",
    quelle: "Hilfsblatt 1.1/1.2 (Antwort aus Hilfsblatt; gebraucht in Übungsklausur 1, A 6 c; Übungsklausur 7, A 7 c; Übungsklausur 8, A 5 b)",
  },
  {
    id: "kg-sinus-oder-polynom-geschwindigkeit",
    thema: "Kurvengetriebe",
    frage: "Wäre die maximale Geschwindigkeit im Hubabstieg geringer, wenn statt des Polynoms 5. Grades eine geneigte Sinuslinie genommen würde? Begründe.",
    antwort:
      "Nein, sie wäre höher, denn C_v der geneigten Sinuslinie (2) ist größer als C_v des Polynoms 5. Grades (1,88). Es gilt max|ṡ| = C_v · s_H/φ_N · ω.\nML ÜK 7: max|ṡ| = 1,88 · 120 mm · 6 s⁻¹/(40° · 2π/360°) = 1938,9 mm/s.",
    quelle: "Übungsklausur 7, A 7 c",
  },
  {
    id: "kg-sinus-oder-polynom-moment",
    thema: "Kurvengetriebe",
    frage: "Geneigte Sinuslinie oder Polynom 5. Grades (3-4-5): Welche Übergangsfunktion ist besser für ein niedriges Antriebsmoment, z. B. das Motormoment eines Drehtischs? Begründe.",
    antwort:
      "Das Polynom 5. Grades.\nBei der geneigten Sinuslinie ist C_a größer (2π ≈ 6,28 statt 5,77). Damit wird die maximale Winkelbeschleunigung höher und folglich auch das maximale Moment M_max = J_red · max|φ̈|.\nAuch C_v (statische Last) ist beim Polynom kleiner (1,88 statt 2).",
    quelle:
      "Übungsklausur 8, A 5 c; Probeklausur F16, A 5 c; Klausurhinweise, Folie 32; Übung 11, A 7.4 b (dort ohne Musterlösung, Begründung über Kennwerte aus Hilfsblatt 1)",
  },
  {
    id: "kg-konstante-geschwindigkeit",
    thema: "Kurvengetriebe",
    frage: "Ein Abtriebsglied soll über den gesamten Hub s_H mit konstanter Geschwindigkeit fahren. Wie sieht die Übertragungsfunktion im Hubbereich aus, und wie groß ist v_konst?",
    antwort:
      "s(φ) ist im Übergangsbereich φ_P1 eine Gerade (lineare Funktion) von 0 bis s_H.\nv_konst = s_H/t_H mit t_H = φ_P1/ω_{10}, also v_konst = (s_H/φ_P1) · 2π · n_10.\nML ÜK 4: (20 mm − 5 mm)/(4π/3) · 2π · 0,2 s⁻¹ = 4,5 mm/s.",
    quelle: "Übungsklausur 4, A 5 b und c",
  },
  {
    id: "kg-mu-erfahrungswerte",
    thema: "Kurvengetriebe",
    frage: "Welche Erfahrungswerte gelten für den minimalen Übertragungswinkel μ_min bei Kurvengetrieben?",
    antwort:
      "μ_min ≥ 45° bei langsam laufenden Kurvengetrieben mit Rollenhebel (Antriebsdrehzahl n ≤ 30 min⁻¹).\nμ_min ≥ 60° bei Kurvengetrieben mit Rollenstößel und bei schnell laufenden Kurvengetrieben (n > 30 min⁻¹).\nML ÜK 3: n_10 = 14,32 min⁻¹ ≤ 30 min⁻¹ ⇒ μ_min ≥ 45°. ML ÜK 4 (Stößel): μ_min = 60°.",
    quelle: "Übungsklausur 3, A 6 c; Übungsklausur 4, A 5 d; Vorlesungsumdruck Kap. 4.1.4, S. 261–262",
  },
  {
    id: "kg-flocke",
    thema: "Kurvengetriebe",
    frage: "Wozu dient das Näherungsverfahren von Flocke, und welche Angaben braucht man dafür?",
    antwort:
      "Zweck: Es bestimmt die zulässigen Bereiche für den Kurvenscheibendrehpunkt A_{0}, damit ein möglichst kleiner Grundkreisradius r_G gewählt werden kann (kinematische Hauptabmessungen).\nErforderlich: Weg des Gelenks B am Abtriebsglied, Drehzahl der Kurvenscheibe, maximale Geschwindigkeiten in den Wendepunkten der Übertragungsfunktion und der minimal zulässige Übertragungswinkel (ergibt sich aus der Drehzahl).",
    quelle: "Übung 12, A 7.8 a; Übungsklausur 3, A 6 c; Übungsklausur 5, A 6 f",
  },
  // ───────────────────────── Elektromotoren ─────────────────────────
  {
    id: "em-motortypen",
    thema: "Elektromotoren",
    frage: "Nenne vier unterschiedliche Motortypen.",
    antwort: "1. Drehstrommotoren\n2. Wechselstrommotoren\n3. Elektronik- (EC-)Motoren\n4. Gleichstrommotoren",
    quelle: "Übungsklausur 3, A 7 a; Klausurhinweise, Folie 43",
  },
  {
    id: "em-statt-kurvengetriebe",
    thema: "Elektromotoren",
    frage: "Ein Kurvengetriebe erzeugt lange Rasten mit einem konstant umlaufenden Motor. Es soll wegen des Fertigungsaufwands durch einen passenden Motor ersetzt werden. Welche Motortypen kommen in Frage?",
    antwort: "Drehstrommotor, Schrittmotor (laut Musterlösung).",
    quelle: "Übungsklausur 6, A 7 a",
  },
  {
    id: "em-kennliniensteigung",
    thema: "Elektromotoren",
    frage: "Was gibt die Kennliniensteigung Δn/ΔM im Motordatenblatt an? Was bedeutet eine flache Kennlinie?",
    antwort:
      "Sie ist ein Maß für die Stärke des Motors.\nFlache Kennlinie: starker Motor. Die Drehzahl n fällt nur schwach ab, wenn das Drehmoment zunimmt.",
    quelle: "Übungsklausur 3, A 7 d",
  },
  {
    id: "em-kennlinie-begriffe",
    thema: "Elektromotoren",
    frage: "Skizziere die Drehzahl-Drehmoment-Kennlinie eines Gleichstrommotors (Nebenschluss). Wo liegen Leerlaufdrehzahl n_{0}, Haltemoment (Anhaltemoment) M_{H}, Anlaufstrom I_A und die Kennliniensteigung?",
    antwort:
      "Die Kennlinie ist eine linear fallende Gerade im n-M-Diagramm.\nn_0: Schnittpunkt mit der n-Achse (M = 0, Leerlauf).\nM_H: Schnittpunkt mit der M-Achse (n = 0, Motor steht).\nKennliniensteigung: Δn/ΔM, als Steigungsdreieck eintragen.\nI_A: Anlaufstrom bei n = 0 auf der linear steigenden Stromgeraden I(M), also beim Haltemoment.\nRechnen: n = n_0 − (n_0/M_H)·M. n_0 ändert sich mit der Spannung (k_n = n_0/U_Nenn), die Steigung bleibt gleich.",
    quelle:
      "Übungsklausur 5, A 2 c; Übungsklausur 8, A 5 e und f; Probeklausur F16, A 5 e und f; Klausurhinweise, Folien 35–36 (Lage von IA aus der Diagramm-Musterlösung abgelesen)",
  },
  {
    id: "em-motorauswahl",
    thema: "Elektromotoren",
    frage: "Nach welchem Kriterium wählst du aus einer Motorliste den ausreichenden Motor aus, wenn P_M und M_Nenn berechnet sind?",
    antwort:
      "Leistung und Nenndrehmoment des Motors müssen beide mindestens so groß sein wie gefordert.\nÜK 4 (P_M = 8,4 kW, M_Nenn = 55 Nm): Motor 3 (11 kW, 71,59 Nm). Motor 1 hat zu wenig Leistung und Moment, Motor 2 zu wenig Leistung (7,5 kW), Motor 4 zu wenig Moment (48,89 Nm).\nÜK 7 (84 kW, 550 Nm): Motor 4 (110 kW, 715,9 Nm). Motor 3 und 5 haben zu wenig Moment, Motor 1 und 2 zu wenig Leistung.",
    quelle: "Übungsklausur 4, A 6 b; Übungsklausur 7, A 8 b",
  },
  {
    id: "em-uebersetzung-moment",
    thema: "Elektromotoren",
    frage: "Wie hängen Drehzahlen und Momente über die Übersetzung und den Wirkungsgrad zusammen (mehrstufiges Getriebe)?",
    antwort:
      "i = ω_an/ω_ab = M_ab/(M_an · η)\nZweistufig: ω_an = ω_ab · i_1 · i_2 und M_an = M_ab/(i_1 · i_2 · η_1 · η_2).\nML ÜK 3: M_an = 0,5 Nm/(9 · 4 · 0,8²) = 21,7 mNm, n_an = 60 min⁻¹ · 36 = 2160 min⁻¹.",
    quelle: "Übungsklausur 3, A 7 b; Klausurhinweise, Folie 43",
  },
  {
    id: "em-getriebe-warum",
    thema: "Elektromotoren",
    frage: "Warum setzt man zwischen Motor und Drehplatte ein Getriebe (Übersetzung ins Langsame)?",
    antwort:
      "Motoren bringen im Allgemeinen bei hoher Drehzahl ein vergleichsweise geringes Moment auf. Das Getriebe senkt das nötige Motormoment (M_Mot = M_Last/(i·η)) und erhöht dafür die Motordrehzahl (φ̇_Mot = i · φ̇_Last).\nML ÜK 8: i = 11,1 Nm/(1,2 Nm · 0,9) = 10,28 → ganzzahlig i = 11.",
    quelle: "Übungsklausur 8, A 5 d; Probeklausur F16, A 5 d; Klausurhinweise, Folie 34",
  },
];
