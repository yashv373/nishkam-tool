# The number Studio showed in Edge against LibreLane's IRDropReport on the DEF and SDC that same run used
import re, glob, os, json
T = "C:/Users/me/.claude/jobs/44da04d1/tmp/378/edge"; H = "C:/Users/me/eda/designs/nishkam_378/e"
for log, k, label in (("gf180mcuD", "gf180mcuD_counter", "gf180mcuD counter"), ("sky130A", "sky130A_counter", "sky130A counter"), ("ihp-sg13g2", "ihp-sg13g2_counter", "ihp-sg13g2 counter"), ("tiny8", "gf180mcuD_tiny8", "gf180mcuD squeeze-tiny8, 150 um")):
    txt = next(t for f in glob.glob(f"{H}/{k}/ir_own/**/*", recursive=True) if os.path.isfile(f) for t in [open(f, errors="replace").read()] if "########## IR report" in t)
    ll = [float(re.search(n + r"\s*:\s*([-\d.e+]+)", b).group(1)) for b in txt.split("########## IR report")[1:] for n in ("Worstcase IR drop", "Average IR drop")]
    f = f"{T}/{log}.log"
    if not os.path.exists(f): print(label, "| no saved page log", "| LibreLane", ll); continue
    ir = json.loads(re.search(r"^IR (\{.*\})$", open(f, encoding="utf-8").read(), re.M).group(1))
    st = [v[n] for v in ir.values() for n in ("worstV", "avgV")]
    fm = lambda v: "%.3f / %.3f, %.3f / %.3f" % tuple(x * 1e3 for x in v)
    print(f"| {label} | {fm(ll)} | {fm(st)} | {'match' if all(abs(a-b) < 1e-12 for a, b in zip(ll, st)) else '**differs**'} |   LibreLane raw {ll} Studio {st}")
