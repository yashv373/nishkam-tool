module chk(input clk, input rst, input en, input [7:0] q);
`ifdef FORMAL
always @(posedge clk) assert(q != 8'd255);
`endif
endmodule
