# Studio's routed DEF -> GDS in KLayout, for a die picture when signoff saved no GDS (CVA6). Checked on Subservient: same area per layer as Magic's GDS.
# klayout -b -r def2gds.py -rd lefs=a,b -rd cells=c.gds -rd def=x.def -rd out=y.gds
import pya
c = pya.LoadLayoutOptions(); c.lefdef_config.lef_files = lefs.split(","); c.lefdef_config.read_lef_with_def = False
L = c.lefdef_config; L.macro_resolution_mode = 2; L.produce_regions = False; L.produce_blockages = False; L.produce_cell_outlines = False; L.produce_placement_blockages = False; L.produce_labels = False; L.produce_pin_names = False
N = {"Metal1": 34, "Via1": 35, "Metal2": 36, "Via2": 38, "Metal3": 42, "Via3": 40, "Metal4": 46, "Via4": 41, "Metal5": 81, "Via5": 82, "MetalTop": 53}
t = "\n".join("%s %s %d 0" % (k, p, v) for k, v in N.items() for p in ("NET,SPNET,PIN,LEFPIN,VIA",))
open(out + ".map", "w").write(t + "\n"); L.map_file = out + ".map"
ly = pya.Layout(); ly.read(globals()["def"] if "def" in globals() else deff, c)
lib = pya.Layout(); lib.read(cells); done = 0
for cell in list(ly.each_cell()):
    if "__" in cell.name and lib.cell(cell.name): cell.clear(); cell.copy_tree(lib.cell(cell.name)); done += 1
    elif "__" in cell.name: print("no library cell for", cell.name)
print("filled", done); print("top", [x.name for x in ly.top_cells()], "layers", sorted((i.layer, i.datatype) for i in ly.layer_infos())[:60]); ly.write(out)
