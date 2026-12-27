// Device graph. Boxes stay where you drop them, cables swing after them, and data runs along the cables.
import { kinds, links as linkData, networks as networkData } from "../data/homelab";
import { shader } from "./shade.js";

const graph = document.getElementById("graph");
const svg = graph.querySelector("svg.wires");
const shade = shader(graph.querySelector("canvas"));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (name, attributes = {}) => {
	const el = document.createElementNS("http://www.w3.org/2000/svg", name);
	for (const key in attributes) el.setAttribute(key, attributes[key]);
	return svg.appendChild(el);
};

const nodes = [...graph.querySelectorAll(".device")].map((el) => ({
	el,
	id: el.dataset.id,
	at: el.dataset.at.split(",").map(Number),
	small: el.dataset.small.split(",").map(Number),
	x: 0,
	y: 0,
}));
const find = (id) => nodes.find((node) => node.id === id);

const networks = networkData.map(({ name, members, from }) => ({ el: graph.querySelector(`[data-network="${name}"]`), members: members.map(find), from: find(from), area: [0, 0, 0, 0] }));

const links = linkData.map(({ ends, kind, flow }) => {
	const { color, dash } = kinds[kind];
	const id = ends.join("-");
	const group = make("g", { stroke: color, fill: color, "data-link": id });
	const edge = group.appendChild(make("path", { fill: "none", class: "edge" }));
	const line = group.appendChild(make("path", { fill: "none" }));
	if (dash || flow === "dead") line.setAttribute("stroke-dasharray", dash || "2 6");
	// Packets start spread out along the cable. A negative speed runs from the second end to the first.
	const ways = { there: [1, 1, 1], back: [-1, -1, -1], both: [1, 1, -1, -1], dead: [] }[flow];
	const packets = still ? [] : ways.map((way, i) => ({ way, at: (i * 0.37) % 1, el: group.appendChild(make("rect", { width: 10, height: 10, stroke: "#fff", "stroke-width": 2 })) }));
	return { id, a: find(ends[0]), b: find(ends[1]), group, edge, line, packets, label: graph.querySelector(`[data-label="${id}"]`), mid: null, speed: [0, 0] };
});

// Positions are fractions of the graph, so whatever you moved survives a resize.
let phone;
function layout() {
	const { clientWidth: w } = graph;
	const now = w < 640;
	for (const node of nodes) {
		if (now !== phone) [node.x, node.y] = now ? node.small : node.at;
		node.w = node.el.offsetWidth / 2;
		node.h = node.el.offsetHeight / 2;
	}
	phone = now;
	for (const link of links) link.mid = null;
	draw(0);
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

// Where a line from the middle of a box towards (x, y) leaves the box.
function leave(node, x, y) {
	const [dx, dy] = [x - node.px, y - node.py];
	const scale = Math.min(node.w / Math.abs(dx || 1e-6), node.h / Math.abs(dy || 1e-6), 1);
	return [node.px + dx * scale, node.py + dy * scale];
}

function draw(time) {
	const { clientWidth: w, clientHeight: h } = graph;
	for (const node of nodes) {
		node.px = clamp(node.x * w, node.w + 4, w - node.w - 4);
		node.py = clamp(node.y * h, node.h + 4, h - node.h - 4);
		node.el.style.transform = `translate(${Math.round(node.px - node.w)}px, ${Math.round(node.py - node.h)}px)`;
	}
	for (const network of networks) {
		const { el, members } = network;
		const pad = phone ? 7 : 13;
		const left = Math.max(1, Math.min(...members.map((n) => n.px - n.w)) - pad);
		// the label sits in here, with a gap under it
		const top = Math.max(1, Math.min(...members.map((n) => n.py - n.h)) - (phone ? 32 : 37));
		const right = Math.min(w - 2, Math.max(...members.map((n) => n.px + n.w)) + pad);
		const bottom = Math.min(h - 2, Math.max(...members.map((n) => n.py + n.h)) + pad);
		network.area = [left, top, right, bottom].map(Math.round);
		el.style.transform = `translate(${network.area[0]}px, ${network.area[1]}px)`;
		el.style.width = `${network.area[2] - network.area[0]}px`;
		el.style.height = `${network.area[3] - network.area[1]}px`;
	}
	paint();
	let moving = false;
	for (const link of links) {
		const { a, b, edge, line, label, packets, speed } = link;
		let from = leave(a, b.px, b.py);
		let to = leave(b, a.px, a.py);
		const sag = clamp(34 - Math.hypot(to[0] - from[0], to[1] - from[1]) * 0.05, 6, 34) * (Math.abs(to[0] - from[0]) > 30 ? 1 : 0);
		let rest = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag];
		// With a box in the way of two stacked ones, the cable goes round the left of it.
		const between = nodes.filter((n) => n !== a && n !== b && Math.abs(n.px - a.px) < 60 && (n.py - a.py) * (n.py - b.py) < 0).length;
		if (between && Math.abs(a.px - b.px) < 60) {
			from = [a.px - a.w, a.py + 8 * between];
			to = [b.px - b.w, b.py];
			rest = [from[0] - 16 - 26 * between, (from[1] + to[1]) / 2];
		}
		link.mid ??= rest;
		for (const i of [0, 1]) {
			if (still) link.mid[i] = rest[i];
			speed[i] = (speed[i] + (rest[i] - link.mid[i]) * 0.09) * 0.84;
			link.mid[i] += speed[i];
			moving ||= Math.abs(speed[i]) > 0.05;
		}
		const at = (t) => [0, 1].map((i) => (1 - t) ** 2 * from[i] + 2 * t * (1 - t) * link.mid[i] + t * t * to[i]);
		for (const path of [edge, line]) path.setAttribute("d", `M${from.map(Math.round)}Q${link.mid.map(Math.round)} ${to.map(Math.round)}`);
		const [x, y] = at(0.5).map(Math.round);
		// Going round something, the label hangs off the side of it instead of covering it.
		const beside = between && Math.abs(a.px - b.px) < 60 ? Math.min(x, from[0] - label.offsetWidth / 2 - 5) : x;
		label.style.transform = `translate(${beside}px, ${y}px) translate(-50%, -50%)`;
		// Same speed on every cable, on a 2px grid so it moves like the rest of the pixels.
		const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
		for (const packet of packets) {
			packet.at = (packet.at + (packet.way * time * 0.045) / length + 1) % 1;
			const [px, py] = at(packet.at).map((n) => Math.round(n / 2) * 2 - 5);
			packet.el.setAttribute("x", px);
			packet.el.setAttribute("y", py);
		}
	}
	return moving;
}

// The patterns behind the boxes, at 12 frames a second unless something's being dragged.
let painted = 0;
let before = "";
function paint() {
	const now = performance.now();
	const areas = networks.map(({ area }) => area);
	const key = areas.join();
	if (key === before && now - painted < 83) return;
	before = key;
	painted = now;
	shade({ width: graph.clientWidth, height: graph.clientHeight, seconds: still ? 0 : (now / 1000) % 600, areas, centres: networks.map(({ from }) => [from.px, from.py]), pixel: phone ? 3 : 4 });
}

// Only runs while the graph is on screen.
let frame = 0;
let last = 0;
function step(now) {
	const time = Math.min(50, now - last);
	last = now;
	draw(time);
	frame = requestAnimationFrame(step);
}
if (!still)
	new IntersectionObserver(([entry]) => {
		cancelAnimationFrame(frame);
		last = performance.now();
		frame = entry.isIntersecting ? requestAnimationFrame(step) : 0;
	}).observe(graph);

let top = 1;
graph.addEventListener("pointerdown", (event) => {
	const node = nodes.find(({ el }) => el.contains(event.target));
	if (!node || event.button) return;
	node.el.setPointerCapture(event.pointerId);
	node.el.classList.add("held");
	node.el.style.zIndex = String(++top);
	const box = graph.getBoundingClientRect();
	const [dx, dy] = [event.clientX - node.px, event.clientY - node.py];
	const move = (e) => {
		node.x = clamp(e.clientX - dx, node.w + 4, box.width - node.w - 4) / graph.clientWidth;
		node.y = clamp(e.clientY - dy, node.h + 4, box.height - node.h - 4) / graph.clientHeight;
		if (still) draw(0);
	};
	node.el.addEventListener("pointermove", move);
	node.el.addEventListener(
		"lostpointercapture",
		() => {
			node.el.classList.remove("held");
			node.el.removeEventListener("pointermove", move);
		},
		{ once: true },
	);
});

// Arrow keys move the focused box.
graph.addEventListener("keydown", (event) => {
	const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
	const node = way && nodes.find(({ el }) => el === event.target);
	if (!node) return;
	event.preventDefault();
	node.x = clamp(node.px + way[0] * 12, node.w + 4, graph.clientWidth - node.w - 4) / graph.clientWidth;
	node.y = clamp(node.py + way[1] * 12, node.h + 4, graph.clientHeight - node.h - 4) / graph.clientHeight;
	if (still) draw(0);
});

layout();
document.fonts.ready.then(layout);
new ResizeObserver(layout).observe(graph);

// Whatever you point at is explained in the bar on top, and its cables stand out.
export function select(id) {
	const touches = (link) => link.id === id || link.a.id === id || link.b.id === id;
	graph.classList.add("picked");
	for (const node of nodes) node.el.setAttribute("aria-pressed", String(node.id === id));
	for (const link of links) for (const el of [link.group, link.label]) el.classList.toggle("on", touches(link));
	document.querySelectorAll("#runs [data-for]").forEach((row) => (row.hidden = row.dataset.for !== id));
}
for (const type of ["pointerover", "pointerdown", "focusin"])
	graph.addEventListener(type, ({ target }) => {
		if (graph.querySelector(".held") && type === "pointerover") return;
		const el = target.closest?.(".device, .wire");
		if (el) select(el.dataset.id ?? el.dataset.label);
	});
graph.addEventListener("pointerleave", () => graph.classList.remove("picked"));
