<img src="assets/icon.svg" width="64" height="64" alt="">

# Vein

A world generation engine for Minecraft 26, written in Blood for [Marrow](https://marrowmc.com).
Cubic, deterministic, extremely tall, and built on the same public API it gives to other mods.

- [Design](docs/design.md): what Vein should become
- [Architecture](docs/architecture.md): how it is built, and what has been proven
- [AGENTS.md](AGENTS.md): rules for working in this repo

## Work on it

Needs [Blood 0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25), the version `package.lock` is pinned to, and Clang 16 or newer.

```sh
blood pkg fetch
blood test
blood check && blood lint
blood run --release vein.tool.main -- map view=relief size=512 step=16 out=out/map.png
blood run --release vein.preview.main
```

`map` draws a picture of a world from above. `vein.preview.main` serves a live map and a 3D view at http://127.0.0.1:3400.

MIT license.
