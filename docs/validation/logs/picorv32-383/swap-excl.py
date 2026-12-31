import json
G="gf180mcu_fd_sc_mcu7t5v0__"
c=json.load(open("config.json"))
c["EXTRA_EXCLUDED_CELLS"]=[G+x for x in ["buf_1"]+["dly%s_%d"%(a,n) for a in "acd" for n in (1,2,4)]+["dlyb_2","dlyb_4"]]
json.dump(c,open("config-list.json","w"),indent=1)
