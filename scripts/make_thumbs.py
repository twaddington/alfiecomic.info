#!/usr/bin/env python3
"""Make pixelated page thumbnails from the local comic archive.

Each page is averaged down to a tiny grid of colored blocks and saved at that
size, so the files never hold real page detail. The site scales them up with hard
pixel edges for a mosaic look. The same treatment is used for every page.
Each thumbnail is saved as a PNG and a
smaller WebP; browsers that support WebP get that one. Needs ImageMagick (`magick`).
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCKS = 30  # blocks across the page; lower means blockier


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path, help="folder of Alfie_NNNN_<slug>.jpg pages")
    parser.add_argument("--character", action="append", help="only pages with this character (repeatable)")
    parser.add_argument("--out", type=Path, default=ROOT / "images" / "thumbs")
    parser.add_argument("--force", action="store_true", help="redo thumbnails that already exist")
    args = parser.parse_args()

    pages = json.loads((ROOT / "data" / "pages.json").read_text())["pages"]
    if args.character:
        pages = [p for p in pages if set(args.character) & set(p["characters"])]

    files = {}
    for f in args.archive.iterdir():
        m = re.match(r"Alfie_\d+_(.+)\.jpg$", f.name)
        if m:
            files[m.group(1)] = f

    args.out.mkdir(parents=True, exist_ok=True)
    made = skipped = 0
    for page in pages:
        out = args.out / f"{page['slug']}.png"
        webp = out.with_suffix(".webp")
        if out.exists() and webp.exists() and not args.force:
            skipped += 1
            continue
        src = files.get(page["slug"])
        if not src:
            print(f"no archive image for {page['slug']}", file=sys.stderr)
            continue
        subprocess.run(["magick", str(src), "-scale", f"{BLOCKS}x", "-strip", str(out)], check=True)
        # Sharp YUV keeps neighboring blocks from bleeding color into each other
        subprocess.run(["magick", str(out), "-quality", "90", "-define", "webp:use-sharp-yuv=true", str(webp)], check=True)
        made += 1
    print(f"{made} made, {skipped} already existed -> {args.out}")


if __name__ == "__main__":
    main()
