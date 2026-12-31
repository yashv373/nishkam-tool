import re, glob, os
H = "C:/Users/me/eda/designs/nishkam_378"; T = "C:/Users/me/.claude/jobs/44da04d1/tmp/378"
def rows(f): return {a[4].replace("\\", ""): float(a[3]) for a in (l.split() for l in open(f)) if len(a) == 5 and a[3][0].isdigit()}
def ir(t): return re.findall(r"(?:Average|Worstcase) IR drop\s*:\s*(\S+)", t)   # worst/avg in report order, both nets
def rep(t):
    out = []
    for b in t.split("########## IR report")[1:]:
        g = lambda k: re.search(k + r"\s*:\s*([-\d.e+]+)", b).group(1)
        out += [g("Worstcase IR drop"), g("Average IR drop")]
    return out
def mv(v): return "%.3f / %.3f, %.3f / %.3f" % tuple(float(x) * 1e3 for x in v)
ok = True; power = []
for d in sorted(glob.glob(H + "/a/*")):
    k = os.path.basename(d); p, n = k.rsplit("_", 1); s = "b"
    if n.endswith("studio"): n, s = n[:-6], "bs"
    logs = sorted(glob.glob(f"{H}/{s}/{p}_{n}/ir_own/**/*", recursive=True))
    txt = next(open(f, errors="replace").read() for f in logs if os.path.isfile(f) and "########## IR report" in open(f, errors="replace").read())
    ll, st, nat = rep(txt), rep(open(f"{T}/w/{k}/route.log").read()), rep(open(d + "/native.log").read())
    a, b = rows(d + "/power.native.rpt"), rows(f"{T}/w/{k}/ir_cell_power.rpt")
    de = open(f"{T}/w/{k}/in.def").read(); comps = [x.replace("\\", "") for x in re.findall(r"^\s*-\s+(\S+)", de[de.index("\nCOMPONENTS "):de.index("END COMPONENTS")], re.M)]
    diff = [i for i in a if i in b and a[i] != b[i]]
    same = ll == st; ok &= same
    print(f"| {p} `{n}`{' (Studio recipe)' if s == 'bs' or n in ('shreg4','counter10') else ' (Classic recipe)'} | {mv(ll)} | {mv(st)} | {'match' if same else '**differs**'} |")
    power.append(f"{k}: DEF cells {len(comps)}, native rows {len(a)}, studio rows {len(b)}, missing {sum(c not in a for c in comps)}/{sum(c not in b for c in comps)}, not bit-equal {len(diff)}, max relative {max([abs(a[i]-b[i])/a[i] for i in diff if a[i]] or [0]):.1e}, native-script IR {'same' if nat == st else 'DIFFERS'}")
print("\n".join(power)); print("ALL MATCH" if ok else "MISMATCH")
