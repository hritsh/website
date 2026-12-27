import { moook } from "./moook.js";

const root = document.documentElement;
const intro = document.getElementById("intro");
const form = document.getElementById("intro-form");
const links = [...intro.querySelectorAll(".intro-links a")];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const locked = () => root.classList.contains("locked");
let busy = false;

const remember = (yes) => {
	try {
		yes ? sessionStorage.setItem("in", "1") : sessionStorage.removeItem("in");
	} catch {} // storage blocked: the intro just shows again next time
};

async function enter() {
	if (busy || !locked()) return;
	busy = true;
	form.classList.add("is-open");
	if (!still) {
		await new Promise((resolve) => setTimeout(resolve, 120));
		await moook(form, 0, 0, 0, -24).finished;
	}
	root.classList.remove("locked");
	remember(true);
	scrollTo(0, 0);
	if (!still) {
		moook(document.querySelector(".main-header"), 0, -24);
		[".profile-sidebar", ".page-content-container main"].forEach((selector, i) => moook(document.querySelector(selector), 0, 12, 66 + i * 66));
	}
	busy = false;
}

function lock() {
	remember(false);
	form.classList.remove("is-open");
	form.getAnimations().forEach((animation) => animation.cancel());
	scrollTo(0, 0);
	root.classList.remove("motion-ready");
	root.classList.add("locked");
	if (!still) moook(form, 0, -24);
}

form.addEventListener("submit", (event) => {
	event.preventDefault();
	enter();
});
document.getElementById("lock-btn")?.addEventListener("click", lock);

document.addEventListener("keydown", (event) => {
	if (!locked() || event.metaKey || event.ctrlKey || event.altKey) return;
	const at = links.indexOf(document.activeElement);
	if (event.key === "Enter" && at < 0) {
		event.preventDefault();
		enter();
	} else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
		const step = event.key === "ArrowRight" ? 1 : -1;
		links[at < 0 ? (step > 0 ? 0 : links.length - 1) : (at + step + links.length) % links.length].focus();
	}
});
