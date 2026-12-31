# python3 run-librelane-ir.py <cases dir> <native runs root>   (inside the container; #378)
# For every <cases>/<pdk>_<design>/ with route.def (Studio's routed DEF) and constraints.sdc (Studio's exported SDC): run LibreLane 3.0.2's own
# OpenROAD.RCX and OpenROAD.IRDropReport steps (`librelane.steps run`, config.json of the same PDK's full run) on that DEF.
#   own  = PNR_SDC_FILE is the Studio SDC (what Studio's Export config writes);  base = LibreLane's default base.sdc (no SDC given)
import json, os, subprocess, sys, glob, shutil
cases, runs = sys.argv[1], sys.argv[2]
for case in sorted(glob.glob(cases + "/*/")):
    case = case.rstrip("/"); pdk, top = os.path.basename(case).rsplit("_", 1)
    run = f"{runs}/{pdk}/runs/run"
    step = lambda s: json.load(open(glob.glob(f"{run}/*-openroad-{s}/config.json")[0]))
    rcx, ir = step("rcx"), step("irdropreport")
    lefs = [ir["TECH_LEFS"]] if isinstance(ir.get("TECH_LEFS"), str) else []
    tlef = [v for k, v in ir["TECH_LEFS"].items()][0]; tlef = tlef[0] if isinstance(tlef, list) else tlef
    tcl = f"read_lef {tlef}\n" + "".join(f"read_lef {l}\n" for l in ir["CELL_LEFS"]) + f"read_def {case}/route.def\nwrite_db {case}/in.odb\n"
    open(case + "/mkodb.tcl", "w").write(tcl)
    subprocess.run(["openroad", "-no_splash", "-exit", case + "/mkodb.tcl"], check=True, capture_output=True)
    def go(name, cfg, state):
        out = f"{case}/{name}"; shutil.rmtree(out, ignore_errors=True)
        cfg = dict(cfg, DESIGN_NAME=top)
        json.dump(cfg, open(f"{case}/{name}.config.json", "w"), indent=1); json.dump(dict(state, metrics={}), open(f"{case}/{name}.state_in.json", "w"), indent=1)
        r = subprocess.run(["python3", "-m", "librelane.steps", "run", "-c", f"{case}/{name}.config.json", "-i", f"{case}/{name}.state_in.json", "-o", out], capture_output=True, text=True)
        if r.returncode: print(case, name, "FAILED", r.stdout[-2000:], r.stderr[-2000:]); return None
        return json.load(open(out + "/state_out.json"))
    s = go("rcx", rcx, {"odb": case + "/in.odb", "def": case + "/route.def"})
    if not s: continue
    for v, sdc in (("own", case + "/constraints.sdc"), ("base", None)):
        state = {"odb": case + "/in.odb", "spef": s["spef"]}
        if sdc: state["sdc"] = sdc
        d = open(case + "/route.def").read()   # Studio names the sg13g2 nets VDD / VSS; LibreLane's own flow calls them VPWR / VGND
        nets = {"VDD_NETS": ["VPWR" if " - VPWR " in d else "VDD"], "GND_NETS": ["VGND" if " - VGND " in d else "VSS"]}
        go("ir_" + v, dict(ir, PNR_SDC_FILE=sdc, **nets), state)
        print(os.path.basename(case), v, "done", flush=True)
