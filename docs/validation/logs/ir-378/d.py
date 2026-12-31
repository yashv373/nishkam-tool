# python d.py <file with PDNSim "IR report" blocks>...: worst / average drop (mV) of each net and total power
import re, sys
for f in sys.argv[1:]:
    r = []
    for b in open(f, encoding="utf-8", errors="replace").read().split("########## IR report")[1:]:
        g = lambda k: (re.search(k + r"\s*:\s*([^\n]+)", b) or [0, "?"])[1].strip()
        mv = lambda k: "%.3f" % (float(g(k).split()[0]) * 1e3)
        r.append(f"{g('Net')} {mv('Worstcase IR drop')} / {mv('Average IR drop')} (P {float(g('Total power').split()[0])*1e3:.3f} mW)")
    print(f, "|", " , ".join(r))
