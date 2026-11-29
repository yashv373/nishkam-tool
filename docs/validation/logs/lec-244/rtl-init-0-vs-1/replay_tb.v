module tb;
  reg clk = 0;

  wire g_y; wire n_y;
  t gold (.clk(clk), .y(g_y));
  t_gate gate (.clk(clk), .y(n_y));
  initial begin

    #1;
    $display("step 0 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 1 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 2 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 3 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 4 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 5 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 6 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 7 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 8 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 9 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 10 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 11 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 12 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 13 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 14 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 15 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 16 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 17 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 18 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 19 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 20 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 21 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 22 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 23 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 24 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 25 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 26 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 27 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 28 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 29 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 30 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 31 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 32 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 33 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 34 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 35 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 36 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 37 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 38 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 39 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;

    #1;
    $display("step 40 y: gold=%b gate=%b", g_y, n_y);
    clk = 1; #1; clk = 0; #1;
    $finish;
  end
endmodule
