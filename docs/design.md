# Vein design

The owner's design, word for word. Vein was called Worldvein when this was written.

Exactly. **Worldvein should be an extensible world-generation platform** that other mods can integrate with automatically, even when their developers have never heard of Worldvein.

I'd design a public **Worldvein API** written in Blood, with several levels of compatibility.

## 1. Automatic mod compatibility

Imagine someone installs a technology mod that adds copper, tin, uranium and lithium.

Worldvein should discover its registered ores and generation rules, then adapt their placement to the world's geography where possible.

| Mod content | Worldvein integration |
|---|---|
| Copper | Geological veins and mineral-rich mountain belts |
| Uranium | Suitable granite formations and sedimentary deposits |
| Lithium | Salt flats, brine basins and pegmatites |
| Custom trees | Appropriate climates and soil conditions |
| Custom animals | Compatible habitats and ecosystems |
| Custom structures | Suitable terrain and settlement regions |
| Custom crops | Temperature, rainfall and soil suitability |
| Custom biomes | Integration into regional climate simulations |
| Custom dimensions | Optional independent generation profiles |

Unknown content would retain its original generation rules wherever possible. Worldvein shouldn't silently remove another mod's resources or break its progression.

## 2. Three levels of compatibility

| Level | Integration | Developer effort |
|---|---|---|
| **Automatic** | Discover registered content, tags and generation metadata | None |
| **Declarative** | Supply a Worldvein compatibility configuration | Minimal |
| **Native** | Access the complete Worldvein Blood API | Full integration |

For example, a hypothetical declarative ore configuration could look like this:

```toml
[ore.uranium]
block = "mekanism:uranium_ore"
hosts = ["granite", "sandstone"]
formations = ["basin", "mountain"]
min_y = -48
max_y = 96
vein_size = [4, 24]
preserve_abundance = true
```

Players and modpack creators could write compatibility packs without modifying the original mods.

## 3. Everything should be queryable

Other mods should be able to ask Worldvein questions about the world.

Conceptually, the Blood API could look like this:

```blood
let climate = worldvein.climate_at(x, z)
let geology = worldvein.geology_at(x, y, z)
let river = worldvein.nearest_river(x, z)
let soil = worldvein.soil_at(x, z)
let history = worldvein.history_at(x, z)
```

That opens up some incredible possibilities.

- A farming mod uses soil fertility and rainfall.
- A technology mod generates hydroelectric power from river discharge.
- A survival mod calculates exposure from regional weather.
- A dinosaur mod uses historical geological periods.
- A magic mod places ley lines along tectonic boundaries.
- A transportation mod generates railways along historical trade routes.
- A mining mod uses geological surveys to locate deposits.
- A civilization mod establishes settlements near natural resources.

All sharing the same simulation.

## 4. A modular generation pipeline

Every stage should expose documented extension points.

```text
Planet formation
       ↓
Tectonics
       ↓
Geology
       ↓
Terrain
       ↓
Hydrology
       ↓
Climate
       ↓
Erosion
       ↓
Soil
       ↓
Biomes
       ↓
Caves
       ↓
Minerals
       ↓
Vegetation
       ↓
Ecosystems
       ↓
Civilizations
       ↓
Structures
       ↓
Final chunk generation
```

Mods could register operations before or after individual stages, provide additional data, or replace explicitly supported generation stages.

A fantasy mod could introduce magical geology before mineral placement. A space mod could replace planetary formation entirely.

## 5. Public API architecture

```text
worldvein/
├── api/
│   ├── world/
│   ├── climate/
│   ├── geology/
│   ├── hydrology/
│   ├── ecology/
│   ├── history/
│   ├── generation/
│   ├── events/
│   └── registry/
│
├── engine/
│   ├── simulation/
│   ├── spatial/
│   ├── scheduling/
│   ├── caching/
│   └── persistence/
│
├── generators/
│   ├── tectonics/
│   ├── terrain/
│   ├── erosion/
│   ├── caves/
│   ├── ecosystems/
│   └── civilizations/
│
├── compatibility/
│   ├── discovery/
│   ├── adapters/
│   ├── rules/
│   └── validation/
│
├── integrations/
│   ├── marrow/
│   ├── vanilla/
│   └── paper/
│
└── tools/
    ├── world-preview/
    ├── diagnostics/
    └── benchmarks/
```

The core simulation could remain independent of Minecraft, with separate integrations for Marrow and eventually other platforms.

## 6. Protect mod compatibility by design

I'd establish these engineering requirements from day one.

- **Versioned API** — integrations can declare supported API versions.
- **Deterministic generation** — identical seeds, configurations and mod sets produce identical worlds.
- **Independent random streams** — adding a flower mod shouldn't move entire mountain ranges.
- **Resource preservation** — measure ore abundance against the original mod's intended distribution.
- **Conflict resolution** — explicit priorities and dependency ordering.
- **No mandatory dependencies for other mods** — automatic compatibility wherever metadata permits.
- **Safe degradation** — preserve original behavior when adaptation is unavailable.
- **Save compatibility** — existing chunks retain their generation history.
- **Parallel generation** — thread-safe queries and deterministic chunk boundaries.
- **Diagnostics** — explain exactly why something generated at a particular location.

## 7. A compatibility inspector

Imagine running:

```text
/worldvein compatibility
```

And receiving something like this illustrative report:

```text
WORLDVEIN COMPATIBILITY REPORT

Mods detected             47
Registered ores           83
Registered biomes         124
Registered structures     316

Native integrations       12
Automatic integrations    29
Original rules retained    6

Resource availability     PASS
Generation conflicts      2
Missing ore hosts         0
Unreachable resources     0
```

We could generate thousands of test chunks automatically and detect whether installing a new mod makes important resources inaccessible.

## 8. What we should contribute upstream to Marrow

We should keep the distinction clean.

| Marrow upstream contributions | Worldvein-owned technology |
|---|---|
| Generic content registry access | Geological classification |
| Generation lifecycle hooks | Planetary simulation |
| Custom chunk generator interface | Terrain algorithms |
| Feature registration API | Adaptive feature placement |
| Chunk data read/write interfaces | Hydrology and erosion |
| Inter-mod service discovery | Compatibility rules |
| Generic world data persistence | Civilization history |

Some of those Marrow interfaces may need implementing or extending, particularly live chunk replacement and cross-mod discovery. We haven't verified them all yet. Compatibility with arbitrary Forge, Fabric or Paper mods would also require appropriate host integrations.

---

**The most important architectural decision is that Worldvein itself should consume its own public API.**

Our own terrain generators, biomes, civilizations, ores and structures should use the same extension mechanisms available to third-party developers.

That way, another developer could eventually build an entirely different world-generation mod on top of Worldvein without ever needing to fork it.