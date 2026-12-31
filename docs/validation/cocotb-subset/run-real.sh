#!/bin/bash
# Inside the container: bash run-real.sh <work dir>. Real cocotb + Icarus, one simulation per test (alone/), then each file in one go (file/).
set -u
cd "$1" || exit 1
python3 -c "import cocotb; print('cocotb', cocotb.__version__)"; iverilog -V 2>&1 | head -1
mk() { make -s -f "$(cocotb-config --makefiles)/Makefile.sim" SIM=icarus TOPLEVEL_LANG=verilog VERILOG_SOURCES="$PWD/$top.v" COCOTB_TOPLEVEL=$top COCOTB_TEST_MODULES=test_$top SIM_BUILD=build_$top PYTHONDONTWRITEBYTECODE=1 "$@"; }
mkdir -p alone file
for top in counter dff xr; do
  for t in $(grep -oP '^async def \K[cdx]\d\d_\w+' test_$top.py); do
    mk COCOTB_TEST_FILTER="\\.$t\$" COCOTB_RESULTS_FILE="$PWD/alone/$t.xml" > alone/$t.log 2>&1
    echo "$t done ($?)"
  done
  mk COCOTB_RESULTS_FILE="$PWD/file/$top.xml" > file/$top.log 2>&1
  echo "file $top done ($?)"
done
