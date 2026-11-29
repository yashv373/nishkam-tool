module chk(input clk, input rst, input push, input pop, input [2:0] count);
`ifdef FORMAL
always @(posedge clk) cover(count == 3'd0);
`endif
endmodule
