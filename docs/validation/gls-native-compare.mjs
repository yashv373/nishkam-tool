// Section 23 (#243): node docs/validation/gls-native-compare.mjs <outdir>
// Run after `gls-compare.mjs build <outdir>` and `gls-native.sh <outdir>`. Prints raw results, nothing is edited by hand.
// diffVcd (the page's own code) counts each aliased signal once, skips testbench regs, and reports signals that are still x on both sides at the end.
// "ports" = tb.* and tb.dut.* signals with plain names (the two netlists differ inside).
// "state" = registers of the RTL (tb.dut.X, any width) against the same register in the gates, reassembled from bits X[i] when the netlist bit-blasted it.
import fs from "node:fs";
const { parseVcd, diffVcd } = await import(new URL("../../web/studio/engines/gls-core.js", import.meta.url));
const out = process.argv[2];
const strip = (m) => { const r = new Map(); for (const [k, v] of m) r.set(k.replace(/^TOP[.]/, ""), { ...v, names: (v.names || [k]).map((n) => n.replace(/^TOP[.]/, "")) }); r.endT = m.endT; return r; };
const load = (d, f) => { const p = `${out}/${d}/${f}.vcd`; return fs.existsSync(p) ? strip(parseVcd(fs.readFileSync(p, "utf8"))) : null; };
const ports = (m) => { const r = new Map([...m].filter(([k]) => /^tb[.]([a-z]\w*|dut[.][a-z]\w*)$/i.test(k))); r.endT = m.endT; return r; };
const fmt = (d) => `${d.mismatches}/${d.compared} differ` + (d.mismatches ? " [" + d.rows.slice(0, 3).map((x) => `${x.name} first@${x.firstT} ${x.rtl}/${x.gate} at ${x.diffTimes} time(s), ends ${x.endsEqual ? "equal" : "different"}`).join("; ") + "]" : "") + (d.unknown.length ? `; still x at the end on both sides: ${d.unknown.length} signal(s) (${d.unknown.slice(0, 2).join(",")}${d.unknown.length > 2 ? ",..." : ""})` : "") + (d.endMismatch ? `; END TIMES DIFFER ${d.endT}` : "");
const cmp = (a, b, portsOnly) => (a && b ? fmt(diffVcd(portsOnly ? ports(a) : a, portsOnly ? ports(b) : b)) : "n/a (no file)");
// value of a time series at every change time of any bit
const series = (list) => { const ts = [...new Set(list.flatMap((c) => c.ch.map((e) => e[0])))].sort((a, b) => a - b); return ts; };
const at = (c, t) => { let v = "x".repeat(c.width); for (const [tt, x] of c.ch) { if (tt > t) break; v = x; } return v; };
function state(R, G) {
  const lines = []; let n = 0, bad = 0;
  for (const [name, c] of R) {
    const m = /^tb[.]dut[.](\w+)$/.exec(name); if (!m || c.stim || c.width < 2) continue;
    const base = m[1], bits = []; for (let i = 0; i < c.width; i++) { const g = G.get(`tb.dut.${base}[${i}]`); if (g) bits.push([i, g]); }
    if (!bits.length) continue;
    if (RPORT.has(base)) continue;   // ports are in the "ports" column
    n++; let first = null, diffs = 0;
    for (const t of series([c, ...bits.map((b) => b[1])])) {
      const rv = at(c, t), gv = bits.map(([i, g]) => at(g, t)[0]);   // gate bit i
      const rs = bits.map(([i]) => rv[c.width - 1 - i]);
      if (rs.join("") !== gv.join("")) { diffs++; first ??= `t=${t} rtl ${rs.join("")} gate ${gv.join("")} (bits ${bits.map((b) => b[0]).join(",")})`; }
    }
    if (diffs) bad++; lines.push(`${base}[${c.width}]: ${bits.length} bits, ${diffs ? diffs + " differing time(s), first " + first : "equal at every time"}`);
  }
  return `${bad}/${n} registers differ` + (lines.length ? " | " + lines.join(" | ") : "");
}
let RPORT = new Set();
for (const d of ["shreg4", "counter", "counter-bug", "counter-noreset", "tiny8", "tiny8-bug"]) {
  const R = load(d, "ours-rtl"), G = load(d, "ours-gate"), NR = load(d, "nat-rtl"), VR = load(d, "ver-rtl"), NG = load(d, "native-netlist-gate"), BN = load(d, "netlist-gate"), VG = load(d, "ver-gate");
  RPORT = new Set(fs.readFileSync(`${out}/${d}/tb.v`, "utf8").match(/[.](\w+)\(/g)?.map((x) => x.slice(1, -1)) || []);
  console.log(`== ${d}`);
  console.log(`A browser RTL vs native Icarus RTL: ${cmp(R, NR)}`);
  console.log(`B browser RTL vs Verilator RTL: ${cmp(R, VR)}`);
  console.log(`C browser netlist, browser Icarus vs native Icarus (all signals incl. cells): ${cmp(G, BN)}`);
  console.log(`D browser gates vs LibreLane-netlist gates, native Icarus (ports): ${cmp(BN, NG, true)}`);
  console.log(`E RTL vs gates, browser flow (browser netlist): ${cmp(R, G)}`);
  console.log(`F RTL vs gates, native flow (LibreLane netlist, native Icarus): ${cmp(NR, NG)}`);
  console.log(`G Verilator gates (LibreLane netlist) vs native Icarus gates: ${VG ? cmp(NG, VG) : "n/a (Verilator produced no gate VCD, see vg.log)"}`);
  console.log(`H internal registers, RTL vs gates, browser flow: ${state(R, G)}`);
  console.log(`I internal registers, RTL vs gates, native flow: ${state(NR, NG)}`);
}
