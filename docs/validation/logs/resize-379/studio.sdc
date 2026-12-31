create_clock -name clk_i -period 50 [get_ports clk_i]
set_input_delay 10 -clock clk_i [lsearch -all -inline -not -exact [all_inputs] [get_ports clk_i]]
set_output_delay 10 -clock clk_i [all_outputs]
set_load 0.05 [all_outputs]
