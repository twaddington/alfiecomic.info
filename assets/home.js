import { loadData } from "./data.js?v=356e799d";
import { characterGrid, chapterList, showError, addBackToTop } from "./ui.js?v=356e799d";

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
