"""Build the Chinese heading font: Noto Serif SC, weight 500, subset to the
characters the page actually uses.

Output: assets/fonts/NotoSerifSC-500-subset.woff2  (used by css/tokens.css)

Rerun whenever Chinese copy changes on the homepage or tour:

    python tools/build-cjk-subset.py [--source PATH]

Needs fonttools and brotli:  pip install fonttools brotli

Source font (SIL OFL 1.1), from the official Google Fonts repository:
    https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf
Save it as tools/.cache/NotoSerifSC-VF.ttf (default --source) or pass --source.
"""

import argparse
import pathlib
import re
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = pathlib.Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = ROOT / "tools" / ".cache" / "NotoSerifSC-VF.ttf"
OUT = ROOT / "assets" / "fonts" / "NotoSerifSC-500-subset.woff2"

# Files whose Chinese characters must be covered
SOURCES = [
    ROOT / "index.html",
    ROOT / "overview.html",
    *sorted((ROOT / "js" / "strings").glob("*zh.js")),
    *sorted((ROOT / "js" / "viz").glob("*.js")),
]

# CJK ideographs, CJK punctuation, full width forms, general punctuation
WANTED = re.compile(r"[ -⁯　-〿㐀-䶿一-鿿＀-￯]")
# Always include common full width punctuation even if not used yet
EXTRA = "，。、；：？！“”‘’（）《》〈〉【】·…—　"


def collect_text():
    chars = set(EXTRA)
    for path in SOURCES:
        if path.exists():
            chars.update(WANTED.findall(path.read_text(encoding="utf-8")))
    return "".join(sorted(chars))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", type=pathlib.Path, default=DEFAULT_SOURCE)
    ap.add_argument("--weight", type=float, default=500)
    args = ap.parse_args()
    if not args.source.exists():
        sys.exit(f"Source font not found: {args.source}\nDownload it as described at the top of this script.")

    text = collect_text()
    font = TTFont(args.source)
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": args.weight}, inplace=False)

    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.name_legacy = True
    opts.name_languages = ["*"]
    opts.notdef_outline = True
    opts.hinting = False
    sub = subset.Subsetter(options=opts)
    sub.populate(text=text)
    sub.subset(font)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    font.flavor = "woff2"
    font.save(OUT)
    print(f"{len(text)} characters -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
