import { readFile } from "node:fs/promises";
import sharp from "sharp";

const done = new Map<string, Promise<string>>();

/** A small picture from public/ as a data uri, so a grid of icons arrives with the page instead of one request each. */
export function inline(path: string, size = 96) {
	const key = `${path}@${size}`;
	if (!done.has(key)) done.set(key, make(path, size));
	return done.get(key)!;
}

async function make(path: string, size: number) {
	const file = await readFile(`${process.cwd()}/public${path}`);
	if (path.endsWith(".svg")) return `data:image/svg+xml;base64,${file.toString("base64")}`;
	const webp = await sharp(file).resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
	return webp.length < file.length ? `data:image/webp;base64,${webp.toString("base64")}` : `data:image/png;base64,${file.toString("base64")}`;
}
