# The native tool must be the same commit as the browser build (6f3f28c); the container's own is older and cannot open its databases.
# Exit 1 if any step has no native result. replay.sh <dumpdir> [openroad] : run each dumped browser step (LL_DUMP) again in native OpenROAD on the same input files, and print both sides' counts.
cd $1; bad=0
OR=${2:-/foss/tools/openroad-librelane/bin/openroad}
for d in */; do d=${d%/}; [ -f $d/run.tcl ] || continue
  rm -rf $d/n; cp -r $d $d.n; mv $d.n $d/n; mkdir -p $d/n/out $d/n/step
  sed -i "s#/w/#$PWD/$d/n/#g" $d/n/*.tcl
  (cd $d/n && $OR -exit -no_splash run.tcl > ../native.log 2>&1)
  grep -q "^@@M instances" $d/wasm.log && ! grep -q "^@@M instances" $d/native.log && { echo "$d NO NATIVE RESULT: $(tail -1 $d/native.log)"; bad=1; }
  for side in wasm native; do
    echo "$d $side $(grep -E '^@@M (instances|cell_area_um2|setup_ws|hold_ws|hpwl_um) |^@@C ' $d/$side.log | sed 's/^@@[MC] //' | tr '\n' ' ') | $(grep -hE '\[INFO (RSZ-00(27|28|32|34|36|38|39|51|57|62)|CTS-0018)\]' $d/$side.log | sed 's/^\[INFO [A-Z]*-[0-9]*\] //' | tr '\n' ';')"
  done
done
exit $bad
