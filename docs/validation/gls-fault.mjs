// Seeded fault for section 23 (#243): put an inverter on the D pin of the flop whose Q is <qNet> (works on any netlist).
// The same described edit is applied to the browser netlist and to the LibreLane netlist (the netlists differ inside, the edit does not).
//   node gls-fault.mjs <in.v> <out.v> <qNet>
import fs from "node:fs";
const LIB = "gf180mcu_fd_sc_mcu7t5v0__";
const norm = (n) => (n || "").replace(/^[\\]/, "");
export function seedFault(nl, qNet) {
  const inst = [...nl.matchAll(new RegExp(LIB + "(\\w+?)_(\\d+) (\\S+) \\(([^;]*?)\\);", "g"))];
  const pin = (body, p) => (new RegExp("[.]" + p + "[(]\\s*(\\S+?)\\s*[)]").exec(body) || [])[1];
  const ff = inst.find((m) => /dff/.test(m[1]) && norm(pin(m[4], "Q")) === qNet);
  if (!ff) throw new Error("no flop with Q = " + qNet);
  const d = (/[.]D[(]\s*(\S+?)\s*[)]/.exec(ff[4]) || [])[1];
  const fixed = ff[0].replace(/[.]D[(][^)]*[)]/, ".D(fault_inv_n)");
  const inv = `  wire fault_inv_n;
  ${LIB}inv_1 fault_inv (.I(${d}), .ZN(fault_inv_n));
`;
  return { netlist: nl.replace(ff[0], inv + fixed), edit: `inverter inserted on the D input of the flop with Q = ${qNet} (D net ${d})` };
}
if (process.argv[1] && import.meta.url.endsWith("gls-fault.mjs") && process.argv[1].endsWith("gls-fault.mjs")) { const r = seedFault(fs.readFileSync(process.argv[2], "utf8"), process.argv[4]); fs.writeFileSync(process.argv[3], r.netlist); console.log(r.edit); }
