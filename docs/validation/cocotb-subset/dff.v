`timescale 1ns/1ps
module dff (input clk, input [3:0] d, output reg [3:0] q, output [3:0] y);
  initial q = 0;
  always @(posedge clk) q <= d;
  assign y = ~d;
endmodule
