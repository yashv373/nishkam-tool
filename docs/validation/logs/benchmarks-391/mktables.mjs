// Refill the tables of web/benchmarks.html: node docs/validation/logs/benchmarks-391/mktables.mjs
// Numbers come from data.json, ../processors-392/table.json, and for other cores fmax.<id>.json (../processors-392/fmax.mjs)
// with stat.<id>.txt (Yosys). PICCOLO and EXTRA below hold what those do not. Die pictures: die.py.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const here = (f) => new URL(f, import.meta.url);
const json = (f) => JSON.parse(readFileSync(here(f), "utf8"));
const D = json("data.json");
const T = Object.fromEntries(json("../processors-392/table.json").map((r) => [r.id, r]));
// From the Studio run's own reports (same run as data.json's piccolo64).
const PICCOLO = { devices: 26476, drcRouter: 0, drcMagic: 0, slackNs: -44.17, lvsNote: "circuits match, pin names differ; a rerun is planned" };

// PicoRV32 is not in data.json: from the reports of the run table.json uses (commit 9beb5b7; same cells, run time and slacks).
const EXTRA = { picorv32: { wireUm: 592929, peakMb: 2167 } };

// A core that is not in table.json, worked out the way mktable.py does it.
function measured(id) {
  if (!existsSync(here(`fmax.${id}.json`))) return;
  const c = json(`fmax.${id}.json`), stat = readFileSync(here(`stat.${id}.txt`), "utf8");
  const PVT = { ss: "ss_125C_4v50", tt: "tt_025C_5v00", ff: "ff_n40C_5v50" };
  const fm = (k) => +c[k].regText.split("fmax = ")[1];
  const most = (keys, f) => keys.reduce((a, b) => (c[b][f] > c[a][f] ? b : a));
  const slow = (v) => most(["nom", "min", "max"].map((rc) => `${rc}_${v}`), "reg");
  const per = (f) => Object.fromEntries(Object.entries(PVT).map(([p, v]) => [p, f(v)]));
  const mw = (k) => c[k].powerW * 1000;
  const setup = D[id].metrics["setup_ws max_ss_125C_4v50"]?.studio ?? PICCOLO.slackNs;
  if (Math.abs(c["max_" + PVT.ss].ws - setup) > 0.006) throw new Error(`${id}: fmax run does not match the Studio run`);
  const area = +/Chip area for module.*: ([\d.]+)/.exec(stat)[1];
  return {
    fmaxMHz: { max: fm(most(Object.keys(c), "reg")), ...per((v) => fm(slow(v))) },
    powerMw: { max: mw(most(Object.keys(c), "powerW")), ...per((v) => mw("max_" + v)) },
    clockNs: D[id].periodNs, met: Object.values(c).every((x) => x.ws >= 0),
    cells: +/^\s*(\d+)\s+\S+\s+cells$/m.exec(stat)[1], gateEquivalents: Math.round(area / 10.976),
  };
}
const dieShot = (c) => {
  if (!existsSync(here(`../../../../web/brand/die/${c.id}-die-sm.webp`))) return soon(c.d?.studio.ok === null ? "Not run yet" : "Coming");
  return `<a class="die" href="brand/die/${c.id}-die.webp"><img src="brand/die/${c.id}-die-sm.webp" width="400" height="400" loading="lazy" decoding="async" alt="Layout of ${c.name}, coloured to look like a die photo"></a>`;
};

const n = (v) => Math.round(v).toLocaleString("en-US");
const time = (s) => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((x, i) => (i ? String(x).padStart(2, "0") : x)).join(":").replace(/^0:0?/, "");
const three = (v) => (v >= 100 ? v.toFixed(0) : v.toFixed(1));
const soon = (why) => `<span class="soon">${why}</span>`;
const big = (v, unit, more = "") => `<b>${v}</b>${unit ? ` <i>${unit}</i>` : ""}${more}`;
const small = (v) => `<small>${v}</small>`;
const corners = (o) => small(["ss", "tt", "ff"].map((c) => `<span><strong>${c}</strong> ${three(o[c])}</span>`).join(""));
const builtAt = (ns) => +(1000 / ns).toFixed(1);

function table(caption, cols, rows, cls = "") {
  if (!cols.length) return `<div class="proc-glass"><p class="empty">Bigger designs are being prepared. Their results will appear here.</p></div>`;
  const head = cols.map((c) => `<th scope="col" role="columnheader">${c.name}</th>`).join("");
  const body = rows.map(([label, cell, data = label]) => `<tr role="row"><th scope="row" role="rowheader">${label}</th>${cols.map((c) => `<td role="cell" data-l="${data}">${cell(c)}</td>`).join("")}</tr>`).join("\n");
  return `<div class="proc-glass" tabindex="0" role="region" aria-label="${caption}">
<table class="proct ${cls}" role="table"><caption class="sr">${caption}</caption>
<thead role="rowgroup"><tr role="row"><th scope="row" role="rowheader">Name</th>${head}</tr></thead>
<tbody role="rowgroup">
${body}
</tbody></table></div>`;
}

// ---- 32-bit cores. A core in table.json uses those numbers; VexRiscv has only data.json.
const core = (id, name, bits, isa, by) => ({ id, name, bits, isa, by, t: T[id], m: T[id] ?? measured(id), d: D[id] });
const cores32 = [
  core("tinyqv", "TinyQV", "32-bit" + small("4 bits at a time"), "RV32EC"),
  core("serv", "SERV", "32-bit" + small("1 bit at a time"), "RV32I"),
  core("femtorv32-quark", "FemtoRV32 Quark", "32-bit", "RV32I"),
  core("picorv32", "PicoRV32", "32-bit", "RV32I"),
  core("vexriscv", "VexRiscv", "32-bit" + small("smallest (Min) version"), "RV32I", "Spinal HDL contributors"),
  core("ibex", "Ibex", "32-bit", "RV32IMC"),
  core("cv32e40p", "CV32E40P", "32-bit", "RV32IMC"),
];
const m = (c, k) => c.d?.metrics[k]?.studio;
const die = (um) => (um[0] * um[1] / 1e6).toFixed(3);
const COMING = soon("Coming");
const wire = (v) => (v == null ? COMING : big(v >= 1e6 ? n(v / 1000) : (v / 1000).toFixed(1), "mm"));
const drc = (router, magic) => (router || magic ? `${router} router, ${magic} Magic errors` : "0 errors" + small("router and Magic"));
const maxClock = (t) => big(t.fmaxMHz.max.toFixed(1), "MHz", corners(t.fmaxMHz) + small(`Run built at ${builtAt(t.clockNs)} MHz${t.met ? "" : " (missed at the slow corner)"}`));
const power = (t) => big(three(t.powerMw.max), "mW", corners(t.powerMw));
const gates = (t) => big(n(t.gateEquivalents), "", small(`${n(t.cells)} gates`));
const rows32 = [
  ["Die shot", dieShot],
  ["Bits", (c) => c.bits],
  ["Architecture <small>ISA</small>", (c) => "RISC-V" + small(c.isa), "Architecture, ISA"],
  ["Max clock <small>slowest corner</small>", (c) => (c.m ? maxClock(c.m) : COMING), "Max clock, slowest corner"],
  ["Power <small>highest corner</small>", (c) => (c.m ? power(c.m) : COMING), "Power, highest corner"],
  ["Area", (c) => big(c.t ? c.t.dieMm2.toFixed(3) : die(c.d.die_um), "mm²", small("gf180mcuD"))],
  ["Gate equivalents", (c) => (c.m ? gates(c.m) : COMING)],
  ["Routed wire length", (c) => wire(m(c, "routed wirelength um") ?? EXTRA[c.id]?.wireUm)],
  ["DRC", (c) => (c.t ? drc(c.t.drcRouter, c.t.drcMagic) : drc(m(c, "router DRC errors"), m(c, "Magic DRC errors")))],
  ["LVS", (c) => ((c.t ? c.t.lvs === "match" : m(c, "LVS match (1 = yes)") === 1) ? "Match" : "Does not match")],
  ["Nishkam Studio run time", (c) => (c.t ? c.t.studioRuntime : time(c.d.studio.seconds))],
  ["Peak memory", (c) => { const mb = c.d?.studio.peakMb ?? EXTRA[c.id]?.peakMb; return mb ? big(n(mb), "MB") : soon("Not recorded"); }],
  ["Original design by", (c) => c.t?.designer ?? c.by],
];

// ---- 64-bit cores. data.json wins; `fallback` fills what it does not hold yet (delete it once it does).
const cores64 = [
  { id: "piccolo64", name: "Piccolo", isa: "RV64ACIMU" + small("upstream setting; multiply and divide left out"), cut: "Integer core only: no caches and no multiply or divide unit", by: "Bluespec", d: D.piccolo64, fallback: PICCOLO },
  { id: "cva6-rv64i", name: "CVA6", isa: "RV64I", cut: "Integer core only: no caches, no FPU, no MMU", by: "OpenHW Group", d: D["cva6-rv64i"], lvsNone: "the check crashed before it could compare" },
];
const pending = (c) => soon(c.d.studio.ok === null ? "Not run yet" : "Not recorded");
const val = (c, key, fb) => c.d.metrics[key]?.studio ?? c.fallback?.[fb];
const slack = (c) => { const v = val(c, "setup_ws max_ss_125C_4v50", "slackNs"); return v == null ? pending(c) : big((+v).toFixed(1), "ns", small(+v < 0 ? "misses the clock" : "meets the clock")); };
const drc64 = (c) => { const r = val(c, "router DRC errors", "drcRouter"), g = val(c, "Magic DRC errors", "drcMagic"); return r == null || g == null ? pending(c) : drc(r, g); };
const lvs64 = (c) => { const v = val(c, "LVS match (1 = yes)"); return v === 1 ? "Match" : c.lvsNone ? "No result" + small(c.lvsNone) : c.fallback?.lvsNote ? "Not a pass yet" + small(c.fallback.lvsNote) : v === 0 ? "Does not match" : pending(c); };
for (const c of cores64) c.m = measured(c.id);
const rows64 = [
  ["Die shot", dieShot],
  ["Bits", () => "64-bit"],
  ["Architecture <small>ISA</small>", (c) => "RISC-V" + small(c.isa), "Architecture, ISA"],
  ["What is built", (c) => c.cut],
  ["Die area", (c) => big(die(c.d.die_um), "mm²", small(`${c.d.die_um.join(" x ")} µm, gf180mcuD`))],
  ["Clock of the run", (c) => big(c.d.periodNs, "ns", small(`${builtAt(c.d.periodNs)} MHz`))],
  ["Slack <small>slowest corner</small>", slack, "Slack, slowest corner"],
  ["Max clock <small>slowest corner</small>", (c) => (c.m ? maxClock(c.m) : pending(c)), "Max clock, slowest corner"],
  ["Power <small>highest corner</small>", (c) => (c.m ? power(c.m) : pending(c)), "Power, highest corner"],
  ["Gate equivalents", (c) => (c.m ? gates(c.m) : pending(c))],
  ["Devices", (c) => (c.fallback ? big(n(c.fallback.devices), "") : pending(c))],
  ["DRC", drc64],
  ["LVS", lvs64],
  ["Nishkam Studio run time", (c) => (c.d.studio.seconds ? time(c.d.studio.seconds) + (c.lvsNone ? small("up to the crash") : "") : pending(c))],
  ["Peak memory", (c) => (c.d.studio.peakMb ? big(n(c.d.studio.peakMb), "MB") : pending(c))],
  ["Original design by", (c) => c.by],
];

// ---- other designs. devices: "devices (layout / netlist)" in each Studio run's reports. stopped: the LibreLane runs'
// synthesis__check_error__count (run A, Yosys pre_synth_chk.rpt) and error.log (run B).
const STOPPED = (errors) => "Stopped" + small(`From Verilog: ${errors} synthesis check errors (wires with no driver)`) + small("From Studio's netlist: the first routing had 0 errors, the second one, after antenna repair, could not connect to a clock buffer pin (DRT-0073)");
const other = (id, name, cut, by, devices, librelane) => ({ id, name, cut, by, librelane, d: D[id], m: measured(id), fallback: { devices } });
const OTHER = [
  other("subservient", "Subservient", "Small system chip around the SERV core. Its RAM is outside the layout", "Olof Kindgren", 1056, "Finished" + small("compared below")),
  other("aes", "AES", "AES-128/256 encryption and decryption block", "Joachim Strömbergson", 19333, STOPPED(201)),
  other("verigpu-core", "VeriGPU core", "One compute core, not a whole GPU. Its instruction and data memory are outside", "Hugh Perkins", 14194, STOPPED(37)),
  other("picosoc", "PicoSoC", "Small system chip around the PicoRV32 core. Its 1 KB RAM is inside, as flip-flops", "Claire Xenia Wolf (YosysHQ)", 44581, "Stopped" + small("From Verilog, and from Studio's netlist: the first routing had 0 errors, the second one, after antenna repair, could not connect to a clock buffer pin (DRT-0073)")),
];

// ---- Studio against LibreLane from Studio's netlist (nativeB), only where nativeB finished
const done = [...cores32, ...cores64, ...OTHER].filter((c) => c.d?.librelane.nativeB?.ok);
const signed = (v, f) => (f(Math.abs(v)) === f(0) ? "" : v > 0 ? "+" : "-") + f(Math.abs(v));
const under = (v, unit, b, d) => big(v, unit, small("LibreLane " + b) + small(d));
const num = (key, fmt, unit, pct) => (c) => {
  const { studio, nativeB } = c.d.metrics[key];
  if (studio == null || nativeB == null) return soon("Not recorded");
  const a = +studio, b = +nativeB, d = a - b;
  return under(fmt(a), unit, `${fmt(b)} ${unit}`, `${signed(d, fmt)} ${unit}${pct ? ` (${signed(d / b * 100, (x) => x.toFixed(1))} %)` : ""}`);
};
const same = (a, b, w) => (a === b ? w(a) + small("both") : w(a) + small("LibreLane " + w(b)) + small("differs"));
const errs = (key) => (c) => same(c.d.metrics[key].studio, c.d.metrics[key].nativeB, (v) => `${v} errors`);
const lvs = (c) => { const x = c.d.metrics["LVS match (1 = yes)"]; if (c.fallback?.lvsNote && x.studio === 0 && x.nativeB === 0) return "Pin names differ" + small("both; circuits match"); return same(x.studio, x.nativeB, (v) => (v === 1 ? "Match" : "No match")); };
const f2 = (v) => v.toFixed(2);
const rowsCmp = [
  ["Setup slack <small>slow corner, max wire</small>", num("setup_ws max_ss_125C_4v50", f2, "ns"), "Setup slack, slow corner, max wire"],
  ["Hold slack <small>fast corner, min wire</small>", num("hold_ws min_ff_n40C_5v50", (v) => v.toFixed(3), "ns"), "Hold slack, fast corner, min wire"],
  ["Wire length", num("routed wirelength um", n, "µm", true)],
  ["Router DRC", errs("router DRC errors")],
  ["Magic DRC", errs("Magic DRC errors")],
  ["LVS", lvs],
];

// ---- write between the markers
const out = {
  cores32: table("Results for 32-bit RISC-V cores built in Nishkam Studio", cores32, rows32, "wide"),
  cores64: table("Results for 64-bit RISC-V cores built in Nishkam Studio", cores64, rows64, "narrow"),
  other: table("Results for other designs", OTHER, [...rows64.filter(([label]) => label !== "Bits" && !label.startsWith("Architecture")), ["LibreLane v3.0.2 <small>April 2026</small>", (c) => c.librelane, "LibreLane v3.0.2, April 2026"]]),
  compare: table("Studio against LibreLane on the same netlist", done, rowsCmp),
};
const page = here("../../../../web/benchmarks.html");
let html = readFileSync(page, "utf8");
for (const [k, v] of Object.entries(out)) {
  const re = new RegExp(`(<!-- gen:${k} -->)[\\s\\S]*?(<!-- /gen:${k} -->)`);
  if (!re.test(html)) throw new Error("benchmarks.html lost the marker " + k);
  html = html.replace(re, (_, a, b) => `${a}\n${v}\n${b}`);
}
writeFileSync(page, html);
console.log("filled:", Object.keys(out).join(", "));
