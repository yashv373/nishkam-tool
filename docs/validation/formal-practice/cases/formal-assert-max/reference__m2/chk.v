module chk(input [3:0] a, input [3:0] b, input [3:0] y);
`ifdef FORMAL
  always @* begin
    assert(y >= a);
    assert(y >= b);
  end
`endif
endmodule
