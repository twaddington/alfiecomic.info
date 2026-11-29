#!/usr/bin/env python3
"""Convert the page-tagging spreadsheet export (one row per page+character) into data/pages.json."""

import argparse
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# Slugs in the sheet that don't match the official URLs
SLUG_FIXES = {
    "p-253": "p-253-3",
    "p-469-2": "p-369-2",
    "p-525": "o-525",
}

EXTRAS_ID = "x"


def chapter_title(chapter_id):
    if chapter_id == EXTRAS_ID:
        return "Extras & Interludes"
    return f"Chapter {chapter_id}"


def chapter_sort_key(chapter_id):
    if chapter_id == EXTRAS_ID:
        return (1, 0.0)
    return (0, float(chapter_id))


def convert(rows):
    pages = {}
    for row in rows:
        index = int(row["Page Index"])
        slug = row["Page"].strip()
        slug = SLUG_FIXES.get(slug, slug) or None
        page = pages.setdefault(index, {
            "index": index,
            "chapter": row["Chapter"].strip(),
            "slug": slug,
            "color": row["Color"].strip().lower() == "y",
            "characters": [],
            "mature": [],
        })
        if page["slug"] != slug or page["chapter"] != row["Chapter"].strip():
            sys.exit(f"Page index {index} has conflicting slug or chapter values")

        name = row["Character"].strip()
        if not name:
            continue
        if name not in page["characters"]:
            page["characters"].append(name)
        if row["Sex/Nudity"].strip().lower() == "y" and name not in page["mature"]:
            page["mature"].append(name)

    ordered = [pages[i] for i in sorted(pages)]
    for page in ordered:
        if not page["mature"]:
            del page["mature"]

    chapter_ids = sorted({p["chapter"] for p in ordered}, key=chapter_sort_key)
    chapters = [{"id": c, "title": chapter_title(c)} for c in chapter_ids]
    return {"chapters": chapters, "pages": ordered}


def dump(data):
    # One chapter/page per line so the file stays scannable and diffs stay small
    def line(obj):
        return json.dumps(obj, ensure_ascii=False)

    chapters = ",\n".join(f"    {line(c)}" for c in data["chapters"])
    pages = ",\n".join(f"    {line(p)}" for p in data["pages"])
    return f'{{\n  "chapters": [\n{chapters}\n  ],\n  "pages": [\n{pages}\n  ]\n}}\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("-o", "--out", type=Path, default=ROOT / "data" / "pages.json")
    args = parser.parse_args()

    with args.csv.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    data = convert(rows)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(dump(data), encoding="utf-8")

    pairs = sum(len(p["characters"]) for p in data["pages"])
    flags = sum(len(p.get("mature", [])) for p in data["pages"])
    print(f"{len(rows)} rows -> {len(data['pages'])} pages, {pairs} page/character pairs, "
          f"{flags} 18+ flags, {len(data['chapters'])} chapters -> {args.out}")


if __name__ == "__main__":
    main()
