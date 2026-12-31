cd /foss/designs/nishkam_378/a
for d in */; do (cd $d; openroad -no_splash -exit power.tcl > native.log 2>&1; grep -q "@@DONE" native.log || echo "$d FAILED"); done
