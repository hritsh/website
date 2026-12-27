// The strip on the project pages. It scrolls by itself, this only loads whichever project it stops on.
const flow = document.getElementById("flow");
const track = flow.querySelector(".covers");
const covers = [...track.children];
const [prev, next] = flow.querySelectorAll("button");
const name = flow.querySelector("b");
const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
const clamp = (n) => Math.max(0, Math.min(covers.length - 1, n));

let slot = covers[0].offsetWidth;
let at = Number(flow.dataset.current);
let shown = at;
let goal = at;
let timer = 0;

function label() {
	name.textContent = covers[at].getAttribute("aria-label");
	prev.disabled = at === 0;
	next.disabled = at === covers.length - 1;
}

function go(n, how = behavior) {
	goal = clamp(n);
	track.scrollTo({ left: goal * slot, behavior: how });
}

async function show(n, push) {
	const url = covers[n].href;
	shown = n;
	try {
		const response = await fetch(url);
		if (!response.ok) throw 0;
		const page = new DOMParser().parseFromString(await response.text(), "text/html");
		if (shown !== n) return;
		if (push) history.pushState(null, "", url);
		document.title = page.title;
		document.getElementById("project").replaceWith(document.importNode(page.getElementById("project"), true));
		flow.querySelector("[aria-current]").removeAttribute("aria-current");
		covers[n].setAttribute("aria-current", "page");
		document.dispatchEvent(new Event("project"));
	} catch {
		if (shown === n) location.href = url;
	}
}

track.addEventListener(
	"scroll",
	() => {
		const n = clamp(Math.round(track.scrollLeft / slot));
		if (n !== at) {
			at = n;
			label();
		}
		// Swiping past a few only loads the one it stops on.
		clearTimeout(timer);
		timer = setTimeout(() => {
			goal = at;
			if (at !== shown) show(at, true);
		}, 180);
	},
	{ passive: true },
);

addEventListener("popstate", () => {
	const n = covers.findIndex((cover) => cover.pathname === location.pathname);
	if (n < 0) return;
	if (n !== shown) show(n, false);
	go(n);
});
new ResizeObserver(() => {
	if (slot === covers[0].offsetWidth) return;
	slot = covers[0].offsetWidth;
	go(goal, "instant");
}).observe(track);

prev.addEventListener("click", () => go(goal - 1));
next.addEventListener("click", () => go(goal + 1));
addEventListener("keydown", (event) => {
	const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
	if (!way || event.metaKey || event.altKey || event.ctrlKey || event.target.closest("input, textarea, video")) return;
	event.preventDefault();
	go(goal + way);
});
track.addEventListener("click", (event) => {
	const cover = event.target.closest("a");
	if (!cover || event.metaKey || event.ctrlKey || event.shiftKey) return;
	event.preventDefault();
	go(covers.indexOf(cover));
});

label();
