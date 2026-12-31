#!/bin/bash
# Host memory guard for one detached container job: guard.sh <pidfile in container> [logfile]
# Kills only that job's process group when Windows free memory is under 1 GB; exits when the job ends.
export MSYS_NO_PATHCONV=1
P=$1
sleep 5
while docker exec gf180 bash -c "kill -0 -- -\$(cat $P) 2>/dev/null"; do
  f=$(powershell -NoProfile -Command "[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)" | tr -d '\r')
  echo "$(date +%T) free ${f} MB"
  if [ "${f:-9999}" -lt 1024 ]; then echo "UNDER 1 GB: stopping my job"; docker exec gf180 bash -c "kill -TERM -- -\$(cat $P)"; exit 2; fi
  sleep 20
done
echo "job ended"
