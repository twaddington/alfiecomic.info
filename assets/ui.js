import { officialUrl, pageLabel, castOf, groupScenes } from "./data.js";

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

function badges(pages, mature) {
  return [
    pages.every((p) => !p.color) ? h("span", { class: "badge muted", title: "Black and white" }, "B&W") : null,
    mature ? h("span", { class: "badge", title: mature }, "18+") : null,
  ];
}

// One scene: link to its first page, the page range, and who is in it
function sceneItem(data, scene) {
  const first = scene.pages[0];
  const last = scene.pages.at(-1);
  const range = scene.pages.length > 1 ? `${pageLabel(first)} – ${pageLabel(last)}` : pageLabel(first);
  const count = `${scene.pages.length} page${scene.pages.length > 1 ? "s" : ""}`;
  return h("li", { class: "scene" },
    h("span", {},
      officialLink(first, range),
      h("span", { class: "meta" }, ` · ${count} · `),
      castList(data, castOf(scene.pages)),
      badges(scene.pages, scene.pages.some((p) => p.mature) && "18+ content")));
}

function pageItem(data, page) {
  return h("li", { class: "page" },
    h("span", {},
      officialLink(page),
      h("span", { class: "meta" }, " · "),
      castList(data, page.characters),
      badges([page], page.mature && `18+: ${page.mature.join(", ")}`)));
}

// A page as a pixelated thumbnail with its label and tags, then the cast, underneath, or a plain box if it doesn't have one yet
function thumbCard(data, page) {
  // No B&W tag here, the thumbnail already shows it
  const tags = page.mature ? [h("span", { class: "badge", title: `18+: ${page.mature.join(", ")}` }, "18+")] : [];
  return h("li", { class: "thumb-card" },
    page.thumb
      ? h("a", { class: "thumb-frame", href: officialUrl(page.slug), target: "_blank", rel: "noopener", tabindex: "-1", "aria-hidden": "true" },
          h("img", { class: "thumb", src: `images/thumbs/${page.slug}.png`, alt: "", loading: "lazy", width: 120, height: 180 }))
      : h("span", { class: "thumb-frame placeholder" }),
    h("span", { class: "label" }, officialLink(page), tags.length ? h("span", { class: "tags" }, tags) : null),
    h("span", { class: "cast" }, castList(data, page.characters)));
}

// A chapter's worth of results in the chosen view: thumbs, pages or scenes
export function resultList(data, pages, view) {
  if (view === "thumbs") return h("ul", { class: "result-list thumbs" }, pages.map((p) => thumbCard(data, p)));
  return h("ul", { class: "result-list" },
    view === "scenes"
      ? groupScenes(pages).map((s) => sceneItem(data, s))
      : pages.map((p) => pageItem(data, p)));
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
