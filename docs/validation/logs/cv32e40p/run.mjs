// Issue #383. One unattended command: a design through Studio in Edge and through native LibreLane on the same files, compared after every stage.
//   node run.mjs <design.json> [more designs, smallest first] [--from <step>] [--resume] [--web <git ref>] [--out <dir>] [--dry]
//   node run.mjs --selfcheck [design.json]     no heavy run: page load and settings read-back, cleanup, resume after a kill
// Phase 1, every design: preflight, browser (Docker not needed), a browser-only report. Phase 2, every design: Docker is started if it is off
// (start only; nothing is ever stopped, restarted or removed), then convert nativeA nativeB measure judge swap and the full report.
// Exit: 0 both sides finished, 2 one side failed or hit a limit, 3 harness fault (later designs are not run; finished work keeps its report).
// --dry: no browser, no Docker. It extracts the web build and writes the SDCs and LibreLane configs, so they can be read before a run.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import zlib from "node:zlib";
import { spawn, execFileSync, execFile } from "node:child_process";
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import * as C from "./compare.mjs";

const HOME = os.homedir().replaceAll("\\", "/");
const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "../../../..");
const CONTAINER = "gf180";
const HOST_DESIGNS = process.env.HOST_DESIGNS || `${HOME}/eda/designs`;   // mounted at /foss/designs
const PW_DIR = process.env.PW_DIR || `${HOME}/AppData/Local/Temp/pw`;
const LOCKS = [`${HOME}/.claude/jobs/44da04d1/tmp/docker.lock`, `${HOST_DESIGNS}/nishkam_docker.lock`];
const PDKDIR = "/foss/pdks/gf180mcuD", STDL = "gf180mcu_fd_sc_mcu7t5v0", REF = `${PDKDIR}/libs.ref/${STDL}`;
const CORNERS = ["nom", "min", "max"].flatMap((rc) => ["tt_025C_5v00", "ss_125C_4v50", "ff_n40C_5v50"].map((p) => `${rc}_${p}`));
const FLOOR_MB = Math.max(1024, +process.env.NK_FLOOR_MB || 0), DESIGN_MS = 5 * 3600e3, LADDER_MS = 14 * 3600e3, NATIVE_MS = 2.5 * 3600e3;
const STAGE_MIN = { lint: 15, sim: 15, verify: 15, synth: 90, schematic: 30, presta: 30, floorplan: 15, place: 60, cts: 90, route: 180, sta: 60, signoff: 90 };
const STEPS = ["preflight", "browser", "convert", "nativeA", "nativeB", "measure", "judge", "swap", "report"];
// Studio's LibreLane steps and the native step directory that does the same
const LL_STEPS = { gpl_skipio: ["place", "openroad-globalplacementskipio"], ioplace: ["place", "openroad-ioplacement"], gpl: ["place", "openroad-globalplacement"],
  repair_design: ["place", "openroad-repairdesignpostgpl"], dpl: ["place", "openroad-detailedplacement"], cts: ["cts", "openroad-cts"], rsz_postcts: ["cts", "openroad-resizertimingpostcts"],
  grt: ["route", "openroad-globalrouting"], antenna: ["route", "openroad-repairantennas"], drt: ["route", "openroad-detailedrouting"], fill: ["route", "openroad-fillinsertion"] };

const sha = (b) => crypto.createHash("sha256").update(b).digest("hex");
// LibreLane (Python) writes bare Infinity and NaN for metrics without a path; JSON.parse refuses them, so they become null here.
const parseJson = (t) => JSON.parse(t.replace(/(:\s*|\[\s*|,\s*)(-?Infinity|NaN)(?=\s*[,}\]])/g, "$1null"));
const readJson = (f, d = null) => { let t; try { t = fs.readFileSync(f, "utf8"); } catch { return d; } try { return parseJson(t.replaceAll("\"~/", `"${HOME}/`)); } catch (e) { console.error(`unreadable JSON ${f}: ${e.message}`); return d; } };
const read = (f) => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };
const write = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof d === "string" || d instanceof Uint8Array ? d : JSON.stringify(d, null, 1)); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freeMB = () => Math.round(os.freemem() / 1048576);
class Harness extends Error {}
class Limit extends Error {}   // the design's own 5 h cap: a result, not a harness fault
const STUB = !!process.env.NK_STUB;   // selfcheck only: every step body is replaced by a short wait
const laptopGB = +(os.totalmem() / 2 ** 30).toFixed(1);
const dockerUp = () => { try { execFileSync("docker", ["info", "--format", "{{.ServerVersion}}"], { timeout: 30000, stdio: "pipe" }); return true; } catch { return false; } };
const ps = (cmd) => execFileSync("powershell", ["-NoProfile", "-c", cmd], { timeout: 120000 }).toString().trim();
const procs = () => ps("Get-CimInstance Win32_Process | % { \"$($_.ProcessId) $($_.ParentProcessId) $($_.Name)\" }").split(/\r?\n/).map((l) => l.trim().split(" "));
const tree = (root) => { const rows = procs(), ids = new Set([String(root)]); for (let n = -1; n !== ids.size;) { n = ids.size; for (const [p, pp] of rows) if (ids.has(pp)) ids.add(p); } return rows.filter(([p, , nm]) => p !== String(root) && ids.has(p) && nm !== "powershell.exe" && nm !== "conhost.exe").map(([p]) => +p); };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
// a local server left by a run that was killed: stop it only if it is still the one we started
function killLeftover(out) {
  const p = readJson(`${out}/pids.json`);
  if (p?.server && alive(p.server) && ps(`(Get-CimInstance Win32_Process -Filter "ProcessId=${+p.server}").CommandLine`).includes("serve-coi.mjs")) { try { process.kill(p.server); } catch { /* gone */ } return true; }
  return false;
}

// ---------- the swap child: one Studio engine step from native LibreLane's own input (heavy, so in its own process) ----------
async function swapChild(argsFile) {
  const a = readJson(argsFile), eng = (f) => import(pathToFileURL(`${a.web}/web/studio/engines/${f}`).href);
  const io = { log: (s) => process.stdout.write(s), progress() {}, raw() {} };
  if (a.step === "extract") {
    const P = await eng("pnr.worker.js");
    const r = await P.handle({ files: { [`${a.top}.def`]: fs.readFileSync(a.def, "utf8"), "constraints.sdc": fs.readFileSync(a.sdc, "utf8") }, options: { mode: "route", extractOnly: true, top: a.top, extractor: "openroad", multiCorner: true } }, io);
    for (const [f, d] of Object.entries(r.files)) if (/\.spef$/.test(f)) write(`${a.out}/${f}`, d);
  } else {
    const [L, P] = [await eng("librelane-flow.js"), await eng("pnr.worker.js")];
    const r = await L.runLibrelane({ files: {}, options: { ...a.options, from: a.step, to: a.step, resume: { odb: fs.readFileSync(a.odb), sdc: fs.readFileSync(a.sdc, "utf8") } } }, io, { preGpl: P.preGpl, floorplanDef: P.floorplanDef });
    write(`${a.out}/step.json`, r.steps.at(-1)); write(`${a.out}/o.def`, r.ckpt[a.step].def);
  }
  process.exit(0);
}

// ---------- one design ----------
async function runDesign(designFile, cli, phase, ladderEnd) {
  const D = readJson(designFile);
  if (!D) throw new Harness("cannot read " + designFile);
  const name = D.name, top = D.top, out = path.resolve(cli.out || `${HOME}/.claude/jobs/44da04d1/tmp/383`, name);
  const host = STUB || cli.noRun ? `${out}/host` : `${HOST_DESIGNS}/nishkam_383/${name}`, cdir = `/foss/designs/nishkam_383/${name}`;
  const rep = cli.report ? path.resolve(cli.report, name) : out;
  if (cli.report && (rep === out || !fs.existsSync(`${out}/state.json`))) throw new Harness("--report needs a saved run in " + out + " and another folder to write to");
  fs.mkdirSync(out, { recursive: true });
  const t0 = Date.now();
  let usedBefore = 0;
  const left = () => Math.min(DESIGN_MS - usedBefore - (Date.now() - t0), ladderEnd - Date.now());
  const log = (event, reason, extra = {}) => { fs.appendFileSync(`${out}/decisions.jsonl`, JSON.stringify({ t: new Date().toISOString(), design: name, event, reason, ...extra }) + "\n"); console.log(`[${name}] ${event}: ${reason}`); };
  const state = readJson(`${out}/state.json`, { done: {} });
  const status = (step, more = "") => write(`${out}/status.json`, { design: name, step, more, since: new Date().toISOString(), freeMB: freeMB() });
  const overall = () => {
    if (Date.now() > ladderEnd) throw new Harness("ladder cap of 14 h reached");
    if (left() <= 0) throw new Limit("design cap of 5 h reached");
  };

  // ----- inputs, fixed before anything runs
  const rtlFile = path.resolve(path.dirname(designFile), D.rtl), rtl = fs.existsSync(rtlFile) ? fs.readFileSync(rtlFile) : null;
  if (!rtl) throw new Harness(`RTL not found: ${rtlFile}${D.make ? ` (make it with: ${D.make})` : ""}`);
  const rtlSha = sha(rtl);
  if (D.sha256 && D.sha256 !== rtlSha) throw new Harness(`RTL sha256 ${rtlSha} is not the ${D.sha256} recorded in the design file`);
  const webRef = cli.web || D.webRef;
  if (!webRef) throw new Harness("no web build: set webRef in the design file or pass --web");
  const git = (...a) => execFileSync("git", ["-C", REPO, ...a], { maxBuffer: 1 << 28 }).toString().trim();
  const webSha = cli.report || phase === 2 ? state.key?.webSha :   // phase 2 keeps phase 1's build: the ref may move during the hours between
     git("rev-parse", `${webRef}^{commit}`);
  const key = { rtlSha, webSha, design: sha(fs.readFileSync(designFile)) };
  const same = JSON.stringify(state.key) === JSON.stringify(key);
  if (cli.report) { if (read(`${out}/web/.sha`) !== webSha) throw new Harness("--report: the saved web build is not the run's"); }
  else if (phase === 1) {
    if (cli.from || cli.resume) {
      if (!state.key && cli.from) throw new Harness("--from: no earlier run of this design in " + out);
      if (state.key && !same) throw new Harness("resume: the RTL, web build or design file changed since the run being resumed");
      state.done ||= {};
      if (cli.from) for (const s of STEPS.slice(STEPS.indexOf(cli.from))) delete state.done[s];
    } else state.done = {};
    delete state.fault; delete state.limit;
  } else if (!same) throw new Harness("the RTL, web build or design file changed between the two phases");
  // the design cap counts the steps that are kept, not attempts that were thrown away
  usedBefore = 1000 * STEPS.filter((s_) => state.done[s_]).reduce((a, s_) => a + (readJson(`${out}/${s_}/result.json`)?.seconds || 0), 0);
  if (!cli.report) {
  state.key = key; write(`${out}/state.json`, state);
  for (const l of LOCKS) if (read(`${l}/issue`) === "383") fs.rmSync(l, { recursive: true, force: true });   // our own stale lock after a crash or reboot
  log("start phase " + phase, cli.from ? `resume from ${cli.from}` : cli.resume ? "resume" : cli.dry ? "dry run" : "new run", { rtlSha, webRef, webSha, repo: git("rev-parse", "HEAD"), designCapH: DESIGN_MS / 3600e3, ladderCapH: LADDER_MS / 3600e3, designUsedMin: Math.round(usedBefore / 60000) });
  if (D.why && phase === 1) log("design choices", D.why);
  }

  // ----- the web build: `web` (unchanged, imported by Node) and `served` (version-stamped like a deploy, for Edge)
  const extract = (dir) => {
    if (fs.existsSync(`${dir}/.sha`) && read(`${dir}/.sha`) === webSha) return;
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const tar = execFileSync("git", ["-C", REPO, "archive", webSha, "web", "tools/serve-coi.mjs", ".github/stamp.mjs"], { maxBuffer: 1 << 30 });
    execFileSync("tar", ["-xf", "-"], { cwd: dir, input: tar, maxBuffer: 1 << 26 });
    write(`${dir}/.sha`, webSha);
  };
  const web = `${out}/web`, served = `${out}/served`;
  extract(web);
  const imp = (f) => import(pathToFileURL(`${web}/web/studio/${f}`).href);
  const { sdc } = await imp("engines/opensta.worker.js"), { pdkOf } = await imp("pdk.js"), LL = await imp("engines/librelane-flow.js");
  const P = pdkOf("gf180mcuD"), T = D.periodNs;
  const io = { top, clockPort: D.clockPort, periodNs: T, inputDelayNs: +(T * 0.2).toFixed(4), outputDelayNs: +(T * 0.2).toFixed(4), loadPf: 0.05, uncertaintyNs: 0.1 };
  const pnrSdc = sdc(io), signoffSdc = sdc({ ...io, propagated: true });   // exactly what app.js pnrSdc / Timing build
  const envOf = Object.fromEntries([...LL.envTcl({ DESIGN_NAME: top, CLOCK_PERIOD: T, CLOCK_PORT: D.clockPort, CLOCK_NET: D.clockPort, PL_TARGET_DENSITY_PCT: D.density }, {}, {}, P).matchAll(/^set ::env\((\w+)\) \{?(.*?)\}?$/gm)].map((m) => [m[1], m[2]]));
  const config = {
    DESIGN_NAME: top, VERILOG_FILES: `dir::${top}.v`, CLOCK_PORT: D.clockPort, CLOCK_PERIOD: T, PNR_SDC_FILE: "dir::pnr.sdc", SIGNOFF_SDC_FILE: "dir::signoff.sdc",
    FP_SIZING: "absolute", DIE_AREA: [0, 0, D.dieW, D.dieH], PL_TARGET_DENSITY_PCT: D.density, SYNTH_STRATEGY: "AREA 0", ERROR_ON_LINTER_ERRORS: false,
    CTS_CLK_BUFFERS: P.cts.bufs, CTS_ROOT_BUFFER: envOf.CTS_ROOT_BUFFER, GRT_THREADS: 4, DRT_THREADS: 4, STA_THREADS: 2,
    ...(D.latch ? { SYNTH_LATCH_MAP: "dir::latch_map.v" } : {}),
  };
  if (!cli.report) {
  write(`${out}/inputs/${top}.v`, rtl); write(`${out}/inputs/pnr.sdc`, pnrSdc); write(`${out}/inputs/signoff.sdc`, signoffSdc); write(`${out}/inputs/config.json`, config);
  log("same settings", "RTL, clock, IO delays 20 % of the period, load 0.05 pF, die, density, gf180mcuD and nine corners are the same on both sides; CTS buffer list and root buffer are set natively to Studio's pdk.js values (clkbuf_16 fails pin access, DRT-1231)");
  log("CTS_APPLY_NDR", "not set natively, so LibreLane's own default applies: 'half' on gf180mcuD (resolved.json of native runs that did not set it, e.g. val32_picorv32 of README section 32). Studio's LibreLane recipe also uses 'half'. The 'none' in logs/resize-379/config.json was a workaround for DRT-0073, not what a user gets");
  }
  if (cli.dry) { console.log(JSON.stringify(config, null, 1) + "\n" + pnrSdc); return 0; }

  // ----- Docker helpers
  const docker = (...a) => execFileSync("docker", a, { maxBuffer: 1 << 28, timeout: 120000, stdio: ["ignore", "pipe", "pipe"] }).toString();
  const sh = (cmd) => C.noLoginLines(docker("exec", CONTAINER, "bash", "-lc", cmd));
  const held = [];
  const lock = async () => {
    for (let i = 0; ; i++) {
      try { for (const l of LOCKS) { fs.mkdirSync(l); held.push(l); write(`${l}/issue`, "383"); } return; }
      catch (e) { unlock(); if (e.code !== "EEXIST") throw e; if (i >= 60) throw new Harness("the Docker lock was held by another job for 30 min"); if (!i) log("waiting", "Docker lock is held by another job"); await sleep(30000); }
    }
  };
  const unlock = () => { while (held.length) fs.rmSync(held.pop(), { recursive: true, force: true }); };
  const killJob = () => { try { sh(`test -f ${cdir}/job.pid && kill -KILL -- -$(cat ${cdir}/job.pid) 2>/dev/null; rm -f ${cdir}/job.pid`); } catch { /* gone */ } };
  // a long job in the container, in its own process group, watched for the memory floor and its limit
  const job = async (script, logFile, stepLimitMs) => {
    const limitMs = Math.min(stepLimitMs, Math.max(60e3, left()));
    try { if (docker("inspect", "-f", "{{.State.Running}}", CONTAINER).trim() !== "true") throw new Error("container gf180 is not running"); }
    catch (e) { throw new Harness("Docker is not reachable: " + String(e.stderr || e.message).slice(0, 200)); }
    await lock();
    try {
      killJob();   // only ever a job this script started here (crash or reboot before)
      write(`${host}/job.sh`, `echo $$ > ${cdir}/job.pid\ncd ${cdir}\nunset PDK STD_CELL_LIBRARY\n${script}\n`);
      fs.mkdirSync(path.dirname(logFile), { recursive: true });
      const fd = fs.openSync(logFile, "w"), t = Date.now();
      const p = spawn("docker", ["exec", CONTAINER, "bash", "-lc", `setsid -w bash ${cdir}/job.sh`], { stdio: ["ignore", fd, fd] });
      let code = null, why = null, peakMb = 0, low = freeMB();
      p.on("exit", (c) => (code = c ?? 1)); p.on("error", () => (code = 1));
      while (code === null) {
        await sleep(5000);
        const f = freeMB(); low = Math.min(low, f);
        execFile("docker", ["exec", CONTAINER, "sh", "-c", "grep '^anon ' /sys/fs/cgroup/memory.stat"], (e, s) => { if (!e) peakMb = Math.max(peakMb, Math.round(+s.split(" ")[1] / 1048576) || 0); });
        if (f < FLOOR_MB) why = `laptop memory floor: ${f} MB free`;
        if (Date.now() - t > limitMs) why = `time limit ${Math.round(limitMs / 60000)} min`;
        if (why) { killJob(); p.kill(); break; }
      }
      fs.closeSync(fd);
      return { code: why ? -1 : code, why, seconds: Math.round((Date.now() - t) / 1000), peakMb, minFreeMb: low };
    } finally { unlock(); }
  };

  const ensureDocker = async () => {   // start only: never restart, recreate, stop or remove anything
    const deadline = Date.now() + 5 * 60000;
    if (!dockerUp()) {
      log("docker", "off: starting Docker Desktop (waiting up to 5 min)");
      try { execFileSync("docker", ["desktop", "start", "--timeout", "300"], { timeout: 320000, stdio: "pipe" }); } catch (e) { log("docker", "docker desktop start: " + String(e.stderr || e.message).slice(0, 200)); }
      while (!dockerUp()) { if (Date.now() > deadline) throw new Harness("Docker did not start within 5 min"); await sleep(10000); }
    }
    const running = () => { try { return docker("inspect", "-f", "{{.State.Running}}", CONTAINER).trim() === "true"; } catch (e) { throw new Harness("container gf180 does not exist (this script does not create it): " + String(e.stderr || e.message).slice(0, 200)); } };
    if (!running()) {
      log("docker", "starting the existing container gf180");
      docker("start", CONTAINER);
      await sleep(10000);
      if (!running()) throw new Harness("container gf180 did not stay up after start");
    }
  };

  const results = (s) => readJson(`${out}/${s}/result.json`);
  const step = async (name_, fn) => {
    if (state.done[name_]) { log("skip " + name_, "done in the run being resumed"); return results(name_); }
    overall(); status(name_); const t = Date.now(); log("begin " + name_, `free ${freeMB()} MB`);
    let r;
    try { r = STUB ? (await sleep(1500), { ok: true, stub: true }) : await fn(); } catch (e) { if (e instanceof Harness || e instanceof Limit) throw e; r = { ok: false, error: String(e.stack || e).slice(0, 2000) }; }
    r = { ...r, seconds: Math.round((Date.now() - t) / 1000) };
    write(`${out}/${name_}/result.json`, r); state.done[name_] = true; write(`${out}/state.json`, state);
    log("end " + name_, r.ok ? `ok in ${r.seconds} s` : `FAILED: ${r.error || r.why || "see result.json"}; the other side still runs, nothing is retried with other settings`);
    return r;
  };

  const stepDir = (tag, suffix) => { const r = `${host}/runs/${tag}`; const d = fs.existsSync(r) && fs.readdirSync(r).find((f) => f.replace(/^\d+-/, "").replace(/-\d+$/, "") === suffix); return d ? `${r}/${d}` : null; };
  const toHost = (p) => p.replace(/^\/foss\/designs/, HOST_DESIGNS);
  const art = `${out}/browser/art/browser`;
  const studioDef = { place: `${art}/place/${top}.def`, cts: `${art}/cts/${top}.def`, route: `${art}/route/${top}_route.def` };
  const stepDefs = (tag) => Object.fromEntries(Object.entries(LL_STEPS).map(([id, [, sfx]]) => { const d = stepDir(tag, sfx); const f = d && readJson(`${d}/state_out.json`)?.def; return [id, f ? toHost(f) : null]; }).filter(([, v]) => v));
  // engine outputs outside place-and-route keep their bare names in the page (synthesis); the others are under browser/<stage>/
  const netlist = `${out}/browser/art/netlist.v`, statJson = `${out}/browser/art/stat.json`;
  const studioSteps = () => Object.fromEntries(["place", "cts", "route"].flatMap((s) => readJson(`${art}/${s}/${top}.librelane.json`, [])).map((x) => [x.id, x]));
  const findFile = (dir, re) => (dir && fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map((f) => `${dir}/${String(f).replace(/\\/g, "/")}`).filter((f) => re.test(f)) : []);
  const sides = () => ({
    studio: { nl: [`${art}/route/${top}_route.v`, `${art}/cts/${top}.v`].find((f) => fs.existsSync(f)) || `${art}/cts/${top}.v`, spef: (rc) => `${art}/route/${top}${rc === "nom" ? "" : "_" + rc}.spef` },
    ...Object.fromEntries(["A", "B"].map((t) => [t, { nl: findFile(`${host}/runs/${t}/final/nl`, /\.v$/)[0], spef: (rc) => findFile(`${host}/runs/${t}/final/spef`, new RegExp(`/${rc}[^/]*/?[^/]*\\.spef$`))[0] }])),
  });

  async function buildReport() {
    const rows = [], add = (stage, metric, kind, studio, nativeB, nativeA, swap) => rows.push({ stage, metric, kind, studio, nativeB, nativeA, ...(swap === undefined ? {} : { swap }) });
    const br = results("browser"), A = results("nativeA"), B = results("nativeB"), m = results("measure")?.m || {}, J = results("judge")?.j || {}, mine = studioSteps(), mA = A?.metrics || {}, mB = B?.metrics || {};
    const notes = [results("convert")?.note || "conversion check: not run", "layout positions and PDN are compared at the three stage boundaries only (Studio keeps no DEF for the steps inside a stage)",
      "not done: antenna, DRC and LVS are not re-run on swapped inputs, so their cause shows as not known; GDS shapes are counted, not XORed; floorplan is seen in the placement DEF"];
    // synthesis
    const nlA = stepDir("A", "yosys-synthesis"), cellsA = nlA && read(`${nlA}/${top}.nl.v`), cellsS = read(netlist);
    if (cellsA || cellsS) {
      const a = cellsA ? C.netlistCells(cellsA) : {}, s = cellsS ? C.netlistCells(cellsS) : {};
      const total = (h, has) => (has ? Object.values(h).reduce((x, y) => x + y, 0) : null);
      add("synthesis", "cells", "count", total(s, cellsS), null, total(a, cellsA));
      add("synthesis", "cell area um2", "area", readJson(statJson)?.design?.area, null, nlA && readJson(`${nlA}/state_out.json`)?.metrics?.["design__instance__area"]);
      for (const k of [...new Set([...Object.keys(a), ...Object.keys(s)])].sort()) add("synthesis", `cells of type ${k}`, "count", cellsS ? s[k] || 0 : null, null, cellsA ? a[k] || 0 : null);
    } else add("synthesis", "netlist", "count", null, null, null);
    // layout steps, same measuring script on both sides
    for (const id of Object.keys(LL_STEPS)) {
      const sw = readJson(`${out}/swap/${id}/step.json`);
      for (const [f, kind, label] of [["instances", "count", "instances"], ["cell_area_um2", "area", "cell area um2"], ["hpwl_um", "length", "HPWL um"]])
        add(`step ${id}`, label, kind, mine[id]?.[f], m[`B_${id}`]?.[f], m[`A_${id}`]?.[f], sw ? sw[f] ?? null : undefined);
      const bh = m[`B_${id}`]?.hist, ah = m[`A_${id}`]?.hist, sh_ = mine[id]?.hist;
      if (sh_ && bh) for (const [label, re] of [["buffers", /^(buf|dlyb|dlya|dlyc|dlyd)_/], ["clock buffers and inverters", /^clk(buf|inv)_/]]) {
        const n = (h) => (h ? Object.entries(h).filter(([k]) => re.test(k)).reduce((a, [, v]) => a + v, 0) : null);
        add(`step ${id}`, label, "count", n(sh_), n(bh), n(ah), sw ? n(sw.hist) : undefined);
      }
    }
    // stage DEFs
    for (const [stage, sfx, id] of [["placement DEF", "openroad-detailedplacement", "dpl"], ["clock tree DEF", "openroad-resizertimingpostcts", "rsz_postcts"], ["routing DEF", "openroad-fillinsertion", "fill"]]) {
      const key = stage.startsWith("placement") ? "place" : stage.startsWith("clock") ? "cts" : "route";
      const def = (f) => (f && fs.existsSync(f) ? C.parseDef(fs.readFileSync(f, "utf8")) : null), bf = stepDefs("B")[id], af = stepDefs("A")[id];
      const s = def(studioDef[key]), b = def(bf), a = def(af), sw = def(`${out}/swap/${id}/o.def`);
      const get = (d, f) => (d ? f(d) : null);
      for (const [label, kind, f] of [["die um", "count", (d) => d.die?.[2] * d.die?.[3]], ["rows", "count", (d) => d.rows], ["tap and endcap cells", "count", (d) => d.taps], ["power grid shapes", "count", (d) => Object.values(d.pdn).reduce((x, y) => x + y, 0)], ["logic instances", "count", (d) => d.logic]])
        add(stage, label, kind, get(s, f), get(b, f), get(a, f), sw ? f(sw) : undefined);
      const pb = s && b ? C.positions(s, b) : null, pa = s && a ? C.positions(s, a) : null;
      add(stage, "share of native B instances at the same place", "fraction", pb?.sameShare, b ? 1 : null, pa?.sameShare, sw && b ? C.positions(sw, b).sameShare : undefined);
      add(stage, "mean distance of same-named instances um", "info", pb?.meanDistUm, 0, pa?.meanDistUm);
    }
    // routing and repair results
    const raw = C.parseRaw((read(`${out}/browser/raw.log`) || "") + "\n" + (read(`${out}/browser/console.txt`) || ""));   // Magic DRC and LVS results are console lines
    for (const [label, kind, mineV, key] of [["routed wirelength um", "length", raw.wirelength, "route__wirelength"], ["vias", "length", raw.vias, "route__vias"], ["router DRC errors", "violation", raw.drtErrors, "route__drc_errors"], ["antenna violating nets", "violation", raw.antennaNets, "antenna__violating__nets"]])
      add("routing", label, kind, mineV, mB[key], mA[key]);
    // extraction
    const spef = (f) => (f && fs.existsSync(f) ? C.parseSpef(fs.readFileSync(f, "utf8")) : null);
    for (const rc of ["nom", "min", "max"]) {
      const s = spef(sides().studio.spef(rc)), b = spef(sides().B.spef(rc)), a = spef(sides().A.spef(rc)), sw = spef(`${out}/swap/extract/${top}${rc === "nom" ? "" : "_" + rc}.spef`);
      add("extraction", `total wire cap pF ${rc}`, "rc", s?.capPf, b?.capPf, a?.capPf, sw ? sw.capPf : undefined);
      add("extraction", `total wire res ohm ${rc}`, "rc", s?.resOhm, b?.resOhm, a?.resOhm, sw ? sw.resOhm : undefined);
    }
    // STA: (1) what each flow reports, (2) native OpenSTA with one script on both layouts (tells a tool difference from a layout difference)
    const own = (c) => { const t = read(`${art}/sta/post-route${c === "nom_tt_025C_5v00" ? "" : "." + c}/timing.rpt`) || "", ws = [...t.matchAll(/worst slack(?: max| min)? (\S+)/g)], tn = [...t.matchAll(/tns(?: max| min)? (\S+)/g)]; return { setup_ws: ws[0]?.[1], hold_ws: ws[1]?.[1], setup_tns: tn[0]?.[1], hold_tns: tn[1]?.[1] }; };
    const check = [];
    for (const c of CORNERS) {
      const o = own(c);
      for (const [f, key] of [["setup_ws", "timing__setup__ws"], ["hold_ws", "timing__hold__ws"], ["setup_tns", "timing__setup__tns"], ["hold_tns", "timing__hold__tns"]]) {
        add("STA as each flow reports it", `${f} ${c}`, f.startsWith("hold") ? "hold" : "slack", o[f], mB[`${key}__corner:${c}`], mA[`${key}__corner:${c}`]);
        if (mB[`${key}__corner:${c}`] !== undefined) check.push([J.B?.[c]?.[f], mB[`${key}__corner:${c}`]]);
      }
      for (const [f, kind] of [["setup_ws", "slack"], ["hold_ws", "hold"], ["setup_tns", "slack"], ["slew", "count"], ["cap", "count"], ["skew", "delay"], ["latency_worst_skew_pair", "delay"], ["power", "power"]])
        add("same native OpenSTA on both layouts", `${f} ${c}`, kind, J.studio?.[c]?.[f], J.B?.[c]?.[f], J.A?.[c]?.[f]);
    }
    notes.push("skew is source latency - target latency + CRPR of report_clock_skew, without the clock uncertainty; latency_worst_skew_pair is the longer path of that pair, not the design's longest clock path");
    const jc = C.judgeCheck(check);
    notes.push(jc.valid ? `cross-judge check: on native B's own files it gives LibreLane's slacks in all ${jc.seen} values` : jc.seen ? `CROSS-JUDGE INVALID: on native B's own files it does not give LibreLane's slacks in ${jc.bad} of ${jc.seen} values` : "cross-judge NOT checked: no native B slacks to compare with");
    if (!fs.existsSync(`${art}/route/${top}_route.v`)) notes.push("Studio's judged netlist is the one after the clock tree, so antenna diodes added during routing are not in it");
    // IR, DRC, LVS
    const irLog = (t) => C.parseRaw(read(`${stepDir(t, "openroad-irdropreport")}/openroad-irdropreport.log`) || "").ir, irB = irLog("B"), irA = irLog("A");
    for (const net of ["VDD", "VSS"]) {
      const worst = `design_powergrid__drop__worst__net:${net}__corner:nom_tt_025C_5v00`;
      add("IR drop", `worst ${net} V`, "ir", raw.ir[net]?.worst, mB[worst], mA[worst]);
      add("IR drop", `avg ${net} V`, "ir", raw.ir[net]?.avg, irB[net]?.avg, irA[net]?.avg);   // LibreLane's average metric for VDD is a voltage, not a drop
    }
    add("signoff", "Magic DRC errors", "violation", raw.magicDrc, mB.magic__drc_error__count, mA.magic__drc_error__count);
    const lvs = (x) => (x.design__lvs_error__count === undefined ? null : x.design__lvs_error__count === 0 ? 1 : 0);
    add("signoff", "LVS match (1 = yes)", "violation", raw.lvsMatch, lvs(mB), lvs(mA));
    // GDS
    const { parseGds } = await imp("viewers/gds-parser.js");
    const gds = (f) => (f && fs.existsSync(f) ? C.gdsCounts(parseGds(fs.readFileSync(f))) : null);
    const nativeGds = (t) => findFile(stepDir(t, "magic-streamout"), /\.gds$/)[0];
    const gs = gds(`${art}/signoff/${top}.gds`), gb = gds(nativeGds("B")), ga = gds(nativeGds("A"));
    if (gs || gb) for (const l of [...new Set([gs, gb, ga].flatMap((g) => Object.keys(g?.layers || {})))].sort()) add("GDS (Magic)", `shapes on layer ${l}`, "count", gs ? gs.layers[l] || 0 : null, gb ? gb.layers[l] || 0 : null, ga ? ga.layers[l] || 0 : null);
    else add("GDS (Magic)", "shapes per layer", "count", null, null, null);
    const total = (g) => (g ? Object.values(g.cells).reduce((x, y) => x + y, 0) : null);
    add("GDS (Magic)", "placed cell references", "count", total(gs), total(gb), total(ga));
    // settings
    const resolved = readJson(`${host}/runs/B/resolved.json`) || readJson(`${host}/runs/A/resolved.json`);
    const norm = (v) => (Array.isArray(v) ? v.join(" ") : v === true ? "1" : v === false ? "0" : v === null ? "" : String(v));
    const settings = resolved ? Object.entries(envOf).filter(([k]) => k in resolved && !/LEF|LIB|FILE|DIR|_PATH|^_/.test(k)).filter(([k, v]) => { const n = norm(resolved[k]); return !(v === n || (C.num(v) !== null && C.num(v) === C.num(n))); }).map(([k, v]) => ({ key: k, studio: v || "(empty)", native: norm(resolved[k]) || "(unset)" })) : [];
    if (resolved) { write(`${rep}/settings-studio.json`, envOf); write(`${rep}/settings-native.json`, resolved); notes.push(`${Object.keys(envOf).filter((k) => !(k in resolved)).length} Studio settings have no key of that name in resolved.json and were not compared (settings-studio.json, settings-native.json)`); }
    else notes.push("settings not compared: no resolved.json");
    const used = read(`${art}/sta/post-route/constraints.sdc`);
    notes.push(used === null ? "Studio's own post-route SDC was not saved, so it was not checked against inputs/signoff.sdc" : used.trim() === signoffSdc.trim() ? "Studio's post-route SDC is the same text as inputs/signoff.sdc" : "STUDIO'S POST-ROUTE SDC DIFFERS from inputs/signoff.sdc (compare browser/art/browser/sta/post-route/constraints.sdc)");
    notes.push("clock constraint on both sides is the SDC in inputs/ (uncertainty 0.1 ns), so LibreLane's 0.25 ns default in the setting list does not reach timing");
    const sideFail = [["browser", br], ["native A", A], ["native B", B], ["conversion check", results("convert")], ["judge", results("judge")], ["measure", results("measure")]].filter(([, r]) => r && !r.ok).map(([k, r]) => `${k}: ${r.why || r.error}`);
    const times = [...(br?.times || []), ...(br?.studioRecipe?.times || []), ...(A?.times || []), ...(B?.times || []), ...STEPS.map((s) => ({ side: "script", stage: s, seconds: results(s)?.seconds, result: results(s) ? (results(s).ok ? "ok" : "failed") : "not run" })).filter((x) => x.result !== "not run")];
    const at = (r) => { const i = Object.keys(LL_STEPS).indexOf(r.stage.replace("step ", "")); if (i >= 0) return 1 + i;
      return { synthesis: 0, "placement DEF": 5.5, "clock tree DEF": 7.5, "routing DEF": 11.5, routing: 11.6, extraction: 12, "STA as each flow reports it": 13, "same native OpenSTA on both layouts": 14, "IR drop": 15, signoff: 16, "GDS (Magic)": 17 }[r.stage]; };
    rows.sort((a, b) => at(a) - at(b));   // flow order, so "first stage that differs" means first
    const md = C.report({ design: name, periodNs: T, rows, failures: [...sideFail, ...(state.fault ? ["harness fault: " + state.fault] : [])], limit: br?.limit || A?.limit || B?.limit || state.limit || (br && !br.ok ? br.why : null), settings, versions: { ...results("preflight")?.versions, ...readJson(`${out}/versions-native.json`) }, times, notes });
    write(`${rep}/REPORT.md`, md); write(`${rep}/rows.json`, C.judgeRows(rows, T));
  }

  if (cli.report) { await buildReport(); return 0; }

  // whatever is about to run again is moved aside first, so no report can read an earlier run's output as this one's
  if (phase === 1) {
    const ts = Date.now(), outputs = { preflight: [`${out}/preflight`], browser: [`${out}/browser`, `${out}/browser-studio`], convert: [`${out}/convert`],
      nativeA: [`${out}/nativeA`, `${out}/versions-native.json`, `${host}/runs/A`], nativeB: [`${out}/nativeB`, `${host}/runs/B`],
      measure: [`${out}/measure`, `${host}/measure`], judge: [`${out}/judge`, `${host}/judge`], swap: [`${out}/swap`] };
    for (const [s_, list] of Object.entries(outputs)) if (!state.done[s_]) for (const p of list) if (fs.existsSync(p)) fs.renameSync(p, `${p}.earlier-${ts}`);
  }

  // ===== preflight of phase 1: no Docker needed; if it is up, say so and how much memory it holds
  const phase1 = async () => {
  await step("preflight", async () => {
    const up = dockerUp(), held_ = up ? ps("[int](((Get-Process vmmem*,com.docker*,'Docker Desktop' -ErrorAction SilentlyContinue | Measure-Object WorkingSet64 -Sum).Sum) / 1MB)") : "0";
    const min = (D.minFreeGB || 2.5) * 1024, disk = fs.statfsSync(out), diskGB = Math.round(disk.bavail * disk.bsize / 2 ** 30);
    log("docker", up ? `up, its processes hold ${held_} MB; it is left running, so this design needs ${min} MB free to start` : `off; this design needs ${min} MB free to start`);
    if (diskGB < 15) throw new Harness(`free disk ${diskGB} GB is under 15 GB`);
    for (const l of LOCKS) if (fs.existsSync(l) && read(`${l}/issue`) !== "383") { if (!cli.noRun) throw new Harness("another job holds " + l); log("note", "another job holds " + l); }
    const host_ = ps("Get-CimInstance Win32_Process | ? { $_.CommandLine -match 'selftest|edge\\.cjs|--headless' -and $_.Name -match 'node|msedge|chrome' } | % { $_.ProcessId }");
    if (host_ && cli.noRun) log("note", "another headless browser is up; this check presses no Run and goes on", { pids: host_.replace(/\s+/g, " ") });
    else if (host_) throw new Harness("another headless browser or self-test is running on this laptop: pids " + host_.replace(/\s+/g, " "));
    const v = {};
    v["studio build"] = `web ${webSha}`;
    v["studio yosys"] = "@yowasp/yosys 0.68.1207 (web/studio/engines/yosys.worker.js)";
    v["studio engines"] = ["openroad-pnr", "opensta", "magic", "netgen", "librelane-scripts"].map((d) => `${d} ${fs.readdirSync(`${web}/web/vendor/${d}`).join(" ")}`).join("; ");
    v["laptop"] = `${laptopGB} GB RAM, ${os.cpus().length} threads`;
    return { ok: true, versions: v, free: freeMB(), minStartMB: min, dockerUp: up, dockerHeldMB: +held_, diskGB };
  });
  // ===== browser
  const browserRun = async (dir, recipe) => {
    const art = `${out}/${dir}/art`; fs.mkdirSync(art, { recursive: true });
    const need = results("preflight")?.minStartMB || 2560;
    for (let i = 0; freeMB() < need; i++) { if (i >= 20) throw new Harness(`free RAM ${freeMB()} MB stayed under ${need} MB before the browser run (Docker's VM holds memory; --from browser after freeing it)`); await sleep(30000); }
    extract(served);
    if (!fs.existsSync(`${served}/.stamped`)) { execFileSync("node", [`${served}/.github/stamp.mjs`, `${served}/web`, webSha.slice(0, 8)]); write(`${served}/.stamped`, "1"); }
    const { chromium } = createRequire(`${PW_DIR}/x.js`)("playwright-core");
    let server, br, port = D.port || 8383;
    if (killLeftover(out)) log("cleanup", "stopped the local server a killed run had left");
    const up = async () => {
      server = spawn("node", [`${served}/tools/serve-coi.mjs`, String(port)], { stdio: "ignore" });
      for (let i = 0; i < 50; i++) { await sleep(200); if (server.exitCode !== null) throw new Error("server exited (port busy?)"); if (await new Promise((r) => http.get(`http://127.0.0.1:${port}/studio.html`, (s) => { s.resume(); r(s.statusCode === 200); }).on("error", () => r(false)))) break; }
      write(`${out}/pids.json`, { server: server.pid });
      br = await chromium.launch({ channel: "msedge", headless: true });
    };
    try { await up(); } catch (e) {
      log("retry", "harness fault, the one automatic retry: " + e.message.slice(0, 200)); server?.kill(); port++;
      try { await up(); } catch (e2) { server?.kill(); throw new Harness("browser or server failed to start twice: " + e2.message); }
    }
    const t = Date.now(), times = {}, within = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("page busy")), ms))]);
    let peakNow = 0, peakAll = 0, low = freeMB(), running = null, why = null, crashed = false, lastLog = "";
    const sample = () => execFile("powershell", ["-NoProfile", "-c", "Get-CimInstance Win32_Process | % { \"$($_.ProcessId) $($_.ParentProcessId) $($_.PrivatePageCount) $($_.Name)\" }"], { maxBuffer: 1 << 24 }, (e, s) => {
      if (e) return;
      const rows = s.split(/\r?\n/).map((l) => l.trim().split(" ")).filter((l) => l.length >= 4), ids = new Set([String(process.pid)]);
      for (let n = -1; n !== ids.size;) { n = ids.size; for (const [p, pp] of rows) if (ids.has(pp)) ids.add(p); }
      const mb = Math.round(rows.filter(([p, , , nm]) => ids.has(p) && nm !== "powershell.exe").reduce((a, r) => a + +r[2], 0) / 1048576);
      peakNow = Math.max(peakNow, mb); peakAll = Math.max(peakAll, mb);
      fs.appendFileSync(`${out}/${dir}/memory.txt`, `${((Date.now() - t) / 1000).toFixed(1)}s free=${freeMB()} private=${mb}\n`);
    });
    const timer = setInterval(sample, 5000);
    let page;
    try {
      page = await br.newPage({ viewport: { width: 1440, height: 900 } });
      page.on("console", (m) => { if (/error|warn/i.test(m.type())) fs.appendFileSync(`${out}/${dir}/page.txt`, m.type() + ": " + m.text().slice(0, 400) + "\n"); });
      page.on("pageerror", (e) => fs.appendFileSync(`${out}/${dir}/page.txt`, "pageerror: " + String(e).slice(0, 400) + "\n"));
      page.on("crash", () => (crashed = true));
      const B = `http://127.0.0.1:${port}`;
      await page.goto(B + "/index.html");
      const project = { name, files: { [`${top}.v`]: rtl.toString() } };
      const opts = { pdk: "gf180mcuD", top, tb: "", clockPort: D.clockPort, clockPeriod: T, dieW: D.dieW, dieH: D.dieH, density: D.density, strategy: "AREA 0", recipe, repair: true, uncertainty: 0.1, loadPf: 0.05, inDelay: "", outDelay: "", extractor: "openroad", multiCorner: true, pdEngine: "browser", pdTool: "openroad", pdTimeout: 10800, cores: "auto" };
      write(`${out}/${dir}/opts.json`, opts);
      await page.evaluate(([p, o]) => { localStorage.clear(); localStorage.setItem("studio:tour", "1"); localStorage.setItem("studio:project:v1:seedcleared", "1"); localStorage.setItem("studio:project:v1", p); localStorage.setItem("studio:opts", o); }, [JSON.stringify(project), JSON.stringify(opts)]);
      await page.goto(B + "/studio.html?mock");
      await page.waitForFunction(() => window.monaco && document.getElementById("runAll"), null, { timeout: 120000 });
      await page.waitForTimeout(8000);
      const isolated = await page.evaluate(() => crossOriginIsolated), edge = br.version();
      log("browser", `Edge ${edge}, cross-origin isolated ${isolated}, recipe ${recipe}, timing repair on`);
      if (!isolated) throw new Harness("the page is not cross-origin isolated, so OpenROAD would run on one thread");
      // what the Properties panel and the editor really hold, against what was asked for
      const back = await within(page.evaluate(([want, src]) => {
        const shown = {}, wrong = [], notVerifiable = [];
        for (const [k, v] of Object.entries(want)) {
          const el = document.getElementById(k === "pdk" ? "pdk" : "o_" + k);
          if (!el) { notVerifiable.push(k); continue; }
          shown[k] = el.type === "checkbox" ? el.checked : el.value;
          if (String(shown[k]) !== String(v)) wrong.push(`${k}: asked ${v}, shows ${shown[k]}`);
        }
        const lf = (x) => x.replace(/\r\n/g, "\n");
        const editor = window.monaco.editor.getModels().some((m) => lf(m.getValue()) === lf(src));
        if (!editor) wrong.push("no editor model holds the RTL given");
        return { shown, notVerifiable, editor, wrong };
      }, [opts, rtl.toString()]), 60000);
      write(`${out}/${dir}/readback.json`, back);
      log("settings read back", `${Object.keys(back.shown).length} from the page's controls, editor holds the file: ${back.editor}, not verifiable from the page: ${back.notVerifiable.join(" ") || "none"}; ${back.wrong.length} wrong`);
      if (back.wrong.length) throw new Harness("Studio did not take the settings: " + back.wrong.join("; "));
      const view = () => within(page.evaluate(() => ({ st: [...document.querySelectorAll("#nav .stage")].map((e) => [e.dataset.id, e.className.match(/st-([a-z-]+)/)?.[1] || ""]), busy: document.documentElement.dataset.nkBusy || "", fin: JSON.parse(localStorage.getItem("studio:state") || "{}"), log: document.getElementById("log").textContent })), 20000);
      if (cli.noRun) { await page.waitForSelector("#runAll", { timeout: 30000 }); if (process.env.NK_HANG) { write(`${out}/hang`, "1"); await sleep(600000); } }
      else { await page.click("#runAll"); await page.waitForFunction(() => document.documentElement.dataset.nkBusy, null, { timeout: 60000 }); }
      let shots = 0, lastAnswer = Date.now();
      for (; !cli.noRun;) {
        await sleep(3000);
        low = Math.min(low, freeMB());
        if (crashed) why = "the page crashed (out of memory is the usual cause)";
        else if (freeMB() < FLOOR_MB) why = `laptop memory floor: ${freeMB()} MB free`;
        else if (running && Date.now() - times[running].t0 > (D.stageMin?.[running] || STAGE_MIN[running] || 60) * 60000) why = `time limit of stage ${running}`;
        else if (left() <= 0) why = "the 5 h design cap or the 14 h ladder cap";
        else if (Date.now() - lastAnswer > 30 * 60000) why = "the page did not answer for 30 min";
        if (why) break;
        let s; try { s = await view(); lastAnswer = Date.now(); } catch (e) { if (/closed|crash/i.test(e.message)) { why = e.message.slice(0, 200); break; } continue; }
        if (s.log !== lastLog) { lastLog = s.log; write(`${out}/${dir}/console.txt`, s.log); }
        for (const [id, shown] of s.st) {
          // the box class says "failed" for a timing fail too, so the stage's real state comes from the saved run state
          const st = shown === "running" ? shown : s.fin[id]?.st || shown;
          if (st === "running" && !times[id]) { times[id] = { t0: Date.now() }; running = id; peakNow = 0; status("browser", id); log("stage begins", `${dir}: ${id}`); }
          else if (st !== "running" && times[id] && !times[id].result) { Object.assign(times[id], { result: st, seconds: Math.round((Date.now() - times[id].t0) / 1000), peakMb: peakNow }); if (running === id) running = null;
            log("stage ends", `${dir}: ${id} ${st} after ${times[id].seconds} s, peak ${times[id].peakMb} MB`);
            try { await within(page.screenshot({ path: `${out}/${dir}/${String(shots++).padStart(2, "0")}-${id}.png` }), 30000); } catch { /* evidence only */ } }
        }
        if (!s.busy) break;
      }
      try { await sleep(2000); const end = await view(); write(`${out}/${dir}/console.txt`, end.log); for (const [id, v] of Object.entries(end.fin)) { if (!times[id]) times[id] = { result: v.st, seconds: null, peakMb: null }; else times[id].result ||= v.st; } } catch { /* page gone */ }
      const lastStage = running || Object.keys(times).at(-1) || "start";
      if (why && /memory|crashed/.test(why)) why = `memory at stage ${lastStage} on a ${laptopGB} GB laptop (${why}; peak of the browser processes ${peakAll} MB, least free ${low} MB)`;
      let noRoom = false;
      if (why) {
        // Studio's Run All button is its stop button while a run is on
        await within(page.evaluate(() => { if (document.documentElement.dataset.nkBusy) document.getElementById("runAll").click(); }), 5000).catch(() => {});
        for (let i = 0; i < 10 && freeMB() < FLOOR_MB; i++) await sleep(1000);
        noRoom = crashed || freeMB() < FLOOR_MB || !(await within(page.evaluate(() => 1), 5000).catch(() => 0));
        if (noRoom) log("evidence", "no downloads: the page is gone or the memory floor is still crossed; console.txt, memory.txt and the stage times are on disk");
      }
      if (why) { log("browser stopped", why); if (running) Object.assign(times[running], { result: "stopped", seconds: Math.round((Date.now() - times[running].t0) / 1000), peakMb: peakNow }); }
      // keep the evidence and every artifact the page offers, also after a failed stage
      let missed = 0;
      if (!noRoom) try { await within(page.screenshot({ path: `${out}/${dir}/end.png` }), 30000); } catch { /* gone */ }
      if (!noRoom) try {
        const dl = async (click, to) => { const [d] = await Promise.all([page.waitForEvent("download", { timeout: 120000 }), click()]); await d.saveAs(to); };
        await within(page.click("#dtab_Files"), 30000);
        const names = await within(page.$$eval("#arts .art", (e) => e.map((x) => x.textContent)), 30000);
        for (const [i, n] of names.entries()) try { const to = path.resolve(art, n); if (!to.startsWith(path.resolve(art))) continue; fs.mkdirSync(path.dirname(to), { recursive: true }); await dl(() => page.evaluate((k) => document.querySelectorAll("#arts .art")[k].click(), i), to); } catch { missed++; }
        await dl(() => page.evaluate(() => { const s = document.getElementById("rawTool"); s.value = ""; s.dispatchEvent(new Event("change")); document.getElementById("rawDl").click(); }), `${out}/${dir}/raw.log`);
        await within(page.click("#tab_Reports"), 30000); await sleep(4000);
        write(`${out}/${dir}/reports.txt`, await within(page.evaluate(() => document.body.innerText), 30000));
      } catch (e) { log("evidence", "could not collect everything from the page: " + e.message.slice(0, 200)); }
      const list = Object.entries(times).map(([stage, v]) => ({ side: dir, stage, seconds: v.seconds, peakMb: v.peakMb, result: v.result }));
      const bad = list.filter((x) => !["passed", "warn", "unavailable"].includes(x.result)).map((x) => `${x.stage} ${x.result}`);
      const ok = !why && !bad.length && list.some((x) => x.stage === "signoff");
      if (cli.noRun) {
        await sleep(12000);   // at least one memory sample
        const kids = tree(process.pid);
        await within(br.close(), 30000).catch(() => {}); server.kill(); await sleep(4000);
        return { ok: true, missedArtifacts: missed, rawLog: fs.existsSync(`${out}/${dir}/raw.log`), peakMb: peakAll, started: kids.length, leftRunning: kids.filter(alive), readback: back };
      }
      return { ok, why: why || (bad.length ? "stages failed: " + bad.join(", ") : ok ? null : "signoff did not run"), limit: why, times: list, peakMb: peakAll, minFreeMb: low, edge, recipe, missedArtifacts: missed };
    } finally {
      clearInterval(timer);
      let mine = []; try { mine = tree(process.pid); } catch { /* listed again by the next preflight */ }
      await within(br.close(), 30000).catch(() => {}); server.kill();
      await sleep(1000);
      for (const p of mine) if (alive(p)) try { process.kill(p); log("cleanup", `stopped a browser process of this run that did not close, pid ${p}`); } catch { /* gone */ }
    }
  };
  await step("browser", async () => {
    const r = await browserRun("browser", D.recipe || "librelane");
    if (D.alsoStudioRecipe && !cli.noRun) try { r.studioRecipe = await browserRun("browser-studio", "studio"); }
    catch (e) { r.studioRecipe = { ok: false, error: String(e.message || e).slice(0, 500) }; log("optional Studio recipe run failed", r.studioRecipe.error); }
    return r;
  });

  };

  // ===== phase 2: native LibreLane and everything that needs the container
  const phase2 = async () => {
  if (!STUB) await ensureDocker();
  const v = {};
  if (!STUB) {
    const busy = sh("ps -eo pid,args | grep -E 'librelane|openroad|yosys|magic' | grep -v grep || true").trim();
    if (busy) log("note", "other EDA processes are running in the container", { busy: busy.slice(0, 600) });
    for (const [k, cmd] of Object.entries({ librelane: "librelane --version 2>&1 | head -2", openroad: "/foss/tools/openroad-librelane/bin/openroad -version", yosys: "yosys -V", opensta: "sta -version", magic: "magic --version", netgen: "echo quit | netgen -batch 2>&1 | head -3", pdk: `head -5 ${PDKDIR}/SOURCES` }))
      try { v["native " + k] = sh(cmd).trim().replace(/\s*\n\s*/g, "; ").slice(0, 200); } catch { v["native " + k] = "not found"; }
    const vend = { tlef: P.url.tlef, lef: P.url.lef, lib_tt: P.url.libTt }, theirs = { tlef: `${REF}/techlef/${STDL}__nom.tlef`, lef: `${REF}/lef/${STDL}.lef`, lib_tt: `${REF}/lib/${STDL}__tt_025C_5v00.lib` };
    for (const [k, u] of Object.entries(vend)) {
      let b = fs.readFileSync(fileURLToPath(new URL(u.href.split("?")[0]))); if (/\.gz$/.test(u.pathname)) b = zlib.gunzipSync(b);
      const n = sh(`sha256sum ${theirs[k]}`).split(" ")[0];
      v[`PDK ${k}`] = `vendor ${sha(b).slice(0, 16)}, container ${n.slice(0, 16)}, ${sha(b) === n ? "same bytes" : "DIFFERENT bytes"}`;
    }
    write(`${out}/versions-native.json`, v);
  }

  // ===== conversion check
  await step("convert", async () => {
    if (!D.cosim) return { ok: true, note: D.cosimNote || "the RTL is the source itself, nothing was converted" };
    const prior = readJson(`${out}/convert-${rtlSha}.json`);
    if (prior) return { ...prior, note: prior.note + " (reused: same RTL sha256)" };
    fs.mkdirSync(`${host}/cosim`, { recursive: true });
    fs.cpSync(path.resolve(path.dirname(designFile), D.cosim.src), `${host}/cosim/src`, { recursive: true });
    write(`${host}/cosim/conv.v`, rtl);
    for (const f of D.cosim.files) fs.copyFileSync(path.resolve(path.dirname(designFile), f), `${host}/cosim/${path.basename(f)}`);
    const r = await job(`cd cosim && bash cosim.sh`, `${out}/convert/cosim.log`, 3600e3);
    const t = read(`${out}/convert/cosim.log`) || "";
    const ok = r.code === 0 && /^SAME_TRACE$/m.test(t) && (t.match(/^MUTANT_CAUGHT /gm) || []).length === D.cosim.mutants && !/MUTATION_NOT_APPLIED|MUTANT_NOT_CAUGHT/.test(t);
    const res = { ok, why: r.why, note: ok ? `original and converted give the same trace in Verilator; ${D.cosim.mutants} planted bugs caught` : "the converted RTL was NOT shown equal to the original", jobSeconds: r.seconds };
    if (ok) write(`${out}/convert-${rtlSha}.json`, res);
    return res;
  });

  // ===== native LibreLane
  const nativeRun = async (tag, extra) => {
    fs.mkdirSync(host, { recursive: true });
    for (const f of [`${top}.v`, "pnr.sdc", "signoff.sdc", "config.json"]) fs.copyFileSync(`${out}/inputs/${f}`, `${host}/${f}`);
    if (D.latch) fs.copyFileSync(path.join(HERE, "latch_map.v"), `${host}/latch_map.v`);
    if (fs.existsSync(`${host}/runs/${tag}`)) fs.renameSync(`${host}/runs/${tag}`, `${host}/runs/${tag}.earlier-${Date.now()}`);
    const r = await job(`exec librelane --manual-pdk --pdk-root /foss/pdks -p gf180mcuD -j 4 --run-tag ${tag} ${extra} config.json`, `${out}/native${tag}/flow.log`, NATIVE_MS);
    const run = `${host}/runs/${tag}`, dirs = fs.existsSync(run) ? fs.readdirSync(run).filter((f) => /^\d+-/.test(f)).sort((a, b) => parseInt(a) - parseInt(b)) : [];
    const times = dirs.map((d) => {
      const ps = fs.readdirSync(`${run}/${d}`).find((f) => f.endsWith(".process_stats.json")), rss = ps && readJson(`${run}/${d}/${ps}`)?.peak_resources?.memory_rss;
      const m = String(rss || "").match(/([\d.]+)\s*([KMG])/), s = (read(`${run}/${d}/runtime.txt`) || "").split(":").map(Number);
      return { side: "native " + tag, stage: d, seconds: s.length === 3 ? Math.round(s[0] * 3600 + s[1] * 60 + s[2]) : null, peakMb: m ? Math.round(+m[1] * { K: 1 / 1024, M: 1, G: 1024 }[m[2]]) : null, result: fs.existsSync(`${run}/${d}/state_out.json`) ? "done" : "no state_out" };
    });
    const last = [...dirs].reverse().find((d) => fs.existsSync(`${run}/${d}/state_out.json`));
    const metrics = readJson(`${run}/final/metrics.json`) || (last && readJson(`${run}/${last}/state_out.json`)?.metrics) || {};
    // LibreLane exits non-zero on deferred checks (timing, DRC) after finishing, so "finished" means the signoff steps wrote their state.
    const noNumbers = !Object.keys(metrics).length;
    const ok = !noNumbers && !r.why && ["openroad-stapostpnr", "netgen-lvs"].every((s) => stepDir(tag, s) && fs.existsSync(`${stepDir(tag, s)}/state_out.json`));
    const failedAt = times.find((x) => x.result !== "done")?.stage || null;
    return { ok, why: ok ? null : r.why || noNumbers && "native flow left no readable metrics" || `native flow did not reach signoff (exit ${r.code}, last step ${dirs.at(-1) || "none"})`, limit: r.why, exit: r.code, times, peakMb: r.peakMb, minFreeMb: r.minFreeMb, metrics, failedAt, run };
  };
  await step("nativeA", () => nativeRun("A", ""));
  await step("nativeB", async () => {
    const hdr = stepDir("A", "yosys-jsonheader"), json = hdr && fs.readdirSync(hdr).find((f) => f.endsWith(".h.json"));
    if (!fs.existsSync(netlist)) return { ok: false, why: "no synthesis netlist from the browser run" };
    if (!json) return { ok: false, why: "no json header from native run A" };
    fs.copyFileSync(netlist, `${host}/studio_synth.v`);
    write(`${host}/studio_state.json`, { nl: `${cdir}/studio_synth.v`, json_h: `${cdir}/runs/A/${path.basename(hdr)}/${json}`, metrics: {} });
    return nativeRun("B", "--from OpenROAD.CheckSDCFiles --with-initial-state studio_state.json");
  });

  // ===== measure: one script (Studio's librelane-metrics.tcl) over every DEF of both sides
  await step("measure", async () => {
    fs.mkdirSync(`${host}/measure`, { recursive: true });
    fs.copyFileSync(`${web}/web/studio/engines/librelane-metrics.tcl`, `${host}/measure/metrics.tcl`);
    write(`${host}/measure/m.tcl`, `read_lef ${REF}/techlef/${STDL}__nom.tlef\nread_lef ${REF}/lef/${STDL}.lef\nread_def $::env(DEF)\nsource ${cdir}/measure/metrics.tcl\nll_metrics none\nexit\n`);
    const list = [];
    for (const [k, f] of Object.entries(studioDef)) if (fs.existsSync(f)) { fs.copyFileSync(f, `${host}/measure/studio_${k}.def`); list.push([`studio_${k}`, `${cdir}/measure/studio_${k}.def`]); }
    for (const tag of ["A", "B"]) for (const [id, f] of Object.entries(stepDefs(tag))) list.push([`${tag}_${id}`, f.replace(HOST_DESIGNS, "/foss/designs")]);
    if (!list.length) return { ok: false, why: "no DEF on either side" };
    const r = await job(list.map(([k, f]) => `DEF=${f} openroad -no_splash -exit measure/m.tcl > measure/${k}.log 2>&1`).join("\n"), `${out}/measure/job.log`, 1800e3);
    const m = {};
    for (const [k] of list) m[k] = LL.parseLog(read(`${host}/measure/${k}.log`) || "");
    return { ok: !r.why, why: r.why, m };
  });

  // ===== judge: native OpenSTA with one script on the final netlist + SPEF of Studio, A and B
  await step("judge", async () => {
    fs.mkdirSync(`${host}/judge`, { recursive: true });
    const jobs = [];
    for (const [k, s] of Object.entries(sides())) {
      if (!s.nl || !fs.existsSync(s.nl) || !["nom", "min", "max"].every((rc) => s.spef(rc) && fs.existsSync(s.spef(rc)))) { log("judge", `${k}: no final netlist or SPEF, not judged`); continue; }
      write(`${host}/judge/${k}.v`, fs.readFileSync(s.nl, "utf8").replace(new RegExp(`^\\s*${STDL}__(fill|fillcap|filltie|endcap)\\w*\\s[\\s\\S]*?;\\s*$`, "gm"), ""));
      for (const rc of ["nom", "min", "max"]) fs.copyFileSync(s.spef(rc), `${host}/judge/${k}.${rc}.spef`);
      write(`${host}/judge/${k}.tcl`, `define_corners ${CORNERS.join(" ")}
foreach c {${CORNERS.join(" ")}} { read_liberty -corner $c ${REF}/lib/${STDL}__[string range $c 4 end].lib }
read_verilog ${cdir}/judge/${k}.v
link_design ${top}
read_sdc ${cdir}/signoff.sdc
foreach c {${CORNERS.join(" ")}} { read_spef -corner $c ${cdir}/judge/${k}.[string range $c 0 2].spef }
foreach c {${CORNERS.join(" ")}} {
  puts "@@J $c setup_ws [sta::worst_slack -corner $c -max]"
  puts "@@J $c hold_ws [sta::worst_slack -corner $c -min]"
  puts "@@J $c setup_tns [sta::total_negative_slack -corner $c -max]"
  puts "@@J $c hold_tns [sta::total_negative_slack -corner $c -min]"
  foreach {t key} {max_slew slew max_capacitance cap} {
    sta::redirect_string_begin; report_check_types -$t -violators -corner $c; set r [sta::redirect_string_end]
    puts "@@J $c $key [regexp -all {VIOLATED} $r]"
  }
  puts "@@SKEW $c"; report_clock_skew -setup -corner $c
  puts "@@POW $c"; report_power -corner $c
  puts "@@END $c"
}
exit
`);
      jobs.push(k);
    }
    if (!jobs.length) return { ok: false, why: "nothing to judge" };
    const r = await job(jobs.map((k) => `sta -no_splash -exit judge/${k}.tcl > judge/${k}.log 2>&1`).join("\n"), `${out}/judge/job.log`, 3600e3);
    const j = {};
    for (const k of jobs) {
      const t = read(`${host}/judge/${k}.log`) || ""; write(`${out}/judge/${k}.log`, t);
      j[k] = {};
      for (const c of CORNERS) {
        const o = (j[k][c] = Object.fromEntries([...t.matchAll(new RegExp(`^@@J ${c} (\\w+) (\\S+)`, "gm"))].map((m) => [m[1], C.num(m[2])])));
        const block = (a, b) => t.split(`@@${a} ${c}\n`)[1]?.split(`@@${b} ${c}`)[0] || "";
        Object.assign(o, C.skewPair(block("SKEW", "POW")));   // -> skew, latency_worst_skew_pair
        o.power = C.num(block("POW", "END").match(/^Total\s+\S+\s+\S+\s+\S+\s+(\S+)/m)?.[1]);
      }
    }
    return { ok: !r.why, why: r.why, j };
  });

  // ===== swap: where a Studio step differs from native B, run Studio's step on B's input of that step: inherited or own
  const child = (argsFile, logFile) => new Promise((res) => {
    const fd = fs.openSync(logFile, "w"), p = spawn("node", [fileURLToPath(import.meta.url), "--swap-child", argsFile], { stdio: ["ignore", fd, fd] });
    let why = null; const t = Date.now(), limit = Math.min(3600e3, Math.max(60e3, left()));
    const w = setInterval(() => { if (freeMB() < FLOOR_MB) why = "laptop memory floor"; else if (Date.now() - t > limit) why = `time limit ${Math.round(limit / 60000)} min`; if (why) p.kill("SIGKILL"); }, 5000);
    p.on("exit", (c) => { clearInterval(w); fs.closeSync(fd); res({ ok: c === 0 && !why, why: why || (c ? "exit " + c : null), seconds: Math.round((Date.now() - t) / 1000) }); });
  });
  await step("swap", async () => {
    const mine = studioSteps(), m = results("measure")?.m || {}, done = {};
    for (const [id, [, sfx]] of Object.entries(LL_STEPS)) {
      overall();
      const d = stepDir("B", sfx), a = mine[id], b = m[`B_${id}`];
      if (!d || !a || !b) continue;
      const diff = [["count", "instances"], ["area", "cell_area_um2"], ["length", "hpwl_um"]].some(([k, f]) => C.verdict(k, a[f], b[f]) === "differs");
      const inp = readJson(`${d}/state_in.json`);
      if (!diff || !inp?.odb) continue;
      const sdcFile = inp.sdc ? toHost(inp.sdc) : `${out}/inputs/pnr.sdc`;
      write(`${out}/swap/${id}/args.json`, { web, step: id, odb: toHost(inp.odb), sdc: sdcFile, out: `${out}/swap/${id}`, options: { top, pdk: "gf180mcuD", periodNs: T, density: D.density, clockPort: D.clockPort, repair: true, cores: 4 } });
      log("swap", `${id} differs from native B: running Studio's ${id} on B's input of that step`);
      done[id] = await child(`${out}/swap/${id}/args.json`, `${out}/swap/${id}.log`);
    }
    const rd = stepDir("B", "openroad-fillinsertion"), spefB = stepDir("B", "openroad-rcx");
    if (rd && spefB && fs.existsSync(studioDef.route)) {
      write(`${out}/swap/extract/args.json`, { web, step: "extract", top, def: `${rd}/${top}.def`, sdc: `${out}/inputs/pnr.sdc`, out: `${out}/swap/extract` });
      done.extract = await child(`${out}/swap/extract/args.json`, `${out}/swap/extract.log`);
    }
    return { ok: true, done };
  });
  };

  async function browserReport() {
    const br = results("browser"), raw = C.parseRaw((read(`${out}/browser/raw.log`) || "") + "\n" + (read(`${out}/browser/console.txt`) || ""));
    const nl = read(netlist), show = (x) => (x === null || x === undefined ? "missing" : x);
    const md = `# ${name}: browser run only (issue #383)

Native LibreLane has not been run for this design yet; nothing here is compared.

**First limit:** ${br?.limit || state.limit || "none"}
**Result:** ${state.fault ? "harness fault: " + state.fault : br ? (br.ok ? "finished" : "failed: " + (br.why || br.error)) : "not run"}

| Stage | Seconds | Peak memory MB | Result |
|---|---|---|---|
${(br?.times || []).map((t) => `| ${t.stage} | ${show(t.seconds)} | ${show(t.peakMb)} | ${t.result} |`).join("\n")}

| Result | Value |
|---|---|
| synthesis cells | ${nl ? Object.values(C.netlistCells(nl)).reduce((a, b) => a + b, 0) : "missing"} |
| synthesis area um2 | ${show(readJson(statJson)?.design?.area)} |
| router DRC errors | ${show(raw.drtErrors)} |
| routed wirelength um | ${show(raw.wirelength)} |
| Magic DRC errors | ${show(raw.magicDrc)} |
| LVS (1 = circuits match) | ${show(raw.lvsMatch)} |
`;
    write(`${out}/REPORT-browser.md`, md); if (!results("nativeA")) write(`${out}/REPORT.md`, md);
  }

  process.removeAllListeners("SIGINT");
  process.once("SIGINT", () => { if (!STUB && phase === 2) killJob(); unlock(); killLeftover(out); process.exit(3); });
  try { overall(); await (phase === 1 ? phase1() : phase2()); }
  catch (e) {
    if (e instanceof Limit) { state.limit = e.message; log("limit", e.message); }
    else { state.fault = String(e.message || e); log("harness fault", String(e.stack || e).slice(0, 1500)); }
  }
  write(`${out}/state.json`, state);
  // ===== report: always written, from whatever exists
  try { status("report"); await (phase === 1 ? browserReport() : buildReport()); }
  catch (e) { state.fault ||= "the report could not be built: " + e.message; log("harness fault", String(e.stack || e).slice(0, 1500)); write(`${out}/REPORT.md`, `# ${name}: no report (issue #383)\n\n${state.fault}\n`); }
  write(`${out}/state.json`, state);
  const okBrowser = results("browser")?.ok, okNative = results("convert")?.ok && results("nativeA")?.ok && results("nativeB")?.ok;
  const code = state.fault ? 3 : state.limit || !okBrowser || (phase === 2 && !okNative) ? 2 : 0;
  status(`phase ${phase} finished`, state.fault ? "harness fault: " + state.fault : `browser ${okBrowser ? "ok" : "failed"}${phase === 2 ? `, native ${okNative ? "ok" : "failed"}` : ""}`);
  return code;
}

// ---------- main ----------
async function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === "--swap-child") return swapChild(argv[1]);
  const cli = {}, designs = [];
  for (let i = 0; i < argv.length; i++) {
    const flag = { "--dry": "dry", "--resume": "resume", "--selfcheck": "selfcheck", "--selfcheck-child": "selfcheck-child" }[argv[i]];
    if (flag) cli[flag] = true; else if (argv[i].startsWith("--")) cli[argv[i].slice(2)] = argv[++i]; else designs.push(path.resolve(argv[i]));
  }
  if (cli["selfcheck-child"] !== undefined) cli.noRun = true;
  if (cli.selfcheck) return process.exit(await selfcheck(designs[0] || path.join(HERE, "designs/counter10.json"), cli));
  if (!designs.length || (cli.from && !STEPS.includes(cli.from))) { console.error(`usage: node run.mjs <design.json>... [--from ${STEPS.join("|")}] [--resume] [--web ref] [--out dir] [--dry] [--report dir] | --selfcheck [design.json]`); process.exit(3); }
  if (cli.from && designs.length > 1) { console.error("--from takes one design; --resume continues a ladder"); process.exit(3); }
  const ladderEnd = Date.now() + LADDER_MS;
  let code = 0;
  const run = async (d, phase) => {
    try { return await runDesign(d, cli, phase, ladderEnd); }
    catch (e) {   // before any step: inputs missing or changed
      if (cli.report) { console.error(e.message); return 3; }
      const out = path.resolve(cli.out || `${HOME}/.claude/jobs/44da04d1/tmp/383`, readJson(d)?.name || "unknown");
      fs.mkdirSync(out, { recursive: true });
      fs.appendFileSync(`${out}/decisions.jsonl`, JSON.stringify({ t: new Date().toISOString(), event: "harness fault", reason: String(e.stack || e).slice(0, 2000) }) + "\n");
      write(`${out}/status.json`, { step: "harness fault", error: e.message });
      write(`${out}/REPORT.md`, `# ${path.basename(d)}: harness fault (issue #383)\n\n${e.message}\n\nSee decisions.jsonl and the result.json files. Resume: node run.mjs ${d} --resume\n`);
      console.error(e.message); return 3;
    }
  };
  const ready = [];
  for (const d of designs) {   // phase 1: a harness fault stops the later designs; the ones already done still go to phase 2
    const c = await run(d, 1); code = Math.max(code, c);
    if (c === 3) break;
    ready.push(d);
  }
  if (!cli.dry && !cli.report) for (const d of ready) { const c = await run(d, 2); code = Math.max(code, c); if (c === 3) break; }
  process.exit(code);
}

// ---------- --selfcheck: everything that can be exercised without a heavy run ----------
async function selfcheck(design, cli) {
  const out = path.resolve(cli.out || `${HOME}/.claude/jobs/44da04d1/tmp/383/selfcheck`), D = readJson(design), me = fileURLToPath(import.meta.url);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const results = [], check = (name, ok, note = "") => { results.push({ name, ok: ok === null ? null : !!ok, note }); console.log(`${ok === null ? "not exercised" : ok ? "ok  " : "FAIL"} ${name}${note ? ": " + note : ""}`); };
  const node = (args, env = {}) => spawn("node", [me, ...args], { env: { ...process.env, ...env }, stdio: "ignore" });
  const done = (p) => new Promise((r) => p.on("exit", (c) => r(c)));
  const waitFor = async (fn, ms) => { for (const t = Date.now(); Date.now() - t < ms; await sleep(300)) if (fn()) return true; return false; };

  try { execFileSync("node", [path.join(HERE, "compare.test.mjs")], { stdio: "pipe", timeout: 300000 }); check("compare and report unit checks", true); }
  catch (e) { check("compare and report unit checks", false, String(e.stderr || e.message).slice(0, 300)); }

  // 1 and 2: the page, every setting read back, evidence collection, memory sampler, cleanup of its own processes. No Run.
  const d1 = `${out}/page`, name = D.name;
  const c1 = await runDesign(design, { ...cli, out: d1, noRun: true }, 1, Date.now() + LADDER_MS).catch((e) => e.message);
  const br = readJson(`${d1}/${name}/browser/result.json`);
  const rb = br?.readback, why = br ? "" : `exit ${c1}; ${read(`${d1}/${name}/REPORT.md`)?.match(/\*\*Result:\*\* (.*)/)?.[1] || ""}`;
  check("Edge opens the page, loads the file, takes the settings", rb && !rb.wrong.length, rb ? `${Object.keys(rb.shown).length} read back from controls; not verifiable from the page: ${rb.notVerifiable.join(" ") || "none"}` : why);
  check("memory sampling and closing its own processes", br && br.peakMb > 100 && br.started > 1 && !br.leftRunning.length, br ? `peak ${br.peakMb} MB, ${br.started} started, ${br.leftRunning.length} left` : why);
  check("downloads from the page", br?.rawLog ? !br.missedArtifacts : null, br?.rawLog ? `raw log saved, ${br.missedArtifacts} artifacts missed` : "no Run, so the page offered no raw log");

  // cleanup after a kill with the browser open
  const d2 = `${out}/killed-browser`;
  const p2 = node([design, "--out", d2, "--selfcheck-child"], { NK_HANG: "1" });
  const hung = await waitFor(() => fs.existsSync(`${d2}/${name}/hang`), 300000);
  const kids = hung ? tree(p2.pid) : [], server = readJson(`${d2}/${name}/pids.json`)?.server;
  p2.kill("SIGKILL"); await sleep(8000);
  const stray = kids.filter((p) => alive(p) && p !== server);
  check("a killed run leaves no Edge process", hung && kids.length > 1 && !stray.length, hung ? `${kids.length} started, ${stray.length} still alive` : "the page never loaded");
  check("the killed run's local server does not linger", server && (!alive(server) || killLeftover(`${d2}/${name}`)));
  // and the cleanup itself, on a server that really was left running
  const srv = spawn("node", [`${d2}/${name}/served/tools/serve-coi.mjs`, "8385"], { stdio: "ignore", detached: true }); srv.unref();
  await sleep(1500); write(`${d2}/${name}/pids.json`, { server: srv.pid });
  const stopped = killLeftover(`${d2}/${name}`); await sleep(1500);
  check("a server left running is found and stopped", stopped && !alive(srv.pid));

  // 3: resume after a kill, with stub steps (no engine, no Docker)
  const d3 = `${out}/resume`, st = () => readJson(`${d3}/${name}/status.json`)?.step;
  fs.mkdirSync(`${d3}/${name}/nativeA`, { recursive: true }); write(`${d3}/${name}/nativeA/result.json`, { ok: true, fake: "old" });
  const p3 = node([design, "--out", d3], { NK_STUB: "1" });
  const reached = await waitFor(() => st() === "nativeA", 120000);
  p3.kill("SIGKILL"); await sleep(1500);
  const old = read(`${d3}/${name}/nativeA/result.json`);
  check("an earlier run's results are moved aside, not read", reached && !old?.includes("fake") && fs.readdirSync(`${d3}/${name}`).some((f) => f.startsWith("nativeA.earlier-")));
  const before = read(`${d3}/${name}/decisions.jsonl`) || "";
  const c3 = await done(node([design, "--out", d3, "--from", "nativeA"], { NK_STUB: "1" }));
  const after = (read(`${d3}/${name}/decisions.jsonl`) || "").slice(before.length), did = (e) => after.includes(`"event":"${e}"`);
  check("--from after a killed run", reached && c3 === 0 && did("skip preflight") && did("skip browser") && did("begin nativeA") && did("begin swap") && !LOCKS.some((l) => read(`${l}/issue`) === "383"), `exit ${c3}`);

  // the conversion testbench is only written here; Verilator compiles it in phase 2
  const conv = read(path.join(HERE, "designs/cv32e40p.json")) && readJson(path.join(HERE, "designs/cv32e40p.json"));
  const src = conv && path.resolve(HERE, "designs", conv.rtl);
  if (src && fs.existsSync(src)) {
    const d = `${out}/tb`; fs.mkdirSync(d); fs.copyFileSync(src, `${d}/conv.v`); fs.copyFileSync(path.join(HERE, "mktb.py"), `${d}/mktb.py`);
    try { execFileSync("python", ["mktb.py"], { cwd: d, stdio: "pipe", timeout: 60000 }); check("testbench written (not compiled)", fs.statSync(`${d}/tb.sv`).size > 2000); }
    catch (e) { check("testbench written (not compiled)", false, String(e.stderr || e.message).slice(0, 300)); }
  } else check("testbench written (not compiled)", false, "converted CV32E40P file not found");
  try { execFileSync("docker", ["desktop", "version"], { stdio: "pipe", timeout: 30000 }); check("docker desktop start command exists (not run)", true, dockerUp() ? "Docker is up" : "Docker is off"); }
  catch (e) { check("docker desktop start command exists (not run)", false, e.message.slice(0, 200)); }

  for (const d of [d1, d2, d3]) for (const x of ["web", "served"]) fs.rmSync(`${d}/${name}/${x}`, { recursive: true, force: true });
  write(`${out}/selfcheck.json`, results);
  console.log(`${results.filter((r) => r.ok).length} passed, ${results.filter((r) => r.ok === false).length} failed, ${results.filter((r) => r.ok === null).length} not exercised; not exercised: LibreLane, measure, judge and swap jobs, the conversion simulation, Studio's Run All`);
  return results.some((r) => r.ok === false) ? 3 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
