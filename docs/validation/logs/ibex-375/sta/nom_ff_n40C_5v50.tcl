define_corners nom_ff_n40C_5v50
read_liberty -corner nom_ff_n40C_5v50 /foss/designs/nishkam_375/sta/ff_n40C_5v50.lib
read_verilog /foss/designs/nishkam_375/sta/ibex_top_cts.v
link_design ibex_top
puts "@@SPEF"
read_spef -corner nom_ff_n40C_5v50 /foss/designs/nishkam_375/sta/ibex_top.spef
report_parasitic_annotation
puts "@@SPEFEND"
create_clock -name clk_i -period 50 [get_ports clk_i]
set_input_delay 10 -clock clk_i [lsearch -all -inline -not -exact [all_inputs] [get_ports clk_i]]
set_output_delay 10 -clock clk_i [all_outputs]
set_load 0 [all_outputs]
set_propagated_clock [all_clocks]
set_clock_uncertainty 0.1 [all_clocks]
puts "@@TIMING"
puts "@@MAX"
report_checks -path_delay max -corner nom_ff_n40C_5v50 -format full_clock_expanded -fields {slew cap input_pins} -digits 4 -group_path_count 50
puts "@@MIN"
report_checks -path_delay min -corner nom_ff_n40C_5v50 -format full_clock_expanded -fields {slew cap input_pins} -digits 4 -group_path_count 50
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
report_power -corner nom_ff_n40C_5v50
exit
