// node compare.mjs <dumpA> <dumpB> <outA> <outB>: every LibreLane step's DEF and netlist, and the routed DEF and final netlist, must be byte-identical.
import { readFileSync, readdirSync, existsSync } from "node:fs";
const [a, b, oa, ob] = process.argv.slice(2);
let n = 0, bad = 0;
const cmp = (x, y, what) => { n++; if (!existsSync(x) || !existsSync(y) || !readFileSync(x).equals(readFileSync(y))) { bad++; console.log("DIFFERS", what); } };
for (const s of readdirSync(a)) for (const f of ["o.def", "o.v"]) if (existsSync(`${a}/${s}/${f}`)) cmp(`${a}/${s}/${f}`, `${b}/${s}/${f}`, `${s}/${f}`);
for (const f of oa && existsSync(oa) ? readdirSync(oa).filter((f) => /_route\.def$|_final\.v$|\.def$|\.v$/.test(f)) : []) cmp(`${oa}/${f}`, `${ob}/${f}`, f);
console.log(`${n} files compared, ${bad} differ`);
process.exit(n && !bad ? 0 : 1);
