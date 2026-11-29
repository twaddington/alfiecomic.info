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
| `images/characters/` | Portrait crops (400×400 JPEG). |
| `scripts/check_data.py` | Data validator. |
| `scripts/csv_to_json.py` | Converts a spreadsheet export into `pages.json`. |

## Editing the data

Each page in `data/pages.json` is one line:

```json
{"index": 5, "chapter": "1", "slug": "p5-2", "color": false, "characters": ["Alfie", "Melly"], "mature": ["Alfie", "Melly"]}
```

- `index`: reading order. Extras are mixed in between chapters, so this is what orders everything.
- `chapter`: must match an `id` in the `chapters` list at the top of the file. Edit `title` there to rename a chapter.
- `slug`: the official page's URL slug, so the page lives at `https://buttsmithy.com/archives/comic/<slug>`. Use `null` if there isn't one.
- `color`: `true` for color pages.
- `characters`: everyone on the page.
- `mature`: the characters in an 18+ (sex/nudity) scene on this page. Leave it out when there are none. Incidental nudity doesn't count.

To add a character profile, add an entry to `data/characters.json`. `name` must match the name used in `pages.json`, and `slug` is used in the profile URL (`character.html?c=<slug>`). Set `"draft": false` once a bio has been reviewed.

After editing, run the validator. Pass the scraper's `archive.txt` to also check slugs against the real comic:

```sh
python3 scripts/check_data.py --archive /path/to/archive.txt
```

If you tag pages in a spreadsheet instead, export it with the columns `Chapter, Page Index, Page, Character, Sex/Nudity, Color` (one row per page and character) and convert it:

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

## License

The source code and data are released under the [MIT License](LICENSE). This doesn't cover anything in `images/`: Alfie, its characters, and all artwork are © InCase. No rights to them are granted.
