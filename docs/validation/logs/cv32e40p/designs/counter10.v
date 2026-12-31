module counter10(input clk, input rst_n, input en, output reg [9:0] q);
  always @(posedge clk or negedge rst_n)
    if (!rst_n) q <= 10'd0; else if (en) q <= q + 10'd1;
endmodule
