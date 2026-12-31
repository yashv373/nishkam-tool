// node run-ours.mjs <outdir> : every bench, good and +define+BAD, through xezim.worker.js handle() (the code that decides Studio's verdict).
import fs from "node:fs";
globalThis.fetch = async (u) => new Response(fs.readFileSync(new URL(u)));
const { handle } = await import("../../../web/studio/engines/xezim.worker.js");
const here = new URL("./benches/", import.meta.url), out = process.argv[2] || "ours";
fs.mkdirSync(out, { recursive: true });
const res = {};
for (const f of fs.readdirSync(here).filter((n) => n.endsWith(".sv")).sort()) for (const v of ["good", "bad"]) {
  const src = (v === "bad" ? "`define BAD\n" : "") + fs.readFileSync(new URL(f, here), "utf8"), name = f.replace(".sv", "") + "-" + v;
  let r; const t0 = Date.now();
  try { r = await handle({ files: { "tb.sv": src }, options: { tb: "tb.sv" } }, { log() {}, progress() {} }); }
  catch (e) { r = { ok: false, summary: { error: "crash: " + e.message, stdout: "" } }; }
  fs.writeFileSync(`${out}/${name}.log`, (r.summary.stdout || "") + "\n" + (r.summary.error || "") + "\n");
  res[name] = { verdict: r.ok ? "pass" : "fail", ms: Date.now() - t0, error: (r.summary.error || "").slice(0, 300), R: (r.summary.stdout || "").match(/R [a-z_]+=.*/g) || [] };
  console.error(name, res[name].verdict, res[name].R.join(" ; "), res[name].error.slice(0, 160));
}
fs.writeFileSync(`${out}/ours.json`, JSON.stringify(res, null, 1));
