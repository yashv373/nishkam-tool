#!/bin/bash
# Native-match queue for the review fixes (#379). Start when the heavy slot is free:  nohup bash docs/validation/logs/resize-379/queue3.sh > $HOME/eda/designs/nishkam_379/q3.nohup 2>&1 &
# One job at a time under both lock paths, released between jobs; a job is killed under 1 GB free. Progress <H>/t3/queue.log, one log per job, t3/done = worst exit code. Re-run to resume.
# A stall (a job's log, or a wait for the lock or for memory, unchanged for 30 min) is written to <H>/t3/STALL. Nothing is killed for it.
export MSYS_NO_PATHCONV=1
W=$HOME/Desktop/Keller; R=$HOME/Desktop/Keller/.claude/worktrees/resizing; H=$HOME/eda/designs/nishkam_379; C=/foss/designs/nishkam_379; T=$HOME/eda/designs/nishkam_379
L=$HOME/eda/designs/nishkam_docker.lock; L2=$HOME/.claude/jobs/44da04d1/tmp/docker.lock; Q=$H/t3
A=$T/after3; E=$A/web/studio/engines; V=$A/docs/validation/logs/resize-379; M=$T/main1efc234; P=file:///$V/peak.mjs
MT="OR_PNR_VER=6f3f28c-mt OR_THREADS=4"   # the threaded build the browser ships
mkdir -p $Q $H/out $H/after3 $H/main1efc234
if [ ! -f $H/after3/SHA ]; then git -C $R archive HEAD web docs/validation/logs/resize-379 | tar -x -C $H/after3 && git -C $R rev-parse HEAD > $H/after3/SHA; fi
[ -d $H/main1efc234/web ] || git -C $R archive 1efc234 web | tar -x -C $H/main1efc234
free() { powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)" | tr -d '\r'; }
# taskkill on the shell's own pid left node running (2026-12-28), so find our node processes by their path
killhost() { powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"name='node.exe'\" | ? { \$_.CommandLine -match 'nishkam_379/(after3|main1efc234)/' } | % { Stop-Process -Id \$_.ProcessId -Force }"; }
stall() { echo "$(date '+%F %T') STALL $1" >> $Q/STALL; echo "$(date +%T) STALL $1" >> $Q/queue.log; }
quiet() { if [ $((SECONDS - since)) -ge ${STALL_S:-1800} ]; then stall "$1"; since=$SECONDS; fi; }
take() { since=$SECONDS; while :; do quiet "waiting for the docker lock"; if mkdir $L 2>/dev/null; then echo 379 > $L/issue; mkdir $L2 2>/dev/null && { echo 379 > $L2/issue; return; }; rm -rf $L; fi; sleep 20; done; }
drop() { for l in $L $L2; do [ "$(cat $l/issue 2>/dev/null)" = 379 ] && rm -rf $l; done; sleep 20; }
trap drop EXIT
worst=0
job() {   # job <name> <docker|host> <command>; returns the command's exit code
  [ -f $Q/$1.ok ] && return 0
  [ -n "$ONLY" ] && [ "$ONLY" != "$2" ] && return 0   # one kind per pass, see passes.sh
  local n size since p r   # the loops below use n, so job() must not
  since=$SECONDS; while [ "$(free)" -lt 2500 ]; do quiet "$1 waiting for 2500 MB free"; sleep 30; done
  take; echo "$(date +%T) start $1" >> $Q/queue.log
  if [ $2 = docker ]; then docker exec gf180 bash -lc "exec setsid -w bash -c 'echo \$\$ > $C/q/pid; $3'" > $Q/$1.log 2>&1 &
  else ( cd $W && eval "exec nice -n 10 $3" ) > $Q/$1.log 2>&1 & fi
  p=$!; since=$SECONDS; size=-1
  while kill -0 $p 2>/dev/null; do
    n=$(stat -c %s $Q/$1.log 2>/dev/null); if [ "$n" != "$size" ]; then size=$n; since=$SECONDS; else quiet "$1: log unchanged"; fi
    if [ "$(free)" -lt 1024 ]; then echo "$(date +%T) UNDER 1 GB, stopping $1" >> $Q/queue.log
      if [ $2 = docker ]; then docker exec gf180 bash -c "kill -TERM -- -\$(cat $C/q/pid)"; else killhost; fi; fi
    sleep 15
  done
  wait $p; r=$?; echo "$(date +%T) end $1 exit $r" >> $Q/queue.log
  if [ $r = 0 ]; then touch $Q/$1.ok; else worst=$r; fi
  drop; return $r
}
rm -f $Q/done $Q/STALL
job refcfg host "node $V/ref.mjs $A/web $T/ref3cfg"
# 1. LibreLane itself (its step times are the bar)
for n in gf180mcuD_counter10 gf180mcuD_tiny8 gf180mcuD_adder2 sky130A_counter10 sky130A_tiny8 ihp-sg13g2_counter10 ihp-sg13g2_tiny8; do
  k=${n%_*}; case $k in gf180mcuD) s=gf180mcu_fd_sc_mcu7t5v0;; sky130A) s=sky130_fd_sc_hd;; *) s=sg13g2_stdcell;; esac
  job native_$n docker "cd $C/ref3cfg/$n && PDK=$k STD_CELL_LIBRARY=$s nice -n 19 taskset -c 0-3 librelane --manual-pdk --pdk-root /foss/pdks -p $k -s $s -j 3 --overwrite --run-tag ref --to OpenROAD.ResizerTimingPostCTS config.json"
done
# 2. nine corners against distinct corners, whole flow, threaded build: byte-identical or it is not used
for d in counter10 tiny8 adder2; do for k in gf180mcuD sky130A ihp-sg13g2; do
  [ $d = adder2 ] && [ $k != gf180mcuD ] && continue
  n=${k}_$d
  job nine_$n host "env $MT LL_DEDUP=0 LL_PIN=0 LL_DUMP=$T/d9/$n OUT=$T/out/nine_$n node --import $P $E/pdk-flow.selftest.mjs $k $d"
  job distinct_$n host "env $MT LL_PIN=0 LL_DUMP=$T/d3/$n OUT=$T/out/distinct_$n node --import $P $E/pdk-flow.selftest.mjs $k $d"
  job same_$n host "node $V/compare.mjs $T/d9/$n $T/d3/$n $T/out/nine_$n $T/out/distinct_$n" || {   # control: does nine against nine differ too?
    job again_$n host "env $MT LL_DEDUP=0 LL_PIN=0 LL_DUMP=$T/d9b/$n OUT=$T/out/again_$n node --import $P $E/pdk-flow.selftest.mjs $k $d"
    job control_$n host "node $V/compare.mjs $T/d9/$n $T/d9b/$n $T/out/nine_$n $T/out/again_$n"; }
  job times_$n host "node $V/times.mjs $T/d9/$n $T/ref3cfg/$n/runs/ref"
  job times_distinct_$n host "node $V/times.mjs $T/d3/$n $T/ref3cfg/$n/runs/ref"
  # 3. step-level match: the same step inputs in native OpenROAD
  job replay_$n docker "bash $C/after3/docs/validation/logs/resize-379/replay.sh $C/d9/$n"
done; done
job repair_selftest host "node $E/repair.selftest.mjs"
job practice_main host "node $V/practice.mjs $M/web $T/out/practice_main"
job practice_branch host "node $V/practice.mjs $A/web $T/out/practice_branch"
for f in def v; do job practice_same_$f host "cmp $T/out/practice_main.$f $T/out/practice_branch.$f"; done
# the extra gf180 dont_use list (pinBuffer), off and on, against LibreLane routed and signed off: buffer picks, pin access, DRC, slack
for d in counter10 tiny8; do
  job nativefull_$d docker "cd $C/ref3cfg/gf180mcuD_$d && PDK=gf180mcuD STD_CELL_LIBRARY=gf180mcu_fd_sc_mcu7t5v0 nice -n 19 taskset -c 0-3 librelane --manual-pdk --pdk-root /foss/pdks -p gf180mcuD -s gf180mcu_fd_sc_mcu7t5v0 -j 3 --overwrite --run-tag full --to Magic.DRC config.json"
  job pick_off_$d host "env $MT LL_DEDUP=0 LL_PIN=0 RAW=1 OUT=$T/out/pick_off_$d node --import $P $E/pdk-flow.selftest.mjs gf180mcuD $d"
  job pick_on_$d host "env $MT LL_DEDUP=0 RAW=1 OUT=$T/out/pick_on_$d node --import $P $E/pdk-flow.selftest.mjs gf180mcuD $d"
  job picks_$d host "node $V/picks.mjs $T/t3/pick_off_$d.log $T/out/pick_off_$d $T/t3/pick_on_$d.log $T/out/pick_on_$d $T/ref3cfg/gf180mcuD_$d/runs/full"
done
for t in cts.selftest librelane-flow.test librelane-stages.selftest pd.cases.selftest; do job ${t%%.*} host "node $E/$t.mjs"; done
job pnrflow host "node $E/pnr-flow.selftest.mjs tiny8"
# the LibreLane Classic recipe, which ships too
for k in gf180mcuD sky130A ihp-sg13g2; do n=ll_${k}_counter10
  job $n host "env $MT LL_DEDUP=0 LL_PIN=0 RECIPE=librelane LL_DUMP=$T/d9/$n OUT=$T/out/nine_$n node --import $P $E/pdk-flow.selftest.mjs $k counter10"
  job distinct_$n host "env $MT LL_PIN=0 RECIPE=librelane LL_DUMP=$T/d3/$n OUT=$T/out/distinct_$n node --import $P $E/pdk-flow.selftest.mjs $k counter10"
  job same_$n host "node $V/compare.mjs $T/d9/$n $T/d3/$n $T/out/nine_$n $T/out/distinct_$n"
done
# the 5-minute whole-flow bar, on the Node wall time (that run also does GLS, LEC and nine-corner STA, which a plain flow does not; Edge is the judge)
for f in $Q/nine_*.log $Q/distinct_*.log $Q/ll_*.log; do s=$(grep -oE '@@PEAK wall [0-9]+' $f | grep -oE '[0-9]+$'); [ -n "$s" ] && echo "$(basename $f .log) whole flow ${s} s: $([ $s -le 300 ] && echo within || echo OVER) 5 min"; done > $Q/bar.txt
# 4. Ibex, placement to repaired clock tree, nine against distinct
W=$H/after3   # swapB.mjs imports the engines from the current directory
for v in 9 3; do job ibex$v host "env $MT LL_PIN=0 LL_DEDUP=$([ $v = 3 ] && echo 1 || echo 0) LL_DUMP=$T/d$v/ibex node --import $P $V/swapB.mjs $T/ibex/studio/studio_synth.v $T/out/ibex$v"; done
job same_ibex host "node $V/compare.mjs $T/d9/ibex $T/d3/ibex $T/out/ibex9 $T/out/ibex3"
echo $worst > $Q/done
