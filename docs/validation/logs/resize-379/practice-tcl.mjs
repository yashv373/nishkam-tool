// node practice-tcl.mjs <web dir of main 3964268> <web dir of the branch>: the OpenROAD Tcl Practice's placement and clock tree steps run must be the same text.
import { pathToFileURL } from "node:url";
const load = async (web) => ({ n: await import(pathToFileURL(web + "/studio/engines/pnr.worker.js").href), c: await import(pathToFileURL(web + "/studio/engines/cts.worker.js").href) });
const [a, b] = await Promise.all(process.argv.slice(2).map(load));
let bad = 0;
for (const [what, f] of [["placement", (m) => m.n.placeScript({ top: "tiny8", density: 0.5, sdc: false })], ["clock tree + repair", (m) => m.c.script("tiny8", true, true)]]) {
  const same = f(a) === f(b); if (!same) bad++;
  console.log(same ? "same" : "DIFFERS", what, f(a).length, "characters");
}
process.exit(bad ? 1 : 0);
