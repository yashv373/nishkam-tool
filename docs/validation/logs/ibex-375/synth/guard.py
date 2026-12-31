# python guard.py <log> <cmd...> : run cmd; every 5 s log free physical MB and the memory of the process tree; kill the tree under 1 GB free.
import subprocess, sys, time, ctypes, datetime
class MS(ctypes.Structure): _fields_=[("len",ctypes.c_ulong),("load",ctypes.c_ulong)]+[(n,ctypes.c_ulonglong) for n in ("total","avail","tpf","apf","tv","av","ev")]
def free():
    m=MS(); m.len=ctypes.sizeof(m); ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)); return m.avail>>20
def tree(root):
    out=subprocess.run(["powershell","-NoProfile","-c","Get-CimInstance Win32_Process | % { \"$($_.ProcessId) $($_.ParentProcessId) $($_.WorkingSetSize) $($_.PrivatePageCount)\" }"],capture_output=True,text=True).stdout
    rows={int(a):(int(b),int(c),int(d)) for a,b,c,d in (l.split() for l in out.splitlines() if len(l.split())==4)}
    ids={root}
    while True:
        new={p for p,(pp,_,_) in rows.items() if pp in ids and p not in ids}
        if not new: break
        ids|=new
    ws=[rows[i][1]>>20 for i in ids if i in rows]; pv=[rows[i][2]>>20 for i in ids if i in rows]
    return sum(ws),sum(pv),max(pv,default=0)
log=open(sys.argv[1],"w",buffering=1)
p=subprocess.Popen(sys.argv[2:]); peak=[0,0,0]; low=10**9; t0=time.time(); killed=False
while p.poll() is None:
    f=free(); w=tree(p.pid); low=min(low,f); peak=[max(a,b) for a,b in zip(peak,w)]
    log.write(f"{time.time()-t0:8.1f}s free={f} ws={w[0]} private={w[1]} biggest={w[2]}\n")
    if f<1024:
        log.write("KILL: free memory under 1024 MB\n"); subprocess.run(["taskkill","/T","/F","/PID",str(p.pid)],capture_output=True); killed=True; break
    time.sleep(5)
p.wait()
log.write(f"END rc={p.returncode} killed={killed} seconds={time.time()-t0:.0f} peak_ws={peak[0]}MB peak_private={peak[1]}MB peak_biggest_private={peak[2]}MB min_free={low}MB\n")
sys.exit(p.returncode)
