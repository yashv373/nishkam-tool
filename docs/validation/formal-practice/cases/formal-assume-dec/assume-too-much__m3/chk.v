module chk(input [3:0] x, input [3:0] y);
`ifdef FORMAL
always @* begin assume(x > 4'd1); assert(y < x); end
`endif
endmodule
