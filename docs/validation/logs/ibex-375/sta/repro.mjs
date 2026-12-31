// node repro.mjs <netlist.v> <outdir> : Studio's place, CTS and route engines in Node with the Edge run's settings, files saved after each step
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const root = pathToFileURL(process.cwd() + "/web/studio/engines/").href;
const [N, C, S] = await Promise.all(["pnr.worker.js", "cts.worker.js", "opensta.js"].map((f) => import(root + f)));
const [nlf, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
process.on("unhandledRejection", () => {});
const t0 = Date.now(), say = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s " + String(s).trim().slice(0, 300));
const io = { log: say, progress: () => {}, raw: () => {} }, top = "ibex_top";
const save = (p, r) => { for (const [f, d] of Object.entries(r.files)) writeFileSync(`${out}/${f}`, d); writeFileSync(`${out}/${p}.json`, JSON.stringify(r.summary)); say(p + " saved: " + Object.keys(r.files)); };
const SDC = S.sdc({ top, clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0.05 });
const pl = await N.handle({ files: { [top + ".v"]: readFileSync(nlf, "utf8"), "constraints.sdc": SDC }, options: { mode: "place", top, dieW: 1000, dieH: 1000, density: 50 } }, io); save("place", pl);
const ct = await C.handle({ files: { [top + ".def"]: pl.files[top + ".def"], [top + ".v"]: pl.files[top + "_place.v"], "constraints.sdc": SDC }, options: { top, openroad: true, repair: true } }, io); save("cts", ct);
const rt = await N.handle({ files: { [top + ".def"]: ct.files[top + ".def"] }, options: { mode: "route", top, multiCorner: true } }, io); save("route", rt);
process.exit(0);
