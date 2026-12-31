cd /foss/designs/nishkam_375/work
sed "s/assign multdiv_result_o = (div_sel_i ? imd_val_q_i\[65-:32\] : mac_res_d\[31:0\]);/assign multdiv_result_o = (div_sel_i ? imd_val_q_i[65-:32] : mac_res_d[31:0] ^ 32'h100);/" ibex_small.v > mut2.v
cmp -s mut2.v ibex_small.v && echo MUTATION_NOT_APPLIED
verilator -Wno-fatal --binary --top-module tb -DSYNTHESIS -DYOSYS -j 8 --Mdir obj_m2 mut2.v tb.sv > vl_m2.log 2>&1; echo build=$?; obj_m2/Vtb > run_m2.txt 2>&1
grep '^cycle' run_m2.txt | head -3; diff <(grep '^cycle' run_sv.txt) <(grep '^cycle' run_m2.txt) >/dev/null && echo MUL_MUTANT_NOT_SEEN || echo MUL_MUTANT_SEEN
