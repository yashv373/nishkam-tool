module chk(input clk, input rst, input en, input [3:0] q);
`ifdef FORMAL
always @(posedge clk) assert(q <= 4'd12);
`endif
endmodule
