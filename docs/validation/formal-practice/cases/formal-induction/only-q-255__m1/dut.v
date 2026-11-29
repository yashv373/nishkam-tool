module dut(input clk, input rst, input en, output reg [7:0] q);
  initial q = 8'd0;
  always @(posedge clk) begin
    if (rst) q <= 8'd0;
    else if (en) q <= (q == 8'd99) ? 8'd0 : q + 8'd10;
  end
endmodule
