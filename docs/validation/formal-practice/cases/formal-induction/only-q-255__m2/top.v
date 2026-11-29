module top(input clk, input rst, input en);
  wire [7:0] q;
  dut d(.clk(clk), .rst(rst), .en(en), .q(q));
  chk c(.clk(clk), .rst(rst), .en(en), .q(q));
endmodule
