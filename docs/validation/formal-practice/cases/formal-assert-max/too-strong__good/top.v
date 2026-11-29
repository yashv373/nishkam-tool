module top(input [3:0] a, input [3:0] b);
  wire [3:0] y;
  dut d(.a(a), .b(b), .y(y));
  chk c(.a(a), .b(b), .y(y));
endmodule
