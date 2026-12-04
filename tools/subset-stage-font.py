"""Build the bundled, renamed OFL font subset from LXGW WenKai Regular 1.530."""
import argparse
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
web = root / "web"
sources = list(web.glob("*.js")) + [web / "index.html"]
text = "".join(p.read_text(encoding="utf-8") for p in sources)
characters = {ord(c) for c in text if not c.isspace()} | set(range(32, 127))
font = TTFont(args.source)
cmap = font.getBestCmap()
missing = characters - cmap.keys()
if missing:
    raise ValueError("Source font has no glyph for " + "".join(map(chr, sorted(missing))))
options = subset.Options()
options.flavor = "woff"
options.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14, 16, 17]
options.name_legacy = True
options.name_languages = [0x409]
builder = subset.Subsetter(options=options)
builder.populate(unicodes=characters)
builder.subset(font)
names = {1: "Theatre Kai", 2: "Regular", 3: "TheatreKai-1.530-Subset",
         4: "Theatre Kai Regular", 6: "TheatreKai-Regular", 16: "Theatre Kai", 17: "Regular"}
for entry in font["name"].names:
    if entry.nameID in names:
        entry.string = names[entry.nameID].encode(entry.getEncoding())
font.flavor = "woff"
target = web / "assets" / "fonts" / "theatre-kai.woff"
font.save(target)
actual = TTFont(target).getBestCmap()
assert characters <= actual.keys()
print(f"Verified {len(characters)} characters in {target.name}, {target.stat().st_size} bytes")
