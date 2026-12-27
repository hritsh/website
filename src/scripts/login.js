import { counters, formatCount } from "./counters.js";
import { moook } from "./moook.js";

const root = document.documentElement;
const login = document.getElementById("login");
const form = document.getElementById("login-form");
const field = document.getElementById("login-field");
const hits = document.getElementById("hit-count");
const links = [...login.querySelectorAll(".login-links a")];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, still ? 0 : ms));
const LENGTH = 8;
let typed = LENGTH; // looks like a saved password
let busy = false;

const type = (n) => {
	typed = Math.max(0, Math.min(LENGTH, n));
	field.style.setProperty("--typed", typed);
};

const remember = (yes) => {
	try {
		yes ? sessionStorage.setItem("in", "1") : sessionStorage.removeItem("in");
	} catch {} // storage blocked: you just log in again next time
};

const locked = () => root.classList.contains("locked");

async function unlock() {
	if (busy || !locked()) return;
	busy = true;
	while (typed < LENGTH) {
		type(typed + 1);
		await wait(24);
	}
	form.classList.add("is-open");
	await wait(140);
	if (!still) {
		await Promise.all([form, hits].map((el) => moook(el, 0, 0, 0, -24).finished));
	}
	root.classList.remove("locked");
	remember(true);
	scrollTo(0, 0);
	if (!still) {
		const waves = [".main-header, .profile-sidebar", ".page-content-container main"];
		waves.forEach((selector, i) =>
			document.querySelectorAll(selector).forEach((el) => moook(el, 0, 12, i * 66)),
		);
	}
	busy = false;
}

function lock() {
	remember(false);
	type(LENGTH);
	form.classList.remove("is-open");
	scrollTo(0, 0);
	root.classList.remove("motion-ready");
	root.classList.add("locked");
	[form, hits].forEach((el) => {
		el.getAnimations().forEach((animation) => animation.cancel());
		if (!still) moook(el, 0, -24);
	});
}

form.addEventListener("submit", (event) => {
	event.preventDefault();
	unlock();
});
field.addEventListener("click", unlock);
document.getElementById("lock-btn")?.addEventListener("click", lock);

document.addEventListener("keydown", (event) => {
	if (!locked() || busy || event.metaKey || event.ctrlKey || event.altKey) return;
	const at = links.indexOf(document.activeElement);
	if (event.key === "Enter" && at < 0) {
		event.preventDefault();
		unlock();
	} else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
		const step = event.key === "ArrowRight" ? 1 : -1;
		links[at < 0 ? (step > 0 ? 0 : links.length - 1) : (at + step + links.length) % links.length].focus();
	} else if (event.key === "Backspace") {
		type(typed - 1);
	} else if (event.key.length === 1 && event.key !== " ") {
		type(typed + 1);
	}
});

counters.then((data) => {
	const count = formatCount(data?.homepage);
	if (!count) return;
	hits.querySelector("output").textContent = count;
	hits.hidden = false;
});
