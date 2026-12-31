# bash convert.sh <cv32e40p checkout> <sv2v binary> <out.v> : the file list is upstream's cv32e40p_manifest.flist without its bhv/ files
# (simulation clock gate, tracer, testbench wrapper), so only the flip-flop register file is read. Top cv32e40p_top, all parameters at their
# defaults (COREV_PULP=0, COREV_CLUSTER=0, FPU=0, ZFINX=0).
set -e
SRC=$1 SV2V=$2 OUT=$3 HERE=$(cd "$(dirname "$0")" && pwd)
FILES=$(sed -n 's#^${DESIGN_RTL_DIR}/\([^.].*\.sv\)$#\1#p' "$SRC/cv32e40p_manifest.flist" | tr -d '\r')
(cd "$SRC/rtl" && "$SV2V" --define=SYNTHESIS --define=YOSYS --top=cv32e40p_top -Iinclude $FILES) > "$OUT"
cat "$HERE/cv32e40p_clock_gate.v" >> "$OUT"
sha256sum "$OUT"
