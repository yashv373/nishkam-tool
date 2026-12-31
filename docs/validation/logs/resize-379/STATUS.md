# #379 resizing: state (2026-12-24)

Branch `resizing`, worktree `.claude/worktrees/resizing`. Pushed to GitHub as a side branch; do not rewrite its history. Docker work under `/foss/designs/nishkam_379`.
Docker lock (inside the container, one shared path for every job): `mkdir /foss/designs/nishkam_docker.lock` (write 379 inside), remove after the job.

## Step 0 (OpenSTA commit stamp): DONE (ir + opensta selftests pass, nine Ibex reports byte-identical)
    cp docs/validation/logs/ibex-375/sta-eh-build.sh ~/eda/designs/nishkam_379/stabuild/
    MSYS_NO_PATHCONV=1 docker exec -d gf180 bash -c 'cd /foss/designs/nishkam_379/stabuild && setsid bash -c "echo \$\$ > job.pid; exec nice -n 19 taskset -c 0-3 bash sta-eh-build.sh" > build.log 2>&1'
    bash docs/validation/logs/resize-379/guard.sh /foss/designs/nishkam_379/stabuild/job.pid
Result: `stabuild/sta.{js,wasm}` -> `web/vendor/opensta/defec0b-eh/`; then ir and opensta selftests, the nine Ibex reports.

## Step 1 (native LibreLane reference): prepared, not started
Inputs here: config.json, studio.sdc (Studio's PnR SDC), signoff.sdc (+ propagated, uncertainty 0.1), native.sh; `ibex_small.v` in nishkam_379/ibex.
    MSYS_NO_PATHCONV=1 docker exec -d gf180 bash -c 'cd /foss/designs/nishkam_379/ibex && setsid bash native.sh > run.log 2>&1'
    bash docs/validation/logs/resize-379/guard.sh /foss/designs/nishkam_379/ibex/job.pid
Resume a stopped run: same command with `bash native.sh --from <StepId>` (run tag `ref`).

## STOPPED 2026-12-24 10:28 (computer shut down). Read this first
Step 1 is almost finished; nothing concluded yet about why Studio's timing differs.
- Native Ibex runs (container path): `/foss/designs/nishkam_379/ibex/runs/`. `ref3` (from CTS) went through routing, fill and OpenRCX; it was stopped in its last step, `21-openroad-stapostpnr`. `ref` has the steps from synthesis on.
- Next: remove only `ref3/21-openroad-stapostpnr`, then in `/foss/designs/nishkam_379/ibex`: `TAG=ref3 bash native.sh --from OpenROAD.STAPostPNR` (see native.sh for the detached form). Check first that `ref3/10-openroad-detailedrouting` ended cleanly.
- Then read the per-corner WNS, slew/cap counts and repair logs of every step (mid-PnR timing: steps 02, 04, 09), do step 2 (one change at a time) and report before building anything (step 3).
- This is a side branch: not on main, not live. The OpenSTA rebuild on it still needs the full test suite before it goes to main.

## 2026-12-27 resumed: queue running
Host queue (detached): `nohup bash docs/validation/logs/resize-379/queue.sh > <H>/q/nohup.log 2>&1 &`, `<H>` = <home>/eda/designs/nishkam_379.
It takes the shared lock per job, lock released between jobs. Progress in `<H>/q/queue.log`, exit code in `<H>/q/done`; finished jobs leave `<H>/q/<name>.ok` and are skipped on a re-run.
Jobs: (ref3 post-route STA) studioP (Studio netlist through Studio place+CTS in Node, logs kept), states (judge.tcl on Studio and native states + Studio's commands on the native database), swapB + swapBj (native netlist through Studio), swapA (Studio netlist through native), variants (one change at a time, `var/<name>/judge_*.log`).
Facts so far: native repair_design, CTS and repair_timing load all nine corners (their logs); native mid-PnR STA measures nom_tt only, so ss numbers in those state_out.json are stale pre-PnR values. The ss numbers in `var/ref2_*/judge.json` are real (one STA step per corner).

## 2026-12-28 review fixes (light work only, nothing run in OpenROAD yet)

**Next: `queue3.sh` (this folder) when the heavy slot is free.** It replaces tests.sh / tests2.sh. Markers in `<H>/t3/`.

Sources for what changed:
- Corner order: native step logs. gf180mcuD `nishkam_379/ibex/runs/ref/{32,35,37}-*.log` (and every other gf180 run on this PC), sky130A and ihp-sg13g2 `nishkam_378/ll/<pdk>/runs/run/{32,35,37}-*.log` (one native run each).
- sky130A: `nishkam_378/ll/sky130A/runs/run/resolved.json`: `"CTS_MAX_CAP": null` (line 390), `"SIGNAL_WIRE_RC_LAYERS": null`, `"CLOCK_WIRE_RC_LAYERS": null` (lines 244-245).
- Wire RC by corner: `resolved.json` `LAYERS_RC` / `VIAS_R` null (gf180 lines 227-228, sky130 242-243), ihp `{"*": ...}` (244, 268). With no custom RC, `common/set_rc.tcl` calls `set_wire_rc` without `-corner`.
- Post-global-route repair is off by default. LibreLane 3.0.2 `flows/classic.py:138-143` `"RUN_POST_GRT_DESIGN_REPAIR", bool, ... default=False`; `:158-163` `"RUN_POST_GRT_RESIZER_TIMING", bool, ... default=False`. The native runs' `resolved.json` say false for both and their step lists have no such step. (The review that said otherwise is wrong.)
- `DEDUPLICATE_CORNERS`: `steps/openroad.py:289-293` (`default=False`), grouping by libs + LAYERS_RC + VIAS_R `:362-377`, kept names `:410-419`. Line 417-419 sorts the kept names against the first names of the full list, so LibreLane's own order with it on is not "first occurrence". Ours keeps the native load order.
- Corners per step: `steps/openroad.py:2393` (`RSZ_CORNERS or STA_CORNERS`), `:2548` (CTS). No clock: CTS returns the state unaltered (`CTS.run`); native `nishkam_374/parity_adder2ref` (no clock) has no CTS log and did run step 37, where it inserted nothing.
- 
Properties that reach the repair SDC (`pnrSdc`) or the repair steps, and the stages each is shown on. "stale" = a change marks every finished stage stale (the `st` list only decides where the field is shown).

| Property | Stages | Stale |
|---|---|---|
| top | lint, sim, verify, synth, schematic, presta, floorplan, place, cts, route, sta, signoff | yes (added) |
| clockPort | synth, presta, floorplan, place, cts, sta | yes (added) |
| clockPeriod | synth, presta, floorplan, place (added), cts, sta | yes |
| extraClocks, asyncClocks | synth, presta, floorplan, place, cts, sta | yes (the list editor) |
| uncertainty | presta, place, cts (added), sta | yes (added) |
| inDelay, outDelay, loadPf | presta, place, cts (added), sta, signoff | yes (added) |
| repair | place, cts | yes |
| recipe, pdTool | place, cts, route | yes (added) |
| dieW, dieH, density | floorplan, place (placement only) | yes |
| cores | place, cts, route (same result, memory only) | no |
| multiCorner | presta, route, sta (not an input of repair) | yes |
| extractor | route, sta, signoff (not an input of repair) | no |
| pdk | not in this list: the PDK switch resets the run | - |
| pinBuffer | no control in Studio | - |

In the LibreLane recipe, Clock Tree reads the SDC Placement saved (`ll.sdc`): after a constraint change it is current only once Placement has run again (it is marked stale).

Python sources were fetched from github.com/librelane/librelane tag 3.0.2 (not the container).

Open until queue3 has run: nine against distinct corners (byte identity, speed), times against twice LibreLane's, adder2 (no clock), LibreLane recipe on counter10, the gf180 `pinBuffer` ban off against on (`pin_*` jobs; it is now off by default), repair.selftest, Practice DEF against main (the Tcl text is already identical: `practice-tcl.mjs`), live snapshots (order checked with stub commands in Python's Tcl; the Edge check is not done), sky130A / ihp-sg13g2 native LibreLane runs (the earlier ones failed: the container's `STD_CELL_LIBRARY` leaked into the PDK path; queue3 sets it per PDK, untried).
Not explained: where the 71 s of repair goes on the small designs (queue3 gives per-step times).

## Findings so far (2026-12-27, setup worst slack in ns, clock 50 ns)
Judge = judge.tcl (tt/ss/ff, LEF-average wire RC, Studio's SDC + 0.1 uncertainty), estimated parasitics, unless it says extracted.

| State | tt | ss | ff | slew viol. tt/ss | cap tt/ss |
|---|---|---|---|---|---|
| Native, after global placement (no repair) | -12.6 | -67.4 | +11.6 | 10311/9316 | 262/272 |
| Native, after repair_design (LibreLane) | +10.7 | -2.3 | +12.4 | 0/15 | 0/0 |
| Native, after CTS + repair_timing | +13.0 | +0.3 | +13.8 | 0/15 | 0/0 |
| Studio's repair commands on the native placement | +9.4 | -6.2 | +11.6 | 0/18 | 0/0 |
| Native netlist through Studio place | +11.5 | -15.9 | +12.8 | 0/18 | 2/2 |
| Native netlist through Studio CTS | +13.9 | -16.0 | +14.3 | 0/0 | 0/2 |
| Studio netlist through Studio place | +8.8 | -26.0 | +12.7 | 0/24 | 0/2 |
| Studio netlist through Studio CTS | +8.2 | -24.4 | +14.2 | 0/24 | 0/1 |
| Native, routed and extracted (nom) | +6.5 | -23.8 | +12.8 | 1622/1811 | 193/219 |
| Studio, routed and extracted (nom) | -6.5 | -54.1 | +11.9 to +12.2 | 5238/5207 | 217/240 |

- Native final, nine corners: tt +3.8/+6.5/+8.7 (max/nom/min), ss -29.5/-23.8/-19.3, ff +12.6/+12.8/+12.9; max slew 1,033 to 2,364 pins. **Native also misses 50 ns at ss.**
- Same SDC (signoff.sdc = Studio's + propagated + 0.1 ns uncertainty; 0.05 pF load) and same slew limit (4.0 ns, liberty), counted the same way.
- Studio's repair_timing printing -1.10 and the judge's +8.2 are the same layout: Studio's estimate there uses the PDK set_rc values (signal on Metal2), the judge the LEF average. So the "14 ns lost in the same corner" compared two different estimates.
- Swap done (q/done2 = 0): Studio netlist through native physical steps ends at ss -0.07 after post-CTS repair (tt +12.9), native netlist +0.29 (tt +13.0). **Synthesis is not a cause** once LibreLane's physical steps run; the gap is physical, about 24.3 of 24.7 ns at post-CTS ss (estimate).
- Physical part: repair commands / one corner 3.8 ns (-2.3 to -6.2); Studio's global and pin placement with its OpenROAD build 9.7 ns (-6.2 to -15.9, part b, open); CTS-stage repair gains native 2.6 ns, Studio 0.
- One change at a time on native placement (ss after repair_design / after post-CTS repair, slew violations): LibreLane -2.33/+0.29 (15, reproduces native); typical corner only -0.85/-5.03 (0); no margins -5.26/+0.08 (66, cap 2); wire RC with Metal1 -2.48/+0.31 (0); no tie fanout -2.33/+0.29; all four -6.12/-9.97 (28); all but corners -5.30/+0.93 (52).
- So the corners matter in the repair after the clock tree (5.3 ns alone, 10.9 ns at Studio's other settings), not in repair_design itself; margins mostly buy slew/cap count.
- Estimate to extracted at ss: native +0.3 to -23.8, Studio -24.4 to -54.1. The LEF-average estimate is very optimistic here, natively too. Unproven: why Studio got 3x the extracted slew violations.
- Native differs from stock LibreLane: ERROR_ON_LINTER_ERRORS false, SYNTH_LATCH_MAP, CTS_ROOT_BUFFER clkbuf_8 (clkbuf_16: DRT-1231), CTS_APPLY_NDR none (DRT-0073), Studio's SDC instead of base.sdc, fixed 1000x1000 um die.

## Step 3 (2026-12-27): a) and c) built, being measured; b) open
- c) LibreLane recipe: nine corners in repair_design, CTS, repair_timing only (as LibreLane); "Timing repair" off skips the rsz steps. a) Studio recipe: "Timing repair" runs LibreLane's repair_design, cts.tcl, rsz_timing_postcts.tcl.
- Queue (detached, shared lock): `<H>/tests.sh` then `<H>/tests2.sh` (copies here), logs and markers in `<H>/t/`, `done` then `done2`. Re-run either script to resume: finished jobs are skipped.
- Then: validation section 37, changelog line, adversary review, Ibex Edge run.

## Now (13:19): measurement queue running
`<H>/tests.sh` (copy here) on the frozen tree `<H>/after` (HEAD with #380 merged) against `<H>/before` (main 3964268). Progress `<H>/t/queue.log`, one log per job in `<H>/t/`, `<H>/t/done` = worst exit code. Re-run the script to resume (finished jobs are skipped). repair.selftest passed.
Next when done: table (time, peak memory, slack, slew/cap, DRC, LVS, LEC) from `t/{after,before}_*.log`; step match from `t/replay{L,N}_*.log`; diff `<H>/llc/*/runs/ref` commands, corner order and RC against `dump/*/`; fill validation section 37, correct section 35, ROADMAP; final selftests (ir, opensta, pnr, fast set), Edge Run All on counter per PDK; Ibex Edge run.
Adversary (gemini): fixed stripPhys import, report slicing, clock port in CTS/place calls, tip text, fallback log. Not changed: LibreLane recipe runs repair_design with all corners even with the switch off (LibreLane does); 1 core chosen = one-thread build (user's choice).
