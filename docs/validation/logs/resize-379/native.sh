# Native LibreLane 3.0.2 Classic on the converted Ibex, to post-route STA. Run inside gf180:  bash native.sh [extra librelane args, e.g. --from OpenROAD.CTS]
cd /foss/designs/nishkam_379/ibex
echo $$ > job.pid
exec nice -n 19 taskset -c 0-3 librelane --manual-pdk --pdk-root /foss/pdks -p gf180mcuD -j 3 --run-tag ${TAG:-ref} --to OpenROAD.STAPostPNR "$@" config.json
