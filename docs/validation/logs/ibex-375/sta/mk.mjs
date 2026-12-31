import { pathToFileURL } from "node:url";
import { writeFileSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const root = pathToFileURL(process.cwd() + "/web/studio/").href, S = await import(root + "engines/opensta.worker.js"), { pdkOf } = await import(root + "pdk.js");
const H = "C:/Users/me/eda/designs/nishkam_375/sta", C = "/foss/designs/nishkam_375/sta";
for (const corner of S.STA_CORNERS) {
  const rc = corner.slice(0, 3), sp = rc === "nom" ? "ibex_top.spef" : `ibex_top_${rc}.spef`, pvt = corner.slice(4);
  writeFileSync(`${H}/${pvt}.lib`, gunzipSync(readFileSync(new URL(S.cornerLib(corner, pdkOf())))));
  const o = { top: "ibex_top", clocks: [{ port: "clk_i", periodNs: 50 }], clockPort: "clk_i", periodNs: 50, inputDelayNs: 10, outputDelayNs: 10, loadPf: 0, uncertaintyNs: 0.1, propagated: true, corner };
  writeFileSync(`${H}/${corner}.tcl`, S.script(o, `${C}/${pvt}.lib`, `${C}/ibex_top_cts.v`, `${C}/${sp}`) + "exit\n");
}
