#!/usr/bin/env python3
"""Add a ?v=<hash> to every script, stylesheet and data file URL so browsers fetch
fresh copies after a deploy instead of mixing new pages with old cached files.

The hash comes from the contents of assets/ and data/, so it only changes when
one of them does, and running this again with nothing changed is a no-op. Run it
before deploying. The pre-commit hook in .githooks/ runs it for you.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VERSIONED = re.compile(r"""((?:assets/|data/|\./)[\w.-]+\.(?:js|css|json))(?:\?v=\w+)?(?=["'])""")


def main():
    sources = sorted([*ROOT.glob("assets/*.js"), *ROOT.glob("assets/*.css"), *ROOT.glob("data/*.json")])
    digest = hashlib.sha256()
    for path in sources:
        # Ignore the stamps themselves, or the hash would change every run
        digest.update(VERSIONED.sub(r"\1", path.read_text()).encode())
    version = digest.hexdigest()[:8]

    targets = [*ROOT.glob("*.html"), *ROOT.glob("characters/*.html"), ROOT / "scripts" / "character_template.html",
               *ROOT.glob("assets/*.js")]
    changed = []
    for path in targets:
        text = path.read_text()
        stamped = VERSIONED.sub(rf"\1?v={version}", text)
        if stamped != text:
            path.write_text(stamped)
            changed.append(path.relative_to(ROOT))
    # Changed paths go to stdout so the pre-commit hook can stage them
    if changed:
        print(f"v={version}, updated {len(changed)} file(s)", file=sys.stderr)
    for path in changed:
        print(path)


if __name__ == "__main__":
    main()
