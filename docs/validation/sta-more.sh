#!/bin/bash
# bash docs/validation/sta-more.sh : fifo4, alu8, uart_tx, mac12 (issue #285): browser OpenSTA vs native `sta` (container gf180), same netlist, liberty and Tcl, full text diff.
# Run from the repo root in Git Bash with @yowasp/yosys resolvable. Logs go to docs/validation/logs/sta-more/.
set -e; export MSYS_NO_PATHCONV=1
H=${HOME_DESIGNS:-/c/Users/Asus/eda/designs}/nishkam_more; D=/foss/designs/nishkam_more
rm -rf "$H"; mkdir -p "$H"; node docs/validation/sta-more.mjs "$(cygpath -m "$H")"
md5sum "$H/fifo4/lib.lib"; docker exec gf180 md5sum /foss/pdks/gf180mcuD/libs.ref/gf180mcu_fd_sc_mcu7t5v0/lib/gf180mcu_fd_sc_mcu7t5v0__tt_025C_5v00.lib
docker exec gf180 bash -lc "sta -version"
L=docs/validation/logs/sta-more; mkdir -p $L
for t in fifo4 alu8 uart_tx mac12; do
  docker exec gf180 bash -lc "cd $D/$t && sta -no_init -exit run.tcl > native.out 2>&1"
  grep -v -e '^OpenSTA' -e '^License' -e '^This is free' -e '^This program' -e 'Copyright' -e '^Warranty' -e 'under the terms' -e 'under certain conditions' "$H/$t/native.out" | grep -v '^$' > "$H/$t/n.txt" || true
  grep -v '^$' "$H/$t/browser.out" > "$H/$t/b.txt"
  cp "$H/$t/n.txt" $L/native-$t.txt; cp "$H/$t/b.txt" $L/browser-$t.txt; cp "$H/$t/run.tcl" $L/run-$t.tcl; cp "$H/$t/$t.v" $L/$t.v
  if diff -q "$H/$t/n.txt" "$H/$t/b.txt" >/dev/null; then echo "$t: IDENTICAL ($(wc -l <"$H/$t/b.txt") lines)"; else echo "$t: DIFFERENT"; diff "$H/$t/n.txt" "$H/$t/b.txt" | head -30; fi
  grep -E "^(worst slack|wns|tns)|^Total" "$H/$t/b.txt"
done
