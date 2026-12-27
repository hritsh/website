// Springy device graph. Each device is tied to a resting spot, and dragging one tugs its neighbours.
const graph = document.getElementById("graph");
const svg = graph.querySelector("svg");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

const nodes = [...graph.querySelectorAll(".device")].map((el) => ({
	el,
	id: el.dataset.id,
	at: el.dataset.at.split(",").map(Number),
	small: el.dataset.small.split(",").map(Number),
	x: 0,
	y: 0,
	vx: 0,
	vy: 0,
}));
const links = JSON.parse(graph.dataset.cables).map(([a, b, wireless]) => {
	const line = svg.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path"));
	if (wireless) line.setAttribute("stroke-dasharray", "2 6");
	return { a: nodes.find((node) => node.id === a), b: nodes.find((node) => node.id === b), line };
});

let held = null;
let frame = 0;

// Every position is an offset from home, so a resize only has to move the homes.
function layout() {
	const { clientWidth: w, clientHeight: h } = graph;
	for (const node of nodes) {
		const [x, y] = w < 640 ? node.small : node.at;
		node.w = node.el.offsetWidth / 2 + 6;
		node.h = node.el.offsetHeight / 2 + 6;
		node.hx = Math.max(node.w, Math.min(w - node.w, x * w));
		node.hy = Math.max(node.h, Math.min(h - node.h, y * h));
		node.el.style.left = `${node.hx}px`;
		node.el.style.top = `${node.hy}px`;
	}
	draw();
}

function draw() {
	for (const { el, x, y } of nodes) el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
	for (const { a, b, line } of links) {
		const [x1, y1, x2, y2] = [a.hx + a.x, a.hy + a.y - 8, b.hx + b.x, b.hy + b.y - 8].map(Math.round);
		// slack: the further apart the ends are, the tighter the cable
		const sag = Math.max(8, 70 - Math.hypot(x2 - x1, y2 - y1) * 0.1);
		line.setAttribute("d", `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag} ${x2} ${y2}`);
	}
}

function step() {
	const { clientWidth: w, clientHeight: h } = graph;
	for (const { a, b } of links) {
		const dx = (b.x - a.x) * 0.022;
		const dy = (b.y - a.y) * 0.022;
		a.vx += dx;
		a.vy += dy;
		b.vx -= dx;
		b.vy -= dy;
	}
	let energy = 0;
	for (const node of nodes) {
		if (node === held) continue;
		node.vx = (node.vx - node.x * 0.05) * 0.87;
		node.vy = (node.vy - node.y * 0.05) * 0.87;
		node.x += node.vx;
		node.y += node.vy;
		// bounce off the window edges
		const cx = Math.max(node.w, Math.min(w - node.w, node.hx + node.x)) - node.hx;
		const cy = Math.max(node.h, Math.min(h - node.h, node.hy + node.y)) - node.hy;
		if (cx !== node.x) [node.x, node.vx] = [cx, -node.vx * 0.6];
		if (cy !== node.y) [node.y, node.vy] = [cy, -node.vy * 0.6];
		energy += Math.abs(node.vx) + Math.abs(node.vy) + (Math.abs(node.x) + Math.abs(node.y)) * 0.05;
	}
	draw();
	frame = held || energy > 0.15 ? requestAnimationFrame(step) : 0;
}

const wake = () => {
	if (!frame) frame = requestAnimationFrame(step);
};

graph.addEventListener("pointerdown", (event) => {
	const node = nodes.find(({ el }) => el.contains(event.target));
	if (!node) return;
	node.el.setPointerCapture(event.pointerId);
	node.el.classList.add("held");
	held = node;
	let { clientX: px, clientY: py } = event;

	const move = (e) => {
		node.vx = e.clientX - px;
		node.vy = e.clientY - py;
		node.x += node.vx;
		node.y += node.vy;
		px = e.clientX;
		py = e.clientY;
		wake();
	};
	const drop = () => {
		held = null;
		node.el.classList.remove("held");
		node.el.removeEventListener("pointermove", move);
		if (still) for (const n of nodes) n.x = n.y = n.vx = n.vy = 0;
		wake();
	};
	node.el.addEventListener("pointermove", move);
	node.el.addEventListener("lostpointercapture", drop, { once: true });
});

layout();
document.fonts.ready.then(layout);
new ResizeObserver(layout).observe(graph);

if (!still) {
	// Everything starts bunched up in the middle and springs apart.
	for (const node of nodes) {
		node.x = (graph.clientWidth / 2 - node.hx) * 0.55;
		node.y = (graph.clientHeight / 2 - node.hy) * 0.55;
	}
	wake();
}

// Whatever you point at shows what it runs in the bar underneath.
export function select(id) {
	for (const { el } of nodes) el.setAttribute("aria-pressed", String(el.dataset.id === id));
	document.querySelectorAll("#runs [data-for]").forEach((row) => (row.hidden = row.dataset.for !== id));
}
for (const type of ["pointerover", "pointerdown", "focusin"])
	graph.addEventListener(type, ({ target }) => {
		const id = target.closest?.(".device")?.dataset.id;
		if (id && !held) select(id);
		else if (held) select(held.id);
	});
