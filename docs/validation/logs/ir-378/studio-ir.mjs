// node irrun.mjs <worktree> <pdk> <top> <def[.gz]> <sdc> [outdir]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { pathToFileURL } from "node:url";
const [wt, pdk, top, defF, sdcF, out] = process.argv.slice(2);
const { handle } = await import(pathToFileURL(wt + "/web/studio/engines/pnr.worker.js").href);
const { PDKS } = await import(pathToFileURL(wt + "/web/studio/pdk.js").href);
const b = readFileSync(defF), def = (defF.endsWith(".gz") ? gunzipSync(b) : b).toString();
const t = Date.now();
const r = await handle({ files: { [top + ".def"]: def, "constraints.sdc": readFileSync(sdcF, "utf8") }, options: { mode: "route", extractOnly: true, top, pdk } }, { log() {}, progress() {} });
const P = PDKS[pdk].power, s = r.summary, f = (x) => x ? `worst ${x.worstV.toExponential(2)} avg ${x.avgV.toExponential(2)} P ${x.powerW.toExponential(2)}` : "none";
console.log(pdk, top, "|", P.vdd, f(s.irDrop?.[P.vdd]), "|| ", P.vss, f(s.irDrop?.[P.vss]), s.irError || "", "ms", Date.now() - t);
if (out) { mkdirSync(out, { recursive: true }); for (const [k, v] of Object.entries(r.files)) writeFileSync(`${out}/${k}`, v); writeFileSync(`${out}/in.def`, def); }
