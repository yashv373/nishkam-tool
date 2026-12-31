# python irb.py <cases dir>: supply net, worst / average IR drop, total power from each <case>/ir_*/irdrop.rpt (LibreLane's own step)
import glob, re, sys
for f in sorted(glob.glob(sys.argv[1] + "/*/ir_*/irdrop.rpt")):
    p, r = f.replace("\\", "/").split("/"), []
    for b in open(f, encoding="utf-8").read().split("########## IR report")[1:]:
        g = lambda k: (re.search(k + r"\s*:\s*([^\n]+)", b) or [0, "?"])[1].strip()
        r.append(f"{g('Net')} worst {g('Worstcase IR drop')} avg {g('Average IR drop')} P {g('Total power')}")
    print(p[-3], p[-2], "|", " || ".join(r))
