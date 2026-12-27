// PebbleOS's "moook" easing: a tiny wind-up, a jump, then a 4px overshoot that settles.
// Moves el from (dx, dy) to rest, or from rest to `exit` px away and leaves it there.
const FRAME = 33;

export function moook(el, dx, dy, delay = 0, exit = 0) {
	const toward = (v, k) => Math.sign(v) * Math.min(Math.abs(v), k);
	const at = (x, y) => ({ transform: `translate(${x}px, ${y}px)`, easing: "steps(1, end)" });
	const frames = exit
		? [0, -1, -2, 8].map((k) => at(0, k < 0 ? Math.sign(exit) * k : k && toward(exit, k))).concat(at(0, exit))
		: [
				...[0, 1, 20].map((k) => at(dx - toward(dx, k), dy - toward(dy, k))),
				...[4, 2, 1, 0].map((k) => at(-toward(dx, k), -toward(dy, k))),
			];
	return el.animate(frames, { duration: frames.length * FRAME, delay, fill: exit ? "forwards" : "backwards" });
}
