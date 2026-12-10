read_liberty lib.lib
read_verilog uart_tx.v
link_design uart_tx
create_clock -name clk -period 4 [get_ports clk]
set_input_delay 0.8 -clock clk [lsearch -all -inline -not -exact [all_inputs] [get_ports clk]]
set_output_delay 0.8 -clock clk [all_outputs]
set_load 0.05 [all_outputs]
puts "@@TIMING"
puts "@@MAX"
report_checks -path_delay max -format full_clock_expanded -fields {slew cap input_pins} -digits 4 -group_path_count 50
puts "@@MIN"
report_checks -path_delay min -format full_clock_expanded -fields {slew cap input_pins} -digits 4 -group_path_count 50
puts "@@SUMMARY"
report_wns -digits 4
report_tns -digits 4
report_wns -min -digits 4
report_tns -min -digits 4
report_worst_slack -max -digits 4
report_worst_slack -min -digits 4
puts "@@CHECK"
check_setup -verbose
puts "@@LIMITS"
report_check_types -max_slew -max_capacitance -max_fanout -violators
puts "@@POWER"
report_power
