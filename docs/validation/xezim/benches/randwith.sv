// randomize() with inline constraints, and an impossible one: randomize() must return 0. +define+BAD: expects the impossible one to succeed.
module tb;
  class pkt; rand bit [7:0] len; constraint c { len < 20; } endclass
  int ok1, ok2;
  initial begin
    pkt p = new();
    ok1 = p.randomize() with { len == 12; };
    $display("R with_ok=%0d len=%0d", ok1, p.len);
    ok2 = p.randomize() with { len > 30; };
    $display("R impossible_ok=%0d", ok2);
    if (!ok1 || p.len != 12) $error("inline constraint not applied");
`ifdef BAD
    if (ok2 == 0) $error("randomize returned 0");
`else
    if (ok2 != 0) $error("impossible constraint was solved");
`endif
    $finish;
  end
endmodule
