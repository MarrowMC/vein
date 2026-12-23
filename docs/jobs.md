# Jobs

Each job below is one builder, one worktree and one branch, a few at a time. This page goes away when they are all merged.

## For every job

**What we are making.** Vein, a world generation engine for Minecraft 26 written in Blood. It must look better than any
worldgen mod out there, with kilometres of vertical range, and be fast. Server owners can change most of it, and other
mods can build on it through one public API. Everything works in cubes, so there is no height limit in the design.

**Read first**: `AGENTS.md`, `docs/architecture.md`, `docs/design.md`, `docs/inspiration.md`, `api/stages.blood`,
`api/realm.blood`, `api/atlas.blood`, `api/column.blood`, `api/cube.blood`, `api/noise.blood`, then your own packages.
Load the `blood` skill before writing Blood.

**A first try exists** for most jobs on the local branch named after the job heading. It was written against an older contract, when a
realm was an island, and nobody has reviewed it. Read it for ideas, take only what is good, and delete nothing there.

**The contract**: `api/` is frozen. If you need something it lacks, first look at `extra` layers and catalog entries. If
that does not do it, message the lead thread with the exact signature you want and carry on with other work.
Read other stages only through the fields of `Atlas`, `Column` and `Cube`. Never depend on another generator package.

**The world never ends.** `docs/architecture.md` explains realms, gates and the four scales. In short: `declare` adds knobs
and catalog entries. `far` lays out a wide land of 16 x 16 realms, 1024 blocks a cell, from position alone. `atlas` works out one
realm, a river basin about 32 km across, at 64 blocks a cell; it starts as a close-up of the far land. Both may use
`std.tasks.Tasks`. `column` shapes a 32 x 32 square at any `step`, `density` and `blocks` fill cubes.
Random numbers come from `w.stream("yourstage.what")`.

**No seams.** Neighbouring realms are worked out apart, in any order, and must meet. What comes from position alone meets by
itself; use `Noise.bend2` for warped noise so it is the same to the last bit. A simulation that looks at neighbours multiplies each
change it makes by `Atlas.inside`, so it fades out at the border. Water crosses a border only at a `Gate`, at its level. Steps 4096
to 1 must agree on shape. `blood test vein.standard` checks the borders; add your own fields to it.

**Beat them all.** `docs/inspiration.md` has a list of targets for your stage, and ends with shapes no other mod has. Hit the
targets, then go for those shapes. Frames from every mod we studied are in `C:\Users\itzOn\dev\vein-ref\frames` (contact sheets,
`g-*.jpg` galleries, `big\` close-ups). Open the ones for your stage with Read before you start, and put your own picture beside the
best of them before you finish: say honestly which is better and why. Look and learn only; copy nothing into this repository.

**Your loop**: change, `tools/run.sh map ...` or `slice ...`, open the PNG with Read, judge it, repeat. Try several seeds
and both near and far views. Aim for something that makes a person stop and look. If it looks like plain noise, it is wrong.

**Go wild.** The user asked for extreme mountains and a world that goes super wild. When in doubt, choose the bolder shape. Calm
country is there to make the next wall look impossible, and it still has to be good to build on.

**Speed matters as much as looks.** Hot loops do not allocate. Use `Noise.fill2`, `bend2` and `fill3`, never one point at a time, and
skip work that cannot change the result. Budgets on this PC for the whole pipeline: a wide land under 2 s, a realm under 3 s, a
column under 1 ms, a cube under 1 ms. `tools/run.sh speed x=.. z=..` shows where we stand. Take a small share, and say what you
measured before and after. Use what Blood is good at: SIMD kernels like `api/noise_kernel.blood`, allocation-free loops held to it by
`@budget(max_heap_allocs: 0)` tests, worker threads without locks, and results that are the same to the last bit on any thread count.

**This PC is shared and the user games on it.** Use `blood` through `tools/env.sh` only, which queues builds. Prefer
`blood test NAME` over a full check. Never stop a process that is not yours. No subagents. No Codex or other providers.

**Do not**: edit paths outside your job, copy code, data or images from any mod, accept the Minecraft EULA,
start a Minecraft server, touch the `blood-world` project, or send anything about this private repo to an outside service.

**Done** means: it works through the real pipeline, has tests for its rules (not for its exact numbers), every number an
owner would want is a knob, `tools/gate.sh` passes, and you have looked at the result.

**Finish**: commit early and often with the trailer `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`. Rebase on
`origin/master`, run the gate, open a PR whose body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`,
and merge it yourself when green. Merge a first version that already improves the picture within the first hour, then
go deeper in further PRs. Reply at the end with: what changed, two or three picture paths, what you measured, what is missing.

## continents: `generators/planet`, `generators/tectonics`

Branch `t3/continents-generation`. Believable continents and plates. Planet: continents, inland seas, shelves,
archipelagos and lone islands, no two alike, for ever. Tectonics: plates with drift, and from their contacts folded ranges, volcanic arcs and trenches, rifts, transform
faults, hotspot chains, plateaus and old worn belts. Fill `land`, `plate`, `stress` and `uplift`. Ranges must be long,
curved and connected with side spurs, not blobs. Put volcano centres in `extra` as `tectonics.volcano`, and belt age
as `tectonics.age`, both 0 to 1. Knobs: land share, plate size, how strong collisions are, continent size, island density.

## terrain: `generators/terrain`

Branch `t3/terrain-generation`. The most visible job. Real scale: peaks to 1800 above the sea and trenches to 2000 below by default, knobs for far more.
Turn `uplift`, `stress`, `land`, `hardness`, `tectonics.volcano` and `tectonics.age` into ground: massifs with ridgelines
and cirques, foothills, high plateaus with escarpments, volcano cones and calderas, canyons, badlands with strata steps,
fjords, karst towers, sea cliffs and stacks, rolling lowland, continental shelves and abyssal plains. Then use `density`
(with `above` and `below` in the column) for true 3D: overhangs, arches, hanging cliffs, spires and floating masses where a
knob allows. Lowland must stay calm enough to build on: contrast is what makes the peaks look tall. Add
`profiles/colossal.toml`, where one mountain face is several kilometres high, and `profiles/gentle.toml`.

## climate: `generators/climate`

Branch `t3/climate-job`. Warm and cold lands by position, since an endless world has no poles, then height and distance to the
sea. Prevailing winds that bend round mountains. Rain carried by the
wind, dropped on windward slopes, with real rain shadows and deserts behind ranges. Snow line. Seasonality in `extra` as
`climate.season`. A walk into the wind has a fixed length, or neighbouring lands disagree. Knobs for warmth, wetness, wind
and the size of climate zones. In `column`, correct the temperature for the true local height.

## erosion: `generators/erosion`, `generators/soil`

Branch `t3/erosion-soil`. Makes the land look old. In `atlas`, stream-power erosion with an implicit solver over the whole realm, thermal slides that
respect `hardness`, and sediment laid in valleys, fans and deltas. Water leaves a realm only by its gates or into its sea or lake.
Carve down to the level of each gate, on both sides of the border, and count the water that enters by a gate upstream. The result should show branching valleys and sharp
ridges on the relief map. `column` adds gullies, scree below cliffs and valley fill at block scale without
contradicting the atlas. Soil: depth and fertility from slope, sediment, rain, temperature and rock, and the top layers of
blocks (humus, clay, sand, gravel, bare rock on steep faces, snow and ice). A realm must finish in about 4 s.

## hydrology: `generators/hydrology`

Branch `t3/hydrology-job`. Rivers that run downhill to the sea, always, from realm to realm through the gates. Fill or breach pits, route flow, gather rain into discharge, then build
`rivers` as smooth meandering pieces with width and depth from discharge. Lakes with outlets, waterfalls where hard rock
meets soft, gorges, braided reaches, deltas, oases, glaciers above the snow line if time allows. `column` carves the bed and sets
`water`; a river surface never climbs downstream and never floats above its banks. Finding the pieces near a column must be fast.
Knobs for river density, width, depth and meander.

## biomes: `generators/biomes`

Branch `t3/implement-biomes-job`. At least 60 biomes chosen by temperature, rain, season, height, slope, soil, water nearness and rock, with borders that
blend and wander instead of following a grid. Include rare ones that make a player stop. Each has a ground cover, a tint and
tags for other stages and mods. Biomes describe a place, they do not shape it. Neutral names, no Minecraft ids. The biome map must read
like an atlas of a real planet.

## caves: `generators/caves`

Branch `t3/caves-job`. Kilometres of underground worth exploring at every depth. Caverns up to hundreds of blocks high, long tunnels, canyons,
shafts that drop a kilometre, flooded levels, karst in soluble rock, lava tubes near volcanoes, geode halls, ice caves,
stalactites and columns, glowing depths, sea caves, and entrances that show on the surface. Mostly `density`, then `blocks`.
Layers of different character by depth. Quick rejection of cubes with no cave is what keeps this fast. Judge it with slices.

## rock: `generators/geology`, `generators/minerals`

Branch `t3/geology-mineral-job`. Geology: igneous, sedimentary and metamorphic provinces from tectonics, folded and faulted strata seen in every cliff and slice,
intrusions, basalt fields, salt, limestone for karst. Fill `bedrock` and `hardness` (which erosion uses), and
place strata in `blocks`. Minerals: deposits as real bodies: veins along faults, layered seams, porphyry and
kimberlite pipes, placers in rivers, brines and pegmatites. Each deposit is a catalog entry with host rocks, formations, depth range
and size, so another mod's ore takes the same path. Abundance is a knob for each one.

## life: `generators/vegetation`, `generators/ecosystems`

Trees that grow from rules, not templates: trunk, branches and crown shaped by species, age, slope, light and wind, up
to giants of 100 blocks. Forest structure with clearings, edges, dead wood and undergrowth. Meadows, reeds, kelp forests, coral, cactus, fungi,
mosses. Placement by climate, soil and spacing through `Column.features`; a feature reaches at most 32 blocks. Ecosystems: which
creatures live where and in what numbers, as data other mods can query. At least 30 species. Speed matters most here.

## people: `generators/civilizations`, `generators/structures`

History first: settlements start near water, fertile soil, ore and harbours, grow, trade, fight and fall. Fill `sites` and `routes` with
years. Roads follow the ground, with bridges, passes and tunnels. Structures are built from rules that fit the ground and use local
stone and wood: hamlets, towns with streets and walls, castles, ports, mines, temples, ruins by age, lighthouses, wonders cut into kilometre-high
cliffs. Large places are many features of at most 32 blocks reach. Mods add a structure as a catalog entry.

## worlds: `worlds`

Branch `t3/worlds-service`. The `vein.Worlds` service from `api/worlds.blood`, kept in a folder: one directory per world with a TOML file, written safely.
Create, list, info, clone with a new seed, set spawn, unload, delete with confirmation, pregenerate with progress that survives a restart.
Good spawn choice: dry, fairly flat, a view of something tall. Names are checked, so no path can escape the folder.
Never delete anything it did not make. Also a store for finished columns and cubes on disk, with a version key from seed, settings and
engine version. Test with `std.sys.MemFs`. Merge the service quickly, because the preview uses it.

## preview: `tools/preview`, `tools/dev.sh`

Branch `t3/preview-map-slices-knobs-worlds-3d`. How the user sees Vein, so it matters as much as the terrain. A local HTTP server in Blood on 127.0.0.1:3400 (`http` package,
manifest notes in `docs/architecture.md`; no one has proven it on Windows, so prove that first) with a viewer in plain JavaScript and WebGL2, no build step,
no outside downloads. It needs: a pannable, zoomable map with a switch for every layer; click for all facts at a point; a vertical slice tool;
and a 3D view to fly through the real terrain, far land from coarse steps and near land from real cubes, with water, fog, sun and shadow
that show off kilometres of height. Knobs as sliders with search, live: change one and see it within seconds. Worlds: create,
clone, switch, delete, jump to coordinates, list of notable places. Every view has a URL. `tools/dev.sh` builds, starts it and restarts it
when Blood files change. Work off the request thread, cancel stale work and never freeze. Merge the map first, 3D second.
Until `worlds` merges, keep worlds in memory behind the same service. Look at it in a browser yourself.

## compatibility: `compatibility`

Automatic, declarative and native support from `docs/design.md` sections 1 and 2. Read TOML packs that add ores, plants, creatures,
structures, biomes and tags. Turn a mod's own worldgen data (Minecraft-style placed and configured features as JSON, given as files)
into Vein catalog entries. Keep the original rules when unsure. Report every clash, unknown and guess in an inspector report, and never drop
content silently. Include `docs/packs.md` for modpack makers with working examples that the tests read.

## minecraft: `integrations/minecraft`

Puts a Vein world into Minecraft 26.1.2. Writes region files and a datapack with a tall dimension type, plus the map from neutral
names to blocks and biomes as TOML. First check against the 26.1.2 jar in `~/AppData/Roaming/.minecraft/versions/` (read
only): data version, pack format, height limits, folder layout of dimensions, chunk format. Believed but unproven: data version 4786, pack
format 101.1. Vein's sea is y = 0; map it to the target. Export an area by command, in parallel, with heightmaps and light left
for the game when it accepts that. Then the many-worlds idea: a pool of empty dimensions `vein:slot_00` to `slot_15`, filled ahead of players;
write down what is proven and what is not. Tests read back what was written. The user starts the game and accepts the EULA, not you:
end with exact steps for them. Never write into a save that Vein did not make.

## marrow: `integrations/marrow`

The Marrow mod: an adapter for its chunk hook, and commands. The hook is being made to work on the local Marrow branch
`worldgen-hook` in `C:\Users\itzOn\dev\worktrees\marrow-wg`; nothing goes to the public Marrow repository without the user's word.
Look at `packages/game/worldgen/`, `packages/core/wire/lib.blood`, `HostAbi.java`, `examples/siphon/v2.blood` and
`site/docs/ledgers/BLOCKERS.md`. Released Marrow never fires `HOOK_CHUNK_GEN`, so Vein cannot generate live there; say so in the docs. Commands: `/vein world create <name> [profile] [seed]`, `list`, `tp <name> [player]`, `info`,
`setspawn`, `delete`, with permissions and tab completion where the host allows. `CMD_TELEPORT` and `CMD_EXEC` exist; find out whether
they reach custom dimensions. Keep the command logic free of Marrow types, so it can be tested, and give `docs/marrow.md` a table of what works today.

## speed: `tools/bench`, `engine`

Branch `t3/speed-benchmark-gate`. Owns the engine. Benchmarks for a realm, a column and a cube per stage and in total, with results committed. A same-world test across thread
counts, cube order and repeated runs. Then make the engine fast: caches with a limit for atlases and columns, reuse of buffers, skipping of
cubes that are all air or all rock, cancelling, and scheduling near cubes first. Vein tells an owner which stage is slow and
which knob drives it. Check every setting and give errors that name the key, the value and the allowed range. Rerun after each merge and message the thread
whose stage broke its budget.
