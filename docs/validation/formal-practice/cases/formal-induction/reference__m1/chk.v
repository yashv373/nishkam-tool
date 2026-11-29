module chk(input clk, input rst, input en, input [7:0] q);
`ifdef FORMAL
  always @(posedge clk) begin
    assert(q != 8'd255);
    assert(q <= 8'd99);
  end
`endif
endmodule
