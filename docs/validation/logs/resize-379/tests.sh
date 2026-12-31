#!/bin/bash
# Host queue, started detached (nohup). One job at a time under the shared lock, lock released between jobs, job killed if Windows free memory < 1 GB.
# Exit codes go to q/queue.log; q/done holds the worst exit code when everything has run.
export MSYS_NO_PATHCONV=1
W=$HOME/Desktop/Keller/.claude/worktrees/resizing; H=$HOME/eda/designs/nishkam_379; C=/foss/designs/nishkam_379; L=$HOME/eda/designs/nishkam_docker.lock; Q=$H/t; T=$HOME/eda/designs/nishkam_379; P=file:///$HOME/Desktop/Keller/.claude/worktrees/resizing/docs/validation/logs/resize-379/peak.mjs
free() { powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)" | tr -d '\r'; }
take() { while [ "$(cat $L/issue 2>/dev/null)" != 379 ]; do mkdir $L 2>/dev/null && echo 379 > $L/issue || sleep 15; done; }
drop() { [ "$(cat $L/issue 2>/dev/null)" = 379 ] && rm -rf $L; sleep 20; }
worst=0
job() {   # job <name> <docker|host> <command>
  [ -f $Q/$1.ok ] && return
  while [ "$(free)" -lt 2500 ]; do sleep 30; done
  take; echo "$(date +%T) start $1" >> $Q/queue.log
  if [ $2 = docker ]; then docker exec gf180 bash -lc "cd $C/ibex && exec setsid -w bash -c 'echo \$\$ > ../q/pid; exec nice -n 19 taskset -c 0-3 $3'" > $Q/$1.log 2>&1 &
  else ( cd $W && exec nice -n 10 $3 ) > $Q/$1.log 2>&1 & fi
  p=$!
  while kill -0 $p 2>/dev/null; do
    if [ "$(free)" -lt 1024 ]; then echo "$(date +%T) UNDER 1 GB, stopping $1" >> $Q/queue.log
      if [ $2 = docker ]; then docker exec gf180 bash -c "kill -TERM -- -\$(cat $C/q/pid)"; else taskkill //F //T //PID $(cat /proc/$p/winpid) >/dev/null; fi; fi
    sleep 20
  done
  wait $p; r=$?; echo "$(date +%T) end $1 exit $r" >> $Q/queue.log
  [ $r = 0 ] && touch $Q/$1.ok || worst=$r
  drop
}
# tests.sh: step 3 measurements. before = main 3964268 ($H/before), after = frozen copy of the branch ($H/after). Node runs with peak.mjs; after runs keep every LibreLane step's inputs (LL_DUMP) and replay them natively.
W=$HOME/Desktop/Keller   # node_modules (yosys) resolve from here
rm -f $Q/done
B=$T/before/web/studio/engines; A=$T/after/web/studio/engines
job repair_selftest host "node $A/repair.selftest.mjs"
for rec in studio librelane; do for d in counter10 tiny8; do for k in gf180mcuD sky130A ihp-sg13g2; do
  n=${k}_${d}_${rec}
  job after_$n host "env RECIPE=$rec LL_DUMP=$T/dump/$n node --import $P $A/pdk-flow.selftest.mjs $k $d"
  job replayL_$n docker "bash ../replay.sh ../dump/$n"
  job replayN_$n docker "bash ../replay.sh ../dump/$n /foss/tools/openroad/bin/openroad"
  job before_$n host "env RECIPE=$rec node --import $P $B/pdk-flow.selftest.mjs $k $d"
done; done; done
job after_adder2 host "env LL_DUMP=$T/dump/adder2 node --import $P $A/pdk-flow.selftest.mjs gf180mcuD adder2"
job before_adder2 host "node --import $P $B/pdk-flow.selftest.mjs gf180mcuD adder2"
for k in gf180mcuD sky130A ihp-sg13g2; do job llc_$k docker "bash ../llc/$k.sh"; done
job mtsmall host "env OR_PNR_VER=6f3f28c-mt OR_THREADS=4 node --import $P $A/pdk-flow.selftest.mjs gf180mcuD counter10"
W=$H/after
job ibexNode host "env OR_PNR_VER=6f3f28c-mt OR_THREADS=4 LL_DUMP=$T/dump/ibex node --import $P $HOME/Desktop/Keller/.claude/worktrees/resizing/docs/validation/logs/resize-379/swapB.mjs $T/ibex/studio/studio_synth.v $T/ibexNine"
job cts_selftest host "node web/studio/engines/cts.selftest.mjs"
W=$HOME/Desktop/Keller
job pnrflow host "node $A/pnr-flow.selftest.mjs tiny8"
job llstages host "node $A/librelane-stages.selftest.mjs"
job pdflow host "node $T/after/web/studio/pd-flow.test.mjs"
job pdcases host "node $A/pd.cases.selftest.mjs"
echo $worst > $Q/done
