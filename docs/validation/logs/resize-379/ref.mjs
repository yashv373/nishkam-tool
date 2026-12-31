// node ref.mjs <web dir> <outdir>: LibreLane configs with the designs, die, period and SDC that pdk-flow.selftest.mjs uses, for LibreLane's own run times and results.
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
const [web, out] = process.argv.slice(2), at = (f) => pathToFileURL(web + "/studio/" + f).href;
const { DESIGNS } = await import(at("engines/pd.flow.mjs")), { sdc } = await import(at("engines/opensta.js"));
const SRC = { tiny8: DESIGNS.tiny8[1], adder2: DESIGNS.adder2[1], counter10: `module counter10(input clk, input rst_n, input en, output reg [9:0] q);
  always @(posedge clk or negedge rst_n)
    if (!rst_n) q <= 10'd0; else if (en) q <= q + 10'd1;
endmodule
` };
const DIE = { gf180mcuD: { counter10: [120, 120], tiny8: [135.52, 133.28], adder2: [77.28, 74.48] }, sky130A: { counter10: [80, 80], tiny8: [110, 110] }, "ihp-sg13g2": { counter10: [100, 100], tiny8: [130, 130] } };
for (const [pdk, designs] of Object.entries(DIE)) for (const [name, [w, h]] of Object.entries(designs)) {
  const d = `${out}/${pdk}_${name}`, top = DESIGNS[name]?.[0] || name, clk = name !== "adder2", p = pdk === "gf180mcuD" ? 24 : 20;
  mkdirSync(d, { recursive: true });
  writeFileSync(`${d}/${top}.v`, SRC[name]);
  writeFileSync(`${d}/studio.sdc`, sdc({ top, clockPort: "clk", periodNs: p, inputDelayNs: p * 0.2, outputDelayNs: p * 0.2, loadPf: 0.05, uncertaintyNs: 0.1, comb: !clk }));
  writeFileSync(`${d}/config.json`, JSON.stringify({ DESIGN_NAME: top, VERILOG_FILES: `dir::${top}.v`, CLOCK_PORT: clk ? "clk" : null, CLOCK_PERIOD: p, PNR_SDC_FILE: "dir::studio.sdc", FP_SIZING: "absolute", DIE_AREA: [0, 0, w, h], PL_TARGET_DENSITY_PCT: 50,
    ...(pdk === "gf180mcuD" ? { CTS_ROOT_BUFFER: "gf180mcu_fd_sc_mcu7t5v0__clkbuf_8" } : {}) }, null, 1));
}
