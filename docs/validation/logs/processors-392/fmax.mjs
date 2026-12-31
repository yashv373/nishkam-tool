// register-to-register minimum period (OpenSTA report_clock_min_period) of a saved Studio run, nine corners
import { readFileSync, writeFileSync, readdirSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dir, name] = process.argv.slice(2), A = dir + "/browser/art/browser/", G = process.cwd() + "/web/vendor/gf180mcu/";
const { handle } = await import(pathToFileURL(process.cwd() + "/web/studio/engines/opensta.worker.js").href);
const v = readdirSync(A + "route").find((f) => f.endsWith("_route.v")), top = v.replace("_route.v", ""), res = {};
const LIB = { tt_025C_5v00: "lib-tt5v0-full", ss_125C_4v50: "lib-ss4v5-full", ff_n40C_5v50: "lib-ff5v5-full" };
for (const pvt of Object.keys(LIB)) for (const rc of ["nom", "min", "max"]) {
  const spef = readFileSync(`${A}route/${top}${rc === "nom" ? "" : "_" + rc}.spef`, "utf8");
  const files = { [top + ".v"]: readFileSync(A + "route/" + v, "utf8"), "d.spef": spef, "c.sdc": readFileSync(A + "sta/post-route/constraints.sdc", "utf8"), "x.lib.gz": new Uint8Array(readFileSync(`${G}${LIB[pvt]}/gf180mcu_fd_sc_mcu7t5v0__${pvt}.lib.gz`)) };
  const r = await handle({ files, options: { top, rawTcl: "read_spef /w/d.spef\nread_sdc /w/c.sdc\nputs @@REG\nreport_clock_min_period\nputs @@PORT\nreport_clock_min_period -include_port_paths\nputs @@WS\nreport_worst_slack -max -digits 4\nputs @@P\nreport_power" } }, { log() {}, progress() {}, raw() {} });
  const o = r.out, g = (a, b) => o.slice(o.indexOf(a), b ? o.indexOf(b) : undefined), mp = (s) => +/period_min = ([\d.]+)/.exec(s)?.[1];
  res[`${rc}_${pvt}`] = { reg: mp(g("@@REG", "@@PORT")), regText: g("@@REG", "@@PORT").trim().split("\n").slice(1).join(" "), port: mp(g("@@PORT", "@@WS")), ws: +/worst slack max (-?[\d.]+)/.exec(o)?.[1], powerW: +/^Total\s+\S+\s+\S+\s+\S+\s+(\S+)/m.exec(g("@@P"))?.[1] };
  console.log(name, rc, pvt, JSON.stringify(res[`${rc}_${pvt}`]));
}
writeFileSync(process.argv[4], JSON.stringify(res, null, 1));
