// Section 23 (equivalence check, #189). Run from a folder with @yowasp/yosys@0.68.1207 in node_modules:
//   node <repo>/docs/validation/lec-compare.mjs build <outdir>    browser side: synthesis + the Studio LEC code (lec-core.js) in WebAssembly Yosys; writes each case's files and the scripts
//   bash <repo>/docs/validation/lec-compare.sh <outdir>           native side: the same scripts in native Yosys 0.64, with our cell models and with the PDK liberty, and EQY
//   node <repo>/docs/validation/lec-compare.mjs compare <outdir>  verdict table, decided with the same lec-core.js rules
import fs from "node:fs";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [, , phase, out] = process.argv;
const E = (p) => new URL("../../web/studio/engines/" + p, import.meta.url);
const core = await import(E("lec-core.js"));
const { parseEquiv, proofOk, diffOutputs, equivScript, miterScript, resetOf } = core;

const SH = "module shreg4(input clk, rst_n, din, output dout); reg [3:0] s; always @(posedge clk or negedge rst_n) if (!rst_n) s <= 0; else s <= {s[2:0], din}; assign dout = s[3]; endmodule\n";
const CNT = "module counter(input clk, input rst, output reg [3:0] q);\n  always @(posedge clk) if (rst) q <= 4'd0; else q <= q + 4'd1;\nendmodule\n";
const FSM = `module fsm(input clk, input rst_n, input a, output y);
  reg [1:0] st;
  always @(posedge clk) if (!rst_n) st <= 2'd0; else case (st)
    2'd0: st <= a ? 2'd1 : 2'd0;
    2'd1: st <= a ? 2'd2 : 2'd0;
    2'd2: st <= a ? 2'd3 : 2'd0;
    default: st <= a ? 2'd3 : 2'd0;
  endcase
  assign y = (st == 2'd3);
endmodule
`;
const ACNT = `module acnt(input clk, input rst_n, input en, output reg [2:0] c);
  always @(posedge clk or negedge rst_n) if (!rst_n) c <= 3'd0; else if (en) c <= c + 3'd1;
endmodule
`;
const INTR = `module intreg(input clk, input rst, input d, output y);
  reg r1, r2;
  always @(posedge clk) if (rst) begin r1 <= 1'b0; r2 <= 1'b0; end else begin r1 <= d; r2 <= r1 ^ d; end
  assign y = r2;
endmodule
`;
const DLY = (n, rv) => `module dly(input clk, input rst, input d, output y);
  reg [${n - 1}:0] s;
  always @(posedge clk) if (rst) s <= ${n}'d${rv}; else s <= {s[${n - 2}:0], d};
  assign y = s[${n - 1}];
endmodule
`;
const HIT = (k) => `module hit(input clk, input rst, output y);
  reg [7:0] q;
  always @(posedge clk) if (rst) q <= 8'd0; else q <= q + 8'd1;
  assign y = (q == 8'd${k});
endmodule
`;
const RSTLATER = (bad) => `module rl(input clk, input rst, output reg [3:0] q);
  always @(posedge clk) if (rst${bad ? " && q != 4'd3" : ""}) q <= 4'd0; else q <= q + 4'd1;
endmodule
`;
const STUCK = (bad) => `module stk(input clk, input rst, input [3:0] a, output [3:0] y);
  reg [3:0] r;
  always @(posedge clk) if (rst) r <= 4'd0; else r <= r + a;
  assign y = ${bad ? "{r[3:1], 1'b0}" : "r"};
endmodule
`;
const RSTVAL = (bad) => `module rv(input clk, input rst, input d, output y);
  reg a, b;
  always @(posedge clk) if (rst) begin a <= 1'b0; b <= ${bad ? "1'b1" : "1'b0"}; end else begin a <= d; b <= a; end
  assign y = b;
endmodule
`;
const PIN = `module pin(input a, b, c, d, e, output y);
  assign y = e ? (a & b) | ~(c | d) : a ^ c;
endmodule
`;
// case: [name, top, rtl key, netlist text change or null, key of a different RTL to synthesize as the netlist (or null), note].
// A text change swaps the first cell of type `from` for `to` (pin names too). A different RTL gives a netlist of a changed design.
const CASES = [["shreg4", "shreg4", "sh", null], ["counter", "counter", "cnt", null], ["tiny8", "tiny8", "t8", null],
  ["counter-bug", "counter", "cnt", ["xor2", "xnor2", "Z", "ZN"]], ["tiny8-bug", "tiny8", "t8", ["nand2", "nor2", "ZN", "ZN"]],
  ["fsm", "fsm", "fsm", null], ["acnt-asyncrst", "acnt", "acnt", null], ["intreg", "intreg", "intr", null],
  ["stuck-const", "stk", "stk0", null, "stk1"], ["wrong-reset-value", "rv", "rv0", null, "rv1"],
  ["reset-later", "rl", "rl0", null, "rl1"], ["seq-3-vs-4-stage", "dly", "dly3", null, "dly4"],
  ["deep-diff-200-vs-201", "hit", "hit200", null, "hit201"], ["deep-diff-same", "hit", "hit200", null, null],
  ["unreset-toggle-vs-hold", "t", "tog", null, "hold"], ["rtl-init-0-vs-1", "t", "init0", null, "init1"],
  ["swapped-mux-pins", "pin", "pin", ["PINS", "mux2", "I0", "I1"]], ["swapped-oai-pins", "pin", "pin", ["PINS", "oai21", "A1", "B"]]];
const swap = (nl, from, to, pf, pt) => {
  if (from === "PINS") {   // swap two pin names inside the first cell of type `to`: to=cell, pf, pt = the two pins
    const re = new RegExp(`(gf180mcu_fd_sc_mcu7t5v0__${to}_\\d+ \\S+ \\()([^;]*?)(\\);)`);
    if (!re.test(nl)) throw new Error("no " + to + " in the netlist");
    return nl.replace(re, (_, a, b, c) => a + b.replace(new RegExp(`\\.${pf}\\(`), ".@@(").replace(new RegExp(`\\.${pt}\\(`), `.${pf}(`).replace(".@@(", `.${pt}(`) + c);
  }
  const re = new RegExp(`(gf180mcu_fd_sc_mcu7t5v0__)${from}(_\\d+ \\S+ \\([^;]*?)\\.${pf}\\(`);
  if (!re.test(nl)) throw new Error("no " + from + " in the netlist");
  return nl.replace(re, `$1${to}$2.${pt}(`);
};
const LIB = "/foss/pdks/gf180mcuD/libs.ref/gf180mcu_fd_sc_mcu7t5v0/lib/gf180mcu_fd_sc_mcu7t5v0__tt_025C_5v00.lib";
const ST = { ok: "proven", differs: "differs", bounded: "bounded" };

if (phase === "build") {
  const req = createRequire(process.cwd() + "/");
  globalThis.__yosysModule = await import(pathToFileURL(req.resolve("@yowasp/yosys")).href);
  const Y = await import(E("yosys.worker.js")), { text } = await import(E("_rpc.js"));
  const { PROBLEMS } = await import(new URL("../../web/problems.js", import.meta.url));
  const T = (body) => `module t(input clk, output y);\n  ${body}\n  assign y = q;\nendmodule\n`;
  const RTL = { tog: T("reg q; always @(posedge clk) q <= ~q;"), hold: T("reg q; always @(posedge clk) q <= q;"), init0: T("reg q = 1'b0; always @(posedge clk) q <= q;"), init1: T("reg q = 1'b1; always @(posedge clk) q <= q;"), pin: PIN, sh: SH, cnt: CNT, fsm: FSM, acnt: ACNT, intr: INTR, stk0: STUCK(0), stk1: STUCK(1), rv0: RSTVAL(0), rv1: RSTVAL(1), rl0: RSTLATER(0), rl1: RSTLATER(1), dly3: DLY(3, 0), dly4: DLY(4, 0), hit200: HIT(200), hit201: HIT(201), t8: PROBLEMS.find((x) => x.id === "squeeze-tiny8").files["tiny8.v"] };
  const nop = { log() {}, progress() {}, raw() {} };
  const models = fs.readFileSync(new URL("../../web/vendor/gf180mcu/sim-7b70722/gf180mcu_fd_sc_mcu7t5v0.yosys.v", import.meta.url), "utf8");
  const results = {};
  for (const [name, top, key, bug, gkey] of CASES.filter((c) => !process.argv[4] || c[0] === process.argv[4])) {
    const src = RTL[key], s = await Y.handle({ mode: "synth", files: { [top + ".v"]: src }, options: { top } }, nop);
    if (!s.ok) throw new Error("synth " + name);
    let nl = s.files["netlist.v"];
    if (gkey) { const g = await Y.handle({ mode: "synth", files: { [top + ".v"]: RTL[gkey] }, options: { top } }, nop); if (!g.ok) throw new Error("synth " + name + " gate"); nl = g.files["netlist.v"]; }
    if (bug) nl = swap(nl, ...bug);
    const dir = `${out}/${name}`; fs.mkdirSync(dir, { recursive: true });
    const reset = resetOf(s.files["netlist.json"], top), srcs = [top + ".v"];
    const lib = (x) => x.replace("read_verilog -sv models.v", `read_liberty -overwrite -ignore_miss_func -ignore_miss_dir -setattr liberty_cell ${LIB}`);
    for (const [f, t] of Object.entries({ [top + ".v"]: src, "netlist.v": nl, "models.v": models, "equiv.ys": equivScript(srcs, top), "miter_ind.ys": miterScript(srcs, top, reset, true), "miter_bmc.ys": miterScript(srcs, top, reset, false) })) fs.writeFileSync(`${dir}/${f}`, t);
    for (const f of ["equiv", "miter_ind", "miter_bmc"]) fs.writeFileSync(`${dir}/${f}_lib.ys`, lib(fs.readFileSync(`${dir}/${f}.ys`, "utf8")));
    fs.writeFileSync(`${dir}/${name}.eqy`, `[gold]\nread_verilog -sv ${top}.v\nprep -top ${top}\n\n[gate]\nread_liberty -overwrite -ignore_miss_func -ignore_miss_dir -setattr liberty_cell ${LIB}\nread_verilog -sv netlist.v\nprep -top ${top}\n\n[strategy sby]\nuse sby\ndepth 5\nengine smtbmc yices\n`);
    fs.writeFileSync(`${dir}/top`, top);
    const dsc = core.definedScript(srcs, top, s.files["netlist.json"], reset);   // the two guards that run after a proof (init values, outputs that can be undefined)
    fs.writeFileSync(`${dir}/init.ys`, core.initScript(srcs, top)); if (dsc) { fs.writeFileSync(`${dir}/lec_chk.v`, dsc.v); fs.writeFileSync(`${dir}/defined.ys`, dsc.ys); }
    if (process.env.FILES_ONLY) continue;   // rewrite the scripts only (no proof in the browser engine)
    const t0 = Date.now();   // one case per process (argv[4]) so the shell can time it out: WebAssembly Yosys blocks the event loop, a timer inside cannot stop it
    const r = await core.lecRun({ files: { [top + ".v"]: src }, top, netlist: nl, json: s.files["netlist.json"], models, yosys: (sc, f) => Y.yosys(sc, f, nop), text });
    const m = r.summary; results[name] = { verdict: m.verdict, method: m.method, points: m.points, proven: m.provenPoints, unproven: m.unprovenPoints, firstDiff: m.rows?.[0] && `${m.rows[0].name} cycle ${m.rows[0].cycle}`, reason: m.reason, ms: Date.now() - t0 };
    console.log(name, JSON.stringify(results[name]));
    fs.writeFileSync(`${dir}/ours.json`, JSON.stringify(results[name]));
  }
} else if (phase === "compare") {
  const ours = Object.fromEntries(CASES.map((c) => [c[0], fs.existsSync(`${out}/${c[0]}/ours.json`) ? JSON.parse(fs.readFileSync(`${out}/${c[0]}/ours.json`, "utf8")) : { verdict: "timeout (stopped by the shell)" }])), rd = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
  // same decision order as lecRun: equiv flow all proven -> proven; else miter + induction -> proven; else bounded miter: a counterexample -> differs, none -> bounded
  const decide = (dir, sfx) => {
    const e = parseEquiv(rd(`${dir}/equiv${sfx}.log`));
    const guarded = (v) => { const why = []; if (core.initCount(rd(`${dir}/init.log`))) why.push("init"); const dl = rd(`${dir}/defined.log`); if (dl && (!/SUCCESS!/.test(dl) || /FAIL/.test(dl))) why.push("x"); return why.length ? `bounded (proof not trusted: ${why.join(", ")})` : v; };
    if (e.total && !e.unproven) return guarded(`proven (equiv, ${e.total} points)`);
    if (proofOk(rd(`${dir}/miter_ind${sfx}.log`))) return guarded("proven (miter + induction)");
    const b = rd(`${dir}/miter_bmc${sfx}.log`), v = rd(`${dir}/cex_x${sfx}.vcd`);
    if (v) { const d = diffOutputs(v); return `differs (cycle ${d.rows[0]?.cycle}, ${d.rows[0]?.name})`; }
    return /Yosys.*ERROR|^ERROR:/m.test(b) ? "error" : "bounded";
  };
  const eqyV = (dir, n) => { const l = rd(`${dir}/${n}.eqy.log`); return /Successfully proved designs equivalent/.test(l) ? "proven" : /equivalence unknown/.test(l) ? "unknown" : /Failed to prove|unproven|FAIL/i.test(l) ? "not proven" : "no result"; };
  for (const name of Object.keys(ours)) {
    const dir = `${out}/${name}`, o = ours[name];
    console.log(`${name}: browser ${o.verdict}${o.method ? ` (${o.method}${o.points ? ", " + o.points + " points" : ""}${o.firstDiff ? ", first " + o.firstDiff : ""})` : ""} | native, our models: ${decide(dir, "")} | native, PDK liberty: ${decide(dir, "_lib")} | EQY: ${eqyV(dir, name)}`);
  }
}
