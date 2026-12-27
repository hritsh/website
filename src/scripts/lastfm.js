import { onSong } from "./song.js";

onSong((song) => {
	const text = { ...song, when: song.playing ? "playing now" : song.when };
	for (const el of document.querySelectorAll("[data-song]")) {
		el.textContent = text[el.dataset.song];
		el.toggleAttribute("data-playing", song.playing);
		if (song.url) el.closest("a").href = song.url;
	}
	if (song.art) for (const img of document.querySelectorAll("[data-vinyl] img")) img.src = song.art;
});
