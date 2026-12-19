import { loadData } from "./data.js?v=b2f255a6";
import { characterGrid, chapterList, showError, addBackToTop } from "./ui.js?v=b2f255a6";

addBackToTop();

const characters = document.getElementById("character-root");
const chapters = document.getElementById("chapter-root");

loadData().then((data) => {
  characters.replaceChildren(characterGrid(data));
  chapters.replaceChildren(chapterList(data));
}).catch((err) => {
  showError(characters, err);
  chapters.replaceChildren();
});
