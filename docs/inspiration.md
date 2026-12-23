# What the best worldgen looks like, and what Vein should hit

## How to read this

- We cannot play video. Everything "seen" comes from still frames: contact sheets of 20 frames a clip, a few
  larger frames, and mod gallery images. Motion, speed and anything between frames is unknown to us.
- Clip names are the short names used below. Times are into the clip and approximate.
- Sizes are **estimates** from blocks and trees in the frames, unless marked "stated" (the author says it) or
  "on screen" (a coordinate readout or caption in the frame).
- Many clips use shaders and far-render mods. Fog, sky and light are not worldgen. Judge shapes, not mood.
- Gallery images are picked by the author to look their best. They show the ceiling, not the average.
- Ideas only. Copy no code, data, noise settings or images from any of these. Several are all-rights-reserved.
- A block is 1 m. A vanilla oak is about 6 blocks tall.

## Ten things to take

1. **A flat floor next to a tall wall.** The strongest frames pair a level valley, lake or plain with a steep
   mass behind it. Noise that is bumpy everywhere never reads as large.
2. **Rivers that meander across flat ground** and nearly close on themselves (terratonic ~6:20,
   tectonic ~2:10). This is the clearest "a real river made this" signal.
3. **Banded cliffs**: stacked risers and benches that line up for hundreds of blocks (terratonic ~6:20).
4. **One landmark per view.** A lone mesa, peak or stack you can steer by (larion ~1:15).
5. **Haze depth.** Three or four ridge layers, each paler, sells distance. It needs relief at several distances.
6. **Vegetation in patches with clearings**, not even scatter (wwoo, stilllife ~0:40).
7. **Coasts that break up**: peninsulas, offshore rocks, sand spits, islands of mixed sizes (larion, Larion
   gallery).
8. **Height alone is not enough.** JJThunder's 1,800-block mountains look superb from far off and like grey
   staircases up close. Detail must exist at 10, 100 and 1,000 blocks.
9. **Nothing identical within sight.** The most common thing that reads as fake: evenly spaced, same-height
   copies of one spire, needle, crystal or ruin (bwg ~1:35, Regions Unexplored, Nullscape).
10. **Contrast between places beats variety inside one.** A red desert beside grey peaks reads. Fifty similar
    green biomes do not.

## Extreme height

### JJThunder To The Max (jjthunder, jjthunder2)

Seen: mountain ranges standing above the cloud layer (jjthunder ~1:35, Y 1809 on screen); a flat pale desert
running to a ring of blue ranges (~2:40); a long red escarpment over open water; autumn-coloured foothills.
In jjthunder2: a long lake under layered ranges (~0:30), lava lakes, sculk fields and a ribbed stone shaft
(~3:15) underground.

- Good: true height, so ranges have foothills, shoulders and summits. Huge flats make the walls read. Ridges
  branch like drainage, with thin pale lines in the gullies.
- Weak: close up, slopes are uniform one-block stair steps in one stone texture for hundreds of blocks
  (jjthunder2 ~1:00). The desert floor is empty and dead flat. Little overhang or cliff.
- Scale: peaks about 1,800 above sea (on screen). Massifs several km across, plains also several km (estimate).
- Stated: terrain styled after 1-to-1 real terrain; it does not mix with biome or other terrain packs.

### Cubic Chunks era (youtube ids CQlmCVuRtzk, VdxXHsQsDaA, 8JHYnEb7_-U)

Seen: VdxXHsQsDaA: flat-topped grass towers with sheer walls and thin waterfalls (~1:05), pits ringed by
overhang upon overhang, floating masses, huge cave systems with lakes, and a settings screen with a live
height cross-section (~2:00). CQlmCVuRtzk: climbing one snow and stone mountain (title says 800 blocks, not
checked). 8JHYnEb7_-U is a fall of 70,000 blocks through a glass test shaft: range proof, no terrain.

- Good: removing the height limit is felt at once in cliffs and depth. The cross-section preview is a tool
  worth having: change a number, see the profile.
- Weak: the old noise simply stretched. Shattered overhangs everywhere, no drainage, no valleys, no sense of
  place. The snow mountain is stair steps and two materials.
- Scale: towers and pits 100 to 200 blocks (estimate).
- Stated: vertical 16-block cube sections are loaded independently, so height is unlimited; CubicWorldGen is a
  separate generator whose custom worlds resemble old vanilla "customised" settings. Most other mods' world
  features do not work in its generators.

### Extreme shattered terrain (extreme)

Seen: hanging masses, arches, lava threads, ledges with trees, sky through the rock (~1:40).

- Good: thrilling to fly through; ledges at many heights.
- Weak: no structure: no up-slope, no water course, no way to tell where you are. Debris floats unsupported.
- Scale: ledges 10 to 100 across, drops of hundreds (estimate).

### Terrain Diffusion (terraforged)

The clip named `terraforged` shows a world type called "Terrain Diffusion", not TerraForged. It is the most
realistic terrain we saw.

- Good: dendritic ridges and valleys, forested foothills rising to bare rock then snow, long smooth flanks, a
  map view that reads like real relief (~6:00 to 7:10).
- Weak: few cliffs or sharp landmarks; from a distance one range looks like another.
- Scale: valleys several hundred deep, ridges running for km (estimate).

## Terrain mods

### Tectonic, and Terralith with Tectonic (tectonic, terratonic)

Seen: a wide forested valley with a looping river, high lakes and a lone crag (tectonic ~2:10); a meander loop
almost enclosing a round island, tiered mesa walls behind (terratonic ~6:20); a long lake between striped
banks under one sharp peak (~6:50); flat-topped mesas far apart over a low plain. Gallery: dark volcanic
spires round a lava lake, a cliff-walled valley with blossom trees, twin buttes over a badlands river, a
village under a snow range.

- Good: land comes in large readable units (valley, plateau, range). Flat floors. Cliffs in 3 to 5 tiers.
- Weak: from high up the biomes are confetti: small saturated patches of red, purple and lime with no cause.
  Mesa walls repeat one curved step. Rivers keep one width and gather no tributaries (as seen).
- Scale: river 30 to 50 wide, valley floor 300 to 800, mesas 50 to 150 high and 500 to 1,500 apart
  (estimates).
- Stated: continents thousands to tens of thousands of blocks wide; ranges running tens of thousands of blocks
  near the build limit; much deeper oceans; underground rivers where land is too high for a surface one, joined
  to surface rivers; deep lava tunnels; 2 to 3 tier plateaus with ramps; knobs for vertical and horizontal
  mountain scale.

### Terralith (terralith)

Seen: a green bench above a grey cliff with a waterfall (~2:30); a white sandstone gorge with stepped pools on
its floor and buildings on the ledges (~11:25, captioned "Sandstone Valley"); clusters of banded purple spires;
a snow-walled crater lake; floating icy islands. Gallery: a black cone with a lava crater and dark flows down
its side, hot-spring terraces below needle peaks, a narrow sandstone canyon with a green river and palms.

- Good: every region has a shape signature (spires, shelf, caldera, gorge), not only a new tree. Rock is
  exposed on steep faces. Benches give places to stand and build.
- Weak: features read as set pieces: a spire field starts and stops with no geological cause. Floating islands
  look pasted. Spires repeat one shape at one height.
- Scale: gorge 80 to 150 deep and 100 to 250 wide; spires 60 to 120 (estimates).
- Stated: about 100 biomes using vanilla blocks; canyons, floating islands, deep ocean trenches, cave biomes.

### TerraForged (youtube id cNrdCGtfH3Y, "geographically accurate rivers", 1.18.2)

Seen: wide rivers winding through rolling green hills to a sand-edged estuary (~0:05 to 0:45), a long
coastline from above the clouds, a baobab savanna, a village on a hilltop (~2:25), a river valley (~3:05).

- Good: rivers clearly go somewhere: they widen, bend and meet the sea. Land between them is calm.
- Weak: hills are gentle and alike; smooth slopes show contour-line steps like a survey map; almost no cliffs.
- Scale: river 30 to 100 wide near the coast, hills 20 to 60 high (estimates).
- Stated (third-party mod listings, not the author): heightmap terrain with droplet erosion, branching rivers
  of varying width.

### Lithosphere (gallery only; the clip would not download)

Seen: long snowy ranges behind forest, river valleys between forested slopes, a smooth conical peak, a sand
coast with a headland, islands, steep karst-like hills under forest.

- Good: believable and calm; wide valleys; beaches that shelve gently beside real sea cliffs.
- Weak: muted to the point of sameness; few strong landmarks in the images.
- Stated: large and small continents, deep oceans, archipelagos; vanilla's ring-shaped mountains replaced;
  karst like Ha Long Bay; rarer rivers that carve valleys and do not get cut off; large lakes with islands;
  caves seldom break the surface but lead to big systems; larger climate regions.
- Scale: ranges perhaps 150 to 300 above the valley floors (estimate from gallery).

### Still Life, on Lithosphere (stilllife)

Seen: a winding river with a tree-lined bank (~0:25); patchy shrub and conifer cover from above (~0:40);
a snowy range over forested foothills (~1:30); map views with ragged coasts (~3:05); sharp peaks in haze
(~3:45). Gallery: a meander through a red-walled mesa valley, a long curving sand beach.

- Good: believable transitions, mixed species, shrubs between trees and grass, muted colour.
- Weak: mid-distance is an even speckle of small trees; flats and hills look alike.
- Scale: river 20 to 40 wide; ranges perhaps 200 to 300 above the plain (estimates).
- Stated: needs Lithosphere; more natural and transitional biomes, more shrubs, flowers and trees.

### Larion (larion)

Seen: broad forested coasts with fog lakes (~0:45); a tall striped tepui ringed by forest and sea (~1:15);
long peninsulas with sand edges; single snow-tipped peaks over meadow and river. Gallery: hazy sea cliffs,
island chains with skerries. The clip also runs William Wythers' vegetation.

- Good: land and water interlock at every size. Isolated tall forms. Forest edges follow the shore.
- Weak: the tepui wall is smooth and banded like a cylinder. Little high relief: most land sits near sea
  level, so fog does much of the work. Snow spots beside green ones with no visible reason.
- Stated: height -128 to 512; endless oceans with landmasses; temperature in latitude-like bands; long
  meandering rivers that cut deep valleys and sometimes tunnel through; horizontal-only domain warping in place
  of 3D noise for cliffs; caves branch like mazes.
- Scale: tepui 80 to 120 high; islands 50 to 1,000 across (estimates).

### Continents (youtube id lfVSktP-JE4, mostly commentary)

The clip is a talking and fighting video; only its map views are useful. They show land and sea layout, not
terrain.

- Good: sea that is wide enough to be a journey; islands in the gaps.
- Weak: reshapes layout only; the land itself is unchanged.
- Stated: landmasses further apart, varying in size and shape, with islands between; the spawn continent
  averages about 1,000 blocks.
- For Vein: 1 km is a small continent. Make continent size and ocean share knobs.

### Big Globe (bigglobe)

Seen: rolling land with thin winding rivers and ponds seen from height (~0:55); a long valley vista with blue
ranges (~1:30); a sharp grey horn over low hills (~2:45); a dig straight down through lava and banded layers
(Y -944 on screen ~4:00); a dark cavern of tall stone cones (~5:10). Gallery: an eroded cone with deep gullies,
an orange mesa with strata, a very long straight river, big granite and lush caves.

- Good: the world keeps going down in distinct layers, each with its own look. The eroded cone is excellent.
- Weak: surface hills are gentle and alike; checkerboard speckle of snow, sand and grass on slopes.
- Stated: overworld 2,048 tall; features written as scripts in its own language; other mods' world content
  needs a data pack. Vein should not need one.
- Scale: rivers 5 to 15 wide, the horn perhaps 150 above the hills (estimates).

## Biome and vegetation mods

### William Wythers' Overhauled Overworld (wwoo)

Seen: dense mixed forest along winding rivers with sandbars; red rock walls framing a river valley (~2:35); a
blossom grove on a hill. Gallery: a swamp village under a dark peak, tree clumps and clearings across a plain,
a jungle river.

- Good: each forest has floor, shrub and canopy layers. Canopy density varies. Excellent at mid distance.
- Weak: up close banks are grass-on-dirt stair steps; some bushes are perfect cubes of leaves; the village on
  the plain sits flat and sparse.
- Stated: overhauls every vanilla biome with sub-biomes and softer transitions.
- Scale: trees 8 to 30 tall, clearings 20 to 80 across (estimates).

### Expanded Ecosphere (gallery only)

Seen: autumn hills, a braided river winding through prairie with forest patches, a frozen marsh, a desert
wetland with palms, giant-tree undergrowth, an offshore island with a jagged peak.

- Good: wetlands and in-between places get their own identity.
- Weak: unknown from a gallery.
- Stated: nearly 200 new biomes; large biome size.
- Scale: braided channels 10 to 30 wide, giant trees over 30 tall (estimates from gallery).

### Geophilic (gallery only)

Seen: boulders, fallen logs, stumps, birch trunks, pumpkin patches, small clearings in vanilla biomes.

- Good: cheap small objects make ordinary ground look lived in and old.
- Weak: changes nothing at a distance.
- Stated: subtle overhaul of vanilla biomes, no new blocks or biomes.
- Scale: boulders 2 to 5 across, fallen logs 4 to 8 long (estimates from gallery).

### Biomes O' Plenty (bop)

Seen: a showcase with a name on each biome: fungal jungle, an orange-and-green cliff peak ("jade cliffs",
~1:45), aspen glade, maple woods, moor, snowy conifers, a volcano of dark rock round lava pools (~4:25).

- Good: each biome is identified at a glance by one tree shape and one palette.
- Weak: terrain under them is the same stepped hill. The volcano is a low crater with flat lava patches: no
  cone, no flows.
- Scale: trees 8 to 30 tall, the crater 30 to 60 across (estimates).

### Oh The Biomes We've Gone (bwg)

Seen: showcase: redwood-like trunks, a sea of identical dark needles ("dead sea", ~1:35), rock arches and
stacks in water ("lush stacks", ~2:25), a red rock arch (~3:05), one leaning rock spire (~3:20), black ice
shards, mangrove marsh.

- Good: strong silhouettes: arch, leaning spire, hoodoo.
- Weak: the landforms are single placed objects on ordinary ground; needles are identical and evenly spaced.
- Scale: needles 40 to 80 tall, the arch about 50 (estimates).

### Regions Unexplored (youtube id ZBMGhRkT9bo)

Seen: a palm coast with many small islets (~0:20), autumn forest, pale snowy forest, glowing pink plants, sea
stacks with flat tops and trees (~1:50), ice spires, a rainbow crystal cave; the second half shows blocks.

- Good: clear coastal types; stacks with their own tree on top.
- Weak: crystals and spires are evenly spaced copies.
- Stated: 64 new biomes.
- Scale: stacks 20 to 40 tall, islets 10 to 60 across (estimates).

## Deep systems

### TerraFirmaCraft (tfc; gallery)

The clip is survival play, mostly dark. Seen: dense ground plants, rain, a river, ore specks in grey rock.
Gallery: a river gorge, lilies under cliffs, tundra, saguaro desert, a volcanic cone across water, sandy river
shores. Geology and climate claims are stated, not seen.

- Good: place matters: what grows and what can be mined follows from rock and climate.
- Weak: the landforms in the images are modest.
- Stated (mod page and docs): rock layer types (felsic, intermediate, mafic) chosen by area; sparse, massive
  ore deposits; rainfall from arid to tropical and temperature bands that place poles and equator; optional
  finite continents; later versions add better river shapes, shores and widths.
- Scale: the volcano perhaps 100 to 200 high (estimate from gallery).

### The Lost Cities (lost)

Seen: streets, paved squares, stairwells down, blocks of several storeys, ruined towers, overgrowth, a river
through town; a settings screen whose map shows cities as round clusters (~7:00).

- Good: a city with roads, plazas and varied height; decay and plants make it old.
- Weak: a square grid stamped on the land; the same building parts repeat; city outlines are circles.
- Stated: abandoned skyscrapers, highways and subways; profiles set density and style; can run server side.
- Scale: buildings 4 to 10 storeys, cities a few hundred blocks across (estimates).

### YUNG's structures (youtube id u-jkc0bUW38; stronghold gallery)

Seen: a rubble entrance at the surface, mossy dungeon rooms, a nether fortress, End stone halls, a desert
temple great hall, a mineshaft cavern with timber decks, mineshafts opening from a hillside (~5:30), a desert
well. Gallery: a cutaway of one stronghold, a dense three-dimensional sprawl of rooms.

- Good: rooms with a purpose, many kinds of part, entrances from hillsides and caves.
- Weak: indoors reads as the same brick everywhere; the scale is rooms, not landscape.
- Stated (Better Strongholds): more than 15 room types with tunnels, stairs, traps and hidden places; works
  with any worldgen mod.
- Scale: rooms 5 to 30 across (estimate).

### Towns and Towers (youtube id 6hUDcO9bO_o; gallery)

Seen: a showcase of outposts and villages per biome: badlands, desert, forest, meadow, snowy, jungle, taiga, a
ship at sea, a beach village with a lighthouse, a mushroom village. Gallery: a village under a tall white
cliff beside a river, adobe on a mesa, castle towers in forest.

- Good: each place's materials and outline differ; towers work as landmarks; the cliff-foot village is the
  best image.
- Weak: buildings are dropped on the land with no roads or fields between them (as seen).
- Stated: more than 50 structures.
- Scale: villages 50 to 150 across, towers 20 to 50 tall (estimates).

## Other dimensions and Hytale

### Nullscape (nullscape) and Incendium (incendium)

Seen: Nullscape: thin ribbon islands over a sea of cloud (~0:15), glowing branching crystals, needle fields
(~1:20). Incendium: nether terrain with lava lakes and fungus forests (first ~4:00), then hand-built halls.

- Good: nothing is Earth-like, yet each region has one strong form. Layers stacked in height.
- Weak: crystals and ribbons repeat; the halls are hand-built and the same every time.
- Stated: Nullscape uses 384 blocks and changes character over very large scales; Incendium has 8 nether
  biomes.
- Scale: Nullscape ribbons 20 to 80 wide, crystals 30 to 80 tall (estimates).

### Hytale world generation V2 (hytale2)

Seen: four studies, titled on screen: a dark green megastructure (~0:00); grassland with a river and sharp
crags (~0:20); "Eternal Pillars", red trees on pillars over white mist with caves through them (~0:40);
"Badlands V2", golden flats, a narrow blue river and a few standing stones (~1:00).

- Good: one authored idea per region, pushed hard: one shape, one colour, one mood.
- Weak: small terraces repeat at one height; short view distance.
- Stated (Hytale modding docs): biomes are self-contained node graphs of terrain density, material providers
  and props, edited visually with live reload. The live preview is the part to copy as an idea.
- Scale: crags 40 to 80 high, pillars 50 to 150 (estimates).

## Targets by stage

Test each against a picture or a map. Numbers are starting defaults and should be config knobs. Sea is y 0.
"Widths" means river channel widths.

### Tectonics
1. A whole-world map shows 3 or more continents and island chains; no land looks like a round noise blob.
2. Mountain ranges are long and narrow (length at least 5 times width), follow plate edges, 20 to 200 km long.
3. Ocean trenches run parallel to a coast or island arc; mid-ocean ridges cross open sea.
4. At least one rift valley: parallel walls, flat floor, long narrow lakes.
5. Volcanoes sit in lines along boundaries or as a hotspot chain that ages in one direction.
6. Continents have old low interiors and young high edges, not the same roughness everywhere.

### Terrain
1. From any peak, at least three ridge layers are visible at different distances.
2. Plains are truly flat: under 4 blocks of change over 500, across areas of several km.
3. Major ranges reach 800 to 1,800; rare peaks above that.
4. Cliffs: faces 50 to 400 high, broken into bands, with scree below at about 35 degrees.
5. Shapes vanilla lacks: tepui and mesa with sheer rims, escarpments 10 km or longer, horns and knife ridges,
   sea stacks, arches, hoodoos, calderas, eroded volcanic cones with radial gullies.
6. Overhangs exist but rest on something. No unsupported floating rock in an Earth-like profile.
7. There is detail at 8, 64 and 512 blocks on every slope. No 100-block face of identical one-block stairs.
8. No contour-line banding on smooth hills.
9. Each 3 km square has one landmark that differs in height or shape from its surroundings.
10. No two spires, stacks or cones in one view share height and outline; spacing is irregular.

### Climate
1. The windward side of a range is wet and green, the lee side dry, visible from the ridge.
2. Snow line is a height that varies with latitude, not patches.
3. Temperature and rain change over tens of km; no desert touches snow without a mountain between.
4. Deserts sit in rain shadows, continental interiors and subtropical belts.
5. Coasts are milder than interiors at the same latitude.

### Erosion
1. Slopes drain: steepest descent reaches a river, lake or sea, with almost no random pits.
2. Ridges and gullies branch like a tree, finer toward the crest.
3. Young ranges have sharp V valleys; old ones rounded tops and wide floors.
4. Glaciated ranges have U valleys, cirques with small lakes, and hanging valleys with waterfalls.
5. Hard rock layers stand out as benches and cliffs; soft ones as gentle slopes, lined up across a valley.
6. Alluvial fans spread where a steep valley meets a plain.

### Hydrology
1. Every river runs downhill to a lake or the sea. No river starts or ends in a wall.
2. Rivers gather tributaries and widen downstream, from 2 blocks to 200 or more.
3. A river valley floor is flat and 3 to 10 widths wide in lowlands.
4. Lowland rivers meander with a wavelength of 10 to 14 widths; some loops almost close, with oxbow lakes.
5. Mountain streams are straight and steep, with rapids, waterfalls and plunge pools.
6. Big rivers end in deltas with several channels, or in estuaries.
7. Lakes are flat at their spill height and have an outlet unless in a dry basin; dry basins hold salt flats.
8. Water sits level and contained: no hanging water, no staircase rivers.
9. Braided gravel rivers below glaciers.
10. Where land is too high for a surface river to pass, it goes underground and comes out the other side.

### Geology
1. A cliff shows layered rock; the same layers continue on the opposite valley wall.
2. Layers tilt and fold near ranges, lie flat on plains, and break at faults.
3. Granite cores, sedimentary basins and volcanic basalt each have a different look and shape.
4. Limestone country has karst: sinkholes, towers, disappearing rivers.
5. Lava flows form columns, tongues down the cone and tubes, not square pools.
6. Rock type changes the slope: granite domes, sandstone walls, shale slopes.

### Soil
1. Slopes above about 40 degrees show bare rock; scree and gravel collect below.
2. Floodplains have deep dark soil; ridges thin stony soil.
3. Surface blocks blend over 10 or more blocks: no straight material borders, no checkerboards.
4. Beaches are sand or shingle by coast type, and absent at cliffs.
5. Wet hollows hold mud and peat.

### Biomes
1. A biome follows from climate, rock, soil and water; the inspector can say why.
2. Biome patches are 500 blocks to tens of km, with transition zones 50 to 300 wide.
3. A map at 10 km scale shows bands and gradients, never confetti.
4. Each biome is recognisable in one screenshot by one dominant shape and palette.
5. Vertical zones on tall ranges: forest, shrub, meadow, rock, snow.
6. In-between places exist as their own look: forest edge, marsh, scrub, dunes.

### Caves
1. Caves follow rock: long karst passages in limestone, tubes in basalt, fracture slots in granite.
2. Passages connect into systems with a way in from the surface at springs, sinkholes and hillsides.
3. Rare great chambers 100 to 400 across with flat floors, lakes and collapsed skylights.
4. Underground rivers enter at one place and resurface at another.
5. Each depth band looks different, down to -2032.
6. Most of the surface is unbroken; a cave mouth is a find, not a hole every 30 blocks.

### Minerals
1. Ore lies in shapes with causes: tilted seams, veins along faults, placer gravel in river bends.
2. A cliff or ravine can show an outcrop that leads to the deposit.
3. Deposits are large and sparse; a survey of one region tells you something about the next.
4. Each ore belongs to named rock types; an ore map lines up with the geology map.
5. Another mod's ore is placed too, its total per area stays within that mod's intent, and what cannot be
   placed is reported.

### Vegetation
1. Forests have canopy, shrub and floor layers, plus clearings 20 to 100 wide.
2. Tree height varies by at least a factor of 2 within a stand.
3. Fallen trunks, stumps and boulders appear often enough to see several from one spot in old forest.
4. Trees thin and shrink toward the tree line, ragged and higher in sheltered gullies.
5. Gallery forest lines rivers in dry country.
6. Plants clump by moisture and aspect: no even scatter, no perfect cubes of leaves.
7. Open ground stays open enough to see the landform.

### Ecosystems
1. Wetlands, reeds and water animals appear where water actually collects.
2. Salt marsh or mangrove on sheltered warm coasts; dunes with grass on exposed sandy ones.
3. Disturbance shows: burn patches, landslide scars, windthrow, regrowth.
4. Animal ranges follow habitat size; big animals need big areas.
5. Reefs, kelp and bare sand on the seabed follow depth, temperature and current.

### Civilizations
1. Settlements sit at fords, confluences, harbours, springs, cliff feet and ore, not on a grid.
2. Roads follow valleys and passes, switchback on slopes and bridge rivers at narrow points.
3. Fields lie on flat fertile ground near villages; terraces on slopes in wet hills.
4. Spacing: villages 1 to 3 km apart in good land, a town every 10 to 20 km, empty wild land elsewhere.
5. Ruins sit where the reason for a town failed: a shifted river, a spent mine.
6. A city's outline follows its site (river bank, ridge, bay), never a circle or a square.

### Structures
1. Buildings adapt to slope with foundations, steps and retaining walls; none float or bury a door.
2. Assembled from parts, with rooms of distinct purpose, so two of a kind differ in plan and height.
3. Materials and roof shapes come from local rock, wood and climate.
4. Large ruins and towers are visible from 500 or more blocks and reward the walk.
5. Dungeons connect to the caves and water around them.

## Beyond them

Shapes that need kilometres of height. Most of these mods live inside a few hundred blocks; the tallest we saw
reached about 1,800, and Cubic Chunks had the range but no landforms to fill it. Vein has -2032 to 2032, and
+-30000 in colossal profiles.

1. A 3 km mountain face seen from a valley floor near sea level, with five climate belts on it.
2. A canyon 1,500 deep and 10 km wide with a dozen rock layers, and buttes inside it that are mountains.
3. An ocean floor with real depth: shelf, slope, submarine canyons, abyssal plain and a trench below -1,800.
4. A volcanic island and a flat-topped seamount rising 3 km from the seabed, mostly under water.
5. A plateau at 1,500 with its own rivers that leave the edge in one 800-block waterfall.
6. A rift deeper than sea level holding a lake hundreds of blocks deep.
7. An ice sheet 500 thick with crevasses, bare peaks poking through, and tunnels under it.
8. Cave shafts 1,000 deep opening into chambers far under a mountain.
9. Colossal only: mountains above the weather with dead rock summits, trenches that reach a lava ocean,
   world-scale chasms, sky shelves held up by pillars.

## Sources

Mod pages read: `https://modrinth.com/mod/<name>` for tectonic, terralith, lithosphere, still-life,
larion-worldgen, big-globe, continents, wwoo, expanded-ecosphere, geophilic, regions-unexplored, nullscape,
incendium, terrafirmacraft, towns-and-towers, yungs-better-strongholds, yungs-better-dungeons.

- TerraFirmaCraft worldgen docs: <https://terrafirmacraft.github.io/Documentation/1.21.x/worldgen/world-preset>
- Cubic Chunks: <https://github.com/OpenCubicChunks/CubicChunks>, <https://modrinth.com/mod/cwg>
- Lost Cities: <https://www.curseforge.com/minecraft/mc-mods/the-lost-cities>
- TerraForged (third party): <https://www.curseforge.com/minecraft/mc-mods/terraforged>
- Hytale:
  <https://hytalemodding.dev/en/docs/official-documentation/worldgen/worldgen-tutorial/world-generation-concepts>
- YouTube ids above open as `https://www.youtube.com/watch?v=<id>`.
