// node docs/validation/sta-more.mjs <outdir> : four designs (fifo4, alu8, uart_tx, mac12) synthesised by the browser Yosys, then the browser OpenSTA
// prints its full text (browser.out). sta-more.sh runs native `sta` on the same netlist, liberty and run.tcl and diffs. Issue #285.
// Run from a folder where @yowasp/yosys resolves (pd.flow.mjs rule).
import fs from "node:fs";
import zlib from "node:zlib";
import { EXAMPLES } from "../../web/studio/files.js";
import { pdkOf } from "../../web/studio/pdk.js";
import * as Y from "../../web/studio/engines/yosys.worker.js";
import { handle, script } from "../../web/studio/engines/opensta.worker.js";
process.on("unhandledRejection", () => {});
const D = {
  fifo4: [EXAMPLES.find((e) => e.id === "fifo-verify").files["fifo4.sv"], "fifo4.sv", 4],
  alu8: [`module alu8(input clk, input rst_n, input [2:0] op, input [7:0] a, b, output reg [7:0] y, output reg z);
  reg [7:0] ra, rb; reg [2:0] rop; reg [7:0] r;
  always @* case (rop) 0: r = ra + rb; 1: r = ra - rb; 2: r = ra & rb; 3: r = ra | rb; 4: r = ra ^ rb; 5: r = ra << rb[2:0]; 6: r = ra >> rb[2:0]; default: r = (ra < rb) ? 8'd1 : 8'd0; endcase
  always @(posedge clk or negedge rst_n) if (!rst_n) begin ra <= 0; rb <= 0; rop <= 0; y <= 0; z <= 0; end else begin ra <= a; rb <= b; rop <= op; y <= r; z <= (r == 0); end
endmodule`, "alu8.v", 3],
  uart_tx: [`module uart_tx(input clk, input rst_n, input start, input [7:0] data, output reg tx, output busy);
  reg [1:0] st; reg [3:0] n; reg [7:0] sh; reg [7:0] div;
  assign busy = st != 0;
  always @(posedge clk or negedge rst_n) if (!rst_n) begin st <= 0; n <= 0; sh <= 0; div <= 0; tx <= 1; end else case (st)
    0: begin tx <= 1; if (start) begin sh <= data; st <= 1; div <= 0; end end
    1: if (div == 8'd103) begin div <= 0; tx <= 0; n <= 0; st <= 2; end else div <= div + 1;
    2: if (div == 8'd103) begin div <= 0; tx <= sh[0]; sh <= {1'b1, sh[7:1]}; n <= n + 1; if (n == 7) st <= 3; end else div <= div + 1;
    3: if (div == 8'd103) begin div <= 0; tx <= 1; st <= 0; end else div <= div + 1;
  endcase
endmodule`, "uart_tx.v", 4],
  mac12: [`module mac12(input clk, input rst_n, input [11:0] a, b, output reg [27:0] acc);
  reg [11:0] ra, rb; reg [23:0] p;
  always @(posedge clk or negedge rst_n) if (!rst_n) begin ra <= 0; rb <= 0; p <= 0; acc <= 0; end else begin ra <= a; rb <= b; p <= ra * rb; acc <= acc + p; end
endmodule`, "mac12.v", 6],
};
const out = process.argv[2], io = { log() {}, progress() {} };
const P = pdkOf(), u = P.url.libTt, lib = zlib.gunzipSync(fs.readFileSync(u.protocol === "file:" ? u : new URL(u)));
for (const [top, [src, file, per]] of Object.entries(D)) {
  const sy = await Y.handle({ mode: "synth", files: { [file]: src }, options: { top } }, io);
  const nl = sy.files["netlist.v"], d = +(per * 0.2).toFixed(3), o = { top, clockPort: "clk", periodNs: per, inputDelayNs: d, outputDelayNs: d, loadPf: 0.05 };
  fs.mkdirSync(`${out}/${top}`, { recursive: true });
  fs.writeFileSync(`${out}/${top}/${top}.v`, nl); fs.writeFileSync(`${out}/${top}/lib.lib`, lib);
  fs.writeFileSync(`${out}/${top}/run.tcl`, script(o, "lib.lib", `${top}.v`));
  let buf = "";
  const r = await handle({ files: { [top + ".v"]: nl }, options: o }, { ...io, raw: (_t, s) => (buf += s) });
  fs.writeFileSync(`${out}/${top}/browser.out`, buf);
  console.log(top, per, "ns", JSON.stringify(r.summary).slice(0, 300));
}
