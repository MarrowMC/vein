# Architecture

## Proven

Checked with Blood 0.0.19 on Windows, natively built, on 2026-12-22:

- **Stages are `shareable service`s.** `par_map_dynamic` rejects any captured value holding a `fn` pointer,
  and rejects a plain `service`. A `shareable service` crosses into workers.
- **Extension is a `layer` that needs the service it provides.** That is before, after, wrap and replace in one
  mechanism, resolved when the world is built:

      pub shareable service Relief { fn raise(w: World, mut g: Grid) -> (); }
      pub layer Relief.Vein: Relief { ... }
      pub layer Relief.Mod: Relief needs { Relief } { fn raise(...) { Relief.raise(w, mut g)  ... } }

      provide { std.tasks.PoolTasks, Relief.Vein, Relief.Mod } { ... }

- `std.tasks.PoolTasks` is provided in `main`. `BLOOD_THREADS` sets the width.
- `std.simd.f32x8` works in the native build. Workers can capture `Vec`, `str` and `Map`.
- `http`, `toml`, `image`, `noise` and `zip` resolve as packages. `http` needs the caps and grants listed below.
  An HTTP server has not been run on Windows yet.

## Known limits

- On Windows a build in a deep folder fails with `rejected emit: I/O errno 2`. Keep checkouts on short paths.
- Marrow (commit `6e84d1fd`) defines `HOOK_CHUNK_GEN` but we found nothing in its host that fires it. Its chunk
  buffer also stops at 384 blocks of height. So Vein cannot replace chunks live through Marrow today.
  We do not modify Marrow. Vein keeps an adapter ready for when the hook fires.
- To reach Minecraft 26.1.2 now, Vein writes region files plus a datapack with a taller dimension type.
  Still to verify against the 26.1.2 jar: the chunk format, the height limits and the world folder layout.

## Decisions

- **Cubes, not chunks.** The unit is a 32³ cube with signed coordinates on all three axes, as in Hytale.
  The profile sets floor and ceiling, and an exporter clamps to its target. The sea is always at y = 0 inside Vein.
- **Realms.** The world is a grid of realms, 65 km across by default (`world.cell` x `world.cells`). Every realm
  ends in deep ocean, so plates, climate and rivers are worked out for a whole realm at once and never meet a seam.
- **Three scales.** An `Atlas` holds one realm at 64 blocks per cell. A `Column` holds 32 x 32 surface points plus a
  pad of 4, at any step from 1 to 64 blocks, so the same code draws a close-up and a far view. A `Cube` holds voxels.
  Each scale reads only the ones above it.
- **Every stage has the same five optional parts**: `declare` (knobs, materials, biomes), `atlas`, `column`,
  `density`, `blocks`. A stage writes the parts it needs and leaves out the rest. See `api/stages.blood`.
- **Stage order**: planet, tectonics, geology, terrain, climate, erosion, hydrology, soil, biomes, caves, minerals,
  vegetation, ecosystems, civilizations, structures. This differs from `design.md`: climate and erosion come before
  hydrology, because rain feeds the rivers and rivers must run on the final ground.
- **Bounded reach.** A `Feature` (tree, building, arch) reaches at most 32 blocks sideways, so a cube needs only its
  own column and the eight around it.
- **Many worlds.** A `World` is a value with its own id, seed, catalog and settings. Nothing is global.
  The `vein.Worlds` service creates, lists, clones and deletes them.
- **Neutral names.** Vein says `granite`, not `minecraft:granite`. An integration maps names to its own blocks.
- **Layout** follows `design.md` section 5: `api/`, `engine/`, `generators/`, `compatibility/`, `integrations/`, `tools/`.
- **Owners** change worlds with TOML. **Modders** add layers in Blood. Both reach the same knobs.
- **The iteration loop is a product.** A local server on 127.0.0.1 draws maps, slices and cubes in the browser,
  and an edit to config shows within seconds.

## `http` manifest

    Dep { name: "http", source: .Blood, caps: [.Clock, .Fs, .Net, .Process, .Random, .Scheduler] }
    Grant { via: ["http", "schedule"], caps: [.Clock] }
    Grant { via: ["http", "tls"], caps: [.Fs] }
    Grant { via: ["http", "tls.io"], caps: [.Fs, .Net] }

In a workspace the grants go in `workspace.blood`.
