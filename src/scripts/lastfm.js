import { cover } from "./disc.js";
import { onSong } from "./song.js";

let art = "";
onSong((song) => {
	const text = { ...song, when: song.playing ? "playing now" : song.when };
	for (const el of document.querySelectorAll("[data-song]")) {
		el.textContent = text[el.dataset.song];
		el.toggleAttribute("data-playing", song.playing);
		if (song.url) el.closest("a").href = song.url;
	}
	const next = song.art || "/png/cd.png";
	if (next !== art) cover((art = next));
});
