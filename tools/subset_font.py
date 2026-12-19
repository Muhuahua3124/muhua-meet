"""Build a small, self-hosted Noto Serif SC subset for muhua-meet."""
from pathlib import Path
import sys

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset

ROOT = Path(__file__).resolve().parent.parent
SRC_FONT = Path(r"C:\Windows\Fonts\NotoSerifSC-VF.ttf")
OUT_DIR = ROOT / "public" / "fonts"

chars = set(chr(c) for c in range(32, 127))
extra = "　、。，．·；：？！…—～《》〈〉「」『』【】（）〔〕·—－％＋×÷＝°©®™↑↓←→★☆✦✧◆◇●○"
chars.update(extra)

for pattern in ("src/**/*.vue", "src/**/*.js", "index.html"):
    for path in ROOT.glob(pattern):
        chars.update(path.read_text(encoding="utf-8"))

text = "".join(sorted(chars))
print("glyph chars:", len(text))

for weight in (300, 400):
    font = TTFont(SRC_FONT)
    instantiateVariableFont(font, {"wght": weight}, inplace=True)
    options = subset.Options()
    options.flavor = "woff2"
    options.with_zopfli = False
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(text=text)
    subsetter.subset(font)
    out = OUT_DIR / f"noto-serif-sc-{weight}.woff2"
    font.flavor = "woff2"
    font.save(out)
    print(out.name, round(out.stat().st_size / 1024), "KB")
