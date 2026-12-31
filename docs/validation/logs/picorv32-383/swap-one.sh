#!/bin/bash
# one.sh <tag> <config> [openroad]
cd /foss/designs/nishkam_383/swap2x2; unset PDK STD_CELL_LIBRARY
[ -n "$3" ] && export _LLN_OVERRIDE_OPENROAD=$3
librelane --manual-pdk --pdk-root /foss/pdks -p gf180mcuD -j 2 --run-tag $1 --from OpenROAD.RepairDesignPostGPL --to OpenROAD.STAMidPNR-1 --with-initial-state /foss/designs/nishkam_383/picorv32/runs/B/22-openroad-stamidpnr/state_out.json $2 > $1.log 2>&1; echo "$1 exit $?"
