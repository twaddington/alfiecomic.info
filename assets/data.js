export const OFFICIAL_SITE = "https://buttsmithy.com";

export function officialUrl(slug) {
  return `${OFFICIAL_SITE}/archives/comic/${encodeURIComponent(slug)}`;
}

// "p-540" -> "p. 540", "p32-2" -> "p. 32", "merry-alfie-christmas" -> "Merry Alfie Christmas"
export function pageLabel(page) {
  if (!page.slug) return `Unlinked page #${page.index}`;
  const numbered = page.slug.match(/^[po]-?(\d+)(-\d+)?$/);
  if (numbered) return `p. ${numbered[1]}`;
  if (/^\d+$/.test(page.slug)) return `p. ${page.slug}`;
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
    fetchJson("data/pages.json"),
    fetchJson("data/characters.json"),
    fetchJson("data/thumbs.json").catch(() => []),
  ]).then(([pageData, profiles, thumbs]) => buildIndex(pageData, profiles, thumbs));
  return cache;
}

function buildIndex(pageData, profiles, thumbs) {
  const hasThumb = new Set(thumbs);
  for (const page of pageData.pages) if (hasThumb.has(page.slug)) page.thumb = true;
  const chapters = pageData.chapters.map((c) => ({ ...c, pages: [] }));
  const chapterById = new Map(chapters.map((c) => [c.id, c]));

  const pagesByCharacter = new Map();
  for (const page of pageData.pages) {
    chapterById.get(page.chapter)?.pages.push(page);
    for (const name of page.characters) {
      if (!pagesByCharacter.has(name)) pagesByCharacter.set(name, []);
      pagesByCharacter.get(name).push(page);
    }
  }

  // Most-featured characters first
  const characterNames = [...pagesByCharacter.keys()]
    .sort((a, b) => pagesByCharacter.get(b).length - pagesByCharacter.get(a).length);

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

export function isMature(page, name) {
  return page.mature?.includes(name) ?? false;
}

// filters: {characters: [], match: "all" | "any", chapter: "", matureOnly: bool}
export function filterPages(pages, filters) {
  const names = filters.characters;
  const test = filters.match === "any" ? "some" : "every";

  return pages.filter((page) => {
    if (filters.chapter && page.chapter !== filters.chapter) return false;

    if (filters.matureOnly) {
      if (!page.mature) return false;
      if (names.length && !names[test]((n) => isMature(page, n))) return false;
    } else if (names.length && !names[test]((n) => page.characters.includes(n))) {
      return false;
    }
    return true;
  });
}

// Merge runs of back-to-back pages (same chapter) into scenes
export function groupScenes(pages) {
  const scenes = [];
  let current;
  for (const page of pages) {
    const prev = current?.pages.at(-1);
    if (prev && page.index === prev.index + 1 && page.chapter === prev.chapter) {
      current.pages.push(page);
    } else {
      current = { chapter: page.chapter, pages: [page] };
      scenes.push(current);
    }
  }
  return scenes;
}

export function castOf(pages) {
  const counts = new Map();
  for (const page of pages) {
    for (const name of page.characters) counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}
