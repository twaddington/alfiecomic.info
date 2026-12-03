#!/usr/bin/env python3
"""Sanity-check data/pages.json, data/characters.json and data/scenes.json. Optionally compare slugs against the scraper's archive.txt."""

import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def load_archive_slugs(path):
    slugs = []
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.strip():
            page_url = line.split(",")[0].strip()
            slugs.append(page_url.rstrip("/").rsplit("/", 1)[-1])
    return slugs


def check(data, characters, scenes, archive):
    problems = []

    def report(msg):
        problems.append(msg)

    chapter_ids = [c["id"] for c in data["chapters"]]
    if len(chapter_ids) != len(set(chapter_ids)):
        report("Duplicate chapter ids")

    seen_index = set()
    slug_indexes = defaultdict(list)
    names = set()
    last = 0
    for page in data["pages"]:
        i = page["index"]
        if i in seen_index:
            report(f"index {i}: duplicate page index")
        if i < last:
            report(f"index {i}: out of order")
        seen_index.add(i)
        last = i

        if page["chapter"] not in chapter_ids:
            report(f"index {i}: unknown chapter {page['chapter']!r}")
        if page["slug"]:
            slug_indexes[page["slug"]].append(i)
        else:
            report(f"index {i}: no slug (won't link to buttsmithy.com)")
        if not page["characters"]:
            report(f"index {i}: no characters tagged")
        if page.get("mature", True) is not True:
            report(f"index {i}: mature should be true or left out, not {page['mature']!r}")
        names.update(page["characters"])

    for slug, indexes in slug_indexes.items():
        if len(indexes) > 1:
            report(f"slug {slug}: used at page indexes {indexes}")

    first_index = {}
    for page in data["pages"]:
        first_index.setdefault(page["slug"], page["index"])
    last = 0
    for scene in scenes:
        i = first_index.get(scene["start"])
        if i is None:
            report(f"scene {scene['start']}: no page with that slug")
        elif i < last:
            report(f"scene {scene['start']}: out of reading order")
        else:
            last = i

    profiled = {c["name"] for c in characters}
    for name in sorted(names - profiled):
        report(f"character {name}: no profile in characters.json")
    for c in characters:
        if c["name"] not in names:
            report(f"character {c['name']}: has a profile but isn't tagged on any page")
        portrait = c.get("portrait")
        if portrait and not (ROOT / portrait).is_file():
            report(f"character {c['name']}: portrait {portrait} is missing")

    if archive:
        archive_set = set(archive)
        for slug in slug_indexes:
            if slug not in archive_set:
                report(f"slug {slug}: not in archive")
        tagged = set(slug_indexes)
        last_tagged = max((archive.index(s) for s in tagged if s in archive_set), default=-1)
        skipped = [s for s in archive[:last_tagged] if s not in tagged]
        if skipped:
            report(f"archive pages skipped between tagged pages: {skipped}")
        untagged = len(archive) - last_tagged - 1
        if untagged > 0:
            report(f"{untagged} archive pages after {archive[last_tagged]} aren't tagged yet")

    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pages", type=Path, nargs="?", default=ROOT / "data" / "pages.json")
    parser.add_argument("--characters", type=Path, default=ROOT / "data" / "characters.json")
    parser.add_argument("--scenes", type=Path, default=ROOT / "data" / "scenes.json")
    parser.add_argument("--archive", type=Path, help="archive.txt from the scraper")
    args = parser.parse_args()

    data = json.loads(args.pages.read_text(encoding="utf-8"))
    characters = []
    if args.characters.is_file():
        characters = json.loads(args.characters.read_text(encoding="utf-8"))
    scenes = json.loads(args.scenes.read_text(encoding="utf-8")) if args.scenes.is_file() else []
    archive = load_archive_slugs(args.archive) if args.archive else None

    problems = check(data, characters, scenes, archive)
    for p in problems:
        print(p)
    print(f"{len(problems)} problem(s), {len(data['pages'])} pages checked")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
