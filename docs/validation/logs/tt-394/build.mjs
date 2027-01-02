// #394: Tiny Tapeout's gf180 factory test (1x1 tile) built with Studio's own engines, driven in node by their handle().
//   node build.mjs <inputs dir> <out dir>      (needs @yowasp/yosys: YOSYS_BUNDLE=<.../@yowasp/yosys/gen/bundle.js>)
// <inputs>: repo/ (a checkout of TinyTapeout/ttgf26c-factory-test: src/, test/, info.yaml) and base.sdc (LibreLane 3.0.2 scripts/base.sdc).
import os from "node:os";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve, join, dirname } from "node:path";
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
process.on("unhandledRejection", () => {});
const [IN, OUT] = process.argv.slice(2).map((p) => resolve(p));
globalThis.__yosysModule = await import(pathToFileURL(process.env.YOSYS_BUNDLE).href);
const E = (f) => import(new URL("../../../../web/studio/engines/" + f, import.meta.url).href);
const { pdkOf } = await import(new URL("../../../../web/studio/pdk.js", import.meta.url).href);
const { ttSdc } = await import(new URL("../../../../web/studio/target.js", import.meta.url).href);
const { postJobs } = await import(new URL("../../../../web/studio/corners.js", import.meta.url).href);
const [Y, N, M, L, STA, { stripPhys }, LEC, COCO] = await Promise.all(["yosys.worker.js", "pnr.worker.js", "magic.worker.js", "lvs.worker.js", "opensta.worker.js", "cts.worker.js", "lec-core.js", "cocotb.worker.js"].map(E));

// The tile's setup (die, pins, 3.3 V libraries, power names, margins, stripes, LibreLane settings) is web/studio/target.js, the one the page uses.
const pdk = "gf180mcuD-tt-1x1", P = pdkOf(pdk), GF = "gf180mcu_fd_sc_mcu7t5v0__", inp = (f) => join(IN, f), rd = (f) => readFileSync(inp(f));

const top = "tt_um_factory_test", rtl = rd("repo/src/tt_um_factory_test.v").toString(), die = { dieW: 346.64, dieH: 160.72 };
mkdirSync(OUT, { recursive: true });
const W = (f, d) => { mkdirSync(dirname(join(OUT, f)), { recursive: true }); writeFileSync(join(OUT, f), d); };
const txt = (d) => (typeof d === "string" ? d : new TextDecoder().decode(d));
const t0 = Date.now(), say = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const io = { log: (s) => say(s.trimEnd()), progress() {}, raw() {} }, quiet = { log() {}, progress() {}, raw() {} };
const result = {};

say("1. synthesis (Studio yosys.worker, YoWASP)");
const syn = await Y.handle({ mode: "synth", files: { [top + ".v"]: rtl }, options: { top, periodNs: 20, pdk } }, quiet);
if (!syn.ok) throw new Error("synthesis failed");
const synNl = syn.files["netlist.v"]; W("synth/netlist.v", synNl); result.synth = { cells: syn.summary.cells, area: syn.summary.area };

// LibreLane's own SDC, with the values its run of this tile has (PDK config + src/config.json)
const sdc = Object.entries({ CLOCK_PORT: "clk", CLOCK_PERIOD: 20, IO_DELAY_CONSTRAINT: 20, MAX_FANOUT_CONSTRAINT: 10, MAX_TRANSITION_CONSTRAINT: 3, MAX_CAPACITANCE_CONSTRAINT: 0.2,
  SYNTH_DRIVING_CELL: GF + "inv_1/ZN", SYNTH_CLK_DRIVING_CELL: GF + "inv_4/ZN", OUTPUT_CAP_LOAD: 72.91, CLOCK_UNCERTAINTY_CONSTRAINT: 0.25, CLOCK_TRANSITION_CONSTRAINT: 0.15, TIME_DERATING_CONSTRAINT: 5 })
  .map(([k, v]) => `set ::env(${k}) {${v}}\n`).join("") + rd("base.sdc").toString();

say("2. place and route (Studio pnr.worker mode librelane: OpenROAD WebAssembly, LibreLane 3.0.2 Tcl)");
const pnr = await N.handle({ files: { [top + ".v"]: synNl, "constraints.sdc": sdc }, options: { mode: "librelane", pdk, top, ...die, density: 60, periodNs: 20, clockPort: "clk" } }, io);
for (const [f, d] of Object.entries(pnr.files)) W("pnr/" + f, d);
const def = pnr.files[`${top}_route.def`], pnl = pnr.files["ll/fill.pnl.v"], nl = stripPhys(P, pnr.files["ll/fill.v"]);
result.pnr = { violations: pnr.summary.violations, wirelengthUm: pnr.summary.wirelengthUm, vias: pnr.summary.vias, antennaNets: pnr.summary.antennaNets };
W(`out/${top}.v`, pnl); W("synth/routed_nopower.v", nl);

say("3. parasitics (OpenRCX, nom / min / max)");
const ex = await N.handle({ files: { [top + ".def"]: def, "constraints.sdc": sdc }, options: { mode: "route", extractOnly: true, multiCorner: true, top, pdk } }, quiet);
for (const [f, d] of Object.entries(ex.files)) W("rcx/" + f, d);
result.irDrop = ex.summary.irDrop || ex.summary.irError;

say("4. nine-corner timing (Studio opensta.worker)");
const extra = ttSdc("clk");
result.timing = {};
for (const [corner, files] of postJobs(P, true, top, nl, (c) => ex.files[c.startsWith("nom") ? `${top}.spef` : `${top}_${c.slice(0, 3)}.spef`])) {
  const r = await STA.handle({ files, options: { pdk, top, corner, clockPort: "clk", periodNs: 20, inputDelayNs: 4, outputDelayNs: 4, loadPf: 0.07291, uncertaintyNs: 0.25, propagated: true, extraSdc: extra } }, quiet);
  W(`sta/${corner}.timing.rpt`, r.files["timing.rpt"]); W(`sta/${corner}.check.rpt`, r.files["check.rpt"]); if (corner === "nom_tt_025C_3v30") W("sta/constraints.sdc", r.files["constraints.sdc"]);
  result.timing[corner] = { setup: r.summary.setup_ws_ns, hold: r.summary.hold_ws_ns, limitViolations: r.summary.limitViolations };
  say(`${corner}: setup ${r.summary.setup_ws_ns} ns, hold ${r.summary.hold_ws_ns} ns`);
}

say("5. GDS, DRC, extraction, LEF (Studio magic.worker: Magic WebAssembly)");
const mg = await M.handle({ files: { [top + "_route.def"]: def }, options: { pdk, top, extract: true, recipe: "librelane" } }, io);
W(`out/${top}.gds`, mg.files[`${top}.gds`]); W(`out/${top}.lef`, mg.files[`${top}.lef`]); W(`magic/${top}.spice`, mg.files[`${top}.spice`]);
result.drc = { errors: mg.summary.drcErrors, inCells: mg.summary.drcInCells, fromLayout: mg.summary.drcFromLayout, rules: mg.summary.drcRules };

say("6. LVS (Studio lvs.worker: Netgen WebAssembly), powered netlist, every cell kept");
const lv = await L.handle({ files: { [top + ".spice"]: mg.files[`${top}.spice`], [top + ".v"]: pnl }, options: { pdk, top } }, quiet);
W("magic/lvs.txt", lv.files[`${top}.lvs.txt`]); result.lvs = { match: lv.summary.match, devices: lv.summary.devices, nets: lv.summary.nets, result: lv.summary.result };

say("7. equivalence: routed netlist against the RTL (Studio lec-core with Yosys)");
const models = readFileSync(new URL(P.url.yosysModels), "utf8");
const lec = await LEC.lecRun({ files: { [top + ".v"]: rtl }, top, netlist: nl, json: syn.files["netlist.json"], models, text: (x) => txt(x), onLog: (s) => say(s.trim()),
  yosys: (script, f) => Y.yosys(script, f, quiet) });
result.lec = lec.summary;

// KNOWN LIMIT of Studio's early cocotb subset: test_counter fails here on this netlist AND on Tiny Tapeout's own published netlist (it passes on the RTL).
// Real cocotb 2.0.1 + Icarus with the repo's own test/Makefile (make GATES=yes, native) passes both tests on both netlists.
say("8. the design's testbench (test/test.py) on the routed netlist (Studio cocotb.worker: Icarus WebAssembly, early cocotb subset)");
const wrap = `\`timescale 1ns/1ps
module gl (input clk, input rst_n, input ena, input [7:0] ui_in, input [7:0] uio_in, output [7:0] uo_out, output [7:0] uio_out, output [7:0] uio_oe);
  ${top} user_project (.clk(clk), .rst_n(rst_n), .ena(ena), .ui_in(ui_in), .uio_in(uio_in), .uo_out(uo_out), .uio_out(uio_out), .uio_oe(uio_oe));
endmodule
`;
try {
  const tb = await COCO.handle({ files: { "gl.v": wrap, "netlist.v": nl, "cells.v": readFileSync(new URL(P.url.simModels), "utf8"), "test_factory.py": rd("repo/test/test.py").toString() }, options: { top: "gl" } }, io);
  result.testbench = { passed: tb.summary.passed, failed: tb.summary.failed, tests: tb.summary.tests.map((t) => [t.name, t.status, t.msg]) };
} catch (e) { result.testbench = { error: String(e.message).slice(0, 2000) }; }

W("result.json", JSON.stringify(result, null, 1));
console.log(JSON.stringify(result, null, 1));
process.exit(0);
