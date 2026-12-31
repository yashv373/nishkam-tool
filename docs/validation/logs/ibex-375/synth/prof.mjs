// patched bundle, run.ys cut after the first (tail) abc pass; run with node --cpu-prof
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
process.env = { ...process.env };   // jco reads process.env.JCO_DEBUG on every host call; a browser has no process
const { runYosys, Exit } = await import(pathToFileURL(process.argv[2]).href);
const files = {}; for (const f of ["ibex_top.v", "cells.lib", "run.ys"]) files[f] = readFileSync(f, "utf8");
const S = files["run.ys"].split("\n"); files["run.ys"] = S.slice(0, S.indexOf("abc") + 1).join("\n");
const t = Date.now();
try { await runYosys(["-q", "-s", "run.ys"], files, { stdout: () => {}, stderr: () => {} }); } catch (e) { if (!(e instanceof Exit)) throw e; console.log("EXIT"); }
console.log("seconds", (Date.now() - t) / 1000);
