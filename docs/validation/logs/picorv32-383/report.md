# picorv32: browser flow against LibreLane (issue #383)

Native B = LibreLane from Studio's synthesis netlist (layout stages are judged against it). Native A = LibreLane from the same RTL (synthesis, and the end-to-end column).
identical 61, close 99, differs 98, missing 0.

**First synthesis metric that differs or is missing:** synthesis, cells (differs +826 (9.9 %), own (same RTL in))
**First layout metric that differs or is missing (same netlist, Studio against native B):** step repair_design, buffers (differs -90 (-16.2 %), not known)
**First limit hit:** none

## Went right
- synthesis: 3 of 37 metrics identical or close
- step gpl_skipio: 5 of 5 metrics identical or close
- step ioplace: 5 of 5 metrics identical or close
- step gpl: 5 of 5 metrics identical or close
- step repair_design: 3 of 5 metrics identical or close
- step dpl: 3 of 5 metrics identical or close
- placement DEF: 5 of 6 metrics identical or close
- step cts: 3 of 5 metrics identical or close
- step rsz_postcts: 3 of 5 metrics identical or close
- clock tree DEF: 5 of 6 metrics identical or close
- step grt: 3 of 5 metrics identical or close
- step antenna: 3 of 5 metrics identical or close
- step drt: 3 of 5 metrics identical or close
- step fill: 3 of 5 metrics identical or close
- routing DEF: 5 of 6 metrics identical or close
- routing: 4 of 4 metrics identical or close
- extraction: 6 of 6 metrics identical or close
- STA as each flow reports it: 27 of 36 metrics identical or close
- same native OpenSTA on both layouts: 45 of 72 metrics identical or close
- IR drop: 2 of 4 metrics identical or close
- signoff: 2 of 2 metrics identical or close
- GDS (Magic): 17 of 24 metrics identical or close

## Went wrong
- native A: native flow did not reach signoff (exit 2, last step 44-openroad-detailedrouting)
- synthesis, cells: +826 (9.9 %) (own (same RTL in))
- synthesis, cell area um2: -9990 (-4.2 %) (own (same RTL in))
- synthesis, cells of type and2_1: +87 (100.0 %) (own (same RTL in))
- synthesis, cells of type and3_1: +6 (27.3 %) (own (same RTL in))
- synthesis, cells of type and4_1: -5 (-19.2 %) (own (same RTL in))
- synthesis, cells of type aoi211_1: +95 (220.9 %) (own (same RTL in))
- synthesis, cells of type aoi21_1: +138 (39.3 %) (own (same RTL in))
- synthesis, cells of type aoi221_1: +173 (432.5 %) (own (same RTL in))
- synthesis, cells of type aoi222_1: +15 (46.9 %) (own (same RTL in))
- synthesis, cells of type aoi22_1: +34 (13.8 %) (own (same RTL in))
- synthesis, cells of type buf_1: -32 (-80.0 %) (own (same RTL in))
- synthesis, cells of type clkinv_1: +43 (11.9 %) (own (same RTL in))
- synthesis, cells of type dffq_1: -32 (-2.0 %) (own (same RTL in))
- synthesis, cells of type mux2_2: +62 (40.3 %) (own (same RTL in))
- synthesis, cells of type mux4_1: -531 (-94.0 %) (own (same RTL in))
- synthesis, cells of type nand2_1: +282 (15.2 %) (own (same RTL in))
- synthesis, cells of type nand3_1: -37 (-25.3 %) (own (same RTL in))
- synthesis, cells of type nand4_1: -28 (-50.0 %) (own (same RTL in))
- synthesis, cells of type nor2_1: -22 (-5.4 %) (own (same RTL in))
- synthesis, cells of type nor3_1: -6 (-8.7 %) (own (same RTL in))
- synthesis, cells of type nor4_1: -3 (-10.0 %) (own (same RTL in))
- synthesis, cells of type oai211_1: +47 (20.3 %) (own (same RTL in))
- synthesis, cells of type oai21_1: +103 (7.2 %) (own (same RTL in))
- synthesis, cells of type oai221_1: +333 (421.5 %) (own (same RTL in))
- synthesis, cells of type oai222_1: +10 (own (same RTL in))
- synthesis, cells of type oai22_1: +81 (476.5 %) (own (same RTL in))
- synthesis, cells of type oai32_1: +8 (160.0 %) (own (same RTL in))
- synthesis, cells of type or2_1: +5 (7.8 %) (own (same RTL in))
- synthesis, cells of type or3_1: +9 (69.2 %) (own (same RTL in))
- synthesis, cells of type or4_1: -5 (-55.6 %) (own (same RTL in))
- synthesis, cells of type xnor2_1: -10 (-24.4 %) (own (same RTL in))
- synthesis, cells of type xnor3_1: +4 (own (same RTL in))
- synthesis, cells of type xor2_1: -18 (-11.8 %) (own (same RTL in))
- synthesis, cells of type xor3_1: +17 (340.0 %) (own (same RTL in))
- step repair_design, buffers: -90 (-16.2 %) (not known)
- step repair_design, clock buffers and inverters: +93 (23.0 %) (not known)
- step dpl, buffers: -90 (-16.2 %) (not known)
- step dpl, clock buffers and inverters: +93 (23.0 %) (not known)
- placement DEF, share of native B instances at the same place: -0.999 (-99.9 %) (not known)
- step cts, buffers: -90 (-16.2 %) (not known)
- step cts, clock buffers and inverters: +94 (16.8 %) (not known)
- step rsz_postcts, buffers: -90 (-16.2 %) (not known)
- step rsz_postcts, clock buffers and inverters: +94 (16.8 %) (not known)
- clock tree DEF, share of native B instances at the same place: -0.999 (-99.9 %) (not known)
- step grt, buffers: -90 (-16.2 %) (not known)
- step grt, clock buffers and inverters: +94 (16.8 %) (not known)
- step antenna, buffers: -90 (-16.2 %) (not known)
- step antenna, clock buffers and inverters: +94 (16.8 %) (not known)
- step drt, buffers: -90 (-16.2 %) (not known)
- step drt, clock buffers and inverters: +94 (16.8 %) (not known)
- step fill, buffers: -90 (-16.2 %) (not known)
- step fill, clock buffers and inverters: +94 (16.8 %) (not known)
- routing DEF, share of native B instances at the same place: -0.999 (-99.9 %) (not known)
- STA as each flow reports it, setup_ws nom_tt_025C_5v00: -6.02 (-17.1 %) (not known)
- STA as each flow reports it, setup_ws nom_ss_125C_4v50: -4.04 (-16.5 %) (not known)
- STA as each flow reports it, setup_ws nom_ff_n40C_5v50: -3.8 (-10.3 %) (not known)
- STA as each flow reports it, setup_ws min_tt_025C_5v00: -5.79 (-16.4 %) (not known)
- STA as each flow reports it, setup_ws min_ss_125C_4v50: -4.67 (-18.2 %) (not known)
- STA as each flow reports it, setup_ws min_ff_n40C_5v50: -3.65 (-9.9 %) (not known)
- STA as each flow reports it, setup_ws max_tt_025C_5v00: -6.29 (-18.0 %) (not known)
- STA as each flow reports it, setup_ws max_ss_125C_4v50: -3.28 (-14.3 %) (not known)
- STA as each flow reports it, setup_ws max_ff_n40C_5v50: -3.98 (-10.8 %) (not known)
- same native OpenSTA on both layouts, setup_ws nom_tt_025C_5v00: -6.02 (-17.1 %) (not known)
- same native OpenSTA on both layouts, slew nom_tt_025C_5v00: -182 (-36.5 %) (not known)
- same native OpenSTA on both layouts, cap nom_tt_025C_5v00: -12 (-37.5 %) (not known)
- same native OpenSTA on both layouts, setup_ws nom_ss_125C_4v50: -4.04 (-16.5 %) (not known)
- same native OpenSTA on both layouts, slew nom_ss_125C_4v50: -195 (-38.2 %) (not known)
- same native OpenSTA on both layouts, cap nom_ss_125C_4v50: -15 (-45.5 %) (not known)
- same native OpenSTA on both layouts, setup_ws nom_ff_n40C_5v50: -3.8 (-10.3 %) (not known)
- same native OpenSTA on both layouts, slew nom_ff_n40C_5v50: -105 (-24.0 %) (not known)
- same native OpenSTA on both layouts, cap nom_ff_n40C_5v50: -9 (-31.0 %) (not known)
- same native OpenSTA on both layouts, setup_ws min_tt_025C_5v00: -5.79 (-16.4 %) (not known)
- same native OpenSTA on both layouts, slew min_tt_025C_5v00: -36 (-11.8 %) (not known)
- same native OpenSTA on both layouts, cap min_tt_025C_5v00: -6 (-26.1 %) (not known)
- same native OpenSTA on both layouts, setup_ws min_ss_125C_4v50: -4.67 (-18.2 %) (not known)
- same native OpenSTA on both layouts, slew min_ss_125C_4v50: -68 (-21.8 %) (not known)
- same native OpenSTA on both layouts, cap min_ss_125C_4v50: -5 (-22.7 %) (not known)
- same native OpenSTA on both layouts, setup_ws min_ff_n40C_5v50: -3.65 (-9.9 %) (not known)
- same native OpenSTA on both layouts, slew min_ff_n40C_5v50: -3 (-1.1 %) (not known)
- same native OpenSTA on both layouts, cap min_ff_n40C_5v50: -5 (-22.7 %) (not known)
- same native OpenSTA on both layouts, setup_ws max_tt_025C_5v00: -6.29 (-18.0 %) (not known)
- same native OpenSTA on both layouts, slew max_tt_025C_5v00: -249 (-40.0 %) (not known)
- same native OpenSTA on both layouts, cap max_tt_025C_5v00: -14 (-35.9 %) (not known)
- same native OpenSTA on both layouts, setup_ws max_ss_125C_4v50: -3.28 (-14.3 %) (not known)
- same native OpenSTA on both layouts, slew max_ss_125C_4v50: -223 (-35.5 %) (not known)
- same native OpenSTA on both layouts, cap max_ss_125C_4v50: -22 (-48.9 %) (not known)
- same native OpenSTA on both layouts, setup_ws max_ff_n40C_5v50: -3.98 (-10.8 %) (not known)
- same native OpenSTA on both layouts, slew max_ff_n40C_5v50: -218 (-37.4 %) (not known)
- same native OpenSTA on both layouts, cap max_ff_n40C_5v50: -13 (-34.2 %) (not known)
- IR drop, worst VDD V: -0.0000768 (-10.6 %) (not known)
- IR drop, worst VSS V: -0.000353 (-44.7 %) (not known)
- GDS (Magic), shapes on layer 36/10: +5 (2.7 %) (not known)
- GDS (Magic), shapes on layer 38/0: +469 (1.3 %) (not known)
- GDS (Magic), shapes on layer 40/0: -389 (-5.2 %) (not known)
- GDS (Magic), shapes on layer 41/0: -170 (-14.0 %) (not known)
- GDS (Magic), shapes on layer 42/10: -5 (-2.2 %) (not known)
- GDS (Magic), shapes on layer 46/0: -251 (-8.3 %) (not known)
- GDS (Magic), shapes on layer 81/0: -82 (-18.5 %) (not known)

## Numbers
| Stage | Metric | Studio | Native B | Native A | Verdict (Studio vs B; synthesis vs A) | Cause | Studio vs A |
|---|---|---|---|---|---|---|---|
| synthesis | cells | 9147 | missing | 8321 | differs +826 (9.9 %) | own (same RTL in) | differs |
| synthesis | cell area um2 | 229365 | missing | 239351 | differs -9990 (-4.2 %) | own (same RTL in) | differs |
| synthesis | cells of type and2_1 | 174 | missing | 87 | differs +87 (100.0 %) | own (same RTL in) | differs |
| synthesis | cells of type and3_1 | 28 | missing | 22 | differs +6 (27.3 %) | own (same RTL in) | differs |
| synthesis | cells of type and4_1 | 21 | missing | 26 | differs -5 (-19.2 %) | own (same RTL in) | differs |
| synthesis | cells of type aoi211_1 | 138 | missing | 43 | differs +95 (220.9 %) | own (same RTL in) | differs |
| synthesis | cells of type aoi21_1 | 489 | missing | 351 | differs +138 (39.3 %) | own (same RTL in) | differs |
| synthesis | cells of type aoi221_1 | 213 | missing | 40 | differs +173 (432.5 %) | own (same RTL in) | differs |
| synthesis | cells of type aoi222_1 | 47 | missing | 32 | differs +15 (46.9 %) | own (same RTL in) | differs |
| synthesis | cells of type aoi22_1 | 280 | missing | 246 | differs +34 (13.8 %) | own (same RTL in) | differs |
| synthesis | cells of type buf_1 | 8 | missing | 40 | differs -32 (-80.0 %) | own (same RTL in) | differs |
| synthesis | cells of type clkinv_1 | 403 | missing | 360 | differs +43 (11.9 %) | own (same RTL in) | differs |
| synthesis | cells of type dffq_1 | 1564 | missing | 1596 | differs -32 (-2.0 %) | own (same RTL in) | differs |
| synthesis | cells of type mux2_2 | 216 | missing | 154 | differs +62 (40.3 %) | own (same RTL in) | differs |
| synthesis | cells of type mux4_1 | 34 | missing | 565 | differs -531 (-94.0 %) | own (same RTL in) | differs |
| synthesis | cells of type nand2_1 | 2137 | missing | 1855 | differs +282 (15.2 %) | own (same RTL in) | differs |
| synthesis | cells of type nand3_1 | 109 | missing | 146 | differs -37 (-25.3 %) | own (same RTL in) | differs |
| synthesis | cells of type nand4_1 | 28 | missing | 56 | differs -28 (-50.0 %) | own (same RTL in) | differs |
| synthesis | cells of type nor2_1 | 388 | missing | 410 | differs -22 (-5.4 %) | own (same RTL in) | differs |
| synthesis | cells of type nor3_1 | 63 | missing | 69 | differs -6 (-8.7 %) | own (same RTL in) | differs |
| synthesis | cells of type nor4_1 | 27 | missing | 30 | differs -3 (-10.0 %) | own (same RTL in) | differs |
| synthesis | cells of type oai211_1 | 278 | missing | 231 | differs +47 (20.3 %) | own (same RTL in) | differs |
| synthesis | cells of type oai21_1 | 1536 | missing | 1433 | differs +103 (7.2 %) | own (same RTL in) | differs |
| synthesis | cells of type oai221_1 | 412 | missing | 79 | differs +333 (421.5 %) | own (same RTL in) | differs |
| synthesis | cells of type oai222_1 | 10 | missing | 0 | differs +10 | own (same RTL in) | differs |
| synthesis | cells of type oai22_1 | 98 | missing | 17 | differs +81 (476.5 %) | own (same RTL in) | differs |
| synthesis | cells of type oai31_1 | 36 | missing | 35 | close |  | close |
| synthesis | cells of type oai32_1 | 13 | missing | 5 | differs +8 (160.0 %) | own (same RTL in) | differs |
| synthesis | cells of type oai33_1 | 4 | missing | 2 | close |  | close |
| synthesis | cells of type or2_1 | 69 | missing | 64 | differs +5 (7.8 %) | own (same RTL in) | differs |
| synthesis | cells of type or3_1 | 22 | missing | 13 | differs +9 (69.2 %) | own (same RTL in) | differs |
| synthesis | cells of type or4_1 | 4 | missing | 9 | differs -5 (-55.6 %) | own (same RTL in) | differs |
| synthesis | cells of type tiel | 106 | missing | 106 | identical |  | identical |
| synthesis | cells of type xnor2_1 | 31 | missing | 41 | differs -10 (-24.4 %) | own (same RTL in) | differs |
| synthesis | cells of type xnor3_1 | 4 | missing | 0 | differs +4 | own (same RTL in) | differs |
| synthesis | cells of type xor2_1 | 135 | missing | 153 | differs -18 (-11.8 %) | own (same RTL in) | differs |
| synthesis | cells of type xor3_1 | 22 | missing | 5 | differs +17 (340.0 %) | own (same RTL in) | differs |
| step gpl_skipio | instances | 9147 | 9147 | 8321 | identical |  | differs |
| step gpl_skipio | cell area um2 | 229365 | 229365 | 239351 | identical |  | differs |
| step gpl_skipio | HPWL um | 259030 | 260510 | 232909 | close |  | differs |
| step gpl_skipio | buffers | 8 | 8 | 40 | identical |  | differs |
| step gpl_skipio | clock buffers and inverters | 403 | 403 | 360 | identical |  | differs |
| step ioplace | instances | 9147 | 9147 | 8321 | identical |  | differs |
| step ioplace | cell area um2 | 229365 | 229365 | 239351 | identical |  | differs |
| step ioplace | HPWL um | 301560 | 303154 | 276780 | close |  | differs |
| step ioplace | buffers | 8 | 8 | 40 | identical |  | differs |
| step ioplace | clock buffers and inverters | 403 | 403 | 360 | identical |  | differs |
| step gpl | instances | 9147 | 9147 | 8321 | identical |  | differs |
| step gpl | cell area um2 | 229365 | 229365 | 239351 | identical |  | differs |
| step gpl | HPWL um | 282618 | 284448 | 258104 | close |  | differs |
| step gpl | buffers | 8 | 8 | 40 | identical |  | differs |
| step gpl | clock buffers and inverters | 403 | 403 | 360 | identical |  | differs |
| step repair_design | instances | 9702 | 9701 | 8831 | close |  | differs |
| step repair_design | cell area um2 | 253778 | 253254 | 261736 | close |  | differs |
| step repair_design | HPWL um | 430924 | 428845 | 392051 | close |  | differs |
| step repair_design | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step repair_design | clock buffers and inverters | 497 | 404 | 372 | differs +93 (23.0 %) | not known | differs |
| step dpl | instances | 9702 | 9701 | 8831 | close |  | differs |
| step dpl | cell area um2 | 253778 | 253254 | 261736 | close |  | differs |
| step dpl | HPWL um | 430924 | 428845 | 392051 | close |  | differs |
| step dpl | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step dpl | clock buffers and inverters | 497 | 404 | 372 | differs +93 (23.0 %) | not known | differs |
| placement DEF | die um | 360000 | 360000 | 360000 | identical |  | identical |
| placement DEF | rows | 145 | 145 | 145 | identical |  | identical |
| placement DEF | tap and endcap cells | 2423 | 2423 | 2423 | identical |  | identical |
| placement DEF | power grid shapes | 1946 | 1946 | 1946 | identical |  | identical |
| placement DEF | logic instances | 9702 | 9701 | 8831 | close |  | differs |
| placement DEF | share of native B instances at the same place | 0.00123699 | 1 | 0.000113237 | differs -0.999 (-99.9 %) | not known | close |
| placement DEF | mean distance of same-named instances um | 75.9441 | 0 | 392.952 | info |  | info |
| step cts | instances | 9900 | 9894 | 9031 | close |  | differs |
| step cts | cell area um2 | 261778 | 261187 | 269762 | close |  | differs |
| step cts | HPWL um | 457416 | 456498 | 424042 | close |  | differs |
| step cts | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step cts | clock buffers and inverters | 654 | 560 | 518 | differs +94 (16.8 %) | not known | differs |
| step rsz_postcts | instances | 9900 | 9894 | 9031 | close |  | differs |
| step rsz_postcts | cell area um2 | 261778 | 261187 | 269762 | close |  | differs |
| step rsz_postcts | HPWL um | 457416 | 456498 | 424042 | close |  | differs |
| step rsz_postcts | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step rsz_postcts | clock buffers and inverters | 654 | 560 | 518 | differs +94 (16.8 %) | not known | differs |
| clock tree DEF | die um | 360000 | 360000 | 360000 | identical |  | identical |
| clock tree DEF | rows | 145 | 145 | 145 | identical |  | identical |
| clock tree DEF | tap and endcap cells | 2423 | 2423 | 2423 | identical |  | identical |
| clock tree DEF | power grid shapes | 1946 | 1946 | 1946 | identical |  | identical |
| clock tree DEF | logic instances | 9900 | 9894 | 9031 | close |  | differs |
| clock tree DEF | share of native B instances at the same place | 0.00111178 | 1 | 0.00011073 | differs -0.999 (-99.9 %) | not known | close |
| clock tree DEF | mean distance of same-named instances um | 77.1377 | 0 | 383.485 | info |  | info |
| step grt | instances | 9900 | 9894 | 9031 | close |  | differs |
| step grt | cell area um2 | 261778 | 261187 | 269762 | close |  | differs |
| step grt | HPWL um | 457416 | 456498 | 424042 | close |  | differs |
| step grt | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step grt | clock buffers and inverters | 654 | 560 | 518 | differs +94 (16.8 %) | not known | differs |
| step antenna | instances | 9900 | 9894 | 9031 | close |  | differs |
| step antenna | cell area um2 | 261778 | 261187 | 269762 | close |  | differs |
| step antenna | HPWL um | 457416 | 456498 | 424042 | close |  | differs |
| step antenna | buffers | 464 | 554 | 535 | differs -90 (-16.2 %) | not known | differs |
| step antenna | clock buffers and inverters | 654 | 560 | 518 | differs +94 (16.8 %) | not known | differs |
| step drt | instances | 9900 | 9894 | missing | close |  | missing |
| step drt | cell area um2 | 261778 | 261187 | missing | close |  | missing |
| step drt | HPWL um | 457416 | 456498 | missing | close |  | missing |
| step drt | buffers | 464 | 554 | missing | differs -90 (-16.2 %) | not known | missing |
| step drt | clock buffers and inverters | 654 | 560 | missing | differs +94 (16.8 %) | not known | missing |
| step fill | instances | 9900 | 9894 | missing | close |  | missing |
| step fill | cell area um2 | 261778 | 261187 | missing | close |  | missing |
| step fill | HPWL um | 457416 | 456498 | missing | close |  | missing |
| step fill | buffers | 464 | 554 | missing | differs -90 (-16.2 %) | not known | missing |
| step fill | clock buffers and inverters | 654 | 560 | missing | differs +94 (16.8 %) | not known | missing |
| routing DEF | die um | 360000 | 360000 | missing | identical |  | missing |
| routing DEF | rows | 145 | 145 | missing | identical |  | missing |
| routing DEF | tap and endcap cells | 2423 | 2423 | missing | identical |  | missing |
| routing DEF | power grid shapes | 1946 | 1946 | missing | identical |  | missing |
| routing DEF | logic instances | 9900 | 9894 | missing | close |  | missing |
| routing DEF | share of native B instances at the same place | 0.00111178 | 1 | missing | differs -0.999 (-99.9 %) | not known | missing |
| routing DEF | mean distance of same-named instances um | 77.1377 | 0 | missing | info |  | missing |
| routing | routed wirelength um | 581740 | 584855 | missing | close |  | missing |
| routing | vias | 76132 | 76182 | missing | close |  | missing |
| routing | router DRC errors | 0 | 0 | missing | identical |  | missing |
| routing | antenna violating nets | 0 | 0 | 0 | identical |  | identical |
| extraction | total wire cap pF nom | 106.252 | 107.102 | missing | close |  | missing |
| extraction | total wire res ohm nom | 530700 | 532026 | missing | close |  | missing |
| extraction | total wire cap pF min | 93.9074 | 94.6388 | missing | close |  | missing |
| extraction | total wire res ohm min | 501391 | 502545 | missing | close |  | missing |
| extraction | total wire cap pF max | 121.149 | 122.141 | missing | close |  | missing |
| extraction | total wire res ohm max | 560009 | 561507 | missing | close |  | missing |
| STA as each flow reports it | setup_ws nom_tt_025C_5v00 | 29.0664 | 35.0824 | 35.6429 | differs -6.02 (-17.1 %) | not known | differs |
| STA as each flow reports it | hold_ws nom_tt_025C_5v00 | 0.7615 | 0.76369 | 0.755249 | close |  | close |
| STA as each flow reports it | setup_tns nom_tt_025C_5v00 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | hold_tns nom_tt_025C_5v00 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | setup_ws nom_ss_125C_4v50 | 20.3688 | 24.4045 | 18.7382 | differs -4.04 (-16.5 %) | not known | differs |
| STA as each flow reports it | hold_ws nom_ss_125C_4v50 | 1.5074 | 1.51125 | 1.43701 | close |  | differs |
| STA as each flow reports it | setup_tns nom_ss_125C_4v50 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | hold_tns nom_ss_125C_4v50 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | setup_ws nom_ff_n40C_5v50 | 33.0020 | 36.7974 | 36.5493 | differs -3.8 (-10.3 %) | not known | differs |
| STA as each flow reports it | hold_ws nom_ff_n40C_5v50 | 0.4308 | 0.432517 | 0.407794 | close |  | close |
| STA as each flow reports it | setup_tns nom_ff_n40C_5v50 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | hold_tns nom_ff_n40C_5v50 | 0.0000 | 0 | 0 | identical |  | identical |
| STA as each flow reports it | setup_ws min_tt_025C_5v00 | 29.4370 | 35.2252 | missing | differs -5.79 (-16.4 %) | not known | missing |
| STA as each flow reports it | hold_ws min_tt_025C_5v00 | 0.7601 | 0.761814 | missing | close |  | missing |
| STA as each flow reports it | setup_tns min_tt_025C_5v00 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns min_tt_025C_5v00 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | setup_ws min_ss_125C_4v50 | 21.0119 | 25.6785 | missing | differs -4.67 (-18.2 %) | not known | missing |
| STA as each flow reports it | hold_ws min_ss_125C_4v50 | 1.5049 | 1.50797 | missing | close |  | missing |
| STA as each flow reports it | setup_tns min_ss_125C_4v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns min_ss_125C_4v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | setup_ws min_ff_n40C_5v50 | 33.2449 | 36.8905 | missing | differs -3.65 (-9.9 %) | not known | missing |
| STA as each flow reports it | hold_ws min_ff_n40C_5v50 | 0.4298 | 0.431258 | missing | close |  | missing |
| STA as each flow reports it | setup_tns min_ff_n40C_5v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns min_ff_n40C_5v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | setup_ws max_tt_025C_5v00 | 28.6184 | 34.909 | missing | differs -6.29 (-18.0 %) | not known | missing |
| STA as each flow reports it | hold_ws max_tt_025C_5v00 | 0.7633 | 0.765907 | missing | close |  | missing |
| STA as each flow reports it | setup_tns max_tt_025C_5v00 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns max_tt_025C_5v00 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | setup_ws max_ss_125C_4v50 | 19.5963 | 22.8747 | missing | differs -3.28 (-14.3 %) | not known | missing |
| STA as each flow reports it | hold_ws max_ss_125C_4v50 | 1.5106 | 1.51513 | missing | close |  | missing |
| STA as each flow reports it | setup_tns max_ss_125C_4v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns max_ss_125C_4v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | setup_ws max_ff_n40C_5v50 | 32.7094 | 36.6849 | missing | differs -3.98 (-10.8 %) | not known | missing |
| STA as each flow reports it | hold_ws max_ff_n40C_5v50 | 0.4320 | 0.434005 | missing | close |  | missing |
| STA as each flow reports it | setup_tns max_ff_n40C_5v50 | 0.0000 | 0 | missing | identical |  | missing |
| STA as each flow reports it | hold_tns max_ff_n40C_5v50 | 0.0000 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | setup_ws nom_tt_025C_5v00 | 29.0664 | 35.0824 | missing | differs -6.02 (-17.1 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws nom_tt_025C_5v00 | 0.761494 | 0.76369 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns nom_tt_025C_5v00 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew nom_tt_025C_5v00 | 316 | 498 | missing | differs -182 (-36.5 %) | not known | missing |
| same native OpenSTA on both layouts | cap nom_tt_025C_5v00 | 20 | 32 | missing | differs -12 (-37.5 %) | not known | missing |
| same native OpenSTA on both layouts | skew nom_tt_025C_5v00 | 0.05 | 0.07 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair nom_tt_025C_5v00 | 1.53 | 1.55 | missing | close |  | missing |
| same native OpenSTA on both layouts | power nom_tt_025C_5v00 | 0.0489 | 0.048 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws nom_ss_125C_4v50 | 20.3688 | 24.4045 | missing | differs -4.04 (-16.5 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws nom_ss_125C_4v50 | 1.50741 | 1.51125 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns nom_ss_125C_4v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew nom_ss_125C_4v50 | 316 | 511 | missing | differs -195 (-38.2 %) | not known | missing |
| same native OpenSTA on both layouts | cap nom_ss_125C_4v50 | 18 | 33 | missing | differs -15 (-45.5 %) | not known | missing |
| same native OpenSTA on both layouts | skew nom_ss_125C_4v50 | 0.09 | 0.11 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair nom_ss_125C_4v50 | 2.69 | 2.72 | missing | close |  | missing |
| same native OpenSTA on both layouts | power nom_ss_125C_4v50 | 0.0389 | 0.0382 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws nom_ff_n40C_5v50 | 33.002 | 36.7974 | missing | differs -3.8 (-10.3 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws nom_ff_n40C_5v50 | 0.430771 | 0.432517 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns nom_ff_n40C_5v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew nom_ff_n40C_5v50 | 332 | 437 | missing | differs -105 (-24.0 %) | not known | missing |
| same native OpenSTA on both layouts | cap nom_ff_n40C_5v50 | 20 | 29 | missing | differs -9 (-31.0 %) | not known | missing |
| same native OpenSTA on both layouts | skew nom_ff_n40C_5v50 | 0.03 | 0.04 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair nom_ff_n40C_5v50 | 1.01 | 1.02 | missing | close |  | missing |
| same native OpenSTA on both layouts | power nom_ff_n40C_5v50 | 0.062 | 0.0607 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws min_tt_025C_5v00 | 29.437 | 35.2252 | missing | differs -5.79 (-16.4 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws min_tt_025C_5v00 | 0.760062 | 0.761814 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns min_tt_025C_5v00 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew min_tt_025C_5v00 | 270 | 306 | missing | differs -36 (-11.8 %) | not known | missing |
| same native OpenSTA on both layouts | cap min_tt_025C_5v00 | 17 | 23 | missing | differs -6 (-26.1 %) | not known | missing |
| same native OpenSTA on both layouts | skew min_tt_025C_5v00 | 0.04 | 0.05 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair min_tt_025C_5v00 | 1.48 | 1.49 | missing | close |  | missing |
| same native OpenSTA on both layouts | power min_tt_025C_5v00 | 0.0474 | 0.0466 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws min_ss_125C_4v50 | 21.0119 | 25.6785 | missing | differs -4.67 (-18.2 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws min_ss_125C_4v50 | 1.50491 | 1.50797 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns min_ss_125C_4v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew min_ss_125C_4v50 | 244 | 312 | missing | differs -68 (-21.8 %) | not known | missing |
| same native OpenSTA on both layouts | cap min_ss_125C_4v50 | 17 | 22 | missing | differs -5 (-22.7 %) | not known | missing |
| same native OpenSTA on both layouts | skew min_ss_125C_4v50 | 0.07 | 0.09 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair min_ss_125C_4v50 | 2.6 | 2.63 | missing | close |  | missing |
| same native OpenSTA on both layouts | power min_ss_125C_4v50 | 0.0377 | 0.0371 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws min_ff_n40C_5v50 | 33.2449 | 36.8905 | missing | differs -3.65 (-9.9 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws min_ff_n40C_5v50 | 0.429841 | 0.431258 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns min_ff_n40C_5v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew min_ff_n40C_5v50 | 271 | 274 | missing | differs -3 (-1.1 %) | not known | missing |
| same native OpenSTA on both layouts | cap min_ff_n40C_5v50 | 17 | 22 | missing | differs -5 (-22.7 %) | not known | missing |
| same native OpenSTA on both layouts | skew min_ff_n40C_5v50 | 0.03 | 0.03 | missing | identical |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair min_ff_n40C_5v50 | 0.98 | 0.98 | missing | identical |  | missing |
| same native OpenSTA on both layouts | power min_ff_n40C_5v50 | 0.06 | 0.0589 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws max_tt_025C_5v00 | 28.6184 | 34.909 | missing | differs -6.29 (-18.0 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws max_tt_025C_5v00 | 0.763304 | 0.765907 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns max_tt_025C_5v00 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew max_tt_025C_5v00 | 374 | 623 | missing | differs -249 (-40.0 %) | not known | missing |
| same native OpenSTA on both layouts | cap max_tt_025C_5v00 | 25 | 39 | missing | differs -14 (-35.9 %) | not known | missing |
| same native OpenSTA on both layouts | skew max_tt_025C_5v00 | 0.06 | 0.07 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair max_tt_025C_5v00 | 1.6 | 1.61 | missing | close |  | missing |
| same native OpenSTA on both layouts | power max_tt_025C_5v00 | 0.0507 | 0.0497 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws max_ss_125C_4v50 | 19.5963 | 22.8747 | missing | differs -3.28 (-14.3 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws max_ss_125C_4v50 | 1.51057 | 1.51513 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns max_ss_125C_4v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew max_ss_125C_4v50 | 406 | 629 | missing | differs -223 (-35.5 %) | not known | missing |
| same native OpenSTA on both layouts | cap max_ss_125C_4v50 | 23 | 45 | missing | differs -22 (-48.9 %) | not known | missing |
| same native OpenSTA on both layouts | skew max_ss_125C_4v50 | 0.1 | 0.12 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair max_ss_125C_4v50 | 2.8 | 2.82 | missing | close |  | missing |
| same native OpenSTA on both layouts | power max_ss_125C_4v50 | 0.0402 | 0.0395 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_ws max_ff_n40C_5v50 | 32.7094 | 36.6849 | missing | differs -3.98 (-10.8 %) | not known | missing |
| same native OpenSTA on both layouts | hold_ws max_ff_n40C_5v50 | 0.431951 | 0.434005 | missing | close |  | missing |
| same native OpenSTA on both layouts | setup_tns max_ff_n40C_5v50 | 0 | 0 | missing | identical |  | missing |
| same native OpenSTA on both layouts | slew max_ff_n40C_5v50 | 365 | 583 | missing | differs -218 (-37.4 %) | not known | missing |
| same native OpenSTA on both layouts | cap max_ff_n40C_5v50 | 25 | 38 | missing | differs -13 (-34.2 %) | not known | missing |
| same native OpenSTA on both layouts | skew max_ff_n40C_5v50 | 0.04 | 0.05 | missing | close |  | missing |
| same native OpenSTA on both layouts | latency_worst_skew_pair max_ff_n40C_5v50 | 1.06 | 1.06 | missing | identical |  | missing |
| same native OpenSTA on both layouts | power max_ff_n40C_5v50 | 0.0643 | 0.063 | missing | close |  | missing |
| IR drop | worst VDD V | 0.000646 | 0.000722844 | missing | differs -0.0000768 (-10.6 %) | not known | missing |
| IR drop | avg VDD V | 0.000179 | 0.000187 | missing | close |  | missing |
| IR drop | worst VSS V | 0.000437 | 0.000790127 | missing | differs -0.000353 (-44.7 %) | not known | missing |
| IR drop | avg VSS V | 0.000172 | 0.000182 | missing | close |  | missing |
| signoff | Magic DRC errors | 0 | 0 | missing | identical |  | missing |
| signoff | LVS match (1 = yes) | 1 | 1 | missing | identical |  | missing |
| GDS (Magic) | shapes on layer 0/0 | 20842 | 21012 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 112/1 | 20841 | 21011 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 204/0 | 20841 | 21011 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 21/0 | 20841 | 21011 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 22/0 | 41492 | 41520 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 30/0 | 55452 | 55403 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 31/0 | 23264 | 23434 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 32/0 | 20841 | 21011 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 33/0 | 239258 | 239692 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 34/0 | 138484 | 138907 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 35/0 | 36960 | 36920 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 36/0 | 31686 | 31428 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 36/10 | 187 | 182 | missing | differs +5 (2.7 %) | not known | missing |
| GDS (Magic) | shapes on layer 38/0 | 36577 | 36108 | missing | differs +469 (1.3 %) | not known | missing |
| GDS (Magic) | shapes on layer 40/0 | 7092 | 7481 | missing | differs -389 (-5.2 %) | not known | missing |
| GDS (Magic) | shapes on layer 41/0 | 1047 | 1217 | missing | differs -170 (-14.0 %) | not known | missing |
| GDS (Magic) | shapes on layer 42/0 | 17590 | 17571 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 42/10 | 222 | 227 | missing | differs -5 (-2.2 %) | not known | missing |
| GDS (Magic) | shapes on layer 46/0 | 2755 | 3006 | missing | differs -251 (-8.3 %) | not known | missing |
| GDS (Magic) | shapes on layer 46/10 | 8 | 8 | missing | identical |  | missing |
| GDS (Magic) | shapes on layer 55/0 | 20841 | 21011 | missing | close |  | missing |
| GDS (Magic) | shapes on layer 81/0 | 361 | 443 | missing | differs -82 (-18.5 %) | not known | missing |
| GDS (Magic) | shapes on layer 81/10 | 8 | 8 | missing | identical |  | missing |
| GDS (Magic) | placed cell references | 20841 | 21011 | missing | close |  | missing |

## Time and peak memory
| Side | Stage | Seconds | Peak memory MB | Result |
|---|---|---|---|---|
| browser | lint | 6 | 699 | passed |
| browser | synth | 114 | 864 | passed |
| browser | presta | 48 | 858 | warn |
| browser | place | 105 | 1538 | passed |
| browser | cts | 48 | 1384 | passed |
| browser | route | 2025 | 2175 | passed |
| browser | sta | 163 | 1222 | passed |
| browser | signoff | 154 | 1426 | passed |
| browser | sim | missing | missing | unavailable |
| browser | schematic | missing | missing | passed |
| browser | floorplan | missing | missing | passed |
| browser | files | missing | missing | passed |
| native A | 01-verilator-lint | 4 | 13 | done |
| native A | 02-checker-linttimingconstructs | 0 | missing | done |
| native A | 03-checker-linterrors | 0 | missing | done |
| native A | 04-checker-lintwarnings | 0 | missing | done |
| native A | 05-yosys-jsonheader | 3 | 61 | done |
| native A | 06-yosys-synthesis | 26 | 105 | done |
| native A | 07-checker-yosysunmappedcells | 0 | missing | done |
| native A | 08-checker-yosyssynthchecks | 0 | missing | done |
| native A | 09-checker-netlistassignstatements | 0 | missing | done |
| native A | 10-openroad-checksdcfiles | 0 | missing | done |
| native A | 11-openroad-checkmacroinstances | 0 | missing | done |
| native A | 12-openroad-staprepnr | 28 | missing | done |
| native A | 13-openroad-floorplan | 3 | 150 | done |
| native A | 14-openroad-dumprcvalues | 1 | 134 | done |
| native A | 15-odb-checkmacroantennaproperties | 0 | missing | done |
| native A | 16-odb-setpowerconnections | 2 | 153 | done |
| native A | 17-odb-manualmacroplacement | 0 | missing | done |
| native A | 18-openroad-cutrows | 2 | 139 | done |
| native A | 19-openroad-tapendcapinsertion | 3 | 142 | done |
| native A | 20-odb-addpdnobstructions | 0 | missing | done |
| native A | 21-openroad-generatepdn | 4 | 150 | done |
| native A | 22-odb-removepdnobstructions | 0 | missing | done |
| native A | 23-odb-addroutingobstructions | 0 | missing | done |
| native A | 24-openroad-globalplacementskipio | 7 | 171 | done |
| native A | 25-openroad-ioplacement | 3 | 143 | done |
| native A | 26-odb-customioplacement | 0 | missing | done |
| native A | 27-odb-applydeftemplate | 0 | missing | done |
| native A | 28-openroad-globalplacement | 8 | 260 | done |
| native A | 29-odb-writeverilogheader | 1 | 159 | done |
| native A | 30-checker-powergridviolations | 0 | missing | done |
| native A | 31-openroad-stamidpnr | 17 | 173 | done |
| native A | 32-openroad-repairdesignpostgpl | 54 | 539 | done |
| native A | 33-odb-manualglobalplacement | 0 | missing | done |
| native A | 34-openroad-detailedplacement | 5 | 157 | done |
| native A | 35-openroad-cts | 54 | 539 | done |
| native A | 36-openroad-stamidpnr-1 | 20 | 173 | done |
| native A | 37-openroad-resizertimingpostcts | 40 | 574 | done |
| native A | 38-openroad-stamidpnr-2 | 19 | 173 | done |
| native A | 39-openroad-globalrouting | 6 | 286 | done |
| native A | 40-openroad-checkantennas | 17 | 175 | done |
| native A | 41-odb-diodesonports | 0 | missing | done |
| native A | 42-openroad-repairantennas | 51 | missing | done |
| native A | 43-openroad-stamidpnr-3 | 18 | 263 | done |
| native A | 44-openroad-detailedrouting | missing | 729 | no state_out |
| native B | 01-openroad-checksdcfiles | 0 | missing | done |
| native B | 02-openroad-checkmacroinstances | 0 | missing | done |
| native B | 03-openroad-staprepnr | 24 | missing | done |
| native B | 04-openroad-floorplan | 3 | 152 | done |
| native B | 05-openroad-dumprcvalues | 1 | 133 | done |
| native B | 06-odb-checkmacroantennaproperties | 0 | missing | done |
| native B | 07-odb-setpowerconnections | 2 | 155 | done |
| native B | 08-odb-manualmacroplacement | 0 | missing | done |
| native B | 09-openroad-cutrows | 2 | 141 | done |
| native B | 10-openroad-tapendcapinsertion | 3 | 143 | done |
| native B | 11-odb-addpdnobstructions | 0 | missing | done |
| native B | 12-openroad-generatepdn | 4 | 150 | done |
| native B | 13-odb-removepdnobstructions | 0 | missing | done |
| native B | 14-odb-addroutingobstructions | 0 | missing | done |
| native B | 15-openroad-globalplacementskipio | 7 | 173 | done |
| native B | 16-openroad-ioplacement | 3 | 144 | done |
| native B | 17-odb-customioplacement | 0 | missing | done |
| native B | 18-odb-applydeftemplate | 0 | missing | done |
| native B | 19-openroad-globalplacement | 9 | 360 | done |
| native B | 20-odb-writeverilogheader | 1 | 159 | done |
| native B | 21-checker-powergridviolations | 0 | missing | done |
| native B | 22-openroad-stamidpnr | 14 | 258 | done |
| native B | 23-openroad-repairdesignpostgpl | 48 | 629 | done |
| native B | 24-odb-manualglobalplacement | 0 | missing | done |
| native B | 25-openroad-detailedplacement | 4 | 159 | done |
| native B | 26-openroad-cts | 41 | 625 | done |
| native B | 27-openroad-stamidpnr-1 | 15 | 258 | done |
| native B | 28-openroad-resizertimingpostcts | 26 | 667 | done |
| native B | 29-openroad-stamidpnr-2 | 15 | 258 | done |
| native B | 30-openroad-globalrouting | 5 | 297 | done |
| native B | 31-openroad-checkantennas | 18 | 180 | done |
| native B | 32-odb-diodesonports | 0 | missing | done |
| native B | 33-openroad-repairantennas | 55 | missing | done |
| native B | 34-openroad-stamidpnr-3 | 15 | 266 | done |
| native B | 35-openroad-detailedrouting | 218 | 773 | done |
| native B | 36-odb-removeroutingobstructions | 0 | missing | done |
| native B | 37-openroad-checkantennas-1 | 12 | 181 | done |
| native B | 38-checker-trdrc | 0 | missing | done |
| native B | 39-odb-reportdisconnectedpins | 5 | 173 | done |
| native B | 40-checker-disconnectedpins | 0 | missing | done |
| native B | 41-odb-reportwirelength | 2 | 169 | done |
| native B | 42-checker-wirelength | 0 | missing | done |
| native B | 43-openroad-fillinsertion | 6 | 181 | done |
| native B | 44-odb-cellfrequencytables | 6 | 114 | done |
| native B | 45-openroad-rcx | 14 | missing | done |
| native B | 46-openroad-stapostpnr | 96 | missing | done |
| native B | 47-openroad-irdropreport | 21 | 338 | done |
| native B | 48-magic-streamout | 19 | 141 | done |
| native B | 49-klayout-streamout | 2 | 117 | done |
| native B | 50-klayout-render | 1 | 119 | done |
| native B | 51-magic-writelef | 13 | 301 | done |
| native B | 52-odb-checkdesignantennaproperties | 2 | 183 | done |
| native B | 53-klayout-xor | 10 | 660 | done |
| native B | 54-checker-xor | 0 | missing | done |
| native B | 55-magic-drc | 70 | 320 | done |
| native B | 56-klayout-drc | 0 | missing | done |
| native B | 57-checker-magicdrc | 0 | missing | done |
| native B | 58-checker-klayoutdrc | 0 | missing | done |
| native B | 59-magic-spiceextraction | 33 | 303 | done |
| native B | 60-checker-illegaloverlap | 0 | missing | done |
| native B | 61-netgen-lvs | 4 | 407 | done |
| native B | 62-checker-lvs | 0 | missing | done |
| native B | 63-checker-setupviolations | 0 | missing | done |
| native B | 64-checker-holdviolations | 0 | missing | done |
| native B | 65-checker-maxslewviolations | 0 | missing | done |
| native B | 66-checker-maxcapviolations | 0 | missing | done |
| native B | 67-misc-reportmanufacturability | 0 | missing | done |
| script | preflight | 3 | missing | ok |
| script | browser | 2777 | missing | ok |
| script | convert | 0 | missing | ok |
| script | nativeA | 628 | missing | failed |
| script | nativeB | 864 | missing | ok |
| script | measure | 26 | missing | ok |
| script | judge | 156 | missing | ok |
| script | swap | 83 | missing | ok |

## Settings that differ (Studio's LibreLane recipe against LibreLane's resolved.json)
| Setting | Studio | Native |
|---|---|---|
| CLOCK_NET | clk | (unset) |
| DRT_THREADS | 1 | 4 |

## Versions and PDK files
- studio build: web 40646341ab724ebccf1b3f505b30ffc4d0834c70
- studio yosys: @yowasp/yosys 0.68.1207 (web/studio/engines/yosys.worker.js)
- studio engines: openroad-pnr 61932e8 6f3f28c 6f3f28c-mt 6f3f28c-viz; opensta defec0b-eh; magic bed8d4f; netgen 3cb047b; librelane-scripts 3.0.2
- laptop: 15.2 GB RAM, 16 threads
- native librelane: LibreLane v3.0.2
- native openroad: 26Q1-1024-gdcf36133a (corrected by hand: the script had asked the container's plain `openroad`, 26Q2-254-g61932e897, which LibreLane does not use)
- native yosys: Yosys 0.64 (git sha1 6d2c445ae, g++ 13.3.0-6ubuntu2~24.04.1 -fPIC -O3)
- native opensta: 3.1.0
- native magic: 8.3.636
- native netgen: Netgen 1.5.318 compiled on Thu Apr 16 09:02:45 PM CEST 2026; Warning: netgen command 'format' use fully-qualified name '::netgen::format'; Warning: netgen command 'global' use fully-qualified name '::
- native pdk: open_pdks 7b70722e33c03fcb5dabcf4d479fb0822d9251c9
- PDK tlef: vendor 1e15a88b384e015e, container 1e15a88b384e015e, same bytes
- PDK lef: vendor 47dadf84c21b20f5, container 47dadf84c21b20f5, same bytes
- PDK lib_tt: vendor 330aa9439255e387, container 330aa9439255e387, same bytes

## Not checked, and notes
- the RTL is the source itself, nothing was converted
- layout positions and PDN are compared at the three stage boundaries only (Studio keeps no DEF for the steps inside a stage)
- not done: antenna, DRC and LVS are not re-run on swapped inputs, so their cause shows as not known; GDS shapes are counted, not XORed; floorplan is seen in the placement DEF
- skew is source latency - target latency + CRPR of report_clock_skew, without the clock uncertainty; latency_worst_skew_pair is the longer path of that pair, not the design's longest clock path
- cross-judge check: on native B's own files it gives LibreLane's slacks in all 36 values
- 3 Studio settings have no key of that name in resolved.json and were not compared (settings-studio.json, settings-native.json)
- Studio's post-route SDC is the same text as inputs/signoff.sdc
- clock constraint on both sides is the SDC in inputs/ (uncertainty 0.1 ns), so LibreLane's 0.25 ns default in the setting list does not reach timing
