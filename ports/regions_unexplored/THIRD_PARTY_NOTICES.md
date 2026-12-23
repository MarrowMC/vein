# Regions Unexplored

**Do not publish this port yet.** Whether the MIT release covers the work made before it is not settled. See "Open question".

| | |
|---|---|
| Owner | Apollo (`Apollounknowndev`), before that UHQ_Games |
| Source | https://github.com/Apollounknowndev/RegionsUnexplored, branch `26.1-indev`, commit `b837a3817dbdbf47e6392370f1258e5de42031bb` |
| Jar | `0.7.0+beta4-neoforge-26.1`, Modrinth version `CgLkBfwk` |
| Link | https://cdn.modrinth.com/data/Tkikq67H/versions/CgLkBfwk/regions-unexplored-0.7.0%2Bbeta4-neoforge-26.1.jar |
| sha256 | `a4be3aa0c3e0474b943860cd0c51fa0469c5ea1f717fe12cebd5e054f001758c` |
| Licence | MIT, Copyright (c) 2026 Apollo. `LICENSE` here is the file from branch `21.1`, added in commit `0a74d88c5bfe0df25edd8833900d277fd14e6270` on 2026-07-12 |
| Credits | Apollo, UHQ_Games, KirboSoftware, CorgiTaco, Endeavour360, voidsong-dragonfly, cech12 |

## What is in this folder

- `vein.toml` restates the mod's own list of biome places as climates and shares.
- `growth/` is Blood written after the mod's Java for its redwoods, maples, branches, fallen trees and leaf litter
  (`src/main/java/net/regions_unexplored/worldgen`, at the commit above). The open question covers it too. It was added
  in a commit of its own, so it can be taken out.

No texture, model, sound or world generation file is here. Vein reads those from a jar the player already has.

## Open question

- The original repository, `UHQ-GAMES-MODS/RegionsUnexplored`, says "All Rights Reserved" and has no licence file.
- Release 0.6+beta1 (2026-03-10) says Apollo has "taken over from the original dev UHQ". Release 0.6.2 (2026-07-12) says
  "Updated license to MIT." We found no public consent from the earlier contributors.
- Branch `26.1-indev` has no licence file. For it, MIT is stated by the jar's own metadata and by Modrinth.
- Of the jar's 1077 pictures, 1051 are the same as on branch `21.1`. The other 26 have only the jar's metadata behind them.
- The 93 sounds have no stated origin and stay out whatever the answer is.
