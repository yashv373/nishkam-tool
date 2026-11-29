module top(input [3:0] x, output [3:0] y);
  wire [3:0] y;
  dut d(.x(x), .y(y));
  chk c(.x(x), .y(y));
endmodule
