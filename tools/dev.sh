#!/usr/bin/env bash
# Usage: tools/dev.sh [port=3400] [seed=1] [any knob]. Builds the live page, starts it, and starts it anew when a Blood file changes.
set -uo pipefail
cd "$(dirname "$0")/.."
. tools/env.sh
running=""
stop() { [ -z "$running" ] || kill "$running" 2>/dev/null; running=""; }
trap stop EXIT
trap 'exit 0' INT TERM
state() { git ls-files -co --exclude-standard -- '*.blood' '*.toml' | xargs -d '\n' stat -c '%n %Y' 2>/dev/null | cksum; }
built=""
while :; do
    now="$(state)"
    if [ "$now" != "$built" ]; then
        built="$now"
        if blood build vein.preview.main -o out/preview-next.exe </dev/null; then
            stop
            for _ in 1 2 3 4 5; do mv -f out/preview-next.exe out/preview.exe 2>/dev/null && break; sleep 0.2; done
            out/preview.exe "$@" </dev/null &
            running=$!
        fi
    fi
    sleep 1
done
