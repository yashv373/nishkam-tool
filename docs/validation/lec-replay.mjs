// Section 24 (#244): replay each counterexample VCD (cex_x.vcd, written by native Yosys sat) in an event simulator, independent of the SAT engine.
//   node lec-replay.mjs gen <outdir>   writes <case>/replay_tb.v and <case>/replay.sh (gold RTL vs netlist+models, inputs from the VCD, one step per VCD timestamp)
//   bash <outdir>/<case>/replay.sh     (inside the container, iverilog) prints "step <n> <out>: gold=<v> gate=<v>" lines
//   node lec-replay.mjs report <outdir>  first step where both sides are known and differ, per case
import fs from "node:fs";
const [, , phase, out] = process.argv;
const cases = fs.readdirSync(out).filter((c) => fs.existsSync(`${out}/${c}/cex_x.vcd`));
function parse(vcd) {   // -> {ins: {name: width}, outs: {name: width}, steps: [{name: bin}]} ; values carry over between timestamps
  const id = {}, ins = {}, outs = {}, steps = []; let cur = {}, started = false;
  for (const l of vcd.split(/\r?\n/)) {
    let m = /^\$var wire (\d+) (\S+) \\?(\S+)/.exec(l);
    if (m) { const n = m[3].replace(/^\\/, ""); if (/^in_/.test(n)) { id[m[2]] = n.slice(3); ins[n.slice(3)] = +m[1]; } else if (/^gold_/.test(n)) { id[m[2]] = n; outs[n.slice(5)] = +m[1]; } continue; }
    if (l.startsWith("#")) { if (started) steps.push({ ...cur }); started = true; continue; }
    m = /^b([01xz]+) (\S+)$/.exec(l) || /^([01xz])(\S+)$/.exec(l);
    if (m && id[m[2]] && started !== null) cur[id[m[2]]] = m[1];
  }
  if (started) steps.push({ ...cur });
  return { ins, outs, steps };
}
if (phase === "gen") {
  for (const c of cases) {
    const top = fs.readFileSync(`${out}/${c}/top`, "utf8").trim(), { ins, outs, steps } = parse(fs.readFileSync(`${out}/${c}/cex_x.vcd`, "utf8"));
    const clk = "clk" in ins ? "clk" : null, data = Object.keys(ins).filter((n) => n !== clk);
    const w = (n, k) => (k > 1 ? `[${k - 1}:0] ` : "") + n;
    let t = `module tb;\n  reg ${clk || "dummy_clk"} = 0;\n${data.map((n) => `  reg ${w(n, ins[n])};`).join("\n")}\n${Object.keys(outs).map((n) => `  wire ${w("g_" + n, outs[n])}; wire ${w("n_" + n, outs[n])};`).join("\n")}\n`;
    const conn = (p) => [...(clk ? [`.${clk}(${clk})`] : []), ...data.map((n) => `.${n}(${n})`), ...Object.keys(outs).map((n) => `.${n}(${p}_${n})`)].join(", ");
    t += `  ${top} gold (${conn("g")});\n  ${top}_gate gate (${conn("n")});\n  initial begin\n`;
    steps.forEach((s, i) => {
      t += data.map((n) => `    ${n} = ${ins[n]}'b${(s[n] ?? "x").padStart(ins[n], (s[n] ?? "x")[0] === "x" ? "x" : "0")};`).join("\n") + "\n    #1;\n";
      t += Object.keys(outs).map((n) => `    $display("step ${i} ${n}: gold=%b gate=%b", g_${n}, n_${n});`).join("\n") + "\n";
      if (clk) t += `    ${clk} = 1; #1; ${clk} = 0; #1;\n`;
    });
    t += "    $finish;\n  end\nendmodule\n";
    fs.writeFileSync(`${out}/${c}/replay_tb.v`, t);
    fs.writeFileSync(`${out}/${c}/replay.sh`, `cd "$(dirname "$0")"; sed 's/^module ${top} *(/module ${top}_gate (/; s/^module ${top}$/module ${top}_gate/' netlist.v > netlist_gate.v; iverilog -g2012 -o replay.vvp replay_tb.v ${top}.v netlist_gate.v models.v 2>replay.err && vvp replay.vvp > replay.out 2>&1 || cat replay.err\n`);
  }
  console.log("replay files for", cases.join(", "));
} else {
  const bit = (a, b) => [...a].some((ch, i) => ch !== "x" && ch !== "z" && b[i] !== undefined && b[i] !== "x" && b[i] !== "z" && ch !== b[i]);
  for (const c of cases) {
    const f = `${out}/${c}/replay.out`; if (!fs.existsSync(f)) { console.log(c, "no replay output"); continue; }
    let hit = null; for (const l of fs.readFileSync(f, "utf8").split("\n")) { const m = /^step (\d+) (\S+): gold=(\S+) gate=(\S+)/.exec(l); if (m && bit(m[3], m[4])) { hit = `step ${m[1]} ${m[2]} gold=${m[3]} gate=${m[4]}`; break; } }
    console.log(c, hit ? "replay differs: " + hit : "replay shows NO difference");
  }
}
