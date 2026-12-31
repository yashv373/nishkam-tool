# chain.py <name> '<json overrides>' : RepairDesignPostGPL -> DPL -> CTS -> ResizerTimingPostCTS with LibreLane's own step runner,
# from the reference run's post-GPL state, one change at a time; then judge.py on the result.
import json, sys, glob, subprocess, os
os.chdir("/foss/designs/nishkam_379/ibex")
name, over = sys.argv[1], json.loads(sys.argv[2])
one = lambda run, s: sorted(glob.glob(f"runs/{run}/*-openroad-{s}"))[0]
steps = [("ref", "repairdesignpostgpl"), ("ref", "detailedplacement"), ("ref3", "cts"), ("ref3", "resizertimingpostcts")]
state = one("ref", "repairdesignpostgpl") + "/state_in.json"
for run, s in steps:
    cfg = json.load(open(one(run, s) + "/config.json"))
    cfg.update({k: v for k, v in over.items() if k in cfg})
    out = f"var/{name}/{s}"; os.makedirs(out, exist_ok=True)
    json.dump(cfg, open(f"{out}.config.json", "w"))
    r = subprocess.run(["python3", "-m", "librelane.steps", "run", "-c", f"{out}.config.json", "-i", state, "-o", out, "--pdk-root", "/foss/pdks"], capture_output=True, text=True)
    if r.returncode: sys.exit(f"{s} failed\n" + r.stdout[-3000:] + r.stderr[-3000:])
    state = out + "/state_out.json"
    print("done", s, flush=True)
for s, sdc in (("repairdesignpostgpl", "ideal"), ("resizertimingpostcts", "prop")):
    odb = json.load(open(f"var/{name}/{s}/state_out.json"))["odb"]
    r = subprocess.run(["openroad", "-exit", "-no_splash", "judge.tcl"], env=dict(os.environ, STATE=odb, SDC=sdc), capture_output=True, text=True)
    open(f"var/{name}/judge_{s}.log", "w").write(r.stdout + r.stderr)
