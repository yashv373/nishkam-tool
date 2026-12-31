// immediate assertion, $fatal and X values (4-state). +define+BAD: hits $fatal.
module tb;
  logic [3:0] a; logic [3:0] y;
  initial begin
    #1 y = a + 1;
    $display("R a=%b eqz=%b case_x=%0d sum=%b", a, a == 0, a === 4'bxxxx, y);
    a = 4'b1x01; #1 $display("R and=%b or=%b red=%b", a & 4'b0110, a | 4'b0110, ^a);
    assert (a !== 4'b0000) else $error("zero");
`ifdef BAD
    $fatal(1, "stopping here");
`endif
    $finish;
  end
endmodule
