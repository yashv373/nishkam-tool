// Plain synthesizable clock gate (latch + AND), in place of bhv/cv32e40p_sim_clock_gate.sv, which upstream marks "simulation only".
// Same module name and ports as upstream; same kind of cell as Ibex's syn/rtl/prim_clock_gating.v (issue #375).
module cv32e40p_clock_gate (
  input  clk_i,
  input  en_i,
  input  scan_cg_en_i,
  output clk_o
);
  reg clk_en;
  always @* if (!clk_i) clk_en = en_i | scan_cg_en_i;
  assign clk_o = clk_i & clk_en;
endmodule
