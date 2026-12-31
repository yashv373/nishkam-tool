// node practice.mjs <web dir> <out prefix>: Practice's synthesis, placement and clock tree calls (pd-flow.js) on tiny8; run for main and the branch, then cmp the files.
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { writeFileSync } from "node:fs";
globalThis.__yosysModule = await import(pathToFileURL(createRequire(process.cwd() + "/").resolve("@yowasp/yosys")).href);
const [web, out] = process.argv.slice(2), at = (f) => pathToFileURL(web + "/studio/engines/" + f).href;
const Y = await import(at("yosys.worker.js")), N = await import(at("pnr.worker.js")), C = await import(at("cts.worker.js")), { sdc } = await import(at("opensta.js")), { DESIGNS } = await import(at("pd.flow.mjs"));
const io = { log() {}, progress() {}, raw() {} }, [top, src] = DESIGNS.tiny8;
const nl = (await Y.handle({ mode: "synth", files: { [top + ".v"]: src }, options: { top } }, io)).files["netlist.v"];
const pl = await N.handle({ files: { [top + ".v"]: nl }, options: { mode: "place", top, dieW: 170, dieH: 170, density: 50, lightRepair: true } }, io);
const ct = await C.handle({ files: { [top + ".def"]: pl.files[top + ".def"], [top + ".v"]: pl.files[top + "_place.v"], "constraints.sdc": sdc({ top, clockPort: "clk", periodNs: 24, inputDelayNs: 4.8, outputDelayNs: 4.8, loadPf: 0.05 }) }, options: { top, openroad: true, repair: true, lightRepair: true } }, io);
writeFileSync(out + ".def", ct.files[top + ".def"]); writeFileSync(out + ".v", ct.files[top + "_cts.v"]);
process.exit(0);
