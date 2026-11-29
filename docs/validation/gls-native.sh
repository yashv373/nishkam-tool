#!/bin/bash
# Native side of section 23 (#243). Usage: bash docs/validation/gls-native.sh <outdir from `node docs/validation/gls-compare.mjs build <outdir>`>
# Needs only docker cp (no mount): files go into /tmp/nishkam_gls in the container and the results are copied back to <outdir>.
#  A. LibreLane (stops after the Yosys.Synthesis step) makes the netlist of shreg4, counter, tiny8.  (SKIP_SYNTH=1 reuses the native-netlist.v files already in <outdir>)
#  B. The same described fault is put on the LibreLane netlists (gls-fault.mjs); counter-noreset reuses the counter netlist.
#  C. Native Icarus (RTL, LibreLane netlist, browser netlist) and Verilator (RTL, gates) run every design; run times (ms) go to times.txt.
#     Verilator on the gates is tried twice: with the PDK files as shipped (log vg-orig.log) and with a copy where only `buf (weak0, weak1)` lost its strengths (vg.log).
# Takes the shared docker lock around every container call.
export MSYS_NO_PATHCONV=1
OUT=$(cygpath -m "$1"); C=${CONTAINER:-gf180}; L=/c/Users/Asus/Nishkam/locks/docker; W=/tmp/nishkam_gls; HERE=$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")
P=/foss/pdks/gf180mcuD/libs.ref/gf180mcu_fd_sc_mcu7t5v0/verilog
lock() { until mkdir $L 2>/dev/null; do sleep 20; done; trap 'rmdir $L 2>/dev/null' EXIT; }
unlock() { rmdir $L 2>/dev/null; trap - EXIT; }
dx() { lock; docker "$@"; local r=$?; unlock; return $r; }
dx exec -u 0 $C bash -c "rm -rf $W; mkdir -p $W; chmod 777 $W"

if [ -z "$SKIP_SYNTH" ]; then
for t in shreg4 counter tiny8; do
  n=$(cat $OUT/$t/top)
  cat > $OUT/$t/config.json <<J
{"meta":{"version":3,"flow":"Classic"},"DESIGN_NAME":"$n","VERILOG_FILES":["dir::$n.v"],"CLOCK_PORT":"clk","CLOCK_PERIOD":40,"FP_SIZING":"absolute","DIE_AREA":[0,0,200,200],"PDK":"gf180mcuD","STD_CELL_LIBRARY":"gf180mcu_fd_sc_mcu7t5v0"}
J
  dx cp "$OUT/$t" $C:$W/ >/dev/null
  dx exec -u 0 $C chmod -R 777 $W
  s=$(date +%s)
  dx exec $C bash -lc "cd $W/$t && librelane --to Yosys.Synthesis config.json > librelane.log 2>&1; cp runs/*/*-yosys-synthesis/$n.nl.v native-netlist.v"
  echo "$t LibreLane Yosys.Synthesis: $(( $(date +%s)-s )) s"
  dx cp $C:$W/$t/native-netlist.v "$OUT/$t/" >/dev/null; dx cp $C:$W/$t/librelane.log "$OUT/$t/" >/dev/null
done
fi
node $HERE/gls-fault.mjs $OUT/counter/native-netlist.v $OUT/counter-bug/native-netlist.v "q[1]" || exit 1
node $HERE/gls-fault.mjs $OUT/tiny8/native-netlist.v $OUT/tiny8-bug/native-netlist.v "r0[1]" || exit 1
cp $OUT/counter/native-netlist.v $OUT/counter-noreset/native-netlist.v

for t in shreg4 counter counter-bug counter-noreset tiny8 tiny8-bug; do
  dx cp "$OUT/$t" $C:$W/ >/dev/null; dx exec -u 0 $C chmod -R 777 $W
  dx exec $C bash -lc "cd $W/$t && : > times.txt && rm -f err.txt
  ms() { local s=\$(date +%s%N); \"\$@\" >/dev/null 2>>err.txt; local r=\$?; echo \"\$LBL \$(( (\$(date +%s%N)-s)/1000000 ))\" >> $W/$t/times.txt; return \$r; }
  LBL=icarus-rtl; iverilog -g2012 -DFUNCTIONAL -o rtl.vvp \$(cat top).v tb.v && ms vvp -n rtl.vvp && mv d.vcd nat-rtl.vcd
  for v in native-netlist netlist; do LBL=icarus-gate-\$v; iverilog -g2012 -DFUNCTIONAL -o g.vvp tb.v \$v.v $P/primitives.v $P/gf180mcu_fd_sc_mcu7t5v0.v && ms vvp -n g.vvp && mv d.vcd \$v-gate.vcd; done
  verilator --binary --timing -Wno-fatal --trace -DFUNCTIONAL --top-module tb -Mdir vr tb.v \$(cat top).v > vr.log 2>&1 && (LBL=verilator-rtl; cd vr && ms ./Vtb; mv d.vcd ../ver-rtl.vcd)
  verilator --binary --timing -Wno-fatal --trace -DFUNCTIONAL --top-module tb -Mdir vgo tb.v native-netlist.v -v $P/primitives.v -v $P/gf180mcu_fd_sc_mcu7t5v0.v > vg-orig.log 2>&1
  sed 's/buf (weak0, weak1)/buf/' $P/gf180mcu_fd_sc_mcu7t5v0.v > cells_nostrength.v
  verilator --binary --timing -Wno-fatal --trace -DFUNCTIONAL --top-module tb -Mdir vg tb.v native-netlist.v $P/primitives.v cells_nostrength.v > vg.log 2>&1 && (LBL=verilator-gate; cd vg && ms ./Vtb; mv d.vcd ../ver-gate.vcd)
  rm -rf vr vg vgo runs *.vvp; true"
  dx cp $C:$W/$t/. "$OUT/$t/" >/dev/null 2>&1
  echo "$t sim done"
done
