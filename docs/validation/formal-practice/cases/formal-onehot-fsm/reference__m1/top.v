module top(input clk, input rst, input go, input fin);
  wire [2:0] state;
  dut d(.clk(clk), .rst(rst), .go(go), .fin(fin), .state(state));
  chk c(.clk(clk), .rst(rst), .go(go), .fin(fin), .state(state));
endmodule
