// The cd and the record. Every pixel is worked out on a tiny canvas, so the cover turns inside the pixel grid.
const discs = [...document.querySelectorAll("[data-disc]")].map((canvas) => ({ canvas, cd: canvas.dataset.disc === "cd", ctx: canvas.getContext("2d"), turn: 0, out: 0, seen: false }));
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEPS = 48;

const BLACK = [0, 0, 0];
const SHADOW = [150, 150, 150];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Six shades of each colour with a checkered dither between them.
const crunch = (value, x, y) => Math.max(0, Math.min(255, Math.round(value / 51 + (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) / 20) * 51));

/** The cover shrunk to size x size. */
function shrink(img, size) {
	const { width, height } = img;
	const side = Math.min(width, height);
	const ctx = new OffscreenCanvas(size, size).getContext("2d", { willReadFrequently: true });
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(img, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size, size);
	const { data } = ctx.getImageData(0, 0, size, size);
	for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) data[i + c] = crunch(data[i + c], (i / 4) % size, Math.floor(i / 4 / size));
	return (x, y) => {
		const i = (Math.max(0, Math.min(size - 1, y | 0)) * size + Math.max(0, Math.min(size - 1, x | 0))) * 4;
		return [data[i], data[i + 1], data[i + 2]];
	};
}

function cd(art, x, y, r, angle) {
	const d = Math.hypot(x, y);
	if (d > r) return null;
	if (d > r - 1.1 || (d > 2.9 && d < 4)) return BLACK;
	if (d <= 2.9) return null;
	if (d < 6.5) return [230, 230, 230];
	if (d < 7.5) return [120, 120, 120];
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const colour = art(x * cos + y * sin + r, y * cos - x * sin + r);
	// Two bands of light that stay put while the disc turns under them.
	const band = Math.floor(((((Math.atan2(y, x) + 2.2) % Math.PI) + Math.PI) % Math.PI) / 0.13);
	const light = [[255, 170, 255], [170, 255, 255], [255, 255, 170]][band];
	return light ? colour.map((c, i) => Math.round((c + light[i]) / 2 / 51) * 51) : colour;
}

function record(art, x, y, r, angle) {
	const d = Math.hypot(x, y);
	if (d > r) return null;
	if (d > r - 1.1 || d < 1.1) return BLACK;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const [u, v] = [x * cos + y * sin, y * cos - x * sin];
	if (d < 7) return art(u + 7, v + 7);
	if (d < 8) return BLACK;
	const shine = (Math.atan2(v, u) + Math.PI) % Math.PI;
	const lit = shine > 0.5 && shine < 0.85;
	return (d | 0) % 2 ? (lit ? [136, 136, 136] : [51, 51, 51]) : lit ? [85, 85, 85] : [17, 17, 17];
}

function draw(disc) {
	if (!disc.big) return;
	const { canvas, ctx } = disc;
	const { width, height } = canvas;
	const image = ctx.createImageData(width, height);
	const put = (x, y, colour) => {
		if (colour && x >= 0 && y >= 0 && x < width && y < height) image.data.set([...colour, 255], (y * width + x) * 4);
	};
	const angle = (disc.turn / STEPS) * Math.PI * 2;
	const size = disc.cd ? 44 : 38;
	const r = size / 2;
	const left = disc.cd ? 0 : 17 + disc.out;
	const each = (paint) => {
		for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) paint(x, y);
	};
	const face = disc.cd ? cd : record;
	const at = (x, y) => face(disc.cd ? disc.big : disc.small, x + 0.5 - r, y + 0.5 - r, r, angle);
	each((x, y) => at(x, y) && put(left + x + 1, y + 1, SHADOW));
	each((x, y) => put(left + x, y, at(x, y)));
	if (!disc.cd) {
		each((x, y) => put(x + 1, y + 1, SHADOW));
		each((x, y) => put(x, y, x && y && x < size - 1 && y < size - 1 ? disc.big(x, y) : BLACK));
	}
	ctx.putImageData(image, 0, 0);
}

export function cover(src) {
	const img = new Image();
	img.crossOrigin = "anonymous";
	img.onload = () => {
		for (const disc of discs) {
			disc.big = shrink(img, disc.cd ? 44 : 38);
			disc.small = shrink(img, 14);
			draw(disc);
		}
	};
	img.src = src;
}

// Ten frames a second, and none at all when it's off screen.
if (discs.length) {
	const watcher = new IntersectionObserver((entries) => {
		for (const { target, isIntersecting } of entries) discs.find(({ canvas }) => canvas === target).seen = isIntersecting;
	});
	for (const disc of discs) watcher.observe(disc.canvas);
	if (!still)
		setInterval(() => {
			if (document.hidden) return;
			for (const disc of discs) {
				if (!disc.seen) continue;
				disc.turn = (disc.turn + 1) % STEPS;
				disc.out += Math.sign((disc.canvas.closest("a").matches(":hover") ? 4 : 0) - disc.out);
				draw(disc);
			}
		}, 100);
}
