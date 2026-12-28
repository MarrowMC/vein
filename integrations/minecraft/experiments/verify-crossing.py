"""Check the Java 26.1.2 Anvil save against the exported Blood route. Requires nbtlib."""
import io
import json
import sys
import zlib
from functools import lru_cache
from pathlib import Path
import nbtlib

save, manifest, variant = sys.argv[1:4]
route = json.loads(Path(manifest).read_text())[variant]
region = Path(save) / "dimensions/minecraft/overworld/region"


@lru_cache(maxsize=24)
def sections(cx, cz):
    with (region / f"r.{cx//32}.{cz//32}.mca").open("rb") as stream:
        stream.seek(((cx % 32) + (cz % 32) * 32) * 4)
        offset = int.from_bytes(stream.read(3), "big")
        assert offset, (cx, cz)
        stream.seek(offset * 4096)
        length = int.from_bytes(stream.read(4), "big")
        assert stream.read(1) == b"\x02"
        chunk = nbtlib.File.parse(io.BytesIO(zlib.decompress(stream.read(length - 1))))
        return {int(s["Y"]): s["block_states"] for s in chunk["sections"] if "block_states" in s}


def entry_at(x, y, z):
    states = sections(x // 16, z // 16)[y // 16]
    palette = states["palette"]
    index = 0
    if len(palette) > 1:
        bits = max(4, (len(palette) - 1).bit_length())
        per_long = 64 // bits
        offset = ((y % 16) * 16 + z % 16) * 16 + x % 16
        word = int(states["data"][offset // per_long])
        index = (word >> (bits * (offset % per_long))) & ((1 << bits) - 1)
    return palette[index]


def block(x, y, z):
    entry = entry_at(x, y, z)
    return str(entry["Name"]).split(":")[-1], str(entry.get("Properties", {}).get("shape", ""))


wrong, rotated, obstructed = [], [], []
for x, y, z, kind, shape in route["rails"]:
    actual, facing = block(x, y, z)
    if actual != kind:
        wrong.append((x, y, z, kind, actual))
    elif shape != facing:
        rotated.append((x, y, z, shape, facing))
    for dy in (1, 2):
        above = block(x, y + dy, z)[0]
        if above != "air":
            obstructed.append((x, y + dy, z, above))
print(json.dumps(dict(variant=variant, expected=len(route["rails"]), wrong=len(wrong),
                      rotated=len(rotated), obstructed=len(obstructed),
                      examples=wrong[:4]+rotated[:4]+obstructed[:4])))
sys.exit(int(bool(wrong or rotated or obstructed)))
