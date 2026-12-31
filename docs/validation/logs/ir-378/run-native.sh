# bash run-native.sh <dir holding the ircmp.mjs work folders>   (inside the container, native openroad)
cd "$1"
for d in */; do (cd $d; for v in old sdc spef new; do openroad -no_splash -exit $v.native.tcl > $v.native.log 2>&1; grep -q "@@DONE" $v.native.log || echo "$d $v FAILED"; done); done
