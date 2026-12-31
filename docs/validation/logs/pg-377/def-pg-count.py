# python def-pg-count.py <cells.lef> <file.def>...  : per power pin, instances connected / instances whose cell has that pin
# (as ../gf180-374/def-pg-count.py, but the pin names are read from the LEF, so it works on any PDK)
import re,sys
lef=open(sys.argv[1]).read()
has={m[1]:{p for p,body in re.findall(r'^\s*PIN (\S+)(.*?)^\s*END \1\s*$',m[2],re.M|re.S) if re.search(r'USE (POWER|GROUND)',body)} for m in re.finditer(r'^MACRO (\S+)\n(.*?)^END \1$',lef,re.M|re.S)}
pins=sorted(set().union(*has.values()))
for f in sys.argv[2:]:
    t=open(f).read()
    comps=re.findall(r'^\s*- (\S+) (\S+)',t[t.index('\nCOMPONENTS '):t.index('\nEND COMPONENTS')],re.M)
    s=t[t.index('\nSPECIALNETS '):t.index('\nEND SPECIALNETS')]
    out=[f.split('/')[-2]+'/'+f.split('/')[-1],'instances',len(comps)]
    for pin in pins:
        have=set(re.findall(r'\( (\S+) %s \)'%re.escape(pin),s))
        need=[i for i,m in comps if pin in has[m]]
        out+=[pin,'%d/%d'%(sum(i in have or '*' in have for i in need),len(need))]
    print(*out)
