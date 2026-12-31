// node sta1.mjs <netlist.v> <spef|-> <corner> [dump] : one Studio post-route STA run
import { pathToFileURL } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
const root = pathToFileURL(process.cwd() + "/web/studio/engines/").href, S = await import(root + "opensta.worker.js");
const [nl, spef, corner, dump] = process.argv.slice(2), top = "ibex_top";
const files = { "ibex_top.v": readFileSync(nl, "utf8") }; if (spef !== "-") files["ibex_top.spef"] = readFileSync(spef);
const lines = [];
try { const r = await S.handle({ files, options: { top, clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0.05, uncertaintyNs: 0.1, propagated: true, corner } }, { log() {}, progress() {}, raw: (t, s) => lines.push(s) });
  console.log(corner, "ok", r.summary.setup_ws_ns, r.summary.hold_ws_ns); } catch (e) { console.log(corner, "FAIL", String(e.message).split("\n")[0]); }
if (dump) writeFileSync(dump, lines.join(""));
process.exit(0);
