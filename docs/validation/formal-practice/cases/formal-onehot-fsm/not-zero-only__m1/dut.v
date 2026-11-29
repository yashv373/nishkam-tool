module dut(input clk, input rst, input go, input fin, output reg [2:0] state);
  initial state = 3'b001;
  always @(posedge clk) begin
    if (rst) state <= 3'b001;
    else if (state[0]) begin if (go) state <= 3'b011; end
    else if (state[1]) begin if (fin) state <= 3'b100; end
    else if (state[2]) state <= 3'b001;
  end
endmodule
