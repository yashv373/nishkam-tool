module dut(input clk, input rst, input push, input pop, output reg [2:0] count);
  initial count = 3'd0;
  always @(posedge clk) begin
    if (rst) count <= 3'd0;
    else if (push && !pop && count < 3'd3) count <= count + 3'd1;
    else if (pop && !push && count > 3'd0) count <= count - 3'd1;
  end
endmodule
