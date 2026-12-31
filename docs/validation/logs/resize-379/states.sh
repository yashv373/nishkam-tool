# states.sh : judge Studio's own placed and CTS layouts, native states of the reference, and Studio's commands on the native database.
cd /foss/designs/nishkam_379/ibex; mkdir -p j
j() { STATE=$2 SDC=$3 openroad -exit -no_splash judge.tcl > j/$1.log 2>&1; echo "$1 $?"; }
j studio_place ../swapS/ibex_top_place.def ideal
j studio_cts ../swapS/ibex_top.def prop
j native_gpl "$(ls runs/ref/*-openroad-repairdesignpostgpl/state_in.json | head -1 | xargs python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["odb"])')" ideal
j native_repair "$(ls runs/ref/*-openroad-repairdesignpostgpl/ibex_top.odb)" ideal
j native_cts "$(ls runs/ref3/*-openroad-resizertimingpostcts/ibex_top.odb)" prop
STATE="$(python3 -c 'import json,glob;print(json.load(open(glob.glob("runs/ref/*-openroad-repairdesignpostgpl/state_in.json")[0]))["odb"])')" OUT=j/studiocmd.odb openroad -exit -no_splash studiocmd.tcl > j/studiocmd_run.log 2>&1
j studiocmd j/studiocmd.odb ideal
