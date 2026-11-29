module chk(input clk, input rst, input en, input [3:0] q);
`ifdef FORMAL
  always @(posedge clk) begin
    assert(q <= 4'd9);
  end
`endif
endmodule
