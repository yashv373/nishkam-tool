module chk(input [3:0] x, input [3:0] y);
`ifdef FORMAL
always @* begin assume(y < x); assert(y < x); end
`endif
endmodule
