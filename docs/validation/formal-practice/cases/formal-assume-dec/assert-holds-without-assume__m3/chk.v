module chk(input [3:0] x, input [3:0] y);
`ifdef FORMAL
always @* assert(y != x);
`endif
endmodule
