/**
 * Kleine Antriebsrechnungen aus den Übungsklausuren:
 *  - getriebeStufen: Abtriebsmoment/-drehzahl über ein- oder zweistufiges Getriebe auf den Motor (ÜK 3, A 7 b)
 *  - traegheit: Massenträgheit auf die Motorwelle reduzieren (E_kin = const), M_max = J_ges·α,
 *    P_max = M·ω, neue Übersetzung für ein kleineres Motormoment (ÜK 6, A 7 b–d; Formel ÜK 4 A 6 a, ÜK 7 A 8 a)
 *  - motorwahl: Motor aus einer Tabelle wählen (Leistung UND Nenndrehmoment reichen) (ÜK 4 A 6 b, ÜK 7 A 8 b)
 */
import type { Aufgabentyp, Feld, Shape, Solution, Step, Werte } from "../types";
import { zahl, wahl } from "../types";
import { umbrechen, z, zu } from "./zahl";
import { P } from "./diagramm";

const PI = Math.PI;
const ok = (b: boolean) => (b ? "✓" : "✗");
const fertig = (steps: Step[], werte: { name: string; wert: string }[]): Solution => {
  for (const st of steps) st.rechnung = umbrechen(st.rechnung);
  return { steps, results: [], lengths: [], werte };
};

// ---------- Getriebestufen ----------

/** Kette Motor → Stufe 1 → Stufe 2 → Abtrieb als Kästchen. */
function kette(n: number): Shape[] {
  const out: Shape[] = [];
  const namen = ["Motor", ...Array.from({ length: n }, (_, k) => `Getriebe ${k + 1}`), "Abtrieb"];
  namen.forEach((t, k) => {
    const x = k * 34;
    out.push({ t: "poly", pts: [P(x, 0), P(x + 24, 0), P(x + 24, 12), P(x, 12)], role: k === 0 ? "result" : "given", closed: true });
    out.push({ t: "text", p: P(x + 12, 6), text: t, role: "given", size: 0.4 });
    if (k < namen.length - 1) out.push({ t: "arrow", a: P(x + 24, 6), b: P(x + 34, 6), role: "help" });
  });
  return out;
}

export const getriebeStufen: Aufgabentyp = {
  id: "getriebe-stufen",
  titel: "Getriebestufen: Moment und Drehzahl am Motor",
  text: "Aus Moment und Drehzahl am Abtrieb das nötige Motormoment und die Motordrehzahl über ein- oder zweistufige Getriebe mit Wirkungsgrad (Übungsklausur 3, A 7 b).",
  felder: (w: Werte): Feld[] => {
    const zwei = wahl(w, "stufen", "2") === "2";
    return [
      { key: "Mab", kind: "zahl", label: "Moment am Abtrieb M_ab", einheit: "Nm", standard: 0.5 },
      { key: "nab", kind: "zahl", label: "Drehzahl am Abtrieb n_ab", einheit: "min⁻¹", standard: 60 },
      { key: "stufen", kind: "wahl", label: "Getriebestufen", standard: "2", optionen: [{ wert: "1", text: "eine Stufe" }, { wert: "2", text: "zwei Stufen hintereinander" }] },
      { key: "i1", kind: "zahl", label: "Übersetzung i₁ (n_an/n_ab)", standard: 9 },
      { key: "eta1", kind: "zahl", label: "Wirkungsgrad η₁", einheit: "%", standard: 80 },
      ...(zwei
        ? ([
            { key: "i2", kind: "zahl", label: "Übersetzung i₂", standard: 4 },
            { key: "eta2", kind: "zahl", label: "Wirkungsgrad η₂", einheit: "%", standard: 80 },
          ] as Feld[])
        : []),
    ];
  },
  loese: (w) => {
    const Mab = zahl(w, "Mab"), nab = zahl(w, "nab");
    const zwei = wahl(w, "stufen", "2") === "2";
    const i = [zahl(w, "i1"), ...(zwei ? [zahl(w, "i2")] : [])];
    const eta = [zahl(w, "eta1") / 100, ...(zwei ? [zahl(w, "eta2") / 100] : [])];
    if (!(Mab > 0 && nab > 0)) return { steps: [], results: [], lengths: [], error: "Moment und Drehzahl am Abtrieb müssen größer als 0 sein." };
    if (i.some((x) => !(x > 0)) || eta.some((x) => !(x > 0 && x <= 1))) return { steps: [], results: [], lengths: [], error: "Übersetzungen > 0 und Wirkungsgrade zwischen 0 und 100 % eingeben." };
    const iG = i.reduce((a, b) => a * b, 1), etaG = eta.reduce((a, b) => a * b, 1);
    const nan = nab * iG, Man = Mab / (iG * etaG);
    const Pab = (Mab * 2 * PI * nab) / 60, Pan = (Man * 2 * PI * nan) / 60;
    const steps: Step[] = [];
    const iT = i.map((_x, k) => `i${"₁₂"[k]}`).join("·");
    const eT = eta.map((_x, k) => `η${"₁₂"[k]}`).join("·");
    const fokus = [P(-4, -6), P(34 * (i.length + 1) + 28, 18)];
    steps.push({
      chip: "Drehzahl",
      title: "Antriebsdrehzahl: n_ab mal alle Übersetzungen",
      text: [
        "i = ω_an/ω_ab. Bei mehreren Stufen hintereinander multiplizieren sich die Übersetzungen (z. B. ω₁₀ = ω₂₀·i₁·i₂).",
        "Vom Abtrieb zurück zum Motor rechnen: Die Drehzahl steigt mit i.",
      ],
      rechnung: [`n_an = n_ab·${iT} = ${z(nab)} min⁻¹ · ${i.map((x) => z(x)).join(" · ")} = ${zu(nan, "min⁻¹", 4)}`],
      shapes: kette(i.length),
      tools: [],
      focus: fokus,
    });
    steps.push({
      chip: "Moment",
      title: "Antriebsmoment: M_ab durch i·η jeder Stufe",
      text: [
        "i = M_ab/(M_an·η). Das Moment fällt mit i, die Verluste (η < 1) muss der Motor zusätzlich aufbringen – darum wird durch η geteilt.",
      ],
      rechnung: [
        `M_an = M_ab/(${iT}·${eT}) = ${z(Mab)} Nm / (${z(iG)} · ${z(etaG, 3)}) = ${zu(Man * 1000, "mNm")}`,
        `Kontrolle Leistung: P_ab = ${zu(Pab, "W")}, P_an = ${zu(Pan, "W")}, P_ab/P_an = ${z(Pab / Pan, 3)} = η_ges`,
      ],
      shapes: kette(i.length),
      tools: [],
      focus: fokus,
    });
    steps.push({
      chip: "Motor",
      title: "Betriebspunkt im Kennlinienfeld prüfen",
      text: [
        `Trage den Betriebspunkt (M = ${zu(Man * 1000, "mNm")} | n = ${zu(nan, "min⁻¹", 4)}) ins Kennlinienfeld des Motors ein.`,
        "Der Motor passt, wenn der Punkt im Dauerbetriebsbereich liegt (links vom Nennmoment, unter der Kennlinie bei Nennspannung).",
      ],
      rechnung: [],
      shapes: [],
      tools: [],
      focus: [],
    });
    return fertig(steps, [
      { name: "i_ges", wert: z(iG) },
      { name: "η_ges", wert: z(etaG, 3) },
      { name: "M_an", wert: zu(Man * 1000, "mNm") },
      { name: "n_an", wert: zu(nan, "min⁻¹", 4) },
    ]);
  },
  beispiele: [
    {
      id: "uk3-a7",
      titel: "Übungsklausur 3, Aufgabe 7 b",
      text: "M_ab = 0,5 Nm bei n_ab = 60 min⁻¹, i_Getr.1 = 9, i_Getr.2 = 4, η₁ = η₂ = 0,8. Musterlösung: M_an = M_ab/(i₁·i₂·η²) = 21,7 mNm, n_an = 2160 min⁻¹; 7 c: Der RE 25 (10 W) kann verwendet werden (Betriebspunkt im Kennlinienfeld).",
      werte: { Mab: 0.5, nab: 60, stufen: "2", i1: 9, eta1: 80, i2: 4, eta2: 80 },
    },
  ],
};

// ---------- Reduziertes Trägheitsmoment ----------

export const traegheit: Aufgabentyp = {
  id: "traegheit",
  titel: "Trägheit reduzieren → Moment, Leistung, Übersetzung",
  text: "Massenträgheitsmomente über E_kin = const auf die Motorwelle reduzieren, M_max = J_ges·α, P_max = M_max·ω und die neue Übersetzung für ein kleineres Motormoment (Übungsklausur 6, A 7; Formel wie ÜK 4 A 6 a und ÜK 7 A 8 a).",
  felder: (_w: Werte): Feld[] => [
    { key: "JM", kind: "zahl", label: "Motor J_M", einheit: "kg·m²", standard: 5e-4, hint: "5·10⁻⁴ = 0,0005" },
    { key: "J1", kind: "zahl", label: "weitere Trägheit auf der Motorwelle J₁ (Ritzel)", einheit: "kg·m²", standard: 0 },
    { key: "J23", kind: "zahl", label: "Zwischenwelle J₂ + J₃", einheit: "kg·m²", hint: "0 bei einstufigem Getriebe", standard: 0 },
    { key: "i12", kind: "zahl", label: "Übersetzung der 1. Stufe i₁₂", hint: "nur für die Zwischenwelle", standard: 1 },
    { key: "Jab", kind: "zahl", label: "Abtriebswelle J₄ + J_Last (Kurvenscheibe, Trommel, Kran …)", einheit: "kg·m²", standard: 2.5 },
    { key: "iG", kind: "zahl", label: "Gesamtübersetzung i_G (Motor → Abtrieb)", standard: 7 },
    { key: "m", kind: "zahl", label: "Masse am Seil m (Seiltrommel)", einheit: "kg", hint: "0 = keine", standard: 0 },
    { key: "DT", kind: "zahl", label: "Trommeldurchmesser D_T", einheit: "m", standard: 0 },
    { key: "alpha", kind: "zahl", label: "Winkelbeschleunigung des Motors α_M", einheit: "1/s²", standard: 1000 },
    { key: "nM", kind: "zahl", label: "Motordrehzahl n_M", einheit: "min⁻¹", standard: 2000 },
    { key: "Mneu", kind: "zahl", label: "kleineres Motormoment M_neu (für neue Übersetzung)", einheit: "Nm", hint: "0 = nicht gefragt", standard: 40 },
  ],
  loese: (w) => {
    const JM = zahl(w, "JM"), J1 = zahl(w, "J1"), J23 = zahl(w, "J23"), i12 = zahl(w, "i12", 1);
    const Jab = zahl(w, "Jab"), iG = zahl(w, "iG"), m = zahl(w, "m"), DT = zahl(w, "DT");
    const al = zahl(w, "alpha"), nM = zahl(w, "nM"), Mneu = zahl(w, "Mneu");
    if (!(iG > 0) || (J23 > 0 && !(i12 > 0))) return { steps: [], results: [], lengths: [], error: "Die Übersetzungen müssen größer als 0 sein." };
    if ([JM, J1, J23, Jab, m, DT].some((x) => x < 0)) return { steps: [], results: [], lengths: [], error: "Trägheiten, Masse und Durchmesser dürfen nicht negativ sein." };
    const red23 = J23 > 0 ? J23 / (i12 * i12) : 0;
    const redAb = Jab / (iG * iG);
    const redM = m > 0 && DT > 0 ? (m * DT * DT) / (4 * iG * iG) : 0;
    const Jred = red23 + redAb + redM;
    const Jges = JM + J1 + Jred;
    const omM = (2 * PI * nM) / 60;
    const Mmax = Jges * al;
    const Pmax = Mmax * omM;
    const steps: Step[] = [];
    const werte: { name: string; wert: string }[] = [];
    steps.push({
      chip: "b) Rechnung",
      title: "Reduziertes Trägheitsmoment über die kinetische Energie",
      text: [
        "E_kin = const: ½·J_red·ω_M² = ½·J·ω², also J_red = J·(ω/ω_M)² = J/i². Jede Welle mit dem Quadrat ihrer Übersetzung zum Motor teilen.",
        m > 0 && DT > 0 ? "Masse am Seil: ½·m·v_T² mit v_T = ω_T·D_T/2 → m·D_T²/(4·i_G²)." : "Alles, was direkt auf der Motorwelle sitzt (J_M, J₁), zählt unverändert.",
      ],
      rechnung: [
        ...(J23 > 0 ? [`(J₂ + J₃)/i₁₂² = ${z(J23)} kgm² / ${z(i12)}² = ${zu(red23, "kgm²")}`] : []),
        `J_red,ab = J_ab/i_G² = ${z(Jab)} kgm² / ${z(iG)}² = ${zu(redAb, "kgm²")}`,
        ...(redM > 0 ? [`m·D_T²/(4·i_G²) = ${z(m)} kg · (${z(DT)} m)² / (4 · ${z(iG)}²) = ${zu(redM, "kgm²")}`] : []),
        `J_ges = J_M + J₁ + J_red = ${z(JM)} + ${z(J1)} + ${z(Jred)} = ${zu(Jges, "kgm²")}`,
      ],
      shapes: [],
      tools: [],
      focus: [],
    });
    werte.push({ name: "J_red", wert: zu(Jred, "kgm²") }, { name: "J_ges", wert: zu(Jges, "kgm²") });
    steps.push({
      chip: "c) Rechnung",
      title: "Maximales Moment und maximale Leistung",
      text: ["Beim Beschleunigen muss der Motor die gesamte Trägheit mit α_M beschleunigen: M = J_ges·α_M. Die Leistung ist P = M·ω_M mit ω_M = 2π·n_M/60."],
      rechnung: [
        `M_max = J_ges·α_M = ${z(Jges)} kgm² · ${z(al)} s⁻² = ${zu(Mmax, "Nm")}`,
        `P_max = M_max·2π·n_M/60 = ${z(Mmax)} Nm · ${z(omM, 4)} s⁻¹ = ${zu(Pmax / 1000, "kW", 5)}`,
        `allgemein: P_M = α_M·ω_M·[J_M + J₁ + (J₂ + J₃)/i₁₂² + (J₄ + J_Last)/i_G² + m·D_T²/(4·i_G²)]`,
      ],
      shapes: [],
      tools: [],
      focus: [],
    });
    werte.push({ name: "M_max", wert: zu(Mmax, "Nm") }, { name: "P_max", wert: zu(Pmax / 1000, "kW", 5) });
    if (Mneu > 0 && J23 === 0 && m === 0) {
      // α_neu = α_M·i_neu/i_G; M_neu = (J_M + J₁ + J_ab/i_neu²)·α_neu → (J_M+J₁)·α_M·i² − M_neu·i_G·i + J_ab·α_M = 0
      const a = (JM + J1) * al, b = -Mneu * iG, c = Jab * al;
      const D = b * b - 4 * a * c;
      if (D < 0 || a === 0) {
        steps.push({ chip: "d) Rechnung", title: "Keine Übersetzung möglich", text: [`Mit M_neu = ${zu(Mneu, "Nm")} gibt es keine reelle Lösung – das Moment reicht bei keiner Übersetzung.`], rechnung: [`Diskriminante = ${z(D)} < 0`], shapes: [], tools: [], focus: [] });
      } else {
        const r1 = (-b + Math.sqrt(D)) / (2 * a), r2 = (-b - Math.sqrt(D)) / (2 * a);
        steps.push({
          chip: "d) Rechnung",
          title: "Neue Übersetzung für das kleinere Motormoment",
          text: [
            "Die Kurvenscheibe soll sich gleich bewegen (α_KS bleibt), der Motor dreht mit der neuen Übersetzung schneller: α_neu = α_M·i_neu/i_Getriebe.",
            "Einsetzen in M_neu = (J_M + J_KS/i_neu²)·α_neu gibt eine quadratische Gleichung in i_neu – mit der p-q-Formel lösen.",
          ],
          rechnung: [
            `J_KS = i_neu²·(M_neu/α_neu − J_M),  α_neu = α_M·i_neu/i_Getriebe`,
            `0 = i_neu²·J_M·α_M − i_neu·M_neu·i_Getriebe + J_KS·α_M`,
            `0 = ${z(a)}·i² − ${z(-b)}·i + ${z(c)}`,
            `i_neu,1 = ${z(r1, 4)},  i_neu,2 = ${z(r2, 3)}`,
          ],
          shapes: [],
          tools: [],
          focus: [],
        });
        werte.push({ name: "i_neu,1", wert: z(r1, 4) }, { name: "i_neu,2", wert: z(r2, 3) });
      }
    }
    return fertig(steps, werte);
  },
  beispiele: [
    {
      id: "uk6-a7",
      titel: "Übungsklausur 6, Aufgabe 7 b–d",
      text: "J_M = 5·10⁻⁴ kgm², i_Getriebe = 7, J_KS = 2,5 kgm², n_M = 2000 min⁻¹, α = 10³ s⁻², M_neu = 40 Nm. Musterlösung: J_red,KS = 0,0510 kgm², J_ges = 0,0515 kgm², M_max = 51,5 Nm, P_max = 10,786 kW, i_neu,1 = 550,9, i_neu,2 = 9,07.",
      werte: { JM: 5e-4, J1: 0, J23: 0, i12: 1, Jab: 2.5, iG: 7, m: 0, DT: 0, alpha: 1000, nM: 2000, Mneu: 40 },
    },
  ],
};

// ---------- Motorwahl aus Tabelle ----------

const MOTOR_STD: [number, number, number, number][] = [
  [4, 750, 53.06, 105], [7.5, 1000, 73.84, 118], [11, 1500, 71.59, 118], [15, 3000, 48.89, 110], [0, 0, 0, 0],
];

export const motorwahl: Aufgabentyp = {
  id: "motorwahl",
  titel: "Motor aus einer Tabelle wählen",
  text: "Welcher Motor reicht? Leistung UND Nenndrehmoment müssen mindestens so groß sein wie gefordert; unter den passenden den leichtesten nehmen (Übungsklausur 4, A 6 b; Übungsklausur 7, A 8 b).",
  felder: (w: Werte): Feld[] => {
    const n = Number(wahl(w, "anzahl", "4"));
    const f: Feld[] = [
      { key: "PM", kind: "zahl", label: "geforderte Leistung P_M", einheit: "kW", standard: 8.4 },
      { key: "MN", kind: "zahl", label: "gefordertes Nenndrehmoment M_Nenn", einheit: "Nm", standard: 55 },
      { key: "anzahl", kind: "wahl", label: "Anzahl Motoren in der Tabelle", standard: "4", optionen: ["2", "3", "4", "5"].map((x) => ({ wert: x, text: x })) },
    ];
    for (let k = 1; k <= n; k++) {
      const d = MOTOR_STD[k - 1];
      f.push(
        { key: `P${k}`, kind: "zahl", label: `Motor ${k}: Leistung`, einheit: "kW", standard: d[0] },
        { key: `n${k}`, kind: "zahl", label: `Motor ${k}: Nenndrehzahl`, einheit: "min⁻¹", standard: d[1] },
        { key: `M${k}`, kind: "zahl", label: `Motor ${k}: Nenndrehmoment`, einheit: "Nm", standard: d[2] },
        { key: `m${k}`, kind: "zahl", label: `Motor ${k}: Gewicht`, einheit: "kg", standard: d[3] },
      );
    }
    return f;
  },
  loese: (w) => {
    const PM = zahl(w, "PM"), MN = zahl(w, "MN");
    const n = Number(wahl(w, "anzahl", "4"));
    if (!(PM > 0 && MN > 0)) return { steps: [], results: [], lengths: [], error: "Leistung und Moment müssen größer als 0 sein." };
    const mot = Array.from({ length: n }, (_, k) => ({ nr: k + 1, P: zahl(w, `P${k + 1}`), n: zahl(w, `n${k + 1}`), M: zahl(w, `M${k + 1}`), m: zahl(w, `m${k + 1}`) }));
    const passt = mot.filter((x) => x.P >= PM && x.M >= MN);
    const best = passt.reduce<(typeof mot)[number] | undefined>((b, x) => (!b || x.m < b.m || (x.m === b.m && x.P < b.P) ? x : b), undefined);
    const steps: Step[] = [{
      chip: "Anforderung",
      title: "Was muss der Motor können?",
      text: [
        "Aus Teil a: P_M = M_M·ω_M = J_ges·α_M·ω_M. Dazu gehört ein Nenndrehmoment, das der Motor dauerhaft liefern muss.",
        "Ein Motor reicht nur, wenn seine Nennleistung UND sein Nenndrehmoment mindestens so groß sind.",
      ],
      rechnung: [`P_M = ${zu(PM, "kW")}`, `M_Nenn = ${zu(MN, "Nm")}`],
      shapes: [],
      tools: [],
      focus: [],
    }, {
      chip: "b) Auswahl",
      title: "Leistung und Moment vergleichen",
      text: [
        `Gefordert: P ≥ ${zu(PM, "kW")} und M_Nenn ≥ ${zu(MN, "Nm")}. Beide Bedingungen müssen gleichzeitig erfüllt sein – ein starker, aber schnell drehender Motor kann zu wenig Moment haben.`,
        "Kontrolle: P = M·2π·n/60 – Leistung, Nenndrehzahl und Moment der Tabelle passen zusammen.",
      ],
      rechnung: mot.map((x) => `Motor ${x.nr}: ${z(x.P)} kW ${ok(x.P >= PM)}, ${z(x.M, 4)} Nm ${ok(x.M >= MN)}  (M·ω = ${z((x.M * 2 * PI * x.n) / 60000, 3)} kW)`),
      shapes: [],
      tools: [],
      focus: [],
    }];
    steps.push({
      chip: "Ergebnis",
      title: best ? `Motor ${best.nr}` : "Kein Motor reicht",
      text: [best ? `Motor ${best.nr}, da Leistung und Moment ausreichend groß sind${passt.length > 1 ? ` (von den passenden Motoren ${passt.map((x) => x.nr).join(", ")} der leichteste)` : ""}.` : "Kein Motor der Tabelle erfüllt beide Bedingungen."],
      rechnung: [],
      shapes: [],
      tools: [],
      focus: [],
    });
    return fertig(steps, [
      { name: "geeignet", wert: passt.length ? passt.map((x) => `Motor ${x.nr}`).join(", ") : "keiner" },
      { name: "Wahl", wert: best ? `Motor ${best.nr}` : "keiner" },
    ]);
  },
  beispiele: [
    {
      id: "uk4-a6",
      titel: "Übungsklausur 4, Aufgabe 6 b",
      text: "Seiltrommel: P_M = 8,4 kW, M_Nenn = 55 Nm, vier Motoren laut Tabelle. Musterlösung: Motor 3, da Leistung und Moment ausreichend groß sind.",
      werte: { PM: 8.4, MN: 55, anzahl: "4", P1: 4, n1: 750, M1: 53.06, m1: 105, P2: 7.5, n2: 1000, M2: 73.84, m2: 118, P3: 11, n3: 1500, M3: 71.59, m3: 118, P4: 15, n4: 3000, M4: 48.89, m4: 110 },
    },
    {
      id: "uk7-a8",
      titel: "Übungsklausur 7, Aufgabe 8 b",
      text: "Kran: P_M = 84 kW, M_Nenn = 550 Nm, fünf Motoren laut Tabelle. Musterlösung: Motor 4, da Leistung und Moment ausreichend groß sind.",
      werte: { PM: 84, MN: 550, anzahl: "5", P1: 40, n1: 750, M1: 530.6, m1: 205, P2: 73, n2: 1000, M2: 738.4, m2: 210, P3: 90, n3: 1750, M3: 504.2, m3: 215, P4: 110, n4: 1500, M4: 715.9, m4: 218, P5: 150, n5: 3000, M5: 488.9, m5: 230 },
    },
  ],
};
