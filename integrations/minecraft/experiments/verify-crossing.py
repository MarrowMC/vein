"""Check the Java 26.1.2 Anvil save against the exported Blood route. Requires nbtlib."""
import io
import itertools
import json
import math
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


def verify_ride():
    """With --ride, compare the saved per-tick cart positions to both ordered tracks."""
    storage = Path(save) / "data/crossing/command_storage.dat"
    trial = nbtlib.load(storage)["data"]["contents"]["trial"]
    # Each row emits west then east, in increasing route order on each track.
    tracks = {"north": [], "south": []}
    for z, group in itertools.groupby(route["rails"], key=lambda rail: rail[2]):
        row = list(group)
        assert len(row) in (2, 4, 6), (z, row)
        half = len(row) // 2
        tracks["north"].extend(row[:half])
        tracks["south"].extend(row[half:])
    tracks["north"].reverse()
    result = {}
    for name, track in tracks.items():
        index = -1
        previous = None
        heading = None
        total_turn = 0.0
        peak_turn = 0.0
        for tick, sample in enumerate(trial[name]):
            pos = tuple(map(float, sample))
            if previous is not None and math.dist(previous, pos) > 1:
                raise ValueError((name, tick, "discontinuous motion", previous, pos))
            if previous is not None:
                dx, dz = pos[0] - previous[0], pos[2] - previous[2]
                if math.hypot(dx, dz) > 0.01:
                    angle = math.degrees(math.atan2(dx, dz))
                    if heading is not None:
                        turn = abs(math.remainder(angle - heading, 360))
                        total_turn += turn
                        peak_turn = max(peak_turn, turn)
                    heading = angle
            previous = pos
            cell = math.floor(pos[0]), math.floor(pos[2])
            if index < 0 or cell != (track[index][0], track[index][2]):
                index += 1
            x, y, z, _, shape = track[index]
            if cell != (x, z) or abs(pos[1] - y) > (1.1 if shape.startswith("ascending") else 0.2):
                raise ValueError((name, tick, pos, track[index]))
            if index == len(track) - 1:
                result[name] = dict(rails=index + 1, ticks=tick,
                                    total_turn_deg=round(total_turn, 2),
                                    peak_turn_deg=round(peak_turn, 2))
                break
        else:
            raise ValueError((name, "incomplete ride", index + 1, len(track)))
    return result


wrong, rotated, obstructed, unpowered = [], [], [], []
for x, y, z, kind, shape in route["rails"]:
    actual, facing = block(x, y, z)
    if actual != kind:
        wrong.append((x, y, z, kind, actual))
    elif shape != facing:
        rotated.append((x, y, z, shape, facing))
    elif kind == "powered_rail" and entry_at(x, y, z)["Properties"]["powered"] != "true":
        unpowered.append((x, y, z))
    for dy in (1, 2):
        above = block(x, y + dy, z)[0]
        if above != "air":
            obstructed.append((x, y + dy, z, above))
print(json.dumps(dict(variant=variant, expected=len(route["rails"]), wrong=len(wrong),
                      rotated=len(rotated), obstructed=len(obstructed),
                      unpowered=len(unpowered), ride=verify_ride() if "--ride" in sys.argv else None,
                      examples=wrong[:4]+rotated[:4]+obstructed[:4]+unpowered[:4])))
sys.exit(int(bool(wrong or rotated or obstructed or unpowered)))
