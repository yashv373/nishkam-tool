# python compare.py <dir with alone/ and file/ from run-real.sh> [ours.json] : one row per test, real cocotb (own simulation per test) against ours.
import json, pathlib, re, sys, xml.etree.ElementTree as ET
d = pathlib.Path(sys.argv[1]); ours = json.load(open(sys.argv[2] if len(sys.argv) > 2 else "ours.json"))

def read(x):
    out = {}
    for t in ET.parse(x).iter("testcase"):
        f = t.find("failure") if t.find("failure") is not None else t.find("error")
        st = "skip" if t.find("skipped") is not None else "fail" if f is not None else "pass"
        msg = "" if f is None else " ".join((f.get(k) or "") for k in ("error_type", "error_msg", "message")).strip()
        out[t.get("name")] = (st, float(t.get("sim_time_ns") or 0), msg)
    return out

alone, whole = {}, {}
for x in sorted((d / "alone").glob("*.xml")): alone.update({k: v for k, v in read(x).items() if k == x.stem})
for x in sorted((d / "file").glob("*.xml")): whole.update(read(x))
for k, o in ours.items():
    r = alone.get(k, ("MISSING", 0, ""))
    if o["status"] == "skip": r = whole.get(k, r)   # naming a skipped test to cocotb runs it, so its verdict comes from the whole-file run
    same = "same" if o["status"] == r[0] else "DIFFER"
    print(f"{k} | ours {o['status']} {o['time']:g} | real {r[0]} {r[1]:g} | {same} | time {'same' if o['time'] == r[1] else 'differs'}")
    if o["msg"] or r[2]: print(f"    ours: {o['msg'][:170]}\n    real: {' '.join(r[2].split())[:170]}")
    if k in whole and whole[k][:2] != r[:2]: print(f"    real, whole file in one simulation: {whole[k][0]} {whole[k][1]:g} {whole[k][2][:120]}")
