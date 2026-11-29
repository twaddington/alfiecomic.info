import { loadData, filterPages, groupScenes, castOf } from "./data.js";
import { h, sceneItem, pageItem, showError, addBackToTop } from "./ui.js";

addBackToTop();

const form = document.getElementById("search-form");
const results = document.getElementById("results");
const summary = document.getElementById("summary");

function readParams() {
  const qs = new URLSearchParams(location.search);
  return {
    characters: qs.getAll("c"),
    match: qs.get("match") === "any" ? "any" : "all",
    chapter: qs.get("ch") ?? "",
    matureOnly: qs.get("mature") === "1",
    view: qs.get("view") ?? "pages",
  };
}

function readForm() {
  const fd = new FormData(form);
  return {
    characters: fd.getAll("c"),
    match: fd.get("match"),
    chapter: fd.get("ch"),
    matureOnly: fd.get("mature") === "1",
    view: fd.get("view"),
  };
}

function writeUrl(f) {
  const qs = new URLSearchParams();
  f.characters.forEach((c) => qs.append("c", c));
  if (f.match === "any") qs.set("match", "any");
  if (f.chapter) qs.set("ch", f.chapter);
  if (f.matureOnly) qs.set("mature", "1");
  qs.set("view", f.view);
  history.replaceState(null, "", `?${qs}`);
}

function buildForm(data, f) {
  const charBoxes = document.getElementById("character-options");
  charBoxes.replaceChildren(...data.characterNames.map((name) =>
    h("label", { class: "chip" },
      h("input", { type: "checkbox", name: "c", value: name, checked: f.characters.includes(name) }),
      name)));

  const chapterSelect = form.elements.ch;
  chapterSelect.append(...data.chapters.map((c) => h("option", { value: c.id }, c.title)));

  chapterSelect.value = f.chapter;
  form.elements.match.value = f.match;
  form.elements.mature.checked = f.matureOnly;
  form.elements.view.value = f.view;
}

// Characters who never appear in the chosen chapter can't be picked
function updateAvailableCharacters(data) {
  const chapter = data.chapterById.get(form.elements.ch.value);
  const cast = chapter ? new Set(castOf(chapter.pages)) : null;
  for (const box of form.querySelectorAll('input[name="c"]')) {
    box.disabled = cast ? !cast.has(box.value) : false;
    if (box.disabled) box.checked = false;
  }
}

function update(data) {
  updateAvailableCharacters(data);
  const f = readForm();
  writeUrl(f);
  render(data, f);
}

function render(data, f) {
  const matches = filterPages(data.pages, f);
  const byChapter = data.chapters
    .map((chapter) => ({ chapter, pages: matches.filter((p) => p.chapter === chapter.id) }))
    .filter((g) => g.pages.length);

  const sceneCount = byChapter.reduce((n, g) => n + groupScenes(g.pages).length, 0);
  summary.textContent = matches.length
    ? `${matches.length} pages in ${sceneCount} scenes across ${byChapter.length} chapters`
    : "No pages match those filters.";

  results.replaceChildren(...byChapter.map(({ chapter, pages }) =>
    h("section", { class: "result-group" },
      h("h3", {}, chapter.title),
      h("ul", { class: "result-list" },
        f.view === "scenes"
          ? groupScenes(pages).map((s) => sceneItem(data, s))
          : pages.map((p) => pageItem(data, p))))));
}

loadData().then((data) => {
  buildForm(data, readParams());
  update(data);

  form.addEventListener("change", () => update(data));
  form.addEventListener("reset", () => setTimeout(() => update(data)));
}).catch((err) => showError(results, err));
