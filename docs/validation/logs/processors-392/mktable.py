# usage: python mktable.py <trimmed tt liberty> <dir with NAME.json from fmax.mjs> <out.json> <run dir>...
import json, re, sys, pathlib as P
lib, F, out, runs = sys.argv[1], P.Path(sys.argv[2]), sys.argv[3], sys.argv[4:]
nand2 = float(re.search(r'mcu7t5v0__nand2_1"?\)\s*\{\s*area\s*:\s*([\d.]+)', open(lib).read()).group(1))
ZK = "https://github.com/"
INFO = {  # dir name: (name, designer, sources, rtl source, rtl commit)
 "picorv32": ("PicoRV32", "Claire Xenia Wolf (YosysHQ)", [ZK+"YosysHQ/picorv32/blob/main/picorv32.v"], ZK+"YosysHQ/picorv32", "f99cd747dae83c29d1df6e6eb2c5019854f084f7"),
 "femtorv32-quark": ("FemtoRV32 Quark", "Bruno Levy (Inria) and Matthias Koch", [ZK+"BrunoLevy/learn-fpga/blob/f5ada24ae6cca67d99889daec2c4ee44a6e59417/FemtoRV/RTL/PROCESSOR/femtorv32_quark.v", ZK+"BrunoLevy"], ZK+"BrunoLevy/learn-fpga", "f5ada24ae6cca67d99889daec2c4ee44a6e59417"),
 "serv": ("SERV", "Olof Kindgren", [ZK+"olofk/serv/blob/f200eb2ed7b69ac1c6b8eddd47654522aeee5ce8/rtl/serv_top.v"], ZK+"olofk/serv", "f200eb2ed7b69ac1c6b8eddd47654522aeee5ce8"),
 "ibex": ("Ibex", "lowRISC; started as Zero-riscy (PULP), ETH Zurich and University of Bologna", [ZK+"lowRISC/ibex#readme", ZK+"lowRISC/ibex/blob/85b41d552f14f17c3ef7e45d49f92fa216289785/rtl/ibex_alu.sv"], ZK+"lowRISC/ibex", "85b41d552f14f17c3ef7e45d49f92fa216289785"),
 "tinyqv": ("TinyQV", "Michael Bell", [ZK+"MichaelBell/tinyQV/blob/9a83e584b6a95d38c75defa3bc2d3d280214e23a/LICENSE", ZK+"MichaelBell/tinyQV#readme"], ZK+"MichaelBell/tinyQV", "9a83e584b6a95d38c75defa3bc2d3d280214e23a"),
 "cv32e40p": ("CV32E40P", "ETH Zurich and University of Bologna (as RI5CY), now OpenHW Group", [ZK+"openhwgroup/cv32e40p#readme", ZK+"openhwgroup/cv32e40p/blob/master/rtl/cv32e40p_core.sv"], ZK+"openhwgroup/cv32e40p", "360d272898d81806be3377193870dbf83a3ea79f"),
}
PVT = {"ss": "ss_125C_4v50", "tt": "tt_025C_5v00", "ff": "ff_n40C_5v50"}
rows = []
for d in map(P.Path, runs):
    n = d.name; fj = F / f"{n}.json"
    if not fj.exists(): print("skip (no fmax json):", n); continue
    B = d / "browser"; A = B / "art/browser"
    c = json.loads(fj.read_text()); assert len(c) == 9, n
    rep = (B / "reports.txt").read_text(encoding="utf-8"); stat = (B / "art/stat.txt").read_text()
    o = json.loads((B / "opts.json").read_text()); state = json.loads((d / "state.json").read_text())
    after = lambda k: (m := re.search(rf"^{k}\n(.+)$", rep, re.M)) and m.group(1).strip()
    num = lambda s: None if s is None else int(s)
    ws = {}
    for k, v in c.items():
        rc, pvt = k.split("_", 1)
        sd = A / "sta" / ("post-route" if rc == "nom" and pvt == PVT["tt"] else f"post-route.{k}")
        t = (sd / "timing.rpt").read_text(); p = (sd / "power.rpt").read_text()
        ws[k] = (float(re.search(r"worst slack max (-?[\d.]+)", t)[1]), float(re.search(r"worst slack min (-?[\d.]+)", t)[1]))
        lp = float(re.search(r"^Total\s+\S+\s+\S+\s+\S+\s+(\S+)", p, re.M)[1])
        if abs(ws[k][0] - v["ws"]) > 6e-5 or abs(lp - v["powerW"]) > 1e-9: print("MISMATCH", n, k, ws[k][0], v["ws"], lp, v["powerW"])
    fm = lambda k: float(c[k]["regText"].split("fmax = ")[1])   # MHz as OpenSTA prints it
    slow = {p: max((f"{rc}_{v}" for rc in ("nom", "min", "max")), key=lambda k: c[k]["reg"]) for p, v in PVT.items()}
    worst = max(c, key=lambda k: c[k]["reg"]); pk = max(c, key=lambda k: c[k]["powerW"])
    mw = lambda k: round(c[k]["powerW"] * 1000, 2)
    vio = {"slew": 0, "capacitance": 0, "fanout": 0}   # most violating pins of any one corner
    for k in c:
        sd = A / "sta" / ("post-route" if k == "nom_" + PVT["tt"] else f"post-route.{k}"); sec = None; n_ = dict.fromkeys(vio, 0)
        for l in (sd / "check.rpt").read_text().splitlines():
            if m := re.match(r"max (slew|fanout|capacitance)\s*$", l): sec = m[1]
            elif "(VIOLATED)" in l: n_[sec] += 1
        vio = {x: max(vio[x], n_[x]) for x in vio}
    ssh, hh = min(ws, key=lambda k: ws[k][0]), min(ws, key=lambda k: ws[k][1])
    area = float(re.search(r"Chip area for module.*: ([\d.]+)", stat)[1])
    cells = int(re.search(r"^\s*(\d+)\s+\S+\s+cells$", stat, re.M)[1])
    flops = sum(int(x) for x in re.findall(r"^\s*(\d+)\s+\S+\s+gf180mcu\S+__s?dff\S+$", stat, re.M))
    name, des, src, rtl, rc_ = INFO[n]
    t = re.search(r"^Run (?:passed|finished)[^\n]*? in ([\d:]+)\.$", rep, re.M)
    rows.append(dict(name=name, id=n, runCommit=state["key"]["webSha"], rtlSource=rtl, rtlCommit=rc_, rtlSha256=state["key"]["rtlSha"],
        clockNs=o["clockPeriod"],
        fmaxMHz=dict(max=fm(worst), **{p: fm(k) for p, k in slow.items()}), fmaxCorners=dict(max=worst, **slow),
        periodMinNs=dict(max=c[worst]["reg"], **{p: c[k]["reg"] for p, k in slow.items()}),
        periodWithPortPathsNs=max(v["port"] for v in c.values()),
        powerMw=dict(max=mw(pk), **{p: mw(f"max_{v}") for p, v in PVT.items()}), powerCorners=dict(max=pk, **{p: f"max_{v}" for p, v in PVT.items()}),
        dieUm=[o["dieW"], o["dieH"]], dieMm2=o["dieW"] * o["dieH"] / 1e6,
        cellAreaUm2=area, cells=cells, flipFlops=flops, latches=sum(int(x) for x in re.findall(r"^\s*(\d+)\s+\S+\s+\S+__lat\S+$", stat, re.M)),
        nand2AreaUm2=nand2, gateEquivalents=round(area / nand2),
        studioRuntime=t and t[1], drcRouter=num(after("TritonRoute DRC violations")), drcMagic=num(after("DRC error tiles")), lvs=after("LVS"),
        setupSlackNs=ws[ssh][0], setupCorner=ssh, holdSlackNs=ws[hh][1], holdCorner=hh,
        met=ws[ssh][0] >= 0 and ws[hh][1] >= 0, maxSlewViolations=vio["slew"], maxCapViolations=vio["capacitance"], maxFanoutViolations=vio["fanout"], designer=des, designerSource=src[0], designerSources=src))
json.dump(rows, open(out, "w"), indent=1)
for r in rows: print(json.dumps({k: r[k] for k in ("name","fmaxMHz","fmaxCorners","powerMw","powerCorners","dieMm2","cellAreaUm2","cells","flipFlops","latches","gateEquivalents","studioRuntime","drcRouter","drcMagic","lvs","setupSlackNs","setupCorner","holdSlackNs","holdCorner","met","periodWithPortPathsNs")}))
