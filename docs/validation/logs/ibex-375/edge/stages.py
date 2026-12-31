import re,sys
d=sys.argv[1]
st=[l for l in open(d+'/status.txt',encoding='utf-8',errors='replace') if ' stages ' in l]
mem=[]
for l in open(d+'/memory.txt'):
    m=re.match(r'\s*([\d.]+)s free=(\d+) ws=(\d+) private=(\d+)',l)
    if m: mem.append(tuple(map(float,m.groups())))
seen={};
for l in st:
    t=float(l.split('s ')[0]); 
    for part in l.split(' stages ')[1].strip().split(' | '):
        name,_,state=part.partition('=')
        name=re.sub(r'▶?(Pass|Fail)?▶?$','',name).replace('▶','')
        s=seen.setdefault(name,{})
        if state=='running': s.setdefault('a',t)
        elif 'a' in s: s.setdefault('b',t); s.setdefault('r',state)
end=float(next(l for l in open(d+'/status.txt',encoding='utf-8') if 'run ended' in l).split('s ')[0])
for n,s in seen.items():
    if 'a' not in s: continue
    b=s.get('b',end); w=[m for m in mem if s['a']<=m[0]<=b]
    print(f"{n}: {b-s['a']:.0f} s, {s.get('r','failed')}, peak private {max((m[3] for m in w),default=0):.0f} MB, min free {min((m[1] for m in w),default=0):.0f} MB")
