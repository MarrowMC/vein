# Architecture

## Proven

Checked with Blood 0.0.25 on Windows, natively built (originally 0.0.19 on 2026-12-22, updated 2026-12-28):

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
- `integrations/marrow` targets Marrow `v0.3.20` and Minecraft `26.4.1` (`.ChunkNoise` with `WorldWrite.write_chunk_sections`,
  `WorldWrite.write_chunk_biomes`, and `Core.cancel_event`, `marrow.Save` for per-world settings, and `Gpu.lod_*` for `horizon/`).
  It runs through `vein.standard.SerialStages` so `package.blood` stays `caps: []` (avoiding `anomalyco/blood#9979`).
  Because Marrow `v0.3.20` does not stage `../` sibling workspace packages or allow nested `package.blood` in `--sandbox`,
  `integrations/marrow_stage/main.blood` stages the pure core packages and `integrations/marrow` into one `caps: []` folder.
- Create New World → More → Shape your Vein world opens a rotatable 3D preview. Drag to rotate, scroll to zoom,
  or choose Map for a top-down view. Preview jobs render off the client thread and publish a texture for the UI.
  Use terrain stages the preset and controls for the next new save. Minecraft still owns the seed and Create button.
  On stock Marrow `v0.3.20`, choose Copy seed before Use terrain and paste it into the World tab to match the preview.
- Verified in headless Minecraft `26.4.1` with the bundled `-2032..2032` overworld dimension type. The stock
  Marrow `v0.3.20` `MRS2` seam mask covers the lowest 64 sections. `Shown` uses client `ViewArea` bounds where
  the mask cannot represent the surface and defers to `LOD_FLAG_AUTO_SEAM_MASK` when the vertical range fits.

## Decisions

- **Cubes, not chunks.** The unit is a 32³ cube with signed coordinates on all three axes, as in Hytale.
  The profile sets floor and ceiling, and an exporter clamps to its target. The sea is always at y = 0 inside Vein.
- **The world never ends.** Continents, plates, ranges and weather depend on position alone and run on for ever.
- **Realms are river basins.** The plane is divided into realms of irregular outline, about 33 km across
  (`world.realm`). What must be simulated whole, erosion and rivers, is simulated one realm at a time. Water crosses a
  border only at a `Gate`, whose place, level and flow both sides know. At its border a simulation leaves the land as it
  found it (`Atlas.inside`), so nothing shows where two realms meet.
- **Four scales.** A far `Atlas` answers for 16 x 16 realms (524 km) at 1024 blocks per cell and holds as much again
  around them, so that wind and rivers can look upstream. A near `Atlas` holds one realm at 64 blocks per cell and starts
  from the far one's values. A `Column` holds 32 x 32 surface points plus a pad of 4 at any step, so the same code draws
  a close-up and a continent: steps up to 64 read near atlases, larger ones read far atlases. A `Cube` holds voxels.
  Each scale reads only the ones above it.
- **Seams.** Two atlases of the same scale agree wherever both answer. `far` may look only a bounded way around a point.
  A column that lies across a border is made once per realm, and each point comes from the realm that owns it. `density`
  and `blocks` get the atlas under the middle of the column, so anything that must join up goes through the column.
- **Every stage has the same six optional parts**: `declare` (knobs, materials, biomes), `far`, `atlas`, `column`,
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
