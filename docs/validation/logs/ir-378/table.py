# python table.py <dir>: supply net, worst / average IR drop, total power, PSM node count of every <case>/<variant>.<wasm|native>.log
import glob, os, re, sys
for f in sorted(glob.glob(sys.argv[1] + "/*/*.log")):
    s = open(f, encoding="utf-8", errors="replace").read()
    rows = []
    for b in s.split("########## IR report")[1:]:
        g = lambda k: (re.search(k + r"\s*:\s*([^\n]+)", b) or [0, "?"])[1].strip()
        rows.append(f"{g('Net')} worst {g('Worstcase IR drop')} avg {g('Average IR drop')} P {g('Total power')}")
    nodes = re.findall(r"(?i)^.*nodes.*?(\d+)\s*$", s, re.M)
    print(os.path.basename(os.path.dirname(f)), os.path.basename(f)[:-4], "|", " || ".join(rows), "| nodes", " ".join(nodes[:6]))
