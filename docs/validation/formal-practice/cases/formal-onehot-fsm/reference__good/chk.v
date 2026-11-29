module chk(input clk, input rst, input go, input fin, input [2:0] state);
`ifdef FORMAL
  always @(posedge clk) begin
    assert(state != 3'b000);
    assert((state & (state - 3'b001)) == 3'b000);
  end
`endif
endmodule
