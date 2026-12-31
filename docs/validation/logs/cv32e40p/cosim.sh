# Inside the cosim folder of run.mjs (conv.v, src/ = the upstream checkout, mktb.py). Same testbench on the original and on the converted file,
# then on three converted files with one planted bug each, which must change the trace. Prints SAME_TRACE and MUTANT_CAUGHT lines.
python3 mktb.py || exit 1
R=src/rtl
F="-Wno-fatal --binary --top-module tb -DSYNTHESIS -DYOSYS -j 8 -I$R/include"
ORIG="$(sed -n 's#^${DESIGN_RTL_DIR}/\([^.].*\.sv\)$#'"$R"'/\1#p' src/cv32e40p_manifest.flist | tr -d '\r') src/bhv/cv32e40p_sim_clock_gate.sv"
verilator $F --Mdir obj_sv $ORIG tb.sv > vl_sv.log 2>&1; echo build_original=$?
verilator $F --Mdir obj_v conv.v tb.sv > vl_v.log 2>&1; echo build_converted=$?
obj_sv/Vtb > run_sv.txt 2>&1; obj_v/Vtb > run_v.txt 2>&1
echo ORIGINAL; grep -E '^(cycle|stats)' run_sv.txt; echo CONVERTED; grep -E '^(cycle|stats)' run_v.txt
[ "$(grep -c '^cycle' run_sv.txt)" = 10 ] && diff <(grep -E '^(cycle|stats)' run_sv.txt) <(grep -E '^(cycle|stats)' run_v.txt) && echo SAME_TRACE
mutant() { # name, sed expression
  sed "$2" conv.v > m_$1.v
  cmp -s conv.v m_$1.v && { echo MUTATION_NOT_APPLIED $1; return; }
  verilator $F --Mdir obj_$1 m_$1.v tb.sv > vl_$1.log 2>&1 || { echo MUTANT_NOT_BUILT $1; return; }
  obj_$1/Vtb > run_$1.txt 2>&1
  if [ "$(grep -c '^cycle' run_$1.txt)" = 10 ] && ! diff -q <(grep '^cycle' run_v.txt) <(grep '^cycle' run_$1.txt) > /dev/null; then echo MUTANT_CAUGHT $1; else echo MUTANT_NOT_CAUGHT $1; fi
}
mutant adder "s/assign adder_result = {/assign adder_result = 32'h100 ^ {/"
mutant mult "s/result_o = int_result\[31:0\];/result_o = int_result[31:0] ^ 32'h100;/"
mutant div "s/assign Res_DO = (/assign Res_DO = 32'h100 ^ (/"
