// node mkcase.mjs <web> <pdk> <top> <def[.gz]> <sdc> <casedir> : inputs for native openroad (per-cell power + IR)
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const [web, pdk, top, def, sdc, out] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(web + "/studio/" + f).href);
const { pdkOf } = await imp("pdk.js"); const { load, gunzip } = await imp("engines/cts.worker.js");
const { rcFor } = await imp("engines/pnr.worker.js");
const P = pdkOf(pdk);
const [tlef, lef, glib, rules] = await Promise.all([load(P.url.tlef), load(P.url.lef), load(P.url.libTt), load(P.url.rcx("nom"))]);
const b = readFileSync(def), d = def.endsWith(".gz") ? gunzipSync(b) : b, s = readFileSync(sdc, "utf8");
const lib = await gunzip(glib), V = new TextDecoder().decode(lib.subarray(0, 20000)).match(/nom_voltage\s*:\s*([\d.]+)/)[1];
mkdirSync(out, { recursive: true });
for (const [f, x] of Object.entries({ "tech.lef": tlef, "cells.lef": lef, "lib.lib": lib, "rcx.rules": rules, "route.def": d, "constraints.sdc": s })) writeFileSync(`${out}/${f}`, x);
writeFileSync(`${out}/power.tcl`, `read_lef tech.lef
read_lef cells.lef
read_liberty lib.lib
read_def route.def
` + rcFor(P) + `read_sdc constraints.sdc
set_propagated_clock [all_clocks]
extract_parasitics -ext_model_file rcx.rules
write_spef native.spef
read_spef native.spef
report_power -instances [get_cells *] -digits 9 > power.native.rpt
set_pdnsim_net_voltage -net ${P.power.vdd} -voltage ${V}
analyze_power_grid -net ${P.power.vdd}
set_pdnsim_net_voltage -net ${P.power.vss} -voltage 0
analyze_power_grid -net ${P.power.vss}
puts "@@DONE"
`);
