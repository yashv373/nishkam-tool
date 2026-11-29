#!/usr/bin/env python3
"""Independent stuck-at fault simulator for a .bench (combinational, full-scan cut) and one or more Quaigh .tv pattern files.
Fault list (same for every .tv on the same .bench): stuck-at-0/1 on every net (inputs and gate outputs), plus on every gate input pin
whose net fans out to more than one pin (branch faults). Redundant faults are NOT removed, so coverage here is lower than Quaigh's own
figure when the netlist has redundant faults; what matters is that the fault list is identical for all .tv files.
Usage: faultsim.py design.bench a.tv [b.tv ...]  ->  one JSON line per .tv: detected / total on this list, and the detected-set hash.
"""
import hashlib, json, re, sys

def parse(path):
    ins, outs, gates = [], [], {}
    for line in open(path, encoding="utf8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"INPUT\((.+)\)$", line)
        if m: ins.append(m[1].strip()); continue
        m = re.match(r"OUTPUT\((.+)\)$", line)
        if m: outs.append(m[1].strip()); continue
        m = re.match(r"(\S+)\s*=\s*(\w+)\((.*)\)$", line)
        gates[m[1]] = (m[2].upper(), [a.strip() for a in m[3].split(",") if a.strip()])
    return ins, outs, gates

def order(ins, gates):
    seen, out = set(ins), []
    def visit(n):
        if n in seen: return
        seen.add(n)
        for a in gates[n][1]: visit(a)
        out.append(n)
    sys.setrecursionlimit(100000)
    for n in gates: visit(n)
    return out

def ev(op, a, mask):
    if op in ("AND", "NAND"):
        r = mask
        for x in a: r &= x
        return r if op == "AND" else ~r & mask
    if op in ("OR", "NOR"):
        r = 0
        for x in a: r |= x
        return r if op == "OR" else ~r & mask
    if op in ("XOR", "XNOR"):
        r = 0
        for x in a: r ^= x
        return r if op == "XOR" else ~r & mask
    if op == "NOT": return ~a[0] & mask
    if op in ("BUF", "DFF"): return a[0]
    if op == "VDD": return mask
    if op == "VSS": return 0
    raise SystemExit("unsupported gate " + op)

def sim(ins, outs, gates, topo, vec, mask, fault=None):
    v = dict(vec)
    def get(src, dst, k):   # value of pin k of gate dst reading net src, with a branch fault applied
        if fault and fault[0] == "pin" and fault[1] == dst and fault[2] == k: return mask if fault[3] else 0
        return v[src]
    for n in ins:
        if fault and fault[0] == "net" and fault[1] == n: v[n] = mask if fault[2] else 0
    for n in topo:
        op, a = gates[n]
        r = ev(op, [get(x, n, k) for k, x in enumerate(a)], mask)
        if fault and fault[0] == "net" and fault[1] == n: r = mask if fault[2] else 0
        v[n] = r
    return [v[o] for o in outs]

bench, tvs = sys.argv[1], sys.argv[2:]
ins, outs, gates = parse(bench)
topo = order(ins, gates)
fan = {}
for n, (_, a) in gates.items():
    for x in a: fan[x] = fan.get(x, 0) + 1
faults = [("net", n, s) for n in ins + topo for s in (0, 1)]
faults += [("pin", n, k, s) for n in topo for k, x in enumerate(gates[n][1]) if fan[x] > 1 for s in (0, 1)]
for tv in tvs:
    rows = [m[1] for m in re.finditer(r"^\d+:\s*([01]+)\s*$", open(tv, encoding="utf8").read(), re.M)]
    mask = (1 << len(rows)) - 1
    vec = {n: sum(int(r[i]) << p for p, r in enumerate(rows)) for i, n in enumerate(ins)}
    good = sim(ins, outs, gates, topo, vec, mask)
    det = [f for f in faults if sim(ins, outs, gates, topo, vec, mask, f) != good]
    h = hashlib.sha256(json.dumps(sorted(map(str, det))).encode()).hexdigest()[:12]
    print(json.dumps({"bench": bench.split("/")[-1], "tv": tv.split("/")[-1], "patterns": len(rows), "detected": len(det), "total": len(faults),
                      "coverage": round(100 * len(det) / len(faults), 2), "detectedSetHash": h}))
