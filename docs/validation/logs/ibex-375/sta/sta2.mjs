// node sta2.mjs <corner> <spef> <tcl after the SDC> : same setup as the Studio worker, own report commands
// NOTE: this path is the first build (no exception catching), removed in the fix; get it from git before 6c18a20 to reproduce the crash
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const root = pathToFileURL(process.cwd() + "/web/studio/").href, S = await import(root + "engines/opensta.worker.js"), { pdkOf } = await import(root + "pdk.js");
const [corner, spef, tail] = process.argv.slice(2), P = process.env.PNR;
const lib = gunzipSync(readFileSync(new URL(S.cornerLib(corner, pdkOf()))));
const o = { top: "ibex_top", clocks: [{ port: "clk_i", periodNs: 50 }], clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0, uncertaintyNs: 0.1, propagated: true, corner };
let tcl = S.script(o, "/w/lib.lib", "/w/design.v", "/w/design.spef").split('puts "@@TIMING"')[0] + tail + '\nputs "@@END"\n';
const sta = new URL("../vendor/opensta/defec0b/", root), out = [];
const mod = await (await import(new URL("sta.js", sta).href)).default({ print: (s) => out.push(s), printErr: (s) => out.push(s), locateFile: (f) => new URL(f, sta).href });
mod.FS.mkdirTree("/w"); mod.FS.writeFile("/w/lib.lib", lib); mod.FS.writeFile("/w/design.v", readFileSync(P + "/ibex_top_cts.v", "utf8")); mod.FS.writeFile("/w/design.spef", readFileSync(P + "/" + spef)); mod.FS.writeFile("/w/run.tcl", tcl);
let r = "ok"; try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) r = "CRASH " + (e?.message || e); }
const t = out.join("\n"); console.log(r, "|", (t.match(/^Endpoint:/gm) || []).length, "paths |", tail.slice(0, 90)); if (process.env.DUMP) console.log(t.slice(-+process.env.DUMP));
process.exit(0);
