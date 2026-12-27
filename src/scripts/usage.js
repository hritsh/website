// Token counts per day. Starts from the copy saved at build time, then asks /api/usage for fresh ones.
import snapshot from "../data/usage.json";
import { app } from "../data/apps";

const palette = ["#ff5500", "#0055ff", "#00aa55", "#aa00aa", "#c8a000", "#00aaaa"];
const rest = "#999999";

export const total = (days) => days.reduce((sum, n) => sum + n, 0);
export const short = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}b` : n >= 1e6 ? `${Math.round(n / 1e6)}m` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

const LIMIT = 6;

/** The last n days in steps of `step`, as [{ name, color, values }], biggest first. Everything past the sixth is other. */
export function series(data, by, n, step) {
	const all = Object.entries(data[by]).map(([name, days], rank) => {
		const last = days.slice(-n);
		return { name, rank, values: Array.from({ length: n / step }, (_, i) => total(last.slice(i * step, i * step + step))) };
	});
	const size = ({ values }) => total(values);
	const named = all.filter((one) => one.name !== "other" && size(one)).sort((a, b) => size(b) - size(a));
	const kept = named.slice(0, LIMIT);
	const free = [...palette];
	// Each one has its own colour from its place over the 90 days, and only gives it up if a bigger one has it.
	for (const one of kept) one.color = free.splice(Math.max(0, free.indexOf(palette[one.rank % palette.length])), 1)[0];
	const others = [...named.slice(LIMIT), ...all.filter(({ name }) => name === "other")];
	const values = kept[0].values.map((_, i) => others.reduce((sum, one) => sum + one.values[i], 0));
	return total(values) ? [...kept, { name: "other", color: rest, values }] : kept;
}

// A round number just above the highest point.
function ceiling(most) {
	const unit = 10 ** Math.floor(Math.log10(most || 1));
	return [1, 2, 3, 4, 5, 6, 8, 10].map((k) => k * unit).find((k) => k >= most);
}

// A curve through every point that never goes past them, so nothing dips under zero.
function curve(points) {
	const slope = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
	const lean = points.map((_, i) => {
		const [a, b] = [slope[i - 1], slope[i]];
		if (a === undefined) return b;
		if (b === undefined) return a;
		return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	});
	return points.slice(1).reduce((d, [x, y], i) => {
		const [x0, y0] = points[i];
		const third = (x - x0) / 3;
		return `${d}C${x0 + third} ${y0 + lean[i] * third} ${x - third} ${y - lean[i + 1] * third} ${x} ${y}`;
	}, `M${points[0]}`);
}

/** Draws the lines into an svg, each filled with dots of its own colour. Returns the top of the scale. */
export function plot(svg, lines, picked = "") {
	const { clientWidth: w, clientHeight: h } = svg;
	const top = ceiling(Math.max(...lines.flatMap(({ values }) => values)));
	svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
	svg.innerHTML = [...lines]
		.reverse()
		.map(({ name, color, values }) => {
			const d = curve(values.map((n, i) => [(i / (values.length - 1)) * w, h - 1 - (n / top) * (h - 3)]));
			const id = `${svg.id}-${color.slice(1)}`;
			return `<g class="${picked && picked !== name ? "dim" : ""}"><pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><path fill="${color}" d="M0 0h1v1H0zM2 2h1v1H2z"/></pattern><path fill="url(#${id})" d="${d}V${h}H0z"/><path fill="none" stroke="${color}" stroke-width="2" d="${d}"/></g>`;
		})
		.join("");
	return top;
}

const icons = { "claude code": "claude", codex: "codex", "gemini cli": "gemini", gpt: "codex", swe: "ai", nemotron: "nvidia", composer: "cursor", "z.ai": "ai" };
export function icon(name, size = 18) {
	const first = name.split(" ")[0].replace(/\d+$/, "");
	const id = icons[name] ?? icons[first] ?? (["antigravity", "cursor", "pi", "hermes", "claude", "gemini", "qwen", "grok"].includes(first) ? first : "ai");
	const img = Object.assign(new Image(size, size), { src: app(id).src, alt: "", className: "app-icon" });
	return img;
}

/** The date `back` days before the last one in the data. */
export function dateOf(data, back) {
	const date = new Date(`${data.from}T12:00:00Z`);
	date.setUTCDate(date.getUTCDate() + data.messages.length - 1 - back);
	return date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

// Usage is uploaded once a day, so stop at the last day that has any.
function trim(data) {
	const end = data.messages.findLastIndex((n) => n) + 1;
	const cut = (days) => days.slice(0, end);
	const each = (group) => Object.fromEntries(Object.entries(group).map(([name, days]) => [name, cut(days)]));
	return { ...data, agents: each(data.agents), models: each(data.models), messages: cut(data.messages), cached: cut(data.cached) };
}

export function onUsage(listener) {
	listener(trim(snapshot));
	fetch("/api/usage")
		.then((response) => (response.ok ? response.json() : null))
		.then((data) => data?.models && total(data.messages) && listener(trim(data)))
		.catch(() => {});
}
