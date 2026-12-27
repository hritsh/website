// What I'm listening to, from last.fm. Asks again every minute while the tab is open.
import { profileData } from "../data/profile";

const listeners = [];
let latest = null;

async function check() {
	const response = await fetch(`https://www.ballix.net/whatsplaying/now?user=${encodeURIComponent(profileData.lastfmUser)}`);
	const { name, artist, album, url, image, date, nowplaying } = await response.json();
	if (!name) return;
	latest = { title: name, artist, album, url, art: image?.extralarge || image?.large || "", playing: String(nowplaying) === "true", when: ago(date) };
	for (const listener of listeners) listener(latest);
}

export function onSong(listener) {
	listeners.push(listener);
	if (latest) listener(latest);
	if (listeners.length > 1) return;
	check().catch(() => {});
	setInterval(() => document.hidden || check().catch(() => {}), 60_000);
}

// last.fm sends "26 Dec 2026, 21:28", in utc.
function ago(date) {
	const minutes = Math.floor((Date.now() - Date.parse(`${date?.replace(",", "")} UTC`)) / 60_000);
	if (!(minutes >= 0)) return "";
	if (minutes < 60) return `${Math.max(1, minutes)} min ago`;
	const [n, unit] = minutes < 1440 ? [Math.floor(minutes / 60), "hour"] : [Math.floor(minutes / 1440), "day"];
	return `${n} ${unit}${n === 1 ? "" : "s"} ago`;
}
