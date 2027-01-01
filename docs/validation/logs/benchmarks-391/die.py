# Die picture of a finished layout: gf180mcu GDS in, web/brand/die/<id>-die.webp (1200 px) and <id>-die-sm.webp (400 px) out.
# The scripts that drew the landing page's pictures (#392), joined into one file; the colouring is unchanged. Then run mktables.mjs.
# Colour = the kind of standard cell placed there; texture = layer masks from the GDS. A picture, not a measurement.
# Needs KLayout (desktop, 0.30) and Python with numpy and Pillow. Set KLAYOUT if klayout_app.exe is somewhere else. No Docker.
# Input is the GDS from the run's signoff step (a DEF alone is not enough: export GDS first). Run from the repo root, one at a time:
#   python docs/validation/logs/benchmarks-391/die.py <run>/browser/art/browser/signoff/piccolo64_cpu.gds piccolo64
#   python docs/validation/logs/benchmarks-391/die.py <run>/browser/art/browser/signoff/VexRiscv.gds vexriscv
#   python docs/validation/logs/benchmarks-391/die.py <run>/browser/art/browser/signoff/<top>.gds cva6-rv64i
#   the same for: subservient, aes, verigpu-core, picosoc (the id is the column id in mktables.mjs)
import os, sys

LAYERS = (21, 22, 30, 34, 36, 42, 46, 81, 1046, 1081)   # gf180mcu nwell, diffusion, poly, metal1..5; 10xx = wide (>1 um) metal4/5 only
S = 4800                                # mask render size; box-averaged to S/2 so thin wires give coverage, not mush

if "inp" in globals():                  # ---- running inside KLayout: klayout -b -r die.py -rd inp=.. -rd out=..
    import pya
    lv = pya.LayoutView()
    lv.load_layout(inp, 0)
    ly = lv.active_cellview().layout()
    top = max(ly.top_cells(), key=lambda c: c.dbbox().area())
    lv.active_cellview().cell = top
    lv.max_hier()
    for k, v in (("background-color", "#000000"), ("grid-visible", "false"), ("text-visible", "false")):
        lv.set_config(k, v)
    b = top.dbbox()
    side = max(b.width(), b.height())   # non-square dies are centred, never stretched
    c = b.center()
    box = pya.DBox(c.x - side / 2, c.y - side / 2, c.x + side / 2, c.y + side / 2)
    for n in (46, 81):                  # power straps: what survives a 0.5 um shrink-and-grow
        r = pya.Region(top.begin_shapes_rec(ly.layer(n, 0)))
        r.merge()
        half = int(round(0.5 / ly.dbu))
        top.shapes(ly.layer(1000 + n, 0)).insert(r.sized(-half).sized(half))
    for n in LAYERS:
        lv.clear_layers()
        p = pya.LayerPropertiesNode()
        p.source = "%d/0@1" % n
        p.fill_color = p.frame_color = 0xFFFFFF
        p.dither_pattern = 0
        p.width = 0
        lv.insert_layer(lv.end_layers(), p)
        lv.save_image_with_options("%s/%d.png" % (out, n), int(size), int(size), 1, 1, 1.0, box, True)
    x0, y0, pr = c.x - side / 2, c.y - side / 2, ly.layer(0, 0)
    with open(out + "/cells.csv", "w") as f:
        for i in top.each_inst():
            nm = i.cell.name
            if "__" not in nm: continue
            q = i.cell.dbbox_per_layer(pr) if hasattr(i.cell, "dbbox_per_layer") else i.cell.dbbox()
            q = q.transformed(i.dcplx_trans)
            f.write("%s,%.5f,%.5f,%.5f,%.5f\n" % (nm.split("__")[-1], (q.left - x0) / side, 1 - (q.top - y0) / side, (q.right - x0) / side, 1 - (q.bottom - y0) / side))
    sys.exit(0)

# ---- driver, then the painter (was paint.py)
import csv, ctypes, re, shutil, subprocess, tempfile, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS = None
KLAYOUT = os.environ.get("KLAYOUT") or shutil.which("klayout_app") or shutil.which("klayout") or os.path.expandvars("%APPDATA%/KLayout/klayout_app.exe")

def wait_for_memory(mb=3000):
    class M(ctypes.Structure):
        _fields_ = [("len", ctypes.c_ulong), ("load", ctypes.c_ulong)] + [(n, ctypes.c_ulonglong) for n in "tp ap tpf apf tv av ex".split()]
    while True:
        m = M(); m.len = ctypes.sizeof(M)
        ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
        busy = "klayout" in subprocess.run(["tasklist"], capture_output=True, text=True).stdout.lower()
        if m.ap / 2**20 > mb and not busy:
            return
        time.sleep(15)

gds, name = sys.argv[1], sys.argv[2]
work = os.path.join(tempfile.gettempdir(), "nishkam-die", name).replace("\\", "/")
web = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../../web/brand/die")
os.makedirs(work, exist_ok=True)
wait_for_memory()
subprocess.run([KLAYOUT, "-b", "-r", os.path.abspath(__file__), "-rd", "inp=" + os.path.abspath(gds), "-rd", "out=" + work, "-rd", "size=%d" % S], check=True)
N = 2400
KIND=[("reg",r"dff|lat|sdff"),("mux",r"mux"),("xor",r"xor|xnor|add"),("aoi",r"aoi|oai"),("nor",r"nor|^or"),("nand",r"nand|and"),("buf",r"buf|inv|dly"),("bare",r"fill|endcap|tie|antenna")]
COL=dict(reg=(226,98,74),mux=(222,166,70),xor=(190,82,158),aoi=(44,92,206),nor=(38,146,164),nand=(84,74,198),buf=(158,184,226),bare=(20,38,84))
M=lambda n: np.asarray(Image.open(f"{work}/{n}.png").convert("L").resize((N,N),Image.BOX),np.float32)/255
def box(a,r):
    for ax in (0,1):
        p=np.pad(a,[(r+1,r) if k==ax else (0,0) for k in range(3)],mode="edge").cumsum(ax,dtype=np.float64)
        a=((np.take(p,range(2*r+1,p.shape[ax]),ax)-np.take(p,range(0,p.shape[ax]-2*r-1),ax))/(2*r+1)).astype(np.float32)
    return a
def blur(a,r): a=np.atleast_3d(a); return np.concatenate([box(box(a[...,k:k+1],r),r) for k in range(a.shape[2])],2)
im={k:Image.new("L",(N,N)) for k,_ in KIND}; dr={k:ImageDraw.Draw(v) for k,v in im.items()}
for n,l,t,r,b in csv.reader(open(f"{work}/cells.csv")):
    k=next((k for k,p in KIND if re.search(p,n)),"nand"); x,y=float(l)*N,float(t)*N; dr[k].rectangle([x,y,max(x,float(r)*N-1),max(y,float(b)*N-1)],fill=255)   # a filler can be under a pixel wide on a large die
W=np.stack([np.asarray(im[k],np.float32)/255 for k,_ in KIND],2); C=np.array([COL[k] for k,_ in KIND],np.float32)/255
# which kind stands out in each neighbourhood, against its share of the whole die
den=blur(W,int(N*.013)); share=W.mean((0,1))+1e-4; e=(den/share)*np.sqrt(share)
e[...,7]*=np.where(den[...,7]>.62,1.,.12); e=e**4.5; e/=e.sum(2,keepdims=True)+1e-9
zone=e@C; cell=W@C
base=.66*zone+.34*cell
nw,df,po,m1,m2,m3,m4,m5,w4,w5=[M(n) for n in (21,22,30,34,36,42,46,81,1046,1081)]
on=W.sum(2).clip(0,1)[...,None]
img=np.array((.035,.045,.10),np.float32)*np.ones((N,N,3),np.float32); img=img*(1-on)+base*on*.80
tex=(.62+.38*nw+.25*df-.38*po)[...,None]; img*=tex                       # rows, diffusion and gates
def lay(img,m,c,a): m=(m*a)[...,None]; return img*(1-m)+np.array(c,np.float32)/255*m
img=lay(img,m1,(250,214,190),.20)
rt=blur((m2+m3)/2,int(N*.004))[...,0]; lo,hi=np.percentile(rt[on[...,0]>0],[8,96]); q=((rt-lo)/(hi-lo+1e-6)).clip(0,1)
glint=zone*.55+np.array((1,.86,.62),np.float32)*.45                         # wires catch the light in the colour under them
for m,a in ((m2,.50),(m3,.55)):
    k=(m*a*(.35+.65*q))[...,None]; img=img*(1-k)+glint*1.12*k
img=lay(img,m4,(255,226,150),.42); img=lay(img,m5,(255,240,205),.42)
img=lay(img,w4,(255,206,104),.88); img=lay(img,w5,(255,236,190),.92)
h=.3*m1+.45*m2+.55*m3+.7*m4+.9*m5+w4+1.1*w5; gy,gx=np.gradient(h); img*=(1+.55*(gx+gy)).clip(.55,1.6)[...,None]   # relief
img=img.clip(0,1.2); lum=img.mean(2,keepdims=True); img=lum+(img-lum)*1.12; img=(img*1.12).clip(0,1); img=img*img*(3-2*img)*.35+img*.65
big=Image.fromarray((img*255).astype(np.uint8))
for suf,px,lim in (("",1200,420000),("-sm",400,60000)):
    o=big.resize((px,px),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1,70 if px>400 else 60,0))
    for qv in range(92,30,-4):
        o.save(f"{web}/{name}-die{suf}.webp",quality=qv,method=4)
        if os.path.getsize(f"{web}/{name}-die{suf}.webp")<lim: break
for suf in ("", "-sm"): print(f"web/brand/die/{name}-die{suf}.webp", os.path.getsize(f"{web}/{name}-die{suf}.webp"), "bytes")
