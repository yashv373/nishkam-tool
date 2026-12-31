cd /foss/designs/nishkam_379/ibex; mkdir -p j
STATE=../swapB/ibex_top_place.def SDC=ideal openroad -exit -no_splash judge.tcl > j/swapB_place.log 2>&1
STATE=../swapB/ibex_top.def SDC=prop openroad -exit -no_splash judge.tcl > j/swapB_cts.log 2>&1
