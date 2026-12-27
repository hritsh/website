const root = document.documentElement;
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Double click a title bar to roll the window up, like windowshade on old macs.
document.addEventListener("dblclick", (event) => {
	const bar = event.target.closest(".title-bar");
	if (!bar || event.target.closest("a, button")) return;
	getSelection()?.removeAllRanges();
	bar.closest(".window").classList.toggle("shaded");
});

const DESKTOPS = 4;
document.querySelector(".main-header .resize")?.addEventListener("click", () => {
	const next = String((Number(root.dataset.desk ?? 0) + 1) % DESKTOPS);
	root.dataset.desk = next;
	try {
		localStorage.setItem("desk", next);
	} catch {}
});

document.querySelector(".main-header .close")?.addEventListener("click", () => {
	const off = document.createElement("dialog");
	off.className = "shutdown";
	off.innerHTML = `<div><p>you may now switch off your macintosh safely.</p><button class="btn" autofocus>restart</button></div>`;
	document.body.append(off);
	off.addEventListener("close", () => off.remove());
	off.querySelector("button").addEventListener("click", () => off.close());
	off.showModal();
});

// up up down down left right left right b a
const CODE = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a".split(" ");
const COLORS = ["#faf3dd", "#ff5555", "#ffff55", "#55aaff", "#aaff55"]; // the five 5c shells
let at = 0;
document.addEventListener("keydown", ({ key }) => {
	at = key === CODE[at] ? at + 1 : key === CODE[0] ? 1 : 0;
	if (at < CODE.length) return;
	at = 0;
	if (still) return;
	for (let i = 0; i < 24; i++) {
		const phone = document.createElement("i");
		phone.className = "flying-5c";
		phone.style.cssText = `--shell:${COLORS[i % 5]};top:${Math.random() * 100 - 30}vh`;
		document.body.append(phone);
		phone
			.animate([{ transform: "translate(105vw, 0)" }, { transform: "translate(-80px, 45vh)" }], {
				duration: 4000 + Math.random() * 4000,
				delay: Math.random() * 2500,
				fill: "backwards",
			})
			.finished.then(() => phone.remove());
	}
});
