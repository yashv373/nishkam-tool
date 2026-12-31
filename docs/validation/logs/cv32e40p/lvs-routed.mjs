// #383. LVS on a saved run with the netlist from after routing, read from the saved OpenROAD database.
//   node lvs-routed.mjs <run>/<design>/browser <top> <folder for the netlist and result>
import fs from "node:fs";
import * as L from "../../../../web/studio/engines/lvs.worker.js";
import { startOR } from "../../../../web/studio/engines/cts.worker.js";
const [dir, top, out] = process.argv.slice(2), a = dir + "/art/browser/";
const say = [], { mod } = await startOR(new URL("../../../../web/vendor/openroad-pnr/6f3f28c-viz/", import.meta.url), { print: (s) => say.push(s), printErr: (s) => say.push(s) }, () => {}, 1);
fs.mkdirSync(out, { recursive: true }); let same = false; mod.FS.mkdirTree("/w"); mod.FS.writeFile("/w/a.odb", fs.readFileSync(a + "route/ll.odb"));
mod.FS.writeFile("/w/r.tcl", "read_db /w/a.odb\nwrite_verilog /w/o.v\nputs @@DONE\nexit\n");
try { mod.callMain(["/w/r.tcl"]); } catch (e) { if (e?.status === undefined) throw e; } if (!say.some((s) => s.startsWith("@@DONE"))) throw new Error("OpenROAD did not finish: " + say.slice(-8).join(" / "));
let v = new TextDecoder().decode(mod.FS.readFile("/w/o.v"));
v = v.replace(/^\s*\w+__(?:fill|fillcap|filltie|endcap)\w*\s+[^;]*;\r?\n/gm, "");
fs.writeFileSync(out + "/" + top + "_route.v", v);
const cells = (t) => { const m = new Map(); for (const x of t.matchAll(/^\s*(gf180mcu_\w+)\s+/gm)) m.set(x[1], (m.get(x[1]) || 0) + 1); return m; };
const cts = fs.readFileSync(a + "cts/" + top + ".v", "utf8"), A = cells(v), B = cells(cts);
console.log(top, "cells after routing minus after clock tree:", JSON.stringify([...new Set([...A.keys(), ...B.keys()])].filter((k) => (A.get(k) || 0) !== (B.get(k) || 0)).map((k) => [k.split("__")[1], B.get(k) || 0, A.get(k) || 0])));
const spice = fs.readFileSync(a + "signoff/" + top + ".spice", "utf8");
for (const [n, nl] of [["clock tree netlist (old)", cts], ["routed netlist (fix)", v]]) { const t = Date.now(), r = (await L.handle({ files: { [top + ".spice"]: spice, [top + ".v"]: nl }, options: { top } }, { log() {}, progress() {}, raw() {} })).summary; console.log(top, n, "match=" + r.match, "devices", String(r.devices), "nets", String(r.nets), Math.round((Date.now() - t) / 1000) + " s"); if (n.includes("fix")) same = r.match === true, fs.writeFileSync(out + "/" + top + ".json", JSON.stringify(r)); }
process.exit(same ? 0 : 1);
