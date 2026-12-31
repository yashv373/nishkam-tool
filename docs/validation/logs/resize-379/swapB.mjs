// node swapB.mjs <netlist.v> <outdir> : a given synthesis netlist (LibreLane's, or Studio's own) through Studio's placement and CTS engines (the default recipe), full logs kept.
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const root = pathToFileURL(process.cwd() + "/web/studio/engines/").href;
const [N, C, S] = await Promise.all(["pnr.worker.js", "cts.worker.js", "opensta.js"].map((f) => import(root + f)));
const [nlf, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const io = { log: () => {}, progress: () => {}, raw: () => {} }, top = "ibex_top";
const SDC = S.sdc({ top, clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0.05 });
const save = (r) => { for (const [f, d] of Object.entries(r.files)) writeFileSync(`${out}/${f}`, d); };
const pl = await N.handle({ files: { [top + ".v"]: readFileSync(nlf, "utf8"), "constraints.sdc": SDC }, options: { mode: "place", top, dieW: 1000, dieH: 1000, density: 50 } }, io); save(pl); writeFileSync(`${out}/${top}_place.def`, pl.files[top + ".def"]);
save(await C.handle({ files: { [top + ".def"]: pl.files[top + ".def"], [top + ".v"]: pl.files[top + "_place.v"], "constraints.sdc": SDC }, options: { top, openroad: true, repair: true } }, io));
process.exit(0);
