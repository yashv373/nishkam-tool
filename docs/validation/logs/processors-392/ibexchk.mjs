// Ibex, one corner (slow cells, max wires): the worst register paths and the clock gate at the run's own clock
import { readFileSync, readdirSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dir] = process.argv.slice(2), A = dir + "/browser/art/browser/", G = process.cwd() + "/web/vendor/gf180mcu/";
const { handle } = await import(pathToFileURL(process.cwd() + "/web/studio/engines/opensta.worker.js").href);
const v = readdirSync(A + "route").find((f) => f.endsWith("_route.v")), top = v.replace("_route.v", "");
const files = { [top + ".v"]: readFileSync(A + "route/" + v, "utf8"), "d.spef": readFileSync(`${A}route/${top}_max.spef`, "utf8"), "c.sdc": readFileSync(A + "sta/post-route/constraints.sdc", "utf8"), "x.lib.gz": new Uint8Array(readFileSync(`${G}lib-ss4v5-full/gf180mcu_fd_sc_mcu7t5v0__ss_125C_4v50.lib.gz`)) };
const rawTcl = ["read_spef /w/d.spef", "read_sdc /w/c.sdc",
  "puts {=== register to register data pins, setup}", "report_checks -path_delay max -from [all_registers -clock_pins] -to [all_registers -data_pins] -digits 4",
  "puts {=== register to asynchronous pins (recovery)}", "report_checks -path_delay max -from [all_registers -clock_pins] -to [all_registers -async_pins] -digits 4",
  "puts {=== clock gating checks}", "report_check_types -clock_gating_setup -clock_gating_hold -verbose -digits 4",
  "puts {=== latch time borrowing / latch D}", "report_checks -path_delay max -to [get_pins -of_objects [all_registers -level_sensitive] -filter {direction == input}] -digits 4"].join("\n");
console.log((await handle({ files, options: { top, rawTcl } }, { log() {}, progress() {}, raw() {} })).out);
