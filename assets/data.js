export const OFFICIAL_SITE = "https://buttsmithy.com";

export function officialUrl(slug) {
  return `${OFFICIAL_SITE}/archives/comic/${encodeURIComponent(slug)}`;
}

// "p-540" -> "p.540", "p32-2" -> "p.32-2", "merry-alfie-christmas" -> "Merry Alfie Christmas"
export function pageLabel(page) {
  if (!page.slug) return `Unlinked page #${page.index}`;
  const numbered = page.slug.match(/^[po]-?(\d+(?:-\d+)?)$/);
  if (numbered) return `p.${numbered[1]}`;
  if (/^\d+$/.test(page.slug)) return `p.${page.slug}`;
  return page.slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Couldn't load ${path} (${res.status})`);
  return res.json();
}

let cache;

export function loadData() {
  cache ??= Promise.all([
    fetchJson("data/pages.json?v=025ade35"),
    fetchJson("data/characters.json?v=025ade35"),
    fetchJson("data/scenes.json?v=025ade35").catch(() => []),
  ]).then(([pageData, profiles, scenes]) => buildIndex(pageData, profiles, scenes));
  return cache;
}

function buildIndex(pageData, profiles, scenes) {

  // Each scene runs from its start page up to the next scene's start in the same chapter, so extras
  // mixed in between pages don't cut a chapter's scene short
  const sceneByStart = new Map(scenes.map((s) => [s.start, s]));
  const current = new Map();
  for (const page of pageData.pages) {
    if (sceneByStart.has(page.slug)) current.set(page.chapter, sceneByStart.get(page.slug));
    page.scene = current.get(page.chapter);
  }

  const chapters = pageData.chapters.map((c) => ({ ...c, pages: [] }));
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  const pagesByCharacter = new Map();
  for (const page of pageData.pages) {
    const chapter = chapterById.get(page.chapter);
    if (chapter) {
      // Position within the chapter, so extras sitting between two pages don't split a scene
      page.chapterPos = chapter.pages.length;
      chapter.pages.push(page);
    }
    for (const name of page.characters) {
      if (!pagesByCharacter.has(name)) pagesByCharacter.set(name, []);
      pagesByCharacter.get(name).push(page);
    }
  }

  // Most-featured characters first
  const characterNames = [...pagesByCharacter.keys()]
    .sort((a, b) => pagesByCharacter.get(b).length - pagesByCharacter.get(a).length);

  // List every page's cast in that same order, whatever order it was tagged in
  const rank = new Map(characterNames.map((n, i) => [n, i]));
  for (const page of pageData.pages) page.characters.sort((a, b) => rank.get(a) - rank.get(b));

  const profileByName = new Map(profiles.map((p) => [p.name, p]));
  const profileBySlug = new Map(profiles.map((p) => [p.slug, p]));

  return {
    pages: pageData.pages,
    chapters,
    chapterById,
    characterNames,
    pagesByCharacter,
    profiles,
    profileByName,
    profileBySlug,
  };
}

// filters: {characters: [], match: "all" | "any" | "only", chapter: "", matureOnly: bool}
export function filterPages(pages, filters) {
  const names = filters.characters;
  const test = filters.match === "any" ? "some" : "every";
  // "only" means exactly these characters and nobody else
  const only = filters.match === "only" && names.length;

  return pages.filter((page) => {
    if (filters.chapter && page.chapter !== filters.chapter) return false;

    if (filters.matureOnly && !page.mature) return false;
    if (names.length && !names[test]((n) => page.characters.includes(n))) return false;
    if (only && page.characters.length !== names.length) return false;
    return true;
  });
}

// Merge runs of back-to-back pages in the same chapter and scene
export function groupScenes(pages) {
  const scenes = [];
  let current;
  for (const page of pages) {
    const prev = current?.pages.at(-1);
    if (prev && page.chapter === prev.chapter && page.chapterPos === prev.chapterPos + 1 && page.scene === prev.scene) {
      current.pages.push(page);
    } else {
      current = { chapter: page.chapter, pages: [page] };
      scenes.push(current);
    }
  }
  return scenes;
}

// Everyone in these pages, in the same order as the character grid
export function castOf(data, pages) {
  const names = new Set(pages.flatMap((p) => p.characters));
  return data.characterNames.filter((n) => names.has(n));
}
