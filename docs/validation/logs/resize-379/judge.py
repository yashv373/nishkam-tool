# judge.py <name> <state_out.json> : LibreLane's own STA (Mid-PnR) step once per PVT corner on one state, same SDC (signoff.sdc) and RC estimate for every variant.
import json, sys, glob, subprocess, os
os.chdir("/foss/designs/nishkam_379/ibex")
name, state = sys.argv[1], sys.argv[2]
base = json.load(open(sorted(glob.glob("runs/ref/*-openroad-stamidpnr-1"))[0] + "/config.json"))
res = {}
for c in ("nom_tt_025C_5v00", "nom_ss_125C_4v50", "nom_ff_n40C_5v50"):
    cfg = dict(base, PNR_CORNERS=[c], DEFAULT_CORNER=c, PNR_SDC_FILE="/foss/designs/nishkam_379/ibex/signoff.sdc")
    out = f"var/{name}/sta_{c}"; os.makedirs(out, exist_ok=True)
    json.dump(cfg, open(out + ".config.json", "w"))
    r = subprocess.run(["python3", "-m", "librelane.steps", "run", "-c", out + ".config.json", "-i", state, "-o", out, "--pdk-root", "/foss/pdks"], capture_output=True, text=True)
    if r.returncode: sys.exit("sta failed\n" + r.stdout[-3000:] + r.stderr[-3000:])
    m = json.load(open(out + "/state_out.json"))["metrics"]
    g = lambda k: m.get(f"{k}__corner:{c}")
    res[c[4:]] = dict(ws=g("timing__setup__ws"), tns=g("timing__setup__tns"), hold=g("timing__hold__ws"), slew=g("design__max_slew_violation__count"), cap=g("design__max_cap_violation__count"), inst=m.get("design__instance__count"), area=m.get("design__instance__area__stdcell"))
    print(name, c[4:], res[c[4:]], flush=True)
json.dump(res, open(f"var/{name}/judge.json", "w"))
