// node power-61932e8.mjs <web dir> <a folder of ircmp.mjs work folders, after run-native.sh and inject.py>   (#378)
// Per-cell power from the BROWSER build of LibreLane's OpenROAD commit (web/vendor/openroad-pnr/61932e8, OpenSTA defec0b) with the same
// SDC and SPEF, compared with native openroad's power.native.rpt. That build has no PDNSim, so only power is compared.
import { pathToFileURL } from "node:url";
import { readFileSync, readdirSync } from "node:fs";
const [web, root] = process.argv.slice(2);
const { startOR, setThreads } = await import(pathToFileURL(web + "/studio/engines/cts.worker.js").href);
const rows = (t) => new Map(t.split("\n").map((l) => l.trim().split(/\s+/)).filter((a) => a.length === 5 && !isNaN(+a[3])).map((a) => [a[4], +a[3]]));
for (const c of readdirSync(root)) {
  const dir = `${root}/${c}`, top = c.split("_").pop(), lines = [], say = (s) => lines.push(s);
  const { mod, threads } = await startOR(new URL("../vendor/openroad-pnr/61932e8/", pathToFileURL(web + "/studio/pdk.js")), { print: say, printErr: say }, () => {}, 1);
  mod.FS.mkdirTree("/w");
  for (const f of ["tech.lef", "cells.lef", "lib.lib", "in.def", "constraints.sdc", `${top}.spef`]) mod.FS.writeFile("/w/" + f, readFileSync(`${dir}/${f}`));
  mod.FS.writeFile("/w/run.tcl", setThreads(`set_thread_count 1
read_lef /w/tech.lef
read_lef /w/cells.lef
read_liberty /w/lib.lib
read_def /w/in.def
read_sdc /w/constraints.sdc
set_propagated_clock [all_clocks]
read_spef /w/${top}.spef
report_power -instances [get_cells *] -digits 9 > /w/power.rpt
puts "@@DONE"
`, threads));
  try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) throw e; }
  if (!lines.join("\n").includes("@@DONE")) { console.log(c, "FAILED", lines.slice(-6).join("\n")); continue; }
  const got = rows(new TextDecoder().decode(mod.FS.readFile("/w/power.rpt"))), nat = rows(readFileSync(`${dir}/power.native.rpt`, "utf8"));
  const diff = [...nat].filter(([i, p]) => got.get(i) !== p), sum = (m) => [...m.values()].reduce((a, b) => a + b, 0);
  console.log(c, "cells", nat.size, "differ", diff.length, "max rel", diff.length ? Math.max(...diff.map(([i, p]) => Math.abs(got.get(i) - p) / (p || 1))).toExponential(2) : 0, "total native", sum(nat).toExponential(6), "browser-61932e8", sum(got).toExponential(6));
}
process.exit(0);
