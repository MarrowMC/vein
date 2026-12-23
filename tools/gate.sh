#!/usr/bin/env bash
# Usage: tools/gate.sh. Everything that must pass before a merge.
set -euo pipefail
cd "$(dirname "$0")/.."
. tools/env.sh
blood check
blood lint
blood test --all-reaching
blood build vein.tool.main -o out/vein.exe
out/vein.exe map size=256 out=out/gate-a.png
BLOOD_THREADS=1 out/vein.exe map size=256 out=out/gate-b.png
cmp out/gate-a.png out/gate-b.png
out/vein.exe speed
echo "gate: green"
