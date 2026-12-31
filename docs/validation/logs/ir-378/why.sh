cd /foss/designs/nishkam_378/a
for d in */; do (cd $d; openroad -no_splash -exit a.tcl > a.log 2>&1; /foss/tools/openroad/bin/sta -no_splash -exit c.tcl > c.log 2>&1; grep -q @@DONE a.log && grep -q @@DONE c.log || echo "$d FAILED"); done; echo WHYDONE
