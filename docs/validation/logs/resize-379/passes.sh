#!/bin/bash
# queue3.sh in three passes, because Docker's VM (about 3 GB) and our engine jobs do not fit in memory together:
# engine jobs with Docker off, then the Docker jobs, then whatever still lacks its .ok file. Finished jobs are never repeated.
export MSYS_NO_PATHCONV=1
D=$(dirname "$0"); Q=$HOME/eda/designs/nishkam_379/t3; rm -f $Q/alldone
say() { echo "$(date +%T) $*" >> $Q/queue.log; }
up() { docker desktop start >/dev/null 2>&1; for i in $(seq 60); do docker start gf180 >/dev/null 2>&1 && docker exec gf180 true && return 0; sleep 5; done; say "DOCKER did not start"; return 1; }
say "PASS 1 engines, Docker off"; docker desktop stop >/dev/null 2>&1; sleep 30
ONLY=host bash $D/queue3.sh
say "PASS 2 Docker jobs"; up && ONLY=docker bash $D/queue3.sh
say "PASS 3 the rest"; docker desktop stop >/dev/null 2>&1; sleep 30
ONLY=host bash $D/queue3.sh; cp $Q/done $Q/alldone
