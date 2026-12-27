// The gear drawer. CSS lays the things out, then matter.js takes over so you can throw them around.
import Matter from "matter-js";

const { Bodies, Body, Composite, Constraint, Engine } = Matter;
const cabinet = document.getElementById("gear");
const tray = document.getElementById("gear-tray");
const front = cabinet.querySelector(".front");
const card = document.getElementById("gear-card");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const engine = Engine.create({ gravity: { x: 0, y: 0 } });
const things = [...tray.querySelectorAll(".item")].map((el, i) => ({ el, tilt: (((i * 7) % 11) - 5) * 0.03 }));

let grip = null;
let shown = null;
let frame = 0;
let size = "";

// Resting spots come from the flex layout, and bodies only add an offset to them.
function place() {
	const now = `${tray.clientWidth}x${tray.clientHeight}`;
	if (now === size) return;
	size = now;
	const { clientWidth: w, clientHeight: h } = tray;
	Composite.clear(engine.world);
	const wall = (x, y, width, height) => Bodies.rectangle(x, y, width, height, { isStatic: true, restitution: 0.5 });
	Composite.add(engine.world, [wall(w / 2, -36, w + 200, 100), wall(w / 2, h + 50, w + 200, 100), wall(-46, h / 2, 100, h + 200), wall(w + 46, h / 2, 100, h + 200)]);
	for (const thing of things) {
		const { el, tilt } = thing;
		thing.x = el.offsetLeft + el.offsetWidth / 2;
		thing.y = el.offsetTop + el.offsetHeight / 2;
		thing.body = Bodies.rectangle(thing.x, thing.y, el.offsetWidth, el.offsetHeight, {
			angle: tilt,
			chamfer: { radius: 6 },
			restitution: 0.4,
			friction: 0.05,
			frictionAir: 0.07,
		});
		Composite.add(engine.world, thing.body);
	}
	draw();
}

function draw() {
	for (const { el, body, x, y } of things) {
		el.style.transform = `translate(${(body.position.x - x).toFixed(1)}px, ${(body.position.y - y).toFixed(1)}px) rotate(${body.angle.toFixed(3)}rad)`;
	}
	if (shown) aim();
}

function step() {
	Engine.update(engine, 1000 / 60);
	draw();
	const moving = grip || things.some(({ body }) => body.speed > 0.05 || body.angularSpeed > 0.002);
	frame = moving ? requestAnimationFrame(step) : 0;
}
const wake = () => {
	if (!frame) frame = requestAnimationFrame(step);
};

// The card sits above the thing, or below it when there's no room.
function aim() {
	const { min, max } = shown.body.bounds;
	const { offsetWidth: w, offsetHeight: h } = card;
	const x = Math.max(6, Math.min(tray.clientWidth - w - 8, (min.x + max.x - w) / 2));
	const y = min.y - h - 8 > 4 ? min.y - h - 8 : Math.min(max.y + 10, tray.clientHeight - h - 6);
	card.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

function show(thing) {
	if (thing === shown) return;
	shown = thing;
	card.hidden = !thing;
	if (!thing) return;
	card.replaceChildren(thing.el.querySelector("template").content.cloneNode(true));
	aim();
}

const find = (target) => things.find(({ el }) => el === target.closest?.(".item"));
tray.addEventListener("pointerover", (event) => !grip && event.pointerType === "mouse" && show(find(event.target)));
tray.addEventListener("pointerleave", (event) => !grip && event.pointerType === "mouse" && show(null));
tray.addEventListener("focusin", (event) => event.target.matches(":focus-visible") && show(find(event.target)));
tray.addEventListener("focusout", () => !grip && show(null));

tray.addEventListener("pointerdown", (event) => {
	const thing = find(event.target);
	show(thing);
	if (!thing) return;
	thing.el.setPointerCapture(event.pointerId);
	const point = (e) => {
		const box = tray.getBoundingClientRect();
		return { x: e.clientX - box.left - tray.clientLeft, y: e.clientY - box.top };
	};
	const from = point(event);
	grip = Constraint.create({
		pointA: from,
		bodyB: thing.body,
		pointB: { x: from.x - thing.body.position.x, y: from.y - thing.body.position.y },
		length: 0.01,
		stiffness: 0.12,
		damping: 0.1,
	});
	Composite.add(engine.world, grip);
	const move = (e) => {
		grip.pointA = point(e);
		wake();
	};
	thing.el.addEventListener("pointermove", move);
	thing.el.addEventListener(
		"lostpointercapture",
		() => {
			Composite.remove(engine.world, grip);
			grip = null;
			thing.el.removeEventListener("pointermove", move);
		},
		{ once: true },
	);
});

// Everything slides towards the back when the drawer is yanked open, and into the front when it's shut.
const jolt = (force) => {
	things.forEach(({ body }, i) => {
		Body.setVelocity(body, { x: ((i * 5) % 7) - 3, y: force * (0.6 + ((i * 3) % 5) / 6) });
		Body.setAngularVelocity(body, (((i * 11) % 9) - 4) * 0.012);
	});
	wake();
};

let busy = null;
function toggle(open) {
	front.setAttribute("aria-expanded", String(open));
	show(null);
	const full = tray.offsetHeight;
	cabinet.classList.remove("shut");
	busy?.cancel();
	const done = () => {
		busy = null;
		cabinet.classList.toggle("shut", !open);
		tray.style.marginTop = open ? "" : `${-full}px`;
	};
	if (still) return done();
	const at = (y) => ({ marginTop: `${Math.round(y)}px` });
	busy = tray.animate(open ? [at(-full), { ...at(-full * 0.04), offset: 0.75 }, at(0)] : [at(0), at(-full)], {
		duration: open ? 520 : 320,
		easing: open ? "cubic-bezier(.2,.8,.3,1)" : "ease-in",
	});
	busy.onfinish = done;
	jolt(open ? -4 : 6);
}
let mine = false;
front.addEventListener("click", () => {
	mine = true;
	toggle(front.getAttribute("aria-expanded") !== "true");
});

place();
new ResizeObserver(place).observe(tray);

// Starts shut, opens itself when you scroll to it and shuts once it's off screen. After you use the handle it's yours.
if (!still) {
	cabinet.classList.add("shut");
	front.setAttribute("aria-expanded", "false");
	tray.style.marginTop = `${-tray.offsetHeight}px`;
	const isOpen = () => front.getAttribute("aria-expanded") === "true";
	new IntersectionObserver(([entry]) => entry.isIntersecting && !mine && !isOpen() && toggle(true), { threshold: 0.9 }).observe(front);
	new IntersectionObserver(([entry]) => !entry.isIntersecting && isOpen() && toggle(false, true), { rootMargin: "-90px 0px" }).observe(cabinet);
}
