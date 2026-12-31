import json,sys,glob,collections
p=json.load(open(glob.glob(sys.argv[1]+'/*.cpuprofile')[0]))
self_=collections.Counter(); ids={n['id']:n for n in p['nodes']}
for s,d in zip(p['samples'],p['timeDeltas']): self_[s]+=d
tot=sum(self_.values()); by=collections.Counter(); fn=collections.Counter()
for i,t in self_.items():
    c=ids[i]['callFrame']; u=c['url']
    k='wasm' if u.startswith('wasm') else ('(gc)' if c['functionName']=='(garbage collector)' else ('(idle)' if c['functionName']=='(idle)' else ('js:'+u.split('/')[-1] if u else c['functionName'])))
    by[k]+=t; fn[(k,c['functionName'])]+=t
print({k:round(v/tot*100,1) for k,v in by.most_common(8)}, 'total_s', round(tot/1e6,1))
for (k,f),v in fn.most_common(14): print(f'{v/tot*100:5.1f}% {k} {f[:70]}')
