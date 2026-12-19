#!/usr/bin/env python3
"""Write a static profile page for each character, plus sitemap.xml.

Each page at characters/<slug>.html has the character's name, role, bio,
portrait and link preview tags baked in, so crawlers and link previews see them
without running JavaScript. The page count, stats and appearances still load in
the browser from the data files. Run this after editing data/characters.json.
"""
import json
import re
import html
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://www.alfiecomic.info"
TEMPLATE = Path(__file__).with_name("character_template.html")
OFFICIAL = "https://buttsmithy.com/archives/comic/"


# Leaves apostrophes alone since every attribute uses double quotes
def escape(text):
    return html.escape(text, quote=False).replace('"', "&quot;")


# Same as pageLabel in assets/data.js
def page_label(slug):
    numbered = re.fullmatch(r"[po]-?(\d+(?:-\d+)?)", slug)
    if numbered:
        return f"p.{numbered[1]}"
    if slug.isdigit():
        return f"p.{slug}"
    return re.sub(r"\b\w", lambda m: m[0].upper(), slug.replace("-", " "))


def portrait_html(profile):
    name = escape(profile["name"])
    if not profile.get("portrait"):
        return f'        <div class="portrait placeholder large" aria-hidden="true">{name[0]}</div>'
    jpg = escape(profile["portrait"])
    webp = escape(re.sub(r"\.jpe?g$", ".webp", profile["portrait"]))
    picture = (f'<picture><source srcset="{webp}" type="image/webp">'
               f'<img class="portrait large" src="{jpg}" alt="{name}" width="400" height="400"></picture>')
    source = profile.get("portraitSource")
    if not source:
        return f"        {picture}"
    label = escape(page_label(source))
    return (f'        <a class="portrait-link" href="{OFFICIAL}{escape(source)}" target="_blank" rel="noopener" title="From {label} on buttsmithy.com">\n'
            f"          {picture}\n"
            f'          <span class="portrait-overlay" aria-hidden="true">View page<strong>{label} ↗</strong></span>\n'
            f"        </a>")


def render(template, profile):
    slug = profile["slug"]
    bio = profile.get("bio")
    description = bio or f"{profile['name']} from Alfie, a fantasy webcomic by InCase."
    og_image = ""
    if profile.get("portrait"):
        image = escape(f"{SITE}/{profile['portrait']}")
        og_image = "\n".join([
            f'  <meta property="og:image" content="{image}">',
            '  <meta property="og:image:width" content="400">',
            '  <meta property="og:image:height" content="400">',
        ])
    values = {
        "slug": escape(slug),
        "name": escape(profile["name"]),
        "heading": escape(profile.get("fullName") or profile["name"]),
        "role": escape(profile.get("role", "")),
        "description": escape(description),
        "url": escape(f"{SITE}/characters/{slug}.html"),
        "og_image": og_image,
        "portrait": portrait_html(profile),
        "search_url": escape("search.html?" + urlencode({"c": profile["name"]})),
        "bio": f'      <p class="bio">{escape(bio)}</p>' if bio else '      <p class="bio empty">No bio yet.</p>',
    }
    return re.sub(r"\{\{(\w+)\}\}", lambda m: values[m[1]], template)


def sitemap(profiles):
    urls = [f"{SITE}/", f"{SITE}/search.html"] + [f"{SITE}/characters/{p['slug']}.html" for p in profiles]
    entries = "\n".join(f"  <url><loc>{escape(u)}</loc></url>" for u in urls)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            f"{entries}\n</urlset>\n")


def main():
    profiles = json.loads((ROOT / "data" / "characters.json").read_text())
    template = TEMPLATE.read_text()
    for profile in profiles:
        out = ROOT / "characters" / f"{profile['slug']}.html"
        out.parent.mkdir(exist_ok=True)
        out.write_text(render(template, profile))
    (ROOT / "sitemap.xml").write_text(sitemap(profiles))
    print(f"Wrote {len(profiles)} character pages and sitemap.xml")

    known = {p["slug"] for p in profiles}
    for page in sorted((ROOT / "characters").glob("*.html")):
        if page.stem not in known:
            print(f"characters/{page.name} has no profile anymore, delete it if it's not needed")


if __name__ == "__main__":
    main()
