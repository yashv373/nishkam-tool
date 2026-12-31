// Parsers, verdicts and the report of run.mjs (issue #383). Pure functions, checked by compare.test.mjs.
// The thresholds below were written before any run of run.mjs. They are not to be loosened afterwards.

// A difference inside a limit is "close", never a match; "identical" is exact equality only. Runtime and memory are reported, not judged.
// rel = fraction of the native value, abs = in the metric's own unit; a difference within EITHER is "close". Equal is "identical".
export const THRESHOLDS = {
  count: { rel: 0.01, abs: 2 },     // cells, buffers, taps, rows, shapes
  area: { rel: 0.01, abs: 0 },      // um2
  length: { rel: 0.05, abs: 0 },    // HPWL, wirelength, vias, displacement
  slack: { rel: 0, abs: 0.05 },     // setup, ns; raised to 1 % of the clock period when that is larger. Met against missed is always "differs"
  hold: { rel: 0, abs: 0.05 },      // hold, ns, not scaled with the period. Met against missed is always "differs"
  delay: { rel: 0.10, abs: 0.05 },  // ns: clock latency and skew
  rc: { rel: 0.05, abs: 0 },        // total wire capacitance / resistance
  power: { rel: 0.05, abs: 0 },
  ir: { rel: 0.10, abs: 0 },
  violation: { rel: 0, abs: 0 },    // DRT, antenna, Magic DRC, LVS: never "close"
  fraction: { rel: 0, abs: 0.01 },  // share of equal cell positions
  info: null,                       // runtime, memory: shown, not judged
};

// A number, or null. Number("") and Number(null) are 0, so those are refused first; Studio prints a Unicode minus.
export function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const s = v.trim().replace(/\u2212/g, "-").replace(/,/g, "");
  if (!/^-?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return null;
  return +s;
}

export function verdict(kind, ours, ref, periodNs = 0) {
  if (!(kind in THRESHOLDS)) throw new Error("unknown kind " + kind);
  const a = num(ours), b = num(ref);
  if (a === null || b === null) return "missing";
  if (kind === "info") return "info";
  if (a === b) return "identical";
  if ((kind === "slack" || kind === "hold") && (a < 0) !== (b < 0)) return "differs";
  const t = THRESHOLDS[kind], abs = kind === "slack" ? Math.max(t.abs, periodNs * 0.01) : t.abs, d = Math.abs(a - b);
  return d <= abs + 1e-9 || (t.rel && d <= Math.abs(b) * t.rel + 1e-9) ? "close" : "differs";
}

const delta = (a, b) => { const x = num(a), y = num(b); if (x === null || y === null) return ""; const d = x - y; return `${d > 0 ? "+" : ""}${+d.toPrecision(3)}${y ? ` (${(100 * d / Math.abs(y)).toFixed(1)} %)` : ""}`; };

// ---------- parsers ----------
const STD = "gf180mcu_fd_sc_mcu7t5v0__";
export const PHYSICAL = /^(fill|fillcap|filltie|endcap)/;
export function netlistCells(v) {
  const h = {};
  for (const m of v.matchAll(new RegExp(`^\\s*${STD}(\\w+)\\s`, "gm"))) h[m[1]] = (h[m[1]] || 0) + 1;
  return h;
}

export function parseDef(t) {
  const dbu = +(t.match(/UNITS DISTANCE MICRONS (\d+)/)?.[1] || 0), die = t.match(/DIEAREA \( (\S+) (\S+) \) \( (\S+) (\S+) \)/);
  const comps = new Map(), sec = (name) => { const a = t.search(new RegExp(`^${name} \\d+`, "m")), b = t.indexOf("END " + name); return a < 0 || b < 0 ? "" : t.slice(a, b); };
  for (const s of sec("COMPONENTS").split(/\n\s*- /).slice(1)) {
    const [name, master] = s.split(/\s+/), at = s.match(/\+ (?:PLACED|FIXED) \( (-?\d+) (-?\d+) \) (\w+)/);
    comps.set(name.replace(/\\/g, ""), { master: master.replace(STD, ""), x: at ? +at[1] / dbu : null, y: at ? +at[2] / dbu : null, o: at?.[3] ?? null });
  }
  const pdn = {};
  for (const m of sec("SPECIALNETS").matchAll(/(?:ROUTED|NEW) (\w+) \d+/g)) pdn[m[1]] = (pdn[m[1]] || 0) + 1;
  const list = [...comps.values()];
  return { die: die ? die.slice(1).map((v) => +v / dbu) : null, rows: (t.match(/^ROW /gm) || []).length, comps, pdn,
    taps: list.filter((c) => PHYSICAL.test(c.master) && /tie|endcap/.test(c.master)).length,
    logic: list.filter((c) => !PHYSICAL.test(c.master)).length };
}
// share of instances with the same name, master and position, and the mean distance of those with the same name
export function positions(a, b) {
  let common = 0, same = 0, dist = 0, n = 0;
  for (const [name, p] of a.comps) {
    const q = b.comps.get(name); if (!q || PHYSICAL.test(p.master)) continue;
    common++; if (p.x === q.x && p.y === q.y && p.o === q.o && p.master === q.master) same++;
    if (p.x !== null && q.x !== null) { dist += Math.abs(p.x - q.x) + Math.abs(p.y - q.y); n++; }
  }
  return { commonShare: b.logic ? common / b.logic : null, sameShare: b.logic ? same / b.logic : null, meanDistUm: n ? dist / n : null };
}

export function parseSpef(t) {
  const unit = (k) => { const m = t.match(new RegExp(`\\*${k} (\\S+) (\\S+)`)); return m ? +m[1] * ({ FF: 1e-3, PF: 1, OHM: 1, KOHM: 1000 }[m[2].toUpperCase()] ?? NaN) : NaN; };
  const cu = unit("C_UNIT"), ru = unit("R_UNIT");
  let cap = 0, res = 0, nets = 0, inRes = false;
  for (const l of t.split("\n")) {
    if (l.startsWith("*D_NET")) { cap += +l.trim().split(/\s+/)[2]; nets++; inRes = false; }
    else if (l.startsWith("*RES")) inRes = true;
    else if (l.startsWith("*END")) inRes = false;
    else if (inRes) { const a = l.trim().split(/\s+/); if (a.length >= 4) res += +a[3]; }
  }
  return nets ? { capPf: cap * cu, resOhm: res * ru, nets } : null;
}

// numbers in Studio's raw tool log / LibreLane's metrics.json
export function parseRaw(t) {
  const last = (re) => { const m = [...t.matchAll(re)].pop(); return m ? num(m[1]) : null; };
  const ir = {};
  for (const b of t.split("########## IR report").slice(1)) {
    const net = b.match(/Net\s*:\s*(\w+)/)?.[1], g = (k) => num(b.match(new RegExp(k + "\\s*:\\s*([-\\d.e+]+)"))?.[1]);
    if (net) ir[net] = { worst: g("Worstcase IR drop"), avg: g("Average IR drop") };
  }
  // the console line can be missing (the page's log lags when the run ends): then the last Netgen verdict of the tool log
  const fin = [...t.matchAll(/Final result:\s*\n(.*)/g)].pop()?.[1].trim();
  return { drtErrors: last(/Number of violations = (\d+)/g), antennaNets: last(/Found (\d+) net violations/g), wirelength: last(/Total wire length = ([\d.]+)/g), vias: last(/Total number of vias = (\d+)/g),
    magicDrc: last(/DRC: (\d+) error tiles/g), lvsMatch: /LVS: MATCH/.test(t) ? 1 : /LVS: MISMATCH/.test(t) ? 0 : fin ? +/^Circuits match (uniquely|correctly)\.$/.test(fin) : null, ir };
}

export function gdsCounts(lib) {   // lib = web/studio/viewers/gds-parser.js parseGds(): shapes per layer over all placed cells, and placed cells by name
  const layers = {}, cells = {}, memo = new Map();
  const walk = (name) => {
    if (memo.has(name)) return memo.get(name);
    const s = lib.structs.get(name), out = { l: {}, c: {} };
    if (!s) return out;
    for (const p of s.polys) out.l[p.l + "/" + p.d] = (out.l[p.l + "/" + p.d] || 0) + 1;
    for (const r of s.refs) {
      const n = r.cols * r.rows, sub = walk(r.name);
      out.c[r.name] = (out.c[r.name] || 0) + n;
      for (const [k, v] of Object.entries(sub.l)) out.l[k] = (out.l[k] || 0) + v * n;
      for (const [k, v] of Object.entries(sub.c)) out.c[k] = (out.c[k] || 0) + v * n;
    }
    memo.set(name, out); return out;
  };
  const used = new Set([...lib.structs.values()].flatMap((s) => s.refs.map((r) => r.name)));
  for (const top of [...lib.structs.keys()].filter((n) => !used.has(n))) {
    const w = walk(top);
    for (const [k, v] of Object.entries(w.l)) layers[k] = (layers[k] || 0) + v;
    for (const [k, v] of Object.entries(w.c)) cells[k] = (cells[k] || 0) + v;
  }
  return { layers, cells };
}

// ---------- report ----------
// rows: {stage, metric, kind, studio, studioTool?, nativeB, nativeA, swap?}  studio/nativeB/nativeA/swap may be anything; missing stays missing.
// Layout stages judge Studio against native B (same netlist); synthesis has no B, so it is judged against A.
export function judgeRows(rows, periodNs) {
  return rows.map((r) => {
    const ref = r.stage === "synthesis" ? r.nativeA : r.nativeB;
    const v = verdict(r.kind, r.studio, ref, periodNs), e2e = verdict(r.kind, r.studio, r.nativeA, periodNs);
    let cause = "";
    if (v === "differs") {
      if (r.stage === "synthesis") cause = "own (same RTL in)";
      else { const s = r.swap === undefined ? "missing" : verdict(r.kind, r.swap, ref, periodNs);
        cause = s === "identical" || s === "close" ? "inherited" : s === "differs" ? "own" : "not known"; }
    }
    return { ...r, verdict: v, e2e, delta: delta(r.studio, ref), cause };
  });
}
export const firstDiff = (judged) => judged.find((r) => r.verdict === "differs" || r.verdict === "missing") || null;
// The cross-judge is valid only if, on native B's own files, it gives LibreLane's slacks. Same netlist and SPEF, so 0.01 ns; a missing value is bad.
export function judgeCheck(pairs) {   // [[judge value, LibreLane value]]
  const bad = pairs.filter(([a, b]) => num(a) === null || num(b) === null || Math.abs(num(a) - num(b)) > 0.01).length;
  return { seen: pairs.length, bad, valid: pairs.length > 0 && !bad };
}

const cell = (v) => (v === undefined || v === null || v === "" ? "missing" : typeof v === "number" ? String(+v.toPrecision(6)) : String(v).replace(/\|/g, "/"));
export function report({ design, periodNs, rows, failures = [], limit = null, settings = [], versions = {}, times = [], notes = [] }) {
  const j = judgeRows(rows, periodNs), n = (v) => j.filter((r) => r.verdict === v).length;
  const where = (f) => (f ? `${f.stage}, ${f.metric} (${f.verdict}${f.delta ? " " + f.delta : ""}${f.cause ? ", " + f.cause : ""})` : "none");
  const line = (r) => `| ${r.stage} | ${r.metric} | ${cell(r.studio)} | ${cell(r.nativeB)} | ${cell(r.nativeA)} | ${r.verdict}${r.delta && r.verdict === "differs" ? " " + r.delta : ""} | ${r.cause} | ${r.e2e} |`;
  const list = (a) => (a.length ? a.map((x) => "- " + x).join("\n") : "- none");
  return `# ${design}: browser flow against LibreLane (issue #383)

Native B = LibreLane from Studio's synthesis netlist (layout stages are judged against it). Native A = LibreLane from the same RTL (synthesis, and the end-to-end column).
identical ${n("identical")}, close ${n("close")}, differs ${n("differs")}, missing ${n("missing")}.

**First synthesis metric that differs or is missing:** ${where(firstDiff(j.filter((r) => r.stage === "synthesis")))}
**First layout metric that differs or is missing (same netlist, Studio against native B):** ${where(firstDiff(j.filter((r) => r.stage !== "synthesis")))}
**First limit hit:** ${limit || "none"}

## Went right
${list([...new Set(j.filter((r) => r.verdict === "identical" || r.verdict === "close").map((r) => r.stage))].map((s) => `${s}: ${j.filter((r) => r.stage === s && (r.verdict === "identical" || r.verdict === "close")).length} of ${j.filter((r) => r.stage === s && r.verdict !== "info").length} metrics identical or close`))}

## Went wrong
${list([...failures, ...j.filter((r) => r.verdict === "differs").map((r) => `${r.stage}, ${r.metric}: ${r.delta} (${r.cause})`), ...(n("missing") ? [`${n("missing")} metrics missing on a side (see the table)`] : [])])}

## Numbers
| Stage | Metric | Studio | Native B | Native A | Verdict (Studio vs B; synthesis vs A) | Cause | Studio vs A |
|---|---|---|---|---|---|---|---|
${j.map(line).join("\n")}

## Time and peak memory
| Side | Stage | Seconds | Peak memory MB | Result |
|---|---|---|---|---|
${times.map((t) => `| ${t.side} | ${t.stage} | ${cell(t.seconds)} | ${cell(t.peakMb)} | ${t.result ?? ""} |`).join("\n")}

## Settings that differ (Studio's LibreLane recipe against LibreLane's resolved.json)
| Setting | Studio | Native |
|---|---|---|
${settings.map((s) => `| ${s.key} | ${cell(s.studio)} | ${cell(s.native)} |`).join("\n")}

## Versions and PDK files
${list(Object.entries(versions).map(([k, v]) => `${k}: ${v}`))}

## Not checked, and notes
${list(notes)}
`;
}

// the container's login shell prints "[INFO] Final PATH variable: ..." before every command's own output
export const noLoginLines = (out) => out.replace(/^\[INFO\] Final \w+ variable:.*\r?\n?/gm, "");

// report_clock_skew: per clock "source latency", "target latency" (negative), "clock uncertainty", "CRPR", "skew" (their sum). Worst clock, without the uncertainty.
export function skewPair(t) {
  const pairs = [...t.matchAll(/(-?[\d.]+) source latency[^\n]*\n\s*(-?[\d.]+) target latency[^\n]*\n(?:\s*-?[\d.]+ clock uncertainty\s*\n)?(?:\s*(-?[\d.]+) CRPR)?/g)]
    .map((m) => ({ skew: +(+m[1] + +m[2] + +(m[3] || 0)).toFixed(4), latency_worst_skew_pair: Math.max(Math.abs(+m[1]), Math.abs(+m[2])) }));
  return pairs.sort((a, b) => Math.abs(b.skew) - Math.abs(a.skew))[0] || { skew: null, latency_worst_skew_pair: null };
}
