// node times.mjs <dump dir of a run> <LibreLane run dir>: each repair step's time here against LibreLane's own (bar: at most twice).
import { readFileSync, readdirSync, existsSync } from "node:fs";
const [dump, ref] = process.argv.slice(2);
for (const [ours, theirs] of [["repair_design", "openroad-repairdesignpostgpl"], ["cts", "openroad-cts"], ["rsz_postcts", "openroad-resizertimingpostcts"]]) {
  const d = readdirSync(ref).find((x) => x.replace(/^\d+-/, "") === theirs), log = `${dump}/${ours}/wasm.log`;
  if (!d || !existsSync(log)) { console.log(ours, "not run"); continue; }
  const [h, m, s] = readFileSync(`${ref}/${d}/runtime.txt`, "utf8").trim().split(":").map(Number), n = h * 3600 + m * 60 + s, w = +readFileSync(log, "utf8").match(/@@MS (\d+)/)?.[1] / 1000;
  console.log(`${ours}: ${w.toFixed(1)} s, LibreLane ${n.toFixed(1)} s, ${(w / n).toFixed(1)}x ${w <= 2 * n ? "within the bar" : "OVER the bar"}`);
}
