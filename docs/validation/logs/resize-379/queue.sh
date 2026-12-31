#!/bin/bash
# Host queue, started detached (nohup). One job at a time under the shared lock, lock released between jobs, job killed if Windows free memory < 1 GB.
# Exit codes go to q/queue.log; q/done holds the worst exit code when everything has run.
export MSYS_NO_PATHCONV=1
W=$HOME/Desktop/Keller/.claude/worktrees/resizing; H=$HOME/eda/designs/nishkam_379; C=/foss/designs/nishkam_379; L=$HOME/eda/designs/nishkam_docker.lock; Q=$H/q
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
rm -f $Q/done
# the ref3 post-route STA that is already running (lock already held)
while docker exec gf180 bash -c "kill -0 -- -\$(cat $C/ibex/job.pid) 2>/dev/null"; do sleep 20; done
ls $H/ibex/runs/ref3/*-openroad-stapostpnr/state_out.json >> $Q/queue.log 2>&1; drop
job studioP host "node docs/validation/logs/resize-379/swapB.mjs $HOME/eda/designs/nishkam_379/ibex/studio/studio_synth.v $HOME/eda/designs/nishkam_379/swapS"
job states docker "bash states.sh"
job swapB host "node docs/validation/logs/resize-379/swapB.mjs $HOME/eda/designs/nishkam_379/ibex/native_synth.v $HOME/eda/designs/nishkam_379/swapB"
job swapBj docker "bash swapBj.sh"
job swapA docker "bash swapA.sh"
job variants docker "bash variants.sh"
echo $worst > $Q/done
