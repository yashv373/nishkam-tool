// cwd = worktree. node ys.mjs <verilog> <top> <outdir> : Studio's own gf180 synthesis (yosys.worker.js), printing time and memory at every Yosys pass.
// STOCK=1 uses the unpatched @yowasp bundle (what the Node self-tests use); default is the patched bundle the browser loads.
import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const STOCK = process.env.STOCK; if (!process.env.JCO_SLOW) process.env = { ...process.env };   // jco reads process.env on every host call: slow in Node, absent in a browser
const [vf, top, out] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const root = pathToFileURL(process.cwd() + "/").href;
const bundle = createRequire(process.cwd() + "/").resolve("@yowasp/yosys");
const W = await import(root + "web/studio/engines/yosys.worker.js");
let url = pathToFileURL(bundle).href;
if (!STOCK) {
  const src = readFileSync(bundle, "utf8"), p = W.patchBundle(src, url);
  if (p === src) throw new Error("patch not applied");
  writeFileSync(`${out}/bundle-patched.mjs`, p); url = pathToFileURL(`${out}/bundle-patched.mjs`).href;
}
const Y = await import(url);
const t0 = Date.now(), MB = (x) => Math.round(x / 1048576);
const mem = () => { const m = process.memoryUsage(); return `rss=${MB(m.rss)} jsheap=${MB(m.heapUsed)} buffers=${MB(m.arrayBuffers)}`; };
const stamp = (s) => writeFileSync(`${out}/passes.txt`, `${((Date.now() - t0) / 1000).toFixed(1)}s ${mem()} | ${s}\n`, { flag: "a" });
writeFileSync(`${out}/passes.txt`, "");
globalThis.__yosysModule = { Exit: Y.Exit, runYosys: (args, files, o) => {
  for (const [f, d] of Object.entries(files)) if (typeof d === "string") writeFileSync(`${out}/${f}`, d);
  if (process.env.SCRIPT_ONLY) return Promise.resolve({});
  let tail = "";
  const sink = (b) => { if (!b) return; tail += Buffer.from(b).toString(); const L = tail.split("\n"); tail = L.pop();
    for (const l of L) if (/^\d+(\.\d+)*\. Executing|^ERROR|Number of cells|^\s+\d+\s+cells$|Extracting gate netlist|ABC: WireLoad|Re-integrating ABC/.test(l)) stamp(l.slice(0, 160)); };
  stamp("start");
  return Y.runYosys(args.filter((a) => a !== "-q"), files, { ...o, stdout: sink, stderr: sink }).then((fs) => { stamp("end"); for (const [f, d] of Object.entries(fs)) if (typeof d !== "object") writeFileSync(`${out}/fs-${f}`, d); else if (d instanceof Uint8Array) writeFileSync(`${out}/fs-${f}`, d); return fs; });
} };
const r = await W.handle({ mode: "synth", files: { [top + ".v"]: readFileSync(vf, "utf8") }, options: { top } }, { log() {}, raw() {}, progress() {} });
stamp("handle returned");
console.log("ok", r.ok, JSON.stringify(r.summary).slice(0, 2000));
for (const [f, t] of Object.entries(r.files)) writeFileSync(`${out}/${f}`, t);
console.log(Object.entries(r.files).map(([f, t]) => `${f}=${t.length}`).join(" "), mem(), "peakRSS_MB", MB(process.resourceUsage().maxRSS * 1024));
process.exit(0);
