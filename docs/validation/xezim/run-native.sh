#!/bin/bash
# Inside the container: bash run-native.sh <work dir with benches/ and uvm/src>. Verilator and Icarus on the same benches, good and +define+BAD.
set -u
cd "$1" || exit 1
verilator --version; iverilog -V 2>&1 | head -1
# Verilator needs an SMT solver for constrained randomize(); the image has none, so z3 goes into a venv in the work dir
[ -x venv/bin/z3 ] || { python3 -m venv venv && venv/bin/pip install -q z3-solver; }
export VERILATOR_SOLVER="$PWD/venv/bin/z3 --in"; venv/bin/z3 --version
mkdir -p native obj
for f in benches/*.sv; do
  b=$(basename "$f" .sv)
  for v in good bad; do
    n=$b-$v; d=""; [ $v = bad ] && d="+define+BAD"
    extra=""; [ $b = uvm ] && extra="+define+UVM_NO_DPI +incdir+uvm/src uvm/src/uvm_pkg.sv"
    if verilator --binary -j 8 --timing --assert --coverage -Wno-fatal $d $extra "$f" --top-module tb -Mdir obj/$n -o sim > native/vlt-$n.build 2>&1; then
      timeout 120 ./obj/$n/sim > native/vlt-$n.log 2>&1; echo "vlt $n exit $?" | tee -a native/vlt-$n.log
    else echo "vlt $n build failed" | tee native/vlt-$n.log; fi
    [ $b = uvm ] && continue
    if iverilog -g2012 ${d:+-DBAD} -s tb -o obj/$n.vvp "$f" > native/ivl-$n.build 2>&1; then
      timeout 120 vvp -N obj/$n.vvp > native/ivl-$n.log 2>&1; echo "ivl $n exit $?" | tee -a native/ivl-$n.log
    else echo "ivl $n build failed" | tee native/ivl-$n.log; fi
  done
done
