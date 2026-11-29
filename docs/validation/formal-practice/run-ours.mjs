// OUR flow (#245): every (problem, answer, design) through web/formal.js gradeFormal, with the browser's Yosys (@yowasp/yosys).
// Each design is graded alone (good = that design, no seeded bugs, no rule-level needAssume/needProof) so the verdict is the tool's:
//   prove problems: PROVED (tempinduct) | BOUNDED (first 20 cycles) | FAIL (counterexample) | CAUGHT / MISSED for seeded bugs
//   cover problems: REACHED | UNREACHED
// Writes docs/validation/formal-practice/ours.json. Run from the repo root: node docs/validation/formal-practice/run-ours.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROBLEMS } from "../../../web/problems.js";
import { gradeFormal } from "../../../web/formal.js";
import { index } from "./make-cases.mjs";
const { runYosys, Exit } = await import("@yowasp/yosys");
const here = dirname(fileURLToPath(import.meta.url));
const rows = [];
for (const c of index) {
  const p = PROBLEMS.find((q) => q.id === c.problem);
  const single = { ...p, formal: { ...p.formal, needAssume: false, needProof: false, good: c.dut, mutants: [] } };
  const r = await gradeFormal(runYosys, Exit, single, c.code);
  const rule = !!r.error && !r.cex && !r.compile && !r.passed && /exactly one|only about cover|cannot see an assert/.test(r.error);
  let verdict;
  if (r.compile) verdict = "COMPILE";
  else if (rule) verdict = "RULE";   // rejected by a text rule before any tool ran
  else if (c.cover) verdict = r.passed ? "REACHED" : "UNREACHED";
  else if (c.design === "good") verdict = r.passed ? (r.proved ? "PROVED" : "BOUNDED") : r.cex ? "FAIL" : "OTHER";
  else verdict = r.passed ? "MISSED" : "CAUGHT";
  rows.push({ problem: c.problem, answer: c.answer, design: c.design, verdict, error: r.error || "" });
  console.log(c.problem, c.answer, c.design, verdict);
}
writeFileSync(join(here, "ours.json"), JSON.stringify(rows, null, 1));
console.log(`ours: ${rows.length} verdicts written`);
