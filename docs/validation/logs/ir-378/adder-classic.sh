cd /c/Users/me/Desktop/Keller/.claude/worktrees/ir-match
S=/c/Users/me/.claude/jobs/44da04d1/tmp/378/b3
for p in gf180mcuD sky130A ihp-sg13g2; do
  MC=0 RECIPE=librelane OUT=C:/Users/me/.claude/jobs/44da04d1/tmp/378/b3/ll node web/studio/engines/pdk-flow.selftest.mjs $p tiny8 > $S/ll_$p.log 2>&1; echo "$p ll rc $? $(date +%T)"
  MC=0 OUT=C:/Users/me/.claude/jobs/44da04d1/tmp/378/b3/adder node web/studio/engines/pdk-flow.selftest.mjs $p adder2 > $S/adder_$p.log 2>&1; echo "$p adder2 rc $? $(date +%T)"
done; echo ALLDONE
