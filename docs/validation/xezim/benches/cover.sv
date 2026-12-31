// covergroup with fixed samples: 4 bins, all hit (100%). +define+BAD: one value is never sampled, so the 100% check must fire.
module tb;
  logic [1:0] v;
  covergroup cg; cp: coverpoint v { bins b[] = {[0:3]}; } endgroup
  cg c = new();
  real pct;
  initial begin
    for (int i = 0; i < 4; i++) begin
`ifdef BAD
      if (i == 2) continue;
`endif
      v = i[1:0]; c.sample(); #1;
    end
    pct = c.get_inst_coverage();
    $display("R coverage=%0d", $rtoi(pct + 0.5));
    if (pct < 99.9) $error("coverage hole");
    $finish;
  end
endmodule
