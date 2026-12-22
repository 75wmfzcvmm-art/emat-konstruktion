/** Querprüfung über alle Kapitel: jedes Beispiel ist vollständig, lösbar und zeichnet nur endliche Koordinaten. */
import { describe, it, expect } from "vitest";
import { KAPITEL } from "./index";
import { fehlend } from "./types";
import type { Shape, Tool, Vec } from "./types";

const ok = (p: Vec) => Number.isFinite(p.x) && Number.isFinite(p.y);
function pts(s: Shape): Vec[] {
  switch (s.t) {
    case "point": case "text": return [s.p];
    case "seg": case "arrow": return [s.a, s.b];
    case "line": return [s.l.p];
    case "arc": case "angle": return [s.c];
    case "poly": return s.pts;
  }
}
const tpts = (t: Tool): Vec[] => (t.t === "lineal" ? [t.a, t.b] : t.t === "zirkel" ? [t.center] : [t.origin]);

describe("alle Kapitel", () => {
  it("sind registriert", () => {
    expect(KAPITEL.map((k) => k.id)).toEqual(["grundlagen", "totlagen", "geschwindigkeiten", "beschleunigungen", "kurvengetriebe", "elektromotoren"]);
  });
  for (const k of KAPITEL) for (const t of k.typen) {
    it(`${k.id}/${t.id}: Beispiele lösbar und endlich`, () => {
      expect(t.beispiele.length).toBeGreaterThan(0);
      for (const b of t.beispiele) {
        expect(fehlend(t, b.werte), b.id).toEqual([]);
        const sol = t.loese(b.werte);
        expect(sol.error, b.id).toBeUndefined();
        expect(sol.steps.length, b.id).toBeGreaterThan(0);
        for (const st of sol.steps) {
          for (const s of st.shapes) for (const p of pts(s)) expect(ok(p), `${b.id} ${st.title}`).toBe(true);
          for (const tl of st.tools) for (const p of tpts(tl)) expect(ok(p), `${b.id} ${st.title}`).toBe(true);
          expect([...st.text, ...(st.rechnung ?? []), st.title].join(" "), b.id).not.toMatch(/NaN|undefined|Infinity/);
        }
      }
    });
  }
});
