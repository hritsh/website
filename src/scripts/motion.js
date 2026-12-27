// The cursor spotlight on the desktop background.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function setupSpotlight() {
	if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

	const spot = document.createElement("div");
	spot.className = "cursor-spotlight";
	spot.setAttribute("aria-hidden", "true");
	document.body.appendChild(spot);

	let x = 0;
	let y = 0;
	let frame = 0;

	const paint = () => {
		frame = 0;
		// Snap to the 8px dither grid so the spotlight moves in pixel steps.
		spot.style.setProperty("--mx", `${Math.round(x / 8) * 8}px`);
		spot.style.setProperty("--my", `${Math.round(y / 8) * 8}px`);
	};

	window.addEventListener(
		"pointermove",
		(e) => {
			x = e.clientX;
			y = e.clientY;
			spot.classList.add("is-active");
			if (!frame) frame = requestAnimationFrame(paint);
		},
		{ passive: true },
	);

	document.documentElement.addEventListener("pointerleave", () => spot.classList.remove("is-active"));
	window.addEventListener("blur", () => spot.classList.remove("is-active"));
}

setupSpotlight();
