<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/wordmark-dark.svg">
    <img src="assets/wordmark-light.svg" alt="nishkam" width="320">
  </picture>
</p>

<p align="center"><b>Learn chip design by doing it. Free, in your browser, from RTL to layout.</b></p>

<p align="center">
  <a href="https://nishkam.world"><img alt="Live site: nishkam.world" src="https://img.shields.io/badge/live-nishkam.world-5269FF?style=flat-square"></a>
  <a href="LICENSE"><img alt="Licence: MIT for our code" src="https://img.shields.io/badge/licence-MIT%20(our%20code)-D9CAB3?style=flat-square"></a>
  <img alt="Runs in your browser, nothing to install" src="https://img.shields.io/badge/runs%20in-your%20browser-0A0A0A?style=flat-square">
  <img alt="18 open-source EDA tools built to WebAssembly" src="https://img.shields.io/badge/EDA%20tools-18%20in%20WebAssembly-1430FF?style=flat-square">
  <img alt="360 plus practice problems" src="https://img.shields.io/badge/practice%20problems-360%2B-5269FF?style=flat-square">
</p>

<p align="center">
  <a href="https://nishkam.world"><img src="assets/readme/studio-run-all.gif" alt="Nishkam Studio running a small processor from RTL to a routed layout, stage by stage" width="900"></a>
</p>

<p align="center"><sub>Studio running the built-in tiny8 example from RTL to a routed layout, with nothing installed. The run takes about two minutes.</sub></p>

<p align="center">
  <a href="https://nishkam.world"><img alt="Open nishkam.world" src="https://img.shields.io/badge/Try%20it%20now%20%E2%86%92%20nishkam.world-5269FF?style=for-the-badge"></a>
</p>

## What Nishkam is

Nishkam is a free place to practise digital IC design. You solve problems, run real open-source chip tools, and watch a design go from RTL to a layout. Everything runs in your browser as WebAssembly. There is nothing to install and no account is needed to try it.

This repository holds the browser builds of those tools, with our patches, build notes and the tests that compare them with the native builds. The site itself is at [nishkam.world](https://nishkam.world).

<p align="center">
  <a href="https://nishkam.world"><img src="assets/readme/landing.png" alt="The Nishkam landing page: Learn chip design by doing it" width="900"></a>
</p>

It has four parts:

| Part | What you do there |
|---|---|
| **Practice** | Solve graded problems. RTL answers are checked by a solver that shows the failing cycle. Other problems take numbers, waveforms or K-maps. |
| **Maps** | See the problems as a metro-style map and pick your next stop. |
| **Studio** | Edit, simulate, synthesise, place, route and check a design in a browser IDE. |
| **Lab** | Draw transistor circuits and simulate them with ngspice. |

## Practice

Practice has no testbench to write. You write the design and press Submit. For RTL problems the grader builds a miter of your design against a reference and asks Yosys to prove them equal for every input sequence. If the proof cannot finish, it runs a bounded search and says so: a pass then only covers the first 40 cycles after reset.

<table>
  <tr>
    <td width="50%"><img src="assets/readme/practice-rtl.png" alt="A bus problem, the handshake counter, open in Practice with the spec on the left and the editor on the right"><br><sub><b>An RTL problem.</b> Spec on the left, editor on the right, a hint ladder under the spec.</sub></td>
    <td width="50%"><img src="assets/readme/practice-counterexample.png" alt="A failing check that shows the cycle where the output differs, with a table of signal values by cycle"><br><sub><b>A failing check.</b> You get the first cycle where your design differs, and a table of the signals.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/readme/practice-correct.png" alt="A passing check with the message Correct, matches the reference for every input (proven)"><br><sub><b>"Correct" only when proven.</b> The page tells you how far the check went.</sub></td>
    <td width="50%"><img src="assets/readme/practice-waveform.png" alt="A waveform problem: click the cycle where the counter first disagrees with the spec"><br><sub><b>Read a waveform.</b> Find the cycle where the design first goes wrong.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="assets/readme/practice-fix.gif" alt="Recorded session: submit a wrong design, see the failing cycle, fix the code, and get Correct" width="900">
</p>
<p align="center"><sub>Submit a wrong answer, see the failing cycle, fix it, and get "Correct".</sub></p>

### Tracks

| Track | What is in it |
|---|---|
| RTL Design | Counters, state machines, arbiters, adders, FIFOs, bus blocks |
| Design Verification | Waveform debugging, timing repair, clock-domain crossing (early) |
| Timing Analysis | Setup and hold slack, skew, clock periods, constraints |
| Digital Fundamentals | Combinational logic, codes, arithmetic, flip-flops, counters, Verilog, state machines, memories, datapath and control, computer architecture |
| Physical Design | Placement, routing, clock tree and floorplan questions with a drawn figure |
| DFT | Scan and test problems (early) |
| Formal Verification | Properties and proofs |
| Accelerators | Small hardware blocks such as multiply-accumulate |
| Bus protocols | APB, AXI, AHB, I2C, SPI, UART (tagged inside the tracks above) |

<table>
  <tr>
    <td width="33%"><img src="assets/readme/practice-kmap.png" alt="A K-map problem: copy the truth table into the map and group the ones"><br><sub><b>K-maps.</b> Fill the map, group the ones, see the circuit.</sub></td>
    <td width="33%"><img src="assets/readme/practice-sta.png" alt="A timing problem with a drawn clock tree: type the setup slack and the hold slack"><br><sub><b>Timing.</b> Work out setup and hold slack from the drawn clock tree.</sub></td>
    <td width="33%"><img src="assets/readme/practice-pd-figure.png" alt="A physical design number problem with a figure of two clock sub-trees on one wire"><br><sub><b>Physical design.</b> Type numbers for the figure.</sub></td>
  </tr>
</table>

## Maps

The map lays the problems out as metro lines. Each stop is a problem, and the map shows where you are and what comes next. Pick a line (Digital Logic, RTL, STA, Physical Design), zoom, and drag.

<p align="center">
  <img src="assets/readme/maps-zoom.gif" alt="Zooming and dragging across the Nishkam map of problems" width="800">
</p>
<p align="center">
  <img src="assets/readme/maps.png" alt="The Maps page: the Digital Logic line with its first stops and the minimap" width="900">
</p>

## Studio

Studio is a browser IDE for the whole flow. Load an example or your own Verilog, press **Run All**, and each stage reports as it passes. It works on three PDKs: gf180mcuD, sky130A and ihp-sg13g2.

| Stage | What it does | Tool behind it |
|---|---|---|
| Lint | Checks the RTL | Yosys; Verilator (wasm) |
| Simulation | Runs your testbench and shows waveforms | Icarus Verilog; SystemVerilog/UVM with xezim (early); Python tests with cocotb (early); waveforms in Surfer |
| Synthesis | Maps RTL to gates | Yosys with a trimmed gf180 liberty file |
| Schematic | Draws the RTL and gate-level netlist | netlistsvg, elkjs |
| Timing and power | Setup and hold slack, power, one or all corners | OpenSTA |
| Floorplan, placement, routing | Place and route | OpenROAD (default); graywolf and qrouter (selectable) |
| Clock tree | Builds the clock tree | OpenROAD TritonCTS |
| GDS | Writes and views the layout | Magic; KLayout (kwasm) |
| DRC | Design rule check | Magic |
| Extraction | Parasitics from the layout | OpenRCX; Magic |
| LVS | Layout against schematic | Netgen |

<table>
  <tr>
    <td width="50%"><img src="assets/readme/studio-editor.png" alt="Studio with the tiny8 example open in the editor and the flow stage list on the left"><br><sub><b>Editor and stage list.</b> Every stage is on the left; the tiny8 example is loaded.</sub></td>
    <td width="50%"><img src="assets/readme/studio-running.png" alt="Studio mid-run: stages turn to passed one by one while the timing and power tab fills in"><br><sub><b>Run All.</b> Stages turn to "passed" as they finish, with the log below.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/readme/studio-schematic.png" alt="The schematic view of tiny8 with a colour key for flip-flops, logic gates and buffers"><br><sub><b>Schematic.</b> Readable RTL view or gate level, with the worst path on request.</sub></td>
    <td width="50%"><img src="assets/readme/studio-layout.png" alt="The layout view after place and route: standard cells, wires and pins, with layer toggles"><br><sub><b>Layout (DEF).</b> Placed and routed cells, with a step-through of the router.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/readme/studio-gds.png" alt="The GDS view of the finished layout with a layer list"><br><sub><b>GDS.</b> Every layer, with 2D and 3D views.</sub></td>
    <td width="50%"><img src="assets/readme/studio-timing-power.png" alt="The timing and power tab: clock speed, power and area, and setup and hold slack per stage"><br><sub><b>Timing, power and area.</b> From OpenSTA, per stage and corner.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="assets/readme/studio-sta-paths.png" alt="The post-route timing stage selected, with the timing table and the log"><br><sub><b>Post-route timing.</b> Slack, worst paths and the log.</sub></td>
    <td width="50%"><img src="assets/readme/studio-signoff.png" alt="The signoff stage passed, with the final reports"><br><sub><b>Signoff.</b> DRC, extraction and LVS in one stage.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="assets/readme/layout-zoom.gif" alt="Zooming and panning the routed layout in the Studio layout viewer" width="800">
</p>
<p align="center"><sub>Zoom and pan the routed layout.</sub></p>

<details>
<summary><b>More screenshots</b></summary>

<p align="center">
  <img src="assets/readme/studio-reports.png" alt="The Reports tab with the final run reports" width="800">
</p>
<p align="center">
  <img src="assets/readme/changelog.png" alt="The changelog page listing recent changes by date" width="800">
</p>

</details>

## Try it

<p align="center">
  <a href="https://nishkam.world"><img alt="Open nishkam.world" src="https://img.shields.io/badge/Open%20nishkam.world%20%E2%86%92-5269FF?style=for-the-badge&logoColor=white"></a>
</p>

It is free and runs in Chrome or Edge. The first Studio run downloads the tools (about 45 MB) and your browser keeps them after that. Safari and Firefox are not checked (see below).

## Tools

Every tool keeps its own licence. The `LICENSE` file in each folder is the one that counts. The full list is in [web/vendor/THIRD_PARTY.md](web/vendor/THIRD_PARTY.md).

| Tool | Upstream version | Licence | What we changed | Build notes |
|---|---|---|---|---|
| OpenROAD (place and route, clock tree) | `6f3f28c` (master, 2026-10-24); Studio's default | BSD-3-Clause; contains OpenSTA, so the binary is GPL-3.0 | `openroad-6f3f28c-wasm.patch` (build fixes, single thread), read-only live layout hooks | build files are in the [source release](https://github.com/yashv373/nishkam-tool/releases/tag/source-2026-10-20); not copied here yet |
| OpenROAD (clock tree only, TritonCTS) | `61932e8` (older build, kept here for reference) | BSD-3-Clause; contains OpenSTA, so the binary is GPL-3.0 | `openroad-wasm.patch`, `main_wasm.cc`, `grt_stub.cc`; single thread | [SOURCE.md](web/vendor/openroad-cts/61932e8/SOURCE.md) |
| OpenSTA (timing, power) | `defec0b` (3.1.0) | GPL-3.0 | none to the source; own entry point `main_wasm.cc` | [SOURCE.md](web/vendor/opensta/defec0b/SOURCE.md) |
| Netgen (LVS) | `3cb047b` (1.5.324) | GPL (the folder holds GPL version 1) | one fix, `netcmp-uaf.patch` (a read after free); own entry point | [SOURCE.md](web/vendor/netgen/3cb047b/SOURCE.md) |
| Magic (DRC, extraction, GDS) | `bed8d4f` | Berkeley notice in the folder's `LICENSE` | none to the source; two link flags | [SOURCE.md](web/vendor/magic/bed8d4f/SOURCE.md) |
| graywolf (placement) | `33fbcaa` | GPL-2.0-or-later with Yale conditions | `wasm.patch` | [SOURCE.md](web/vendor/graywolf/33fbcaa/SOURCE.md) |
| qrouter, vlog2Cel, addspacers | qrouter `c8f1111`, qflow `52ecda1` | GPL-2.0 | `c8f1111-drc` adds `drc-blocks.patch` (one change in qrouter `main.c`) | [SOURCE.md](web/vendor/qrouter/c8f1111-drc/SOURCE.md) |
| Icarus Verilog (simulation) | built by the VeriSim project, commit `a275a9a`; Icarus version not recorded | GPL-2.0 | none; used as copied | [SOURCE.md](web/vendor/icarus/SOURCE.md) |
| netlistsvg, elkjs (schematics) | VeriSim commit `a275a9a` | MIT; EPL-2.0 | none; used as copied | [SOURCE.md](web/vendor/netlistsvg/SOURCE.md) |
| gf180mcuD files (cells, tech files) | open_pdks `7b70722` | Apache-2.0 | trimmed copies | [SOURCE.md](web/vendor/gf180mcu/pd-7b70722/SOURCE.md) |

Yosys (`@yowasp/yosys` 0.68.1207) and Verilator (`verilator-wasm` 1.0.0) are not copied here. `npm install` fetches them.

### Not in this repository

The site also serves these. Here you find only the licence and `SOURCE.md` (kwasm, Surfer, Tiny Tapeout Explorer) or nothing (newer OpenROAD builds):

- kwasm 0.3.1 (KLayout, GPL-3.0), Surfer (EUPL-1.2), Tiny Tapeout Explorer `59a43fb` (Apache-2.0).
- The OpenROAD place-and-route builds at `6f3f28c`, which Studio uses by default, are not copied here yet. The release below holds `nishkam-openroad-6f3f28c-wasm-build.tar.gz`.
- Other tools Studio and Lab load (ngspice 46, SymbiYosys, Quaigh, OpenCDC, xezim, Verilator simulation) are listed in the validation report with what was compared.

## Source for the GPL, LGPL and EUPL tools

For each such binary we serve, the source we built from is in the GitHub release [source-2026-10-20](https://github.com/yashv373/nishkam-tool/releases/tag/source-2026-10-20). It holds:

- `nishkam-<tool>-wasm-build.tar.gz`: our patches, entry points, licences and build recipe.
- The unmodified upstream archives for the commits named above.
- `SHA256SUMS.txt`. Check a download with `sha256sum -c SHA256SUMS.txt`.

If a file is missing, open an issue and we will fix it. We hold no build recipe for Icarus, kwasm and Surfer, because we use other people's prebuilt files.

<details>
<summary><b>For developers: rebuild and test</b></summary>

### Run the tests

You need Node.js 20 or newer. No Docker is needed.

```
git clone https://github.com/yashv373/nishkam-tool
cd nishkam-tool
npm install
npm test
```

`npm test` runs these in order. You can run each alone.

| Command | What it checks | Time |
|---|---|---|
| `node web/studio/engines/selftest.node.mjs` | Yosys, Verilator, Icarus, netlistsvg, OpenSTA name mapping | ~1 min |
| `node web/studio/engines/lvs.selftest.mjs` | place, route, Magic extract, Netgen LVS on an 8-flop shift register; a broken layout must be caught | ~1 min |
| `node web/studio/engines/cts.selftest.mjs` | clock tree on tiny8 | ~30 s |
| `node web/studio/engines/opensta.selftest.mjs` | slack and power on two small designs | ~15 s |
| `node web/studio/engines/pd.selftest.mjs 8` | 8 flops: place, clock tree, route, GDS, DRC, extract | ~1 min |
| `node web/studio/engines/pd.cases.selftest.mjs adder` | one more case (others: `twoclk`, `pins40`, `tiny8`, `mult8`) | ~1 min |
| `node docs/validation/ctsdiff.mjs` | browser clock tree against the native result | seconds |

The times were measured on one Windows 11 machine with Node 26. The comparisons against native tools (`docs/validation/*-compare.sh`) need the `hpretl/iic-osic-tools:chipathon26` Docker image and Git Bash.


### How to rebuild

All our builds use the Docker image `emscripten/emsdk:3.1.74`.

```
docker run --rm -it -v "$PWD/work:/work" emscripten/emsdk:3.1.74 bash
```

Inside it, clone the upstream commit from the table, apply the patch if there is one, and follow the folder's recipe:

| Tool | Recipe |
|---|---|
| graywolf | [`build.sh`](web/vendor/graywolf/33fbcaa/build.sh) after `patch -p1 < wasm.patch` |
| qrouter, vlog2Cel, addspacers | [`build.sh`](web/vendor/qrouter/c8f1111/build.sh); the DRC variant is [`c8f1111-drc`](web/vendor/qrouter/c8f1111-drc/build.sh) |
| Netgen | `git apply netcmp-uaf.patch`, build Tcl 8.6.14, then the flags in its SOURCE.md |
| Magic | `npm/build.sh --variant=notcl --release`, then relink as in its SOURCE.md |
| OpenSTA | cmake steps and link line in its SOURCE.md |
| OpenROAD clock tree | `git apply openroad-wasm.patch`, then its SOURCE.md |

We have not shown that a rebuild gives a byte-identical binary. The validation checks the files we ship.


</details>

## What is validated

The full report is [docs/validation/README.md](docs/validation/README.md). For each part it gives the test design, how our browser build and the native tool were each run, the numbers, and what was not checked. The native side is the `hpretl/iic-osic-tools:chipathon26` image (OpenROAD 26Q1-1024-gdcf36133a in LibreLane, OpenSTA 3.1.0, Netgen 1.5.318, Magic 8.3.636, Yosys 0.64, LibreLane 3.0.2). The runs were done on the author's machine. The logs are stored.

| Part | Compared with | Result | Report section |
|---|---|---|---|
| Clock tree, OpenROAD `61932e8` | native OpenROAD, same commit | tiny8: 553 of 553 cells identical | section 1 |
| Netgen LVS | native Netgen 1.5.318 | same verdict and counts on 3 designs | section 2 |
| Magic DRC, extraction, GDS | native Magic 8.3.636 | same DRC count and rules, same SPICE, GDS XOR area 0 | section 5 |
| OpenSTA timing and power | native `sta` 3.1.0 | full report text identical on 2 designs | section 4 |
| Multi-corner STA | native `sta` 3.1.0 | identical text on all 9 corners (tiny8) | section 15 |
| graywolf, qrouter | same sources built natively | placement files identical; routed wires differ in places | section 6 |
| qrouter DRC change | before and after, our own flow | fewer DRC tiles; not a native comparison; not DRC clean | section 3 |
| OpenROAD place and route | native OpenROAD, 1 thread | same netlist, both reach 0 violations; not bit-identical | section 8 |
| Verilator simulation | native Verilator 5.046 | VCD byte-identical on tiny8 | section 17 |
| ngspice 46 (analog) | native ngspice 46 | same printed numbers on 13 decks | sections 18, 18B |
| Gate-level simulation, early | native Icarus + PDK models | all signals identical on 3 designs | section 23 |
| Equivalence check, early | native Yosys 0.64, EQY | same verdicts on 4 cases | section 24 |
| Scan and ATPG, early | native Quaigh, Difetto | faults and coverage match on 6 designs | section 27 |
| sky130A and ihp-sg13g2 flows | native LibreLane 3.0.2, KLayout DRC | small designs only; read the sections | sections 28, 29 |

All section numbers are in [docs/validation/README.md](docs/validation/README.md).

### What is NOT validated

From the report's summary:

- Browsers other than Chrome (Studio) and Edge. Firefox and Safari are not checked.
- More than one clock, except STA and place and route in section 25. Clock tree, simulation and equivalence on multi-clock designs are not checked.
- Designs above about 1,600 nets for DRC, LVS and extraction.
- Extraction against a signoff extractor or silicon. OpenRCX was compared on tiny8 only.
- Digital ss/ff corners outside STA, and analog fs/sf corners.
- Congestion, antenna checks, and IR drop beyond tiny8.
- Python tests in Studio (section 22).
- Anything outside the listed small designs, the corners and the PDKs named. A match here does not show a match elsewhere.

The routing from the older graywolf and qrouter flow is not DRC clean. Read each section's limits before you rely on a number.

## Report a problem

Open an issue at <https://github.com/yashv373/nishkam-tool/issues>. Say which tool, which design, and what you expected.

The files in `docs/validation/` are copied here from the main Nishkam project. Do not edit them in this repository.

## Licences

The code we wrote in this repository is under the [MIT licence](LICENSE). Each tool under `web/vendor/` keeps its own licence (see the table and its folder). We changed the third-party tools only as the table says.

## Credits

This work stands on other people's: the Yosys authors and the [YoWASP](https://yowasp.org) project; the Verilator authors and the verilator-wasm port; Stephen Williams (Icarus Verilog) and the VeriSim port; Neil Turley (netlistsvg) and the KIELER group (elkjs); James Cherry and Parallax Software (OpenSTA); the OpenROAD project; Tim Edwards (Magic, Netgen, qrouter, qflow, graywolf) and the Yale TimberWolf authors; the Surfer team; the KLayout and kwasm authors; Alexander Mordvintsev (Tiny Tapeout Explorer); Google and GlobalFoundries (gf180mcu PDK); the open_pdks and IIC-OSIC-TOOLS maintainers; the LibreLane team; Emscripten.
