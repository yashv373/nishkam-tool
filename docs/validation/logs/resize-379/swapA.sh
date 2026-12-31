# swapA.sh : Studio's browser synthesis netlist through LibreLane's own steps, floorplan to post-CTS repair.
cd /foss/designs/nishkam_379/ibex
# json_h (the port list LibreLane's SetPowerConnections reads) is the reference run's, from Yosys.JsonHeader on the same RTL: same top, same ports.
echo '{"nl":"/foss/designs/nishkam_379/ibex/studio/studio_synth.v","json_h":"/foss/designs/nishkam_379/ibex/runs/ref/05-yosys-jsonheader/ibex_top.h.json","metrics":{}}' > studio/state.json
TAG=swapA; rm -rf runs/$TAG
librelane --manual-pdk --pdk-root /foss/pdks -p gf180mcuD -j 3 --run-tag $TAG --from OpenROAD.CheckSDCFiles --with-initial-state studio/state.json --to OpenROAD.ResizerTimingPostCTS config.json
r=$?
mkdir -p j
STATE=$(ls runs/$TAG/*-openroad-repairdesignpostgpl/ibex_top.odb) SDC=ideal openroad -exit -no_splash judge.tcl > j/swapA_repair.log 2>&1
STATE=$(ls runs/$TAG/*-openroad-resizertimingpostcts/ibex_top.odb) SDC=prop openroad -exit -no_splash judge.tcl > j/swapA_cts.log 2>&1
exit $r
