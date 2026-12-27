const root = document.documentElement;
const intro = document.getElementById("intro");
const form = document.getElementById("intro-form");
const links = [...intro.querySelectorAll(".intro-links a")];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const locked = () => root.classList.contains("locked");

const remember = (yes) => {
	try {
		yes ? sessionStorage.setItem("in", "1") : sessionStorage.removeItem("in");
	} catch {} // storage blocked: the intro just shows again next time
};

// One fade, the same as going between pages.
function show(lockIt) {
	const change = () => {
		root.classList.toggle("locked", lockIt);
		scrollTo(0, 0);
	};
	remember(!lockIt);
	if (still || !document.startViewTransition) change();
	else document.startViewTransition(change);
}

const enter = () => locked() && show(false);

form.addEventListener("submit", (event) => {
	event.preventDefault();
	enter();
});
document.getElementById("lock-btn")?.addEventListener("click", () => show(true));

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
