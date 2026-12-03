# alfiecomic.info

Alfiecomic.info is an unofficial fan site for the webcomic [Alfie](https://buttsmithy.com/) by InCase. Look up characters and find the chapters, pages and 18+ scenes they appear in. Every result links to the page on buttsmithy.com. The site hosts no comic pages, only small SFW character portraits.

It's plain HTML, CSS and vanilla JS with no build step or dependencies.

## Run locally

The pages load JSON with `fetch`, so they need to be served rather than opened as files:

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Layout

| Path | What it is |
| --- | --- |
| `index.html`, `character.html`, `search.html` | The pages. The header and footer are repeated in each one. |
| `assets/data.js` | Loads the data and holds the shared logic: filtering, grouping pages into scenes, official URLs. |
| `assets/ui.js` | DOM helpers and shared components (cards, result rows). |
| `assets/*.js` | One script per page. |
| `data/pages.json` | Which characters are on which page. **This is the source of truth.** |
| `data/characters.json` | Character profiles: name, role, bio, portrait. |
| `data/scenes.json` | One-line scene descriptions, shown in the Scenes view. |
| `images/characters/` | Portrait crops (400×400 JPEG). |
| `images/thumbs/` | Pixelated page thumbnails, one PNG per page. |
| `data/thumbs.json` | Which pages have a thumbnail. Written by `make_thumbs.py`. |
| `scripts/check_data.py` | Data validator. |
| `scripts/csv_to_json.py` | Converts a spreadsheet export into `pages.json`. |
| `scripts/make_thumbs.py` | Makes the page thumbnails from a local copy of the comic. |

## Editing the data

Each page in `data/pages.json` is one line:

```json
{"index": 5, "chapter": "1", "slug": "p5-2", "color": false, "characters": ["Alfie", "Melly"], "mature": true}
```

- `index`: reading order. Extras are mixed in between chapters, so this is what orders everything.
- `chapter`: must match an `id` in the `chapters` list at the top of the file. Edit `title` there to rename a chapter, and `summary` to change the blurb on its card.
- `slug`: the official page's URL slug, so the page lives at `https://buttsmithy.com/archives/comic/<slug>`. Use `null` if there isn't one.
- `color`: `true` for color pages.
- `characters`: everyone on the page.
- `mature`: `true` when the page shows sex or nudity. Leave it out otherwise. It applies to the whole page, so every character on it shows up when searching for their 18+ pages.

Scene descriptions live in `data/scenes.json`, one per line in reading order:

```json
{"start": "p-161", "summary": "Alfie and Marco sleep together for the first time…", "draft": true}
```

A scene starts at the page with that `start` slug and runs until the next scene starts in the same chapter. The Scenes view splits results at these boundaries and shows the summary under each one.

Chapter summaries, scene descriptions and bios all show a "draft" tag until you set `"draft": false` (or remove it).

To add a character profile, add an entry to `data/characters.json`. `name` must match the name used in `pages.json`, and `slug` is used in the profile URL (`character.html?c=<slug>`). Set `"draft": false` once a bio has been reviewed.

After editing, run the validator. Pass the scraper's `archive.txt` to also check slugs against the real comic:

```sh
python3 scripts/check_data.py --archive /path/to/archive.txt
```

If you tag pages in a spreadsheet instead, export it with the columns `Chapter, Page Index, Page, Character, Sex/Nudity, Color` (one row per page and character) and convert it. A `y` under `Sex/Nudity` on any of a page's rows marks the whole page 18+.

```sh
python3 scripts/csv_to_json.py export.csv
```

This overwrites `data/pages.json`, so don't mix it with hand edits to the JSON.

## Portraits

Portraits are square crops from SFW panels. The `portraitSource` field in `characters.json` records which page each one came from. To make one with macOS's `sips`:

```sh
sips -c <size> <size> --cropOffset <y> <x> page.jpg --out images/characters/name.jpg
sips -Z 400 images/characters/name.jpg
```

## Page thumbnails

The Thumbs view shows a tiny pixelated version of each page, so readers can tell pages apart without seeing any detail. Each thumbnail is the page averaged down to a 30-block-wide grid of colors and saved at that size, about 3KB, and the browser scales it up with hard pixel edges. 18+ and regular pages get the same treatment.

They're made from a local folder of the comic's pages, named `Alfie_NNNN_<slug>.jpg`. Every page in `pages.json` needs a matching image there. You'll also need [ImageMagick](https://imagemagick.org/) (`magick`).

```sh
python3 scripts/make_thumbs.py /path/to/comic/pages
```

This makes a thumbnail for any page that doesn't have one yet and rewrites `data/thumbs.json`. Pages listed there get a thumbnail on the site; the rest show an empty box. Run it again after adding pages to `pages.json`.

Options:

- `--force` remakes every thumbnail, for example after changing the look.
- `--character <name>` only does pages with that character. Repeat it for more than one.
- `--out <dir>` writes somewhere other than `images/thumbs/`.

To change how much detail shows, edit `BLOCKS` at the top of the script (more blocks means more detail), then run it with `--force`.

## License

The source code and data are released under the [MIT License](LICENSE). This doesn't cover anything in `images/`: Alfie, its characters, and all artwork are © InCase. No rights to them are granted.
