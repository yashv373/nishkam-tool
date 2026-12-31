// node ircmp.mjs <web dir> <pdk> <top> <routed.def> <constraints.sdc> <workdir>   (#378)
// NOTE: written for commit f60f95c, where routeScript still held the IR step. Run it (with inject.py and run-wasm.mjs) from that commit.
// Writes <workdir> with the LEF/lib/rules/DEF/SDC and the Studio route script (extractOnly: OpenRCX + PDNSim) in input variants,
// and runs each one with the browser's OpenROAD (Node) -> <variant>.wasm.log. run-native.sh runs the same .tcl files with native openroad.
//   old = what Studio ran before #378 (no SDC, no SPEF); sdc / spef = one input added; new = both (Studio now)
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const [web, pdk, top, def, sdcFile, out] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(web + "/studio/" + f).href);
const { pdkOf } = await imp("pdk.js");
const { routeScript } = await imp("engines/pnr.worker.js");
const { load, gunzip, startOR, setThreads } = await imp("engines/cts.worker.js");
const P = pdkOf(pdk);
const [tlef, lef, glib, rules] = await Promise.all([load(P.url.tlef), load(P.url.lef), load(P.url.libTt), load(P.url.rcx("nom"))]);
const lib = await gunzip(glib), vdd = +new TextDecoder().decode(lib.subarray(0, 20000)).match(/nom_voltage\s*:\s*([\d.]+)/)[1];
const sdc = readFileSync(sdcFile, "utf8");
const files = { "tech.lef": tlef, "cells.lef": lef, "lib.lib": lib, "rcx.rules": rules, "in.def": readFileSync(def), "constraints.sdc": sdc };
const full = routeScript({ top, vdd, extractOnly: true, pdk: P, sdc })
  .replace('puts "@@STEP IR drop (PDNSim)"\n', '$&set_debug_level PSM stats 1\n').replace('puts "@@REPORT"', "report_power\n$&");
const noSdc = (s) => s.replace(/^read_sdc .*\n|^set_propagated_clock .*\n/gm, ""), noSpef = (s) => s.replace(/^read_spef .*\n/m, "");
const variants = { old: noSpef(noSdc(full)), sdc: noSpef(full), spef: noSdc(full), new: full };
mkdirSync(out, { recursive: true });
for (const [f, d] of Object.entries(files)) writeFileSync(`${out}/${f}`, d);
for (const [v, tcl] of Object.entries(variants)) {
  writeFileSync(`${out}/${v}.tcl`, tcl);
  // the same script for native openroad, run from <workdir>. Only the OpenRCX command differs: 26Q2 has no set_extraction_rules_file
  writeFileSync(`${out}/${v}.native.tcl`, tcl.replaceAll("/w/", "").replace("set_extraction_rules_file rcx.rules\nextract_parasitics\n", "extract_parasitics -ext_model_file rcx.rules\n"));
  const lines = [], say = (s) => lines.push(s);
  const { mod, threads } = await startOR(new URL("../vendor/openroad-pnr/6f3f28c-viz/", pathToFileURL(web + "/studio/pdk.js")), { print: say, printErr: say }, () => {}, 1);
  mod.FS.mkdirTree("/w");
  for (const [f, d] of Object.entries(files)) mod.FS.writeFile("/w/" + f, d);
  mod.FS.writeFile("/w/run.tcl", setThreads(tcl, threads));
  try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) throw e; }
  writeFileSync(`${out}/${v}.wasm.log`, lines.join("\n") + "\n");
  if (!lines.join("\n").includes("@@DONE")) console.log(v, "FAILED", lines.slice(-5).join("\n"));
}
console.log("done", out);
