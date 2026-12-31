// node psm-check.mjs <web dir> <pdk> <routed.def> <outdir>
//   RAIL=1: give PDNSim cell supply pins that hold only the full-width rail rectangle
//   ONLY=<a run's VSS.csv> POWER=<a run's power.rpt>: only the instances in that csv draw current
// PDNSim in the browser's OpenROAD (Node); writes its network (write_pg_spice), pin voltages and PSM debug counts (#377)
import { pathToFileURL, fileURLToPath } from "node:url";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
const [web, pdk, def, out] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(web + "/studio/" + f).href);
const { pdkOf } = await imp("pdk.js");
const { rcFor } = await imp("engines/pnr.worker.js");
const { load, gunzip, startOR } = await imp("engines/cts.worker.js");
const P = pdkOf(pdk), lines = [], say = (s) => lines.push(s);
const [tlef, lef, glib] = await Promise.all([load(P.url.tlef), load(P.url.lef), load(P.url.libTt)]);
const { mod } = await startOR(new URL("../vendor/openroad-pnr/6f3f28c-viz/", pathToFileURL(web + "/studio/pdk.js")), { print: say, printErr: say }, () => {}, 1);
mod.FS.mkdirTree("/w");
// RAIL=1: give PDNSim a cell LEF whose supply pins hold only the full-width rail rectangle (no stubs), so each cell pin is one terminal
const railOnly = (t) => t.replace(/^MACRO (\S+)\n[\s\S]*?^END \1$/gm, (m) => { const w = +m.match(/SIZE ([\d.]+) BY/)[1];
  return m.replace(/^( *PIN (\S+)\n[\s\S]*?USE (?:POWER|GROUND)[\s\S]*?^ *END \2)$/gm, (pin) => pin.replace(/^ *RECT ([-\d.]+) [-\d.]+ ([-\d.]+) [-\d.]+ ;\n/gm, (r, a, b) => (Math.abs(b - a - w) < 0.01 || Math.abs(b - a - w) < 0.7 && a <= 0 ? r : ""))); });
const cellLef = process.env.RAIL ? railOnly(new TextDecoder().decode(lef)) : lef;
for (const [f, d] of [["tech.lef", tlef], ["cells.lef", cellLef], ["lib.lib", await gunzip(glib)], ["in.def", readFileSync(def)]]) mod.FS.writeFile("/w/" + f, d);
const nets = [[P.power.vdd, P.power.supply], [P.power.vss, 0]];
mod.FS.writeFile("/w/run.tcl", `set_thread_count 1
read_lef /w/tech.lef
read_lef /w/cells.lef
read_liberty /w/lib.lib
read_def /w/in.def
` + rcFor(P) + `set_debug_level PSM stats 1
set_debug_level PSM construct 1
` + (process.env.ONLY ? `set keep [dict create]
foreach l {${[...new Set(readFileSync(process.env.ONLY, "utf8").trim().split("\n").slice(1).map((l) => l.split(",")[0]))].join(" ")}} { dict set keep $l 1 }
` + readFileSync(process.env.POWER, "utf8").split("\n").map((l) => l.trim().split(/\s+/)).filter((a) => a.length === 5 && !isNaN(+a[3])).map((a) => `if {![dict exists $keep {${a[4]}}]} { set_pdnsim_inst_power -inst {${a[4]}} -power ${-a[3]} }`).join("\n") + "\n" : "") + nets.map(([n, v]) => `puts "@@NET ${n}"
set_pdnsim_net_voltage -net ${n} -voltage ${v}
analyze_power_grid -net ${n} -voltage_file /w/${n}.csv
write_pg_spice -net ${n} /w/${n}.sp
`).join("") + `report_power -instances [get_cells *] -digits 8 > /w/power.rpt
puts "@@DONE"
`);
try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) throw e; }
mkdirSync(out, { recursive: true });
writeFileSync(out + "/log.txt", lines.join("\n"));
if (!lines.join("\n").includes("@@DONE")) { console.log(lines.slice(-20).join("\n")); process.exit(1); }
for (const f of [...nets.flatMap(([n]) => [n + ".csv", n + ".sp"]), "power.rpt"]) writeFileSync(out + "/" + f, mod.FS.readFile("/w/" + f));
console.log(lines.filter((l) => /@@NET|Nodes|Connections in|Source|Total power|IR drop|Unconnected|WARN/i.test(l)).join("\n"));
