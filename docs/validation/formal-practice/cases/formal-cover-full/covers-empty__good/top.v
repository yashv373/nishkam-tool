module top(input clk, input rst, input push, input pop);
  wire [2:0] count;
  dut d(.clk(clk), .rst(rst), .push(push), .pop(pop), .count(count));
  chk c(.clk(clk), .rst(rst), .push(push), .pop(pop), .count(count));
endmodule
