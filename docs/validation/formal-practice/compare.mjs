// Compares our browser verdicts (ours.json, from run-ours.mjs) with SymbiYosys (results/sby-verdicts.tsv, from run-sby.sh) (#245).
// Prints the per-case table as Markdown and a summary. Run from the repo root: node docs/validation/formal-practice/compare.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const ours = JSON.parse(readFileSync(join(here, "ours.json"), "utf8"));
const sby = new Map(readFileSync(join(here, "results", "sby-verdicts.tsv"), "utf8").trim().split("\n").map((l) => {
  const [name, verdict, rc] = l.split("\t");
  return [name, { status: (verdict.match(/\((\w+)/) || [])[1], rc: Number(rc) }];
}));
// Map SymbiYosys status to the same categories as ours.
function theirs(problem, design, status) {
  if (problem === "formal-cover-full") return status === "PASS" ? "REACHED" : status === "FAIL" ? "UNREACHED" : status;
  if (design === "good") return status === "PASS" ? "PROVED" : status === "UNKNOWN" ? "BOUNDED" : status === "FAIL" ? "FAIL" : status;
  if (status === "ERROR") return "ERROR";
  return status === "FAIL" ? "CAUGHT" : "MISSED";
}
// Why a row differs (checked by hand against the logs).
const REASON = {
  "formal-counter-max__12__good": "yosys sat -tempinduct starts the induction step from the design initial values (initial q = 0), so its PROVED is not a real k-induction proof; SymbiYosys does not prove it (induction step fails from q = 12). The property holds on reachable states, and the seeded bug m1 still rejects this answer.",
  "formal-assume-dec__assume-on-y__m2": "assume(y < x) with y = x is never true, so every run is vacuous. SymbiYosys stops with ERROR (no inputs left); ours reports the run as a pass. The grader still rejects it: the answer misses the other bugs.",
};
const rows = [];
let match = 0, differs = 0, rule = 0;
for (const o of ours) {
  const key = `${o.problem}__${o.answer}__${o.design}`;
  const s = sby.get(key);
  if (!s) throw new Error("no sby result for " + key);
  const t = theirs(o.problem, o.design, s.status);
  let res;
  if (o.verdict === "RULE") { res = "n/a (rule before tools)"; rule++; }
  else if (o.verdict === t) { res = "match"; match++; }
  else { res = "differs" + (REASON[key] ? ": " + REASON[key] : ""); differs++; }
  rows.push(`| ${o.problem} | ${o.answer} | ${o.design} | ${o.verdict} | ${t} (${s.status}) | ${res} |`);
}
console.log("| Problem | Answer | Design | Ours (browser) | SymbiYosys | Verdict |\n|---|---|---|---|---|---|\n" + rows.join("\n"));
console.log(`\nmatch ${match}, differs ${differs}, n/a ${rule}, total ${ours.length}`);
