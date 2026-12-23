#!/usr/bin/env bash
# Usage: tools/marrow.sh MARROW [TEST...]. Tests integrations/marrow against Marrow's simulated host. MARROW is a
# checkout of Marrow. The gate leaves this out, because Vein builds without Marrow.
set -euo pipefail
marrow=$(cd "$1" && pwd); shift
cd "$(dirname "$0")/.."
. tools/env.sh
at=out/marrow
mkdir -p $at
names="core/prim core/abi_vtable core/wire core/math core/bcfg core/pack engine/theme engine/mesh game/resource game/content game/combat game/ai sdk"
for n in $names; do rm -rf "$at/sdk/$n"; mkdir -p "$at/sdk/$n"; cp -r "$marrow/packages/$n/." "$at/sdk/$n"; done
own="api engine look setup horizon generators integrations"
for n in $own; do rm -rf "$at/$n"; cp -r $n "$at/$n"; done
# A Marrow with the hooks of the setup screen gets the screen too.
if grep -q "fn new_world_seed" "$at/sdk/sdk/services_v2.blood"; then cp integrations/marrow_next/* "$at/integrations/marrow"; fi
{
    echo "Workspace { members: ["
    for n in $names; do echo "\"sdk/$n\""; done
    (cd "$at" && find $own -name package.blood -printf '"%h"\n')
    echo "] }"
} > "$at/workspace.blood"
cd $at
blood test "${@:-vein.marrow.*}"
