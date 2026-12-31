// concurrent assertion with implication and a sequence delay. +define+BAD: ack comes one cycle late.
module tb;
  logic clk = 0, req = 0, ack = 0; int fails, passes;
  always #5 clk = ~clk;
  assert property (@(posedge clk) req |=> ack) passes++; else begin fails++; $error("ack missing"); end
  initial begin
    @(negedge clk) req = 1;
    @(negedge clk) req = 0;
`ifdef BAD
    @(negedge clk) ack = 1;
`else
    ack = 1;
`endif
    @(negedge clk) ack = 0;
    repeat (3) @(negedge clk);
    $display("R assertion_fired=%0d", fails > 0);
    $finish;
  end
endmodule
