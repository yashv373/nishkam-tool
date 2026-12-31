import glob, os
H = "C:/Users/me/eda/designs/nishkam_378"; T = "C:/Users/me/.claude/jobs/44da04d1/tmp/378"
def rows(f): return {a[4].replace("\\", ""): float(a[3]) for a in (l.split() for l in open(f)) if len(a) == 5 and a[3][0].isdigit()}
for d in sorted(glob.glob(H + "/a/*")):
    k = os.path.basename(d); w = rows(f"{T}/w/{k}/ir_cell_power.rpt")
    out = [k, f"cells {len(w)}"]
    for n, label in (("A", "native openroad + browser SPEF (database)"), ("C", "native sta + browser SPEF (netlist)")):
        x = rows(f"{d}/power.{n}.rpt"); diff = [i for i in w if x.get(i) != w[i]]
        out.append(f"{label}: differ {len(diff)} max {max([abs(x[i]-w[i])/x[i] for i in diff if x.get(i)] or [0]):.1e}")
    print(" | ".join(out))
