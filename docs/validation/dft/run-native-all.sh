#!/usr/bin/env bash
# Native side of section 27, in nixos/nix:latest with the difetto-nix-store volume at /nix. Builds Difetto from the pinned flake ref
# (no local checkout), resolves every store path with `nix build --print-out-paths`, then runs the native scripts.
# Usage: bash run-native-all.sh main|cross <repo>/docs/validation/dft <lib dir with gf180 .lib.gz>
set -euo pipefail
export NIX_CONFIG="experimental-features = nix-command flakes"
R=github:donn/difetto/b1add985a1d40b6269107e4854bb386fb46a9435
STAGE="${1:?main|cross}"; W="${2:?dft dir}"; LIBDIR="${3:?lib dir}"
P="$(nix build --no-link --print-out-paths $R#legacyPackages.x86_64-linux.python3)"; export PATH="$P/bin:$PATH"
export YOSYS="$(nix build --no-link --print-out-paths $R#legacyPackages.x86_64-linux.yosys)/bin/yosys"
export DIFETTO_PLUGIN="$(nix build --no-link --print-out-paths $R#legacyPackages.x86_64-linux.yosys-difetto)/share/yosys/plugins/difetto.so"
export NL2BENCH="$(nix build --no-link --print-out-paths $R#legacyPackages.x86_64-linux.python3.pkgs.nl2bench)/bin/nl2bench"
export QUAIGH="$(nix build --no-link --print-out-paths $R#legacyPackages.x86_64-linux.quaigh)/bin/quaigh"
SRC="$(nix flake prefetch $R --json | python3 -c 'import json,sys;print(json.load(sys.stdin)["storePath"])')"
echo "difetto flake ref: $R"; echo "difetto source: $SRC"; echo "YOSYS=$YOSYS"; echo "PLUGIN=$DIFETTO_PLUGIN"; echo "NL2BENCH=$NL2BENCH"; echo "QUAIGH=$QUAIGH"
run() { bash <(tr -d '\r' < "$1") "${@:2}"; }   # tolerate CRLF checkouts on Windows
if [ "$STAGE" = main ]; then
  run "$W/run-native-quaigh.sh" "$W/browser" "$W/native-quaigh" "$QUAIGH"
  run "$W/run-native-difetto.sh" "$W/designs" "$W/native-difetto" "$SRC/tech/gf180mcu_fd_sc_mcu7t5v0_mapping.json" "$LIBDIR/gf180mcu_fd_sc_mcu7t5v0__tt_025C_5v00.lib.gz"
else   # native Quaigh simulates the .tv that Studio's WASM Quaigh made on Difetto's .bench; compare with the WASM .au
  mkdir -p "$W/native-difetto-cross"
  for k in c17 counter acc s27 s298 s344; do
    "$QUAIGH" sim --output "$W/native-difetto-cross/$k.au" --input "$W/browser-on-difetto-bench/$k.wasm.tv" "$W/native-difetto/$k.bench" >/dev/null
    python3 -c "import sys;sys.exit(open(sys.argv[1],'rb').read()!=open(sys.argv[2],'rb').read())" "$W/native-difetto-cross/$k.au" "$W/browser-on-difetto-bench/$k.wasm.au" && echo "$k native sim of WASM tv == WASM au: yes" || echo "$k native sim of WASM tv == WASM au: NO"
  done
fi
