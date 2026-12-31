# Studio's default placement repair (placeScript in pnr.worker.js), commands only, on LibreLane's own post-global-placement database: one tt library, layer average over all routing layers, no margins.
read_liberty /foss/pdks/gf180mcuD/libs.ref/gf180mcu_fd_sc_mcu7t5v0/lib/gf180mcu_fd_sc_mcu7t5v0__tt_025C_5v00.lib
read_db $::env(STATE)
read_sdc /foss/designs/nishkam_379/ibex/studio.sdc
set f [open /foss/pdks/gf180mcuD/libs.tech/librelane/gf180mcu_fd_sc_mcu7t5v0/drc_exclude.cells]; set_dont_use [string trim [read $f]]; close $f
set layers [list]
foreach l [[ord::get_db_tech] getLayers] { if {[$l getType] == "ROUTING"} { lappend layers [$l getName] } }
set_wire_rc -clock -layers $layers
set_wire_rc -signal -layers $layers
buffer_ports
estimate_parasitics -placement
repair_design -verbose
detailed_placement -max_displacement {500 100}
write_db $::env(OUT)
