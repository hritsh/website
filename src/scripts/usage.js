// Token counts per day. Starts from the copy saved at build time, then asks /api/usage for fresh ones.
import snapshot from "../data/usage.json";
import { app } from "../data/apps";

const palette = ["#ff5500", "#0055ff", "#00aa55", "#aa00aa", "#c8a000", "#00aaaa"];
const rest = "#999999";

export const total = (days) => days.reduce((sum, n) => sum + n, 0);
export const short = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}b` : n >= 1e6 ? `${Math.round(n / 1e6)}m` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

/** The last n days as [{ name, color, days }], biggest first. Colours go by the whole 90 days, so they don't move when n does. */
export function groups(data, by, n) {
	return Object.entries(data[by])
		.map(([name, days], i) => ({ name, days: days.slice(-n), color: name === "other" ? rest : (palette[i] ?? rest) }))
		.filter(({ days }) => total(days) > 0)
		.sort((a, b) => (a.name === "other") - (b.name === "other") || total(b.days) - total(a.days));
}

const icons = { "claude code": "claude", codex: "codex", "gemini cli": "gemini", gpt: "codex", swe: "ai", nemotron: "nvidia", composer: "cursor", "z.ai": "ai" };
export function icon(name, size = 18) {
	const first = name.split(" ")[0].replace(/\d+$/, "");
	const id = icons[name] ?? icons[first] ?? (["antigravity", "cursor", "pi", "hermes", "claude", "gemini", "qwen", "grok"].includes(first) ? first : "ai");
	const img = Object.assign(new Image(size, size), { src: app(id).src, alt: "", className: "app-icon" });
	return img;
}

export const dateOf = (data, n, i) => {
	const date = new Date(`${data.from}T12:00:00Z`);
	date.setUTCDate(date.getUTCDate() + data.messages.length - n + i);
	return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};

export function onUsage(listener) {
	listener(snapshot);
	fetch("/api/usage")
		.then((response) => (response.ok ? response.json() : null))
		.then((data) => data?.models && total(data.messages) && listener(data))
		.catch(() => {});
}
