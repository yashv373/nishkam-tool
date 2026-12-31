# same testbench, same random stream: once on the original SystemVerilog, once on the sv2v output
cd /foss/designs/nishkam_375/work
F="-Wno-fatal --binary --top-module tb -DSYNTHESIS -DYOSYS -j 8"
grep -v '^--top' slang.f | tr ' ' '\n' | grep . > vl.f
verilator $F --Mdir obj_sv -f vl.f tb.sv > vl_sv.log 2>&1; echo build_sv=$?
verilator $F --Mdir obj_v ibex_small.v tb.sv > vl_v.log 2>&1; echo build_v=$?
obj_sv/Vtb > run_sv.txt 2>&1; obj_v/Vtb > run_v.txt 2>&1
# negative control: one bit of the adder result flipped in the converted RTL must change the trace
sed "s/assign adder_result_o = adder_result;/assign adder_result_o = adder_result ^ 32'h100;/" ibex_small.v > mut.v; cmp -s mut.v ibex_small.v && echo MUTATION_NOT_APPLIED
verilator $F --Mdir obj_m mut.v tb.sv > vl_m.log 2>&1; echo build_mut=$?; obj_m/Vtb > run_m.txt 2>&1
echo ORIGINAL; grep '^cycle' run_sv.txt; echo CONVERTED; grep '^cycle' run_v.txt; echo MUTANT; grep '^cycle' run_m.txt | tail -3
diff <(grep '^cycle' run_sv.txt) <(grep '^cycle' run_v.txt) && echo SAME_TRACE
bash mut2.sh
bash mut3.sh
echo 'counts, original then converted'; grep stats run_sv.txt run_v.txt
