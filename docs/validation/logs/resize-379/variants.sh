# variants.sh : one change at a time against LibreLane (chain.py), each judged by judge.tcl. Skips what is done.
cd /foss/designs/nishkam_379/ibex
TT='"RSZ_CORNERS":["nom_tt_025C_5v00"],"CTS_CORNERS":["nom_tt_025C_5v00"]'
M0='"DESIGN_REPAIR_MAX_SLEW_PCT":0,"DESIGN_REPAIR_MAX_CAP_PCT":0,"PL_RESIZER_SETUP_SLACK_MARGIN":0,"PL_RESIZER_HOLD_SLACK_MARGIN":0'
RC='"SIGNAL_WIRE_RC_LAYERS":["Metal1","Metal2","Metal3","Metal4","Metal5"],"CLOCK_WIRE_RC_LAYERS":["Metal1","Metal2","Metal3","Metal4","Metal5"]'
NT='"DESIGN_REPAIR_TIE_FANOUT":false'
v() { [ -f var/$1/judge_resizertimingpostcts.log ] || python3 chain.py $1 "{$2}"; }
v ll ''
v tt "$TT"
v margin0 "$M0"
v rc "$RC"
v notie "$NT"
v all "$TT,$M0,$RC,$NT"
v all_but_corners "$M0,$RC,$NT"
