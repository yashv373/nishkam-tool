// node picks.mjs <log off> <out off> <log on> <out on> <LibreLane run dir>: the extra dont_use list off and on against LibreLane: buffer cells, pin access, DRC, slack.
import { readFileSync, readdirSync, existsSync } from "node:fs";
const [logOff, outOff, logOn, outOn, ref] = process.argv.slice(2);
const cells = (v) => { const n = {}; for (const m of v.matchAll(/^\s*gf180mcu_fd_sc_mcu7t5v0__((?:buf|dly|clkbuf)\w*)\s/gm)) n[m[1]] = (n[m[1]] || 0) + 1; return Object.entries(n).sort().map(([k, x]) => `${k}:${x}`).join(" ") || "none"; };
const access = (t) => (t.match(/DRT-0073|DRT-1231|DRT-0416|[Nn]o access point/g) || []).length;
for (const [name, log, out] of [["list off", logOff, outOff], ["list on", logOn, outOn]]) {
  const t = readFileSync(log, "utf8"), j = t.match(/^SUMMARY (.*)$/m), s = j && JSON.parse(j[1]), v = existsSync(out) && readdirSync(out).find((f) => f.endsWith("_final.v"));
  console.log(`${name}: buffers ${v ? cells(readFileSync(`${out}/${v}`, "utf8")) : "no netlist"} | pin access messages ${access(t)}, DRT errors ${(t.match(/\[ERROR DRT/g) || []).length}`);
  console.log(s ? `${name}: route DRC ${s.route.violations}, Magic DRC ${s.magic.drcErrors}, setup ${s.postSta?.setup_ws_ns} ns, hold ${s.postSta?.hold_ws_ns} ns (post-route, ${s.pdk} typical)` : `${name}: the run did not finish`);
}
const step = (re) => existsSync(ref) && readdirSync(ref).find((d) => re.test(d));
const metrics = (d) => (d ? JSON.parse(readFileSync(`${ref}/${d}/state_out.json`, "utf8").replace(/: (-?Infinity|NaN)/g, ": null")).metrics : {});
const sta = metrics(step(/openroad-stapostpnr/)), drc = metrics(step(/magic-drc/)), drt = step(/openroad-detailedrouting/), fill = step(/openroad-fillinsertion/);
const nl = fill && readdirSync(`${ref}/${fill}`).find((f) => f.endsWith(".nl.v") && !f.endsWith(".pnl.v"));
const dlog = drt ? readdirSync(`${ref}/${drt}`).filter((f) => f.endsWith(".log")).map((f) => readFileSync(`${ref}/${drt}/${f}`, "utf8")).join("") : "";
console.log(`LibreLane: buffers ${nl ? cells(readFileSync(`${ref}/${fill}/${nl}`, "utf8")) : "no netlist"} | pin access messages ${access(dlog)}, DRT errors ${(dlog.match(/\[ERROR DRT/g) || []).length}`);
console.log(`LibreLane: route DRC ${drc.route__drc_errors}, Magic DRC ${drc.magic__drc_error__count}, setup ${sta["timing__setup__ws__corner:nom_tt_025C_5v00"]} ns, hold ${sta["timing__hold__ws__corner:nom_tt_025C_5v00"]} ns (post-route, nom_tt)`);
