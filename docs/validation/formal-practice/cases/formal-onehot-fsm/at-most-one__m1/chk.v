module chk(input clk, input rst, input go, input fin, input [2:0] state);
`ifdef FORMAL
always @(posedge clk) assert((state & (state - 3'b001)) == 3'b000);
`endif
endmodule
