// The copy of my mac on the homelab page: spaces, raymarch, dictation and themes.
import { onSong } from "./song.js";

const desk = document.getElementById("desk");
const under = desk.nextElementSibling;
const $ = (selector) => desk.querySelector(selector);
const all = (selector, root = desk) => [...root.querySelectorAll(selector)];
const press = (buttons, on) => buttons.forEach((button) => button.setAttribute("aria-pressed", String(on(button))));

function space(n) {
	const buttons = all("[data-space-to]");
	press(buttons, (button) => button.dataset.spaceTo === String(n));
	all("[data-pane]").forEach((pane) => (pane.hidden = pane.dataset.pane !== String(n)));
	$(".front").textContent = buttons[n - 1].getAttribute("aria-label");
}

function theme(name) {
	desk.dataset.theme = name;
	press(all("[data-pick]", under), (button) => button.dataset.pick === name);
}

// raymarch
const box = $(".raymarch");
const search = box.querySelector("input");
const rows = all("li", box);
let picked = 0;
const found = () => rows.filter((row) => !row.hidden);
function pick(n) {
	const list = found();
	picked = Math.max(0, Math.min(list.length - 1, n));
	rows.forEach((row) => row.firstElementChild.classList.toggle("on", row === list[picked]));
	const row = list[picked];
	const list_ = row?.parentElement;
	if (row) list_.scrollTop = Math.max(row.offsetTop + row.offsetHeight - list_.offsetTop - list_.clientHeight + 6, Math.min(list_.scrollTop, row.offsetTop - list_.offsetTop - 6));
}
function filter() {
	const words = search.value.trim().toLowerCase();
	rows.forEach((row) => (row.hidden = !row.textContent.toLowerCase().includes(words)));
	pick(0);
}
function launcher(open) {
	box.hidden = !open;
	if (!open) return;
	search.value = "";
	filter();
	search.focus({ preventScroll: true });
}
function run(command) {
	launcher(false);
	const [what, value] = command.split(":");
	if (what === "open") space(Number(value));
	if (what === "theme") theme(value);
	if (what === "dictate") dictate();
}
search.addEventListener("input", filter);
box.addEventListener("keydown", (event) => {
	const way = { ArrowDown: 1, ArrowUp: -1 }[event.key];
	if (way) pick(picked + way);
	else if (event.key === "Enter") found()[picked]?.firstElementChild.click();
	else if (event.key === "Escape") launcher(false);
	else return;
	event.preventDefault();
});
box.addEventListener("pointermove", ({ target }) => {
	const n = found().indexOf(target.closest("li"));
	if (n >= 0 && n !== picked) pick(n);
});

// t3 code
const form = $("form");
const message = form.elements.message;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const lines = ["why do the project icons take so long to load", "the lock screen could just be a cd rotating with the cover art on it", "make it like coverflow on ios", "the lines in the graph arent really visible"];
const answers = ["This is a copy. The real one's on my mac.", "There's no model behind this one."];
let said = 0;
let answered = 0;
let busy = false;

async function dictate() {
	if (busy) return;
	busy = true;
	space(3);
	$(".hud").hidden = false;
	await sleep(1800);
	$(".hud").hidden = true;
	message.value = lines[said++ % lines.length];
	busy = false;
}
form.addEventListener("submit", async (event) => {
	event.preventDefault();
	const text = message.value.trim();
	if (!text) return;
	message.value = "";
	const log = $(".log:not([hidden])");
	const add = (who, words) => {
		const line = document.createElement("p");
		line.className = who;
		line.textContent = words;
		log.append(line);
		log.scrollTop = log.scrollHeight;
		return line;
	};
	add("me", text);
	const wait = add("did", "Thinking");
	await sleep(1200);
	wait.remove();
	add("ai", answers[answered++ % answers.length]);
});

desk.addEventListener("click", ({ target }) => {
	const button = target.closest("button");
	if (!box.hidden && !box.contains(target)) launcher(false);
	if (!button) return;
	const { spaceTo, thread, run: command } = button.dataset;
	if (spaceTo) space(Number(spaceTo));
	if (command) run(command);
	if (thread) {
		press(all("[data-thread]"), (one) => one === button);
		all("[data-log]").forEach((log) => (log.hidden = log.dataset.log !== thread));
	}
});
under.addEventListener("click", ({ target }) => {
	const button = target.closest("button");
	if (button?.dataset.pick) theme(button.dataset.pick);
	if (button?.dataset.do === "raymarch") launcher(box.hidden);
	if (button?.dataset.do === "dictate") dictate();
});

// The bar and spotify show what i'm really playing.
onSong(({ title, artist, url, art, playing, when }) => {
	const song = $(".song");
	song.querySelector("span").textContent = `${title.toLowerCase()} - ${artist.toLowerCase()}`;
	song.href = url;
	$(".name").textContent = title.toLowerCase();
	$(".artist").textContent = artist.toLowerCase();
	$(".when").textContent = playing ? "playing now" : when;
	if (art) $(".cover").src = art;
});

const clock = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });
const tick = () => {
	$("time").textContent = clock.format(new Date()).toLowerCase().replace(/\s/, "");
	$(".watts output").textContent = `${(11 + Math.random() * 5).toFixed(2)}w`;
};
tick();
setInterval(() => document.hidden || tick(), 4000);
