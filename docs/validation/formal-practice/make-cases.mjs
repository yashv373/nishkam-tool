// Writes one SymbiYosys case per (formal problem, learner answer, design) into cases/ (#245).
// Answers = the reference checker plus every wrong checker from web/formal-cases.mjs. Designs = good + seeded bugs.
// Run from the repo root: node docs/validation/formal-practice/make-cases.mjs
import { rmSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROBLEMS } from "../../../web/problems.js";
import { chk, CASES } from "../../../web/formal-cases.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "cases");
rmSync(out, { recursive: true, force: true });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sby = (mode) => `[options]
mode ${mode}
depth 20

[engines]
smtbmc

[script]
read_verilog -formal -sv dut.v chk.v top.v
prep -top top

[files]
dut.v
chk.v
top.v
`;
export const index = [];   // { problem, answer, design, dir } for run-ours.mjs and compare.mjs
let n = 0;
for (const p of PROBLEMS.filter((q) => q.formal)) {
  const f = p.formal;
  const designs = [["good", f.good], ...f.mutants.map((m, i) => [`m${i + 1}`, m.code])];
  const answers = [["reference", p.reference], ...(CASES[p.id] || []).map(([label, body]) => [slug(label), chk(p.id, body)])];
  for (const [aLabel, code] of answers) for (const [dLabel, dut] of designs) {
    const dir = join(out, p.id, `${aLabel}__${dLabel}`);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "dut.v"), dut);
    writeFileSync(join(dir, "chk.v"), code);
    writeFileSync(join(dir, "top.v"), f.harness);
    writeFileSync(join(dir, "case.sby"), sby(f.cover ? "cover" : "prove"));
    index.push({ problem: p.id, answer: aLabel, design: dLabel, dir, mode: f.cover ? "cover" : "prove", code, dut, harness: f.harness, cover: !!f.cover });
    n++;
  }
}
console.log(`wrote ${n} cases under ${out}`);
