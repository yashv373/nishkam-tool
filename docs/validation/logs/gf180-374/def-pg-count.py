# python def-pg-count.py <cells.lef> <file.def>...  : per power pin, instances connected / instances whose cell has that pin
import re,sys
lef=open(sys.argv[1]).read()
has={m[1]:set(re.findall(r'^\s*PIN (V\w+)',m[2],re.M)) for m in re.finditer(r'^MACRO (\S+)\n(.*?)^END \1$',lef,re.M|re.S)}
for f in sys.argv[2:]:
    t=open(f).read()
    comps=re.findall(r'^\s*- (\S+) (\S+)',t[t.index('\nCOMPONENTS '):t.index('\nEND COMPONENTS')],re.M)
    s=t[t.index('\nSPECIALNETS '):t.index('\nEND SPECIALNETS')]
    out=[f.split('/')[-2]+'/'+f.split('/')[-1],'instances',len(comps)]
    for pin in ('VDD','VSS','VNW','VPW'):
        have=set(re.findall(r'\( (\S+) %s \)'%pin,s))
        need=[i for i,m in comps if pin in has[m]]
        out+=[pin,'%d/%d'%(sum(i in have or '*' in have for i in need),len(need))]
    print(*out)
