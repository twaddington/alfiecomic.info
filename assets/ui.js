import { officialUrl, pageLabel, castOf } from "./data.js";

// Tiny DOM builder: h("a", {href: "#"}, "text", childNode)
export function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

export function searchUrl(params) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of [value].flat()) if (v) qs.append(key, v);
  }
  return `search.html?${qs}`;
}

export function characterUrl(profile) {
  return `character.html?c=${encodeURIComponent(profile.slug)}`;
}

export function officialLink(page, text = pageLabel(page)) {
  if (!page.slug) return h("span", { class: "unlinked", title: "No matching page on buttsmithy.com" }, text);
  return h("a", { href: officialUrl(page.slug), target: "_blank", rel: "noopener" }, text);
}

export function characterLink(data, name) {
  const profile = data.profileByName.get(name);
  return profile ? h("a", { href: characterUrl(profile) }, name) : h("span", {}, name);
}

export function castList(data, names) {
  const list = h("span", { class: "cast" });
  names.forEach((name, i) => {
    if (i) list.append(", ");
    list.append(characterLink(data, name));
  });
  return list;
}

export function portrait(profile, size = "") {
  if (profile.portrait) {
    return h("img", { class: `portrait ${size}`, src: profile.portrait, alt: profile.name, loading: "lazy" });
  }
  return h("div", { class: `portrait placeholder ${size}`, "aria-hidden": "true" }, profile.name[0]);
}

export function characterCard(data, profile) {
  const count = data.pagesByCharacter.get(profile.name)?.length ?? 0;
  return h("a", { class: "character-card", href: characterUrl(profile) },
    portrait(profile),
    h("span", { class: "name" }, profile.name),
    h("span", { class: "meta" }, `${count} pages`),
  );
}

export function characterGrid(data) {
  const profiles = data.characterNames.map((n) => data.profileByName.get(n)).filter(Boolean);
  return h("div", { class: "character-grid" }, profiles.map((p) => characterCard(data, p)));
}

// One scene: link to its first page, the page range, and who is in it
export function sceneItem(data, scene) {
  const first = scene.pages[0];
  const last = scene.pages.at(-1);
  const range = scene.pages.length > 1 ? `${pageLabel(first)} – ${pageLabel(last)}` : pageLabel(first);
  return h("li", { class: "scene" },
    officialLink(first, range),
    h("span", { class: "meta" }, ` · ${scene.pages.length} page${scene.pages.length > 1 ? "s" : ""} · `),
    castList(data, castOf(scene.pages)),
    scene.pages.every((p) => !p.color) ? h("span", { class: "badge muted", title: "Black and white scene" }, "B&W") : null,
    scene.pages.some((p) => p.mature) ? h("span", { class: "badge", title: "18+ content" }, "18+") : null,
  );
}

export function pageItem(data, page) {
  return h("li", { class: "page" },
    officialLink(page),
    h("span", { class: "meta" }, " · "),
    castList(data, page.characters),
    page.color ? null : h("span", { class: "badge muted", title: "Black and white page" }, "B&W"),
    page.mature ? h("span", { class: "badge", title: `18+: ${page.mature.join(", ")}` }, "18+") : null,
  );
}

export function chapterCard(data, chapter) {
  const pages = chapter.pages;
  const first = pages.find((p) => p.slug) ?? pages[0];
  const hasMature = pages.some((p) => p.mature);

  return h("article", { class: "card chapter-card", id: `ch-${chapter.id}` },
    h("h3", {}, chapter.title),
    h("p", { class: "meta" },
      `${pages.length} page${pages.length === 1 ? "" : "s"}`,
      hasMature ? h("span", { class: "badge", title: "18+ content" }, "18+") : null),
    h("p", {}, h("strong", {}, "Cast: "), castList(data, castOf(pages))),
    h("p", { class: "actions" },
      h("a", { href: searchUrl({ ch: chapter.id }) }, "Advanced search"),
      hasMature ? h("a", { href: searchUrl({ ch: chapter.id, mature: "1" }) }, "18+ only") : null,
      officialLink(first, "Read on buttsmithy.com ↗")),
  );
}

export function chapterList(data) {
  return h("div", { class: "chapter-list" }, data.chapters.map((c) => chapterCard(data, c)));
}

// Floating button that shows up once you've scrolled a screen or so down
export function addBackToTop() {
  const button = h("button", {
    class: "to-top", type: "button", "aria-label": "Back to top", title: "Back to top",
    onclick: () => {
      const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
    },
  }, "↑");
  const update = () => button.classList.toggle("visible", scrollY > innerHeight);
  addEventListener("scroll", update, { passive: true });
  update();
  document.body.append(button);
}

export function showError(container, err) {
  console.error(err);
  container.replaceChildren(h("p", { class: "error" },
    "Couldn't load the comic data. If you opened this file directly, serve the folder instead (python3 -m http.server)."));
}
