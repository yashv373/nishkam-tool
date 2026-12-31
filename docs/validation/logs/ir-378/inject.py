# python inject.py <a case dir>   (#378 proof): writes <dir>/dump.native.tcl (native per-instance power) or, once power.native.rpt exists,
# <dir>/inject.tcl = the browser's new.tcl with every instance brought to native openroad's power. set_pdnsim_inst_power ADDS to the
# power PDNSim already has from OpenSTA, so the value given is native minus browser (needs <dir>/power.wasm.rpt, from dumpw.tcl).
import sys, os
d = sys.argv[1]
if not os.path.exists(d + "/power.native.rpt"):
    t = open(d + "/new.native.tcl").read().replace('puts "@@REPORT"', 'report_power -instances [get_cells *] -digits 9 > power.native.rpt\nputs "@@REPORT"')
    open(d + "/dump.native.tcl", "w", newline="\n").write(t)
    w = open(d + "/new.tcl").read().replace('puts "@@REPORT"', 'report_power -instances [get_cells *] -digits 9 > /w/power.wasm.rpt\nputs "@@REPORT"')
    open(d + "/dumpw.tcl", "w", newline="\n").write(w)
else:
    def rd(f):
        return {r[4]: float(r[3]) for r in (l.split() for l in open(d + "/" + f)) if len(r) == 5 and r[3][0].isdigit()}
    nat, web = rd("power.native.rpt"), rd("power.wasm.rpt")
    assert nat.keys() == web.keys()
    inj = "".join(f"set_pdnsim_inst_power -inst {{{i}}} -power {p - web[i]:.9e}\n" for i, p in nat.items() if p != web[i])
    t = open(d + "/new.tcl").read().replace("set_pdnsim_net_voltage", inj + "set_pdnsim_net_voltage", 1)
    open(d + "/inject.tcl", "w", newline="\n").write(t)
    print(os.path.basename(d), inj.count("\n"), "instances")
