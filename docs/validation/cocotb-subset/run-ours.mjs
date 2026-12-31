// node run-ours.mjs > ours.json : the three test files on Studio's cocotb-compatible subset (the same worker code the browser runs)
import fs from "node:fs";
import { handle } from "../../../web/studio/engines/cocotb.worker.js";
const here = new URL(".", import.meta.url), read = (f) => fs.readFileSync(new URL(f, here), "utf8");
const out = {};
for (const top of ["counter", "dff", "xr"]) {
  const r = await handle({ files: { [`${top}.v`]: read(`${top}.v`), [`test_${top}.py`]: read(`test_${top}.py`) }, options: { top } });
  for (const t of r.summary.tests) out[t.name] = { status: t.status, time: t.simTime, msg: t.msg };
}
console.log(JSON.stringify(out, null, 1));
