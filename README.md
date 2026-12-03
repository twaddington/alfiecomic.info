# alfiecomic.info

Alfiecomic.info is an unofficial fan site for [Alfie](https://buttsmithy.com/), a fantasy webcomic by InCase that ran from 2014 to 2025. Look up characters and find the chapters, pages and scenes they appear in.

The site hosts no comic pages. The only images are a few banner panels, SFW character portraits and pixelated page thumbnails.

It's plain HTML, CSS and vanilla JS with no build step or dependencies.

## Run locally

The pages load JSON with `fetch`, so they need to be served rather than opened as files.

```sh
python3 -m http.server
```

Then open http://localhost:8000.

## Layout

| Path | What it is |
| --- | --- |
| `index.html`, `character.html`, `search.html` | The pages. Each one repeats the header and footer. |
| `assets/data.js` | Loads the data and holds the shared logic for filtering, scenes and official URLs. |
| `assets/ui.js` | DOM helpers and shared components like cards and result rows. |
| `assets/*.js` | One script per page. |
| `data/pages.json` | Chapters and the characters on each page. **This is the source of truth.** |
| `data/characters.json` | Character profiles. |
| `data/scenes.json` | Scene summaries shown in the Scenes view. |
| `images/characters/` | Portraits, 400×400 JPEG and WebP. |
| `images/banners/` | Home page banners, one picked at random on each visit. |
| `images/thumbs/` | Page thumbnails, PNG and WebP. |
| `scripts/check_data.py` | Data validator. |
| `scripts/make_thumbs.py` | Makes page thumbnails from a local copy of the comic. |

## Pages

Each page in `data/pages.json` is one line.

```json
{"index": 5, "chapter": "1", "slug": "p5-2", "color": false, "characters": ["Alfie", "Melly"], "mature": true}
```

- `index` is the reading order. Extras sit between chapters, so this is what orders everything.
- `chapter` must match an `id` in the `chapters` list at the top of the file. Each chapter there also has the `title` and `summary` shown on its card.
- `slug` is the official page's URL slug, so the page lives at `https://buttsmithy.com/archives/comic/<slug>`.
- `color` is `true` for color pages.
- `characters` lists everyone on the page, including bystanders.
- `mature` is `true` when the page shows sex or nudity. Leave it out otherwise. It covers the whole page, so everyone on it shows up in their 18+ results.

## Scenes

Scene summaries live in `data/scenes.json`, one per line in reading order.

```json
{"start": "p-155", "summary": "Marco shows Alfie his sword, and they sleep together for the first time."}
```

A scene starts at its `start` page and runs until the next scene starts in the same chapter. The Scenes view splits results at these boundaries and shows the summary under each one. Extras don't have scenes.

Keep summaries to one short sentence about what happens, with no extra exposition.

## Characters

To add a character, add an entry to `data/characters.json`. `name` must match the name used in `pages.json`, and `slug` becomes the profile URL (`character.html?c=<slug>`).

- `fullName` is the profile heading.
- `role` is the short tagline under the name.
- `bio` should open by saying who the character is. Leave out spoilers, sex and physical descriptions, and anything the profile already shows, like who they're often seen with.

## Checking your changes

Run the validator after editing. Pass the scraper's `archive.txt` to also check slugs against the real comic.

```sh
python3 scripts/check_data.py --archive /path/to/archive.txt
```

## Portraits

Portraits are square crops of a character's face from SFW panels. Pick a front-facing shot from a later chapter and leave some hair and shoulders in frame. `portraitSource` in `characters.json` records which page each one came from.

To make one with ImageMagick:

```sh
magick page.jpg -crop <size>x<size>+<x>+<y> +repage -resize 400x400 -quality 88 images/characters/<slug>.jpg
magick images/characters/<slug>.jpg -quality 80 -define webp:method=6 images/characters/<slug>.webp
```

Browsers that support WebP get the `.webp`, the rest fall back to the `.jpg`, so every portrait needs both.

## Page thumbnails

The Thumbs view shows a tiny pixelated version of each page, so readers can tell pages apart without seeing any detail. Each page is averaged down to a 30-block-wide grid and saved at that size, about 3KB. The browser scales it up with hard pixel edges. 18+ and regular pages get the same treatment.

They're made from a local folder of the comic's pages named `Alfie_NNNN_<slug>.jpg`, and need [ImageMagick](https://imagemagick.org/).

```sh
python3 scripts/make_thumbs.py /path/to/comic/pages
```

This makes a PNG and a WebP thumbnail for any page that doesn't have them yet. Every page needs one, since the site assumes they exist.

- `--force` remakes every thumbnail.
- `--character <name>` only does pages with that character. Repeat it for more than one.
- `--out <dir>` writes somewhere other than `images/thumbs/`.

To change how much detail shows, edit `BLOCKS` at the top of the script and run it again with `--force`.

## License

The source code and data are released under the [MIT License](LICENSE). This doesn't cover anything in `images/`. Alfie, its characters and all artwork are © InCase, and no rights to them are granted.
