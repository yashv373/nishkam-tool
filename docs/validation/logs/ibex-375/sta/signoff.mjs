// node signoff.mjs <pnr dir> : Studio's Magic (GDS, extraction, DRC) and Netgen LVS engines in Node on the saved routed files (as pnr-flow.selftest.mjs calls them)
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
const root = pathToFileURL(process.cwd() + "/web/studio/engines/").href, M = await import(root + "magic.worker.js"), L = await import(root + "lvs.worker.js");
const d = process.argv[2], top = "ibex_top", R = (f) => new Uint8Array(readFileSync(`${d}/${f}`));
const t0 = Date.now(), say = (s) => console.log(((Date.now() - t0) / 1000).toFixed(0) + "s " + String(s).trim().slice(0, 400));
const io = { log: say, progress: () => {}, raw: () => {} };
const mg = await M.handle({ files: Object.fromEntries([`${top}_route.def`, `${top}.spef`, `${top}_min.spef`, `${top}_max.spef`].map((f) => [f, R(f)])), options: { top, extract: true, drc: true, rc: true } }, io);
for (const [f, x] of Object.entries(mg.files)) writeFileSync(`${d}/magic-${f}`, x);
say("magic " + JSON.stringify(mg.summary).slice(0, 600));
const lv = await L.handle({ files: { [top + ".spice"]: mg.files[top + ".spice"], [top + ".v"]: R(`${top}_cts.v`) }, options: { top } }, io);
for (const [f, x] of Object.entries(lv.files || {})) writeFileSync(`${d}/lvs-${f}`, x);
say("lvs " + JSON.stringify(lv.summary).slice(0, 600));
process.exit(0);
