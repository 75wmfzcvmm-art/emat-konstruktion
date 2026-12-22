/** Schreibweise „φ_H“, „M_mot,max“, „l_{DC}“ → Index tiefgestellt (HTML <sub> bzw. SVG <tspan>). */
// Kleinbuchstaben-Index endet vor dem nächsten Großbuchstaben: „B_aB_i“ = B_a B_i, aber „a_BAt“ = a_{BAt}.
const RE = /_(\{[^}]+\}|[a-zäöüα-ω0-9][a-zäöüα-ω0-9,']*|[A-Z0-9][A-Za-z0-9,']*)/g;

function teile(s: string): { t: string; sub: boolean }[] {
  const out: { t: string; sub: boolean }[] = [];
  let last = 0;
  for (const m of s.matchAll(RE)) {
    if (m.index! > last) out.push({ t: s.slice(last, m.index), sub: false });
    out.push({ t: m[1].replace(/^\{|\}$/g, ""), sub: true });
    last = m.index! + m[0].length;
  }
  if (last < s.length) out.push({ t: s.slice(last), sub: false });
  return out;
}

export function T({ s }: { s: string }) {
  if (!s.includes("_")) return <>{s}</>;
  return <>{teile(s).map((p) => (p.sub ? <sub>{p.t}</sub> : p.t))}</>;
}

export function TSvg({ s, fs }: { s: string; fs: number }) {
  if (!s.includes("_")) return <>{s}</>;
  return <>{teile(s).map((p) => (p.sub ? <tspan font-size={fs * 0.7} dy={fs * 0.22}>{p.t}</tspan> : <tspan dy={0}>{p.t}</tspan>))}</>;
}
