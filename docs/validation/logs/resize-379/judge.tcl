# One judge for every state: STATE=<.odb|.def> SDC=ideal|prop openroad -exit judge.tcl
# tt, ss, ff libraries, LibreLane's wire RC estimate (LEF average of Metal2..Metal5, no LAYERS_RC), Studio's SDC + 0.1 ns uncertainty.
set P /foss/pdks/gf180mcuD/libs.ref/gf180mcu_fd_sc_mcu7t5v0
set C {tt tt_025C_5v00 ss ss_125C_4v50 ff ff_n40C_5v50}
define_corners tt ss ff
foreach {c f} $C { read_liberty -corner $c $P/lib/gf180mcu_fd_sc_mcu7t5v0__$f.lib }
set s $::env(STATE)
if {[string match *.odb $s]} { read_db $s } else {
  read_lef $P/techlef/gf180mcu_fd_sc_mcu7t5v0__nom.tlef; read_lef $P/lef/gf180mcu_fd_sc_mcu7t5v0.lef; read_def $s }
read_sdc /foss/designs/nishkam_379/ibex/studio.sdc
set_clock_uncertainty 0.1 [all_clocks]
if {$::env(SDC) eq "prop"} { set_propagated_clock [all_clocks] } else { unset_propagated_clock [all_clocks] }
set_wire_rc -signal -layers {Metal2 Metal3 Metal4 Metal5}
set_wire_rc -clock -layers {Metal2 Metal3 Metal4 Metal5}
estimate_parasitics -placement
puts "@@INST [llength [[ord::get_db_block] getInsts]]"
foreach {c f} $C {
  set n {}
  foreach t {max_slew max_capacitance} {
    sta::redirect_string_begin; report_check_types -$t -violators -corner $c; set r [sta::redirect_string_end]
    lappend n [regexp -all {VIOLATED} $r]
  }
  puts "@@V $c setup_ws [worst_slack -corner $c -max] tns [total_negative_slack -corner $c -max] hold_ws [worst_slack -corner $c -min] slew [lindex $n 0] cap [lindex $n 1]"
}
