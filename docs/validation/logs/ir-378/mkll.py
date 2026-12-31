# shreg4 LibreLane run folders from the tiny8 configs of logs/ir-378
import json, re, os
wt = "C:/Users/me/Desktop/Keller/.claude/worktrees/ir-match"; H = "C:/Users/me/eda/designs/nishkam_378/ll"
t = open(wt + "/web/studio/engines/pdk-flow.selftest.mjs", encoding="utf-8").read()
v = re.search(r'shreg4: \["shreg4", `(.*?)`', t, re.S).group(1)
die = {"gf180mcuD": [90, 90], "sky130A": [60, 60], "ihp-sg13g2": [80, 80]}
for p, (w, h) in die.items():
    d = f"{H}/{p}"; os.makedirs(d, exist_ok=True)
    c = json.load(open(f"{wt}/docs/validation/logs/ir-378/native-tiny8/{p}/config.json"))
    c.update(DESIGN_NAME="shreg4", VERILOG_FILES=["dir::shreg4.v"], DIE_AREA=[0, 0, w, h])
    json.dump(c, open(d + "/config.json", "w"), indent=1); open(d + "/shreg4.v", "w", newline="\n").write(v)
    print(p, c["CLOCK_PERIOD"], c["DIE_AREA"])
