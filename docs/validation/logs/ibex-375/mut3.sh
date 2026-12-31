cd /foss/designs/nishkam_375/work
# third control: one bit of the divider result branch
sed "s/assign multdiv_result_o = (div_sel_i ? imd_val_q_i\[65-:32\] : mac_res_d\[31:0\]);/assign multdiv_result_o = (div_sel_i ? imd_val_q_i[65-:32] ^ 32'h100 : mac_res_d[31:0]);/" ibex_small.v > mut3.v
cmp -s mut3.v ibex_small.v && echo MUTATION_NOT_APPLIED
verilator -Wno-fatal --binary --top-module tb -DSYNTHESIS -DYOSYS -j 8 --Mdir obj_m3 mut3.v tb.sv > vl_m3.log 2>&1; echo build=$?; obj_m3/Vtb > run_m3.txt 2>&1
diff <(grep '^cycle' run_sv.txt) <(grep '^cycle' run_m3.txt) >/dev/null && echo DIV_MUTANT_NOT_SEEN || echo DIV_MUTANT_SEEN
