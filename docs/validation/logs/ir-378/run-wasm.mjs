// node run-wasm.mjs <web dir> <work folder> <name>   : runs <folder>/<name>.tcl of ircmp.mjs in the browser's OpenROAD -> <name>.wasm.log
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const [web, dir, name] = process.argv.slice(2);
const { startOR, setThreads } = await import(pathToFileURL(web + "/studio/engines/cts.worker.js").href);
const lines = [], say = (s) => lines.push(s);
const { mod, threads } = await startOR(new URL("../vendor/openroad-pnr/6f3f28c-viz/", pathToFileURL(web + "/studio/pdk.js")), { print: say, printErr: say }, () => {}, 1);
mod.FS.mkdirTree("/w");
for (const f of ["tech.lef", "cells.lef", "lib.lib", "rcx.rules", "in.def", "constraints.sdc"]) mod.FS.writeFile("/w/" + f, readFileSync(`${dir}/${f}`));
mod.FS.writeFile("/w/run.tcl", setThreads(readFileSync(`${dir}/${name}.tcl`, "utf8"), threads));
try { mod.callMain(["/w/run.tcl"]); } catch (e) { if (e?.status === undefined) throw e; }
writeFileSync(`${dir}/${name}.wasm.log`, lines.join("\n") + "\n");
try { writeFileSync(`${dir}/power.wasm.rpt`, mod.FS.readFile("/w/power.wasm.rpt")); } catch { /* only dumpw.tcl writes it */ }
