// Cover flow on the project pages. Landing on a cover loads that project underneath without leaving the page.
const flow = document.getElementById("flow");
const track = flow.querySelector(".covers");
const covers = [...track.children];
const [prev, next] = flow.querySelectorAll("button");
const name = flow.querySelector("b");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (n) => Math.max(0, Math.min(covers.length - 1, n));

let at = Number(flow.dataset.current);
let goal = at;
let shown = at;
let frame = 0;
let timer = 0;

function draw() {
	flow.style.setProperty("--p", at.toFixed(3));
	const middle = Math.round(at);
	covers.forEach((cover, i) => {
		const far = Math.abs(i - at);
		cover.toggleAttribute("data-off", far > 6);
		const img = cover.firstElementChild;
		if (far < 9 && img.dataset.src) {
			img.src = img.dataset.src;
			delete img.dataset.src;
		}
	});
	name.textContent = covers[middle].getAttribute("aria-label");
	prev.disabled = middle === 0;
	next.disabled = middle === covers.length - 1;
}

function glide() {
	cancelAnimationFrame(frame);
	at = still || Math.abs(goal - at) < 0.002 ? goal : at + (goal - at) * 0.17;
	draw();
	if (at !== goal) frame = requestAnimationFrame(glide);
}

function go(n, wait = 280) {
	goal = clamp(n);
	glide();
	clearTimeout(timer);
	// Flicking past a few only loads the one you stop on.
	timer = setTimeout(() => goal !== shown && show(covers[goal].href, true), wait);
}

async function show(url, push) {
	const wanted = goal;
	try {
		const response = await fetch(url);
		if (!response.ok) throw 0;
		const page = new DOMParser().parseFromString(await response.text(), "text/html");
		if (wanted !== goal) return;
		if (push) history.pushState(null, "", url);
		document.title = page.title;
		document.getElementById("project").replaceWith(document.importNode(page.getElementById("project"), true));
		covers[shown].removeAttribute("aria-current");
		covers[(shown = wanted)].setAttribute("aria-current", "page");
		document.dispatchEvent(new Event("project"));
	} catch {
		if (wanted === goal) location.href = url;
	}
}

addEventListener("popstate", () => {
	const n = covers.findIndex((cover) => cover.pathname === location.pathname);
	if (n < 0) return;
	clearTimeout(timer);
	goal = n;
	glide();
	if (goal !== shown) show(location.href, false);
});

prev.addEventListener("click", () => go(goal - 1));
next.addEventListener("click", () => go(goal + 1));
addEventListener("keydown", (event) => {
	const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
	if (!way || event.metaKey || event.altKey || event.ctrlKey || event.target.closest("input, textarea, video")) return;
	event.preventDefault();
	go(goal + way);
});

let moved = 0;
track.addEventListener("pointerdown", (event) => {
	if (event.button) return;
	cancelAnimationFrame(frame);
	clearTimeout(timer);
	const start = at;
	const from = event.clientX;
	const step = covers[0].offsetWidth * 0.45;
	let [x, when, speed] = [from, event.timeStamp, 0];
	moved = 0;
	const move = (e) => {
		moved = Math.max(moved, Math.abs(e.clientX - from));
		if (moved < 5) return;
		if (!track.classList.contains("held")) {
			track.classList.add("held");
			track.setPointerCapture(e.pointerId);
		}
		speed = 0.6 * ((x - e.clientX) / Math.max(1, e.timeStamp - when)) + 0.4 * speed;
		[x, when] = [e.clientX, e.timeStamp];
		at = clamp(start + (from - x) / step);
		draw();
	};
	const end = () => {
		track.removeEventListener("pointermove", move);
		for (const type of ["pointerup", "pointercancel"]) removeEventListener(type, end);
		track.classList.remove("held");
		if (moved < 5) return void go(goal);
		go(Math.round(at + (speed * 160) / step));
	};
	track.addEventListener("pointermove", move);
	for (const type of ["pointerup", "pointercancel"]) addEventListener(type, end);
});
track.addEventListener("click", (event) => {
	if (event.metaKey || event.ctrlKey || event.shiftKey) return;
	event.preventDefault();
	const n = covers.indexOf(event.target.closest("a"));
	if (moved < 5 && n >= 0) go(n, 200);
});
// Two fingers sideways on a trackpad.
let wheel = 0;
flow.addEventListener(
	"wheel",
	(event) => {
		if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
		event.preventDefault();
		wheel += event.deltaX;
		const steps = Math.trunc(wheel / 60);
		if (!steps) return;
		wheel -= steps * 60;
		go(goal + steps);
	},
	{ passive: false },
);

draw();
