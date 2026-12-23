#!/usr/bin/env bash
# Usage: tools/run.sh map|slice|knobs [name=value...]. Builds the vein tool if anything changed, then runs it.
set -euo pipefail
cd "$(dirname "$0")/.."
. tools/env.sh
mkdir -p out
if [ ! -x out/vein.exe ] || [ -n "$(find api engine profiles look setup horizon generators tools compatibility integrations ports worlds -name '*.blood' -newer out/vein.exe 2>/dev/null | head -1)" ]; then
    blood build vein.tool.main -o out/vein.exe
fi
exec nice -n 10 out/vein.exe "$@"
