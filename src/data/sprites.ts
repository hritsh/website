// Pixel art from src/assets/gear, inlined so a page of it costs no extra requests.
const files = import.meta.glob<string>("../assets/gear/*.png", { eager: true, query: "?inline", import: "default" });

export function sprite(name: string) {
	const src = files[`../assets/gear/${name}.png`];
	if (!src) throw new Error(`no sprite called ${name}`);
	const png = Buffer.from(src.split(",")[1], "base64");
	const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
	return { src, width: w * 2, height: h * 2, style: `--w:${w};--h:${h}`, alt: "", draggable: false as const };
}
