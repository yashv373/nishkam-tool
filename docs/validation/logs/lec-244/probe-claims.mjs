import { createRequire } from "node:module"; import {pathToFileURL} from "node:url"; import fs from "node:fs";
const W="file:///C:/Users/Asus/Desktop/Keller/.claude/worktrees/lec-244/web/studio/engines/";
const req=createRequire(process.cwd()+"/"); globalThis.__yosysModule=await import(pathToFileURL(req.resolve("@yowasp/yosys")).href);
const Y=await import(W+"yosys.worker.js"), {text}=await import(W+"_rpc.js"), {lecRun}=await import(W+"lec-core.js");
const nop={log(){},progress(){},raw(){}};
const models=fs.readFileSync(new URL(W+"../../vendor/gf180mcu/sim-7b70722/gf180mcu_fd_sc_mcu7t5v0.yosys.v"),"utf8");
const synth=async(top,src)=>{const s=await Y.handle({mode:"synth",files:{[top+".v"]:src},options:{top}},nop);if(!s.ok)throw new Error("synth "+top);return s.files;};
const run=async(name,top,rtl,gateSrc,tweak=(x)=>x)=>{const g=await synth(top,gateSrc);const r=await lecRun({files:{[top+".v"]:rtl},top,netlist:tweak(g["netlist.v"]),json:g["netlist.json"],models,yosys:(s,f)=>Y.yosys(s,f,nop),text});console.log(name,"=>",r.summary.verdict||r.summary.error,r.summary.method||"",JSON.stringify(r.summary.unprovenPoints||""));};
// 1 port mismatch: output p of the RTL is renamed to pp and computes something else in the netlist; a matching flop and output q exist
const A=(p)=>`module m(input clk, rst, a, b, output reg q, output ${p});\n  always @(posedge clk) if (rst) q<=0; else q<=q^a;\n  assign ${p} = ${p==="p"?"a & b":"a | b"};\nendmodule\n`;
await run("1a renamed output","m",A("p"),A("pp"));
await run("1b output dropped","m",A("p"),`module m(input clk, rst, a, b, output reg q);\n always @(posedge clk) if (rst) q<=0; else q<=q^a;\nendmodule\n`);
await run("1c width: 4-bit RTL out, 2-bit gate out","m",`module m(input clk, rst, input [3:0] a, output reg q, output [3:0] y);\n always @(posedge clk) if (rst) q<=0; else q<=q^a[0];\n assign y=a;\nendmodule\n`,`module m(input clk, rst, input [3:0] a, output reg q, output [1:0] y);\n always @(posedge clk) if (rst) q<=0; else q<=q^a[0];\n assign y=a[1:0];\nendmodule\n`);
await run("1d input renamed","m",A("p"),A("p").replace(/\bb\b/g,"bb"));
// 2 x
await run("2a unreset toggle vs stuck","t",`module t(input clk, output y);\n reg q; always @(posedge clk) q<=~q; assign y=q;\nendmodule\n`,`module t(input clk, output y);\n reg q; always @(posedge clk) q<=q; assign y=q;\nendmodule\n`);
await run("2b rtl x output","t",`module t(input a, sel, output y);\n assign y = sel ? a : 1'bx;\nendmodule\n`,`module t(input a, sel, output y);\n assign y = ~a;\nendmodule\n`);
await run("2c no reset port, gate wrong","t",`module t(input clk, input d, output reg y);\n always @(posedge clk) y<=d;\nendmodule\n`,`module t(input clk, input d, output reg y);\n always @(posedge clk) y<=~d;\nendmodule\n`);
await run("2d reset port named go","t",`module t(input clk, go, output reg [1:0] y);\n always @(posedge clk) if (go) y<=0; else y<=y+1;\nendmodule\n`,`module t(input clk, go, output reg [1:0] y);\n always @(posedge clk) if (go) y<=0; else y<=y+2;\nendmodule\n`);
// 3 init
await run("3a init 1 toggle vs init 0 toggle(rtl-synth)","t",`module t(input clk, output y);\n reg q=1'b1; always @(posedge clk) q<=~q; assign y=q;\nendmodule\n`,`module t(input clk, output y);\n reg q=1'b0; always @(posedge clk) q<=~q; assign y=q;\nendmodule\n`);
await run("3b async reset to 1 vs 0","t",`module t(input clk, rst_n, output reg y);\n always @(posedge clk or negedge rst_n) if(!rst_n) y<=0; else y<=~y;\nendmodule\n`,`module t(input clk, rst_n, output reg y);\n always @(posedge clk or negedge rst_n) if(!rst_n) y<=1; else y<=~y;\nendmodule\n`);
// reset-later: reachable bug
await run("4 reset-later with reset in cycle 1 only","rl",`module rl(input clk, rst, output reg [3:0] q);\n always @(posedge clk) if (rst) q<=0; else q<=q+1;\nendmodule\n`,`module rl(input clk, rst, output reg [3:0] q);\n always @(posedge clk) if (rst && q!=4'd3) q<=0; else q<=q+1;\nendmodule\n`);
await run("5 equiv mod-6 counter guard q!=15","rl",`module rl(input clk, rst, output reg [2:0] q);\n always @(posedge clk) if (rst || q==3'd5) q<=0; else q<=q+1;\nendmodule\n`,`module rl(input clk, rst, output reg [2:0] q);\n always @(posedge clk) if ((rst && q!=3'd7) || q==3'd5) q<=0; else q<=q+1;\nendmodule\n`);
const g=await synth("t",`module t(input clk, output y);\n reg q=1'b1; always @(posedge clk) q<=~q; assign y=q;\nendmodule\n`); console.log("NETLIST3a:\n"+g["netlist.v"].split("\n").filter(l=>/init|reg |initial|=/.test(l)).join("\n")); console.log(/init/.test(g["netlist.json"])?"json has init":"json no init");
await run("3c rtl init 0 hold vs gate uninit hold","t",`module t(input clk, output y);\n reg q=1'b0; always @(posedge clk) q<=q; assign y=q;\nendmodule\n`,`module t(input clk, output y);\n reg q; always @(posedge clk) q<=q; assign y=q;\nendmodule\n`);
await run("3d rtl init 0 hold vs gate init 1 hold (netlist drops init)","t",`module t(input clk, output y);\n reg q=1'b0; always @(posedge clk) q<=q; assign y=q;\nendmodule\n`,`module t(input clk, output y);\n reg q=1'b1; always @(posedge clk) q<=q; assign y=q;\nendmodule\n`);
