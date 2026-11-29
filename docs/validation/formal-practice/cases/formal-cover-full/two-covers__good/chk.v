module chk(input clk, input rst, input push, input pop, input [2:0] count);
`ifdef FORMAL
always @(posedge clk) begin cover(count == 3'd3); cover(count == 3'd2); end
`endif
endmodule
