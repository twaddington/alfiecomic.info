import { loadData, groupScenes, isMature, officialUrl, pageLabel } from "./data.js";
import { h, portrait, officialLink, characterLink, searchUrl, sceneItem, pageItem, showError, addBackToTop } from "./ui.js";

addBackToTop();

const root = document.getElementById("profile");

function coStars(pages, name) {
  const counts = new Map();
  for (const page of pages) {
    for (const other of page.characters) {
      if (other !== name) counts.set(other, (counts.get(other) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
}

function render(data, profile) {
  const name = profile.name;
  const pages = data.pagesByCharacter.get(name) ?? [];
  const maturePages = pages.filter((p) => isMature(p, name));
  const chapterIds = new Set(pages.map((p) => p.chapter));
  const chapters = data.chapters.filter((c) => chapterIds.has(c.id));
  const firstPage = pages[0];
  const portraitSourcePage = profile.portrait && profile.portraitSource
    ? data.pages.find((p) => p.slug === profile.portraitSource)
    : null;

  document.title = `${name} · Alfiecomic.info`;

  const stats = h("dl", { class: "stats" },
    h("dt", {}, "First appearance"),
    h("dd", {}, firstPage
      ? [officialLink(firstPage), ` (${data.chapterById.get(firstPage.chapter).title})`]
      : "—"),
    h("dt", {}, "Chapters"),
    h("dd", {}, chapters.flatMap((c, i) => [i ? ", " : "", h("a", { href: searchUrl({ c: name, ch: c.id }) }, c.title.replace("Chapter ", ""))])),
    h("dt", {}, "Often seen with"),
    h("dd", {}, coStars(pages, name).flatMap(([other, n], i) => [i ? ", " : "", characterLink(data, other), ` (${n})`])),
  );

  const results = h("div");
  const heading = h("h2");
  const viewSelect = h("select", { onchange: () => renderResults() },
    h("option", { value: "pages" }, "Pages"),
    h("option", { value: "scenes" }, "Scenes"));
  const matureOnly = h("input", { type: "checkbox", onchange: () => renderResults() });
  const chapterSelect = h("select", { onchange: () => renderResults() },
    h("option", { value: "" }, "All chapters"),
    chapters.map((c) => h("option", { value: c.id }, c.title)));

  function renderResults() {
    const shown = (matureOnly.checked ? maturePages : pages)
      .filter((p) => !chapterSelect.value || p.chapter === chapterSelect.value);
    const count = `${shown.length} page${shown.length === 1 ? "" : "s"}`;
    heading.textContent = matureOnly.checked ? `18+ appearances (${count})` : `Appearances (${count})`;
    if (!shown.length) {
      results.replaceChildren(h("p", { class: "meta" }, "No matching pages."));
      return;
    }
    results.replaceChildren(...chapters
      .map((c) => ({ chapter: c, pages: shown.filter((p) => p.chapter === c.id) }))
      .filter((g) => g.pages.length)
      .map(({ chapter, pages }) =>
        h("section", { class: "result-group" },
          h("h3", {}, chapter.title),
          h("ul", { class: "result-list" },
            viewSelect.value === "pages"
              ? pages.map((p) => pageItem(data, p))
              : groupScenes(pages).map((s) => sceneItem(data, s))))));
  }
  renderResults();

  const sections = [
    h("div", { class: "profile-head" },
      portraitSourcePage
        ? h("a", {
            class: "portrait-link", href: officialUrl(portraitSourcePage.slug), target: "_blank", rel: "noopener",
            title: `From ${pageLabel(portraitSourcePage)} on buttsmithy.com`,
          },
          portrait(profile, "large"),
          h("span", { class: "portrait-overlay", "aria-hidden": "true" }, "View page", h("strong", {}, `${pageLabel(portraitSourcePage)} ↗`)))
        : portrait(profile, "large"),
      h("div", {},
        h("h1", {}, profile.fullName || name),
        h("p", { class: "role" }, [profile.role, `${pages.length} page${pages.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ")),
        h("p", { class: "actions" }, h("a", { class: "button", href: searchUrl({ c: name }) }, "Advanced search")),
      ),
    ),
    profile.bio
      ? h("p", { class: "bio" }, profile.bio, profile.draft ? h("span", { class: "draft", title: "Fan-written and not yet reviewed" }, "draft") : null)
      : h("p", { class: "bio empty" }, "No bio yet."),
    stats,
    pages.length ? h("div", { class: "section-head" },
      heading,
      h("div", { class: "filters" },
        chapters.length > 1 ? h("label", {}, "Chapter ", chapterSelect) : null,
        h("label", {}, "Show ", viewSelect),
        maturePages.length ? h("label", {}, matureOnly, "18+ only") : null)) : null,
    pages.length ? results : null,
  ];
  root.replaceChildren(...sections.filter(Boolean));
}

loadData().then((data) => {
  const slug = new URLSearchParams(location.search).get("c")?.toLowerCase();
  const profile = data.profileBySlug.get(slug);
  if (!profile) {
    root.replaceChildren(h("p", {}, "Character not found. ", h("a", { href: "index.html#characters" }, "See all characters.")));
    return;
  }
  render(data, profile);
}).catch((err) => showError(root, err));
