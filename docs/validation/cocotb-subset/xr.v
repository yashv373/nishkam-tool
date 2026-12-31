`timescale 1ns/1ps
module xr (input clk, input load, input [3:0] d, output reg [3:0] r, output [3:0] part);
  always @(posedge clk) if (load) r <= d;
  assign part = {2'bxx, d[1:0]};
endmodule
