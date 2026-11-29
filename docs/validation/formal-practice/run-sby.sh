#!/bin/bash
# Runs every SymbiYosys case (cases/<problem>/<answer>__<design>/case.sby) inside the iic-osic-tools container (#245).
# Usage, in the container: bash run-sby.sh /foss/designs/nishkam_formal245
# Writes logs/formal-245/<problem>__<answer>__<design>.log and logs/formal-245/sby-verdicts.tsv (case, DONE line, exit code).
ROOT=${1:-/foss/designs/nishkam_formal245}
LOGS=$ROOT/logs/formal-245
mkdir -p "$LOGS"
: > "$LOGS/sby-verdicts.tsv"
for d in "$ROOT"/cases/*/*/; do
  d=${d%/}
  name=$(basename "$(dirname "$d")")__$(basename "$d")
  (cd "$d" && sby -f case.sby > "$LOGS/$name.log" 2>&1); rc=$?
  verdict=$(grep -o 'DONE ([^)]*)' "$LOGS/$name.log" | tail -1)
  printf '%s\t%s\t%s\n' "$name" "$verdict" "$rc" >> "$LOGS/sby-verdicts.tsv"
  rm -rf "$d/case"
done
echo "done $(wc -l < "$LOGS/sby-verdicts.tsv") cases"
