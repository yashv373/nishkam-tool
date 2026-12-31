// DEF and SPEF of the old and new routing branch on the same input, and the time of each. Old = `git show f60f95c:web/studio/engines/pnr.worker.js > web/studio/engines/_old378.worker.js` (delete after)
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const wt = "file:///C:/Users/me/Desktop/Keller/.claude/worktrees/ir-match/web/studio/engines/";
const [pdk, top, defF, sdcF] = process.argv.slice(2);
const b = readFileSync(defF), def = (defF.endsWith(".gz") ? gunzipSync(b) : b).toString(), sdc = readFileSync(sdcF, "utf8");
const res = {};
for (const [k, f] of [["old", "_old378.worker.js"], ["new", "pnr.worker.js"]]) {
  const { handle } = await import(wt + f);
  const t = Date.now();
  res[k] = await handle({ files: { [top + ".def"]: def, "constraints.sdc": sdc }, options: { mode: "route", extractOnly: true, multiCorner: true, top, pdk } }, { log() {}, progress() {} });
  res[k].s = (Date.now() - t) / 1000;
}
const norm = (v) => new TextDecoder().decode(v).replace(/^\*DATE.*$/m, "");
const names = Object.keys(res.old.files).filter((n) => /\.(def|spef)$/.test(n));
console.log(pdk, top, names.length, "DEF/SPEF files", names.every((n) => norm(res.old.files[n]) === norm(res.new.files[n])) ? "identical (SPEF DATE line aside)" : "DIFFER", "| old", res.old.s, "s, new", res.new.s, "s", res.new.summary.irError || "");
process.exit(0);
