import { readFile } from "node:fs/promises";
import { ColorSpace, Document, Matrix } from "mupdf";
import sharp from "sharp";
import { profileData } from "./profile";

/** Every page of the resume as a picture, made from the pdf at build time so the two can't get out of step. */
export async function resumePages(width = 1800) {
	const pdf = Document.openDocument(await readFile(`${process.cwd()}/public${profileData.resumePath}`), "application/pdf");
	return Promise.all(
		Array.from({ length: pdf.countPages() }, async (_, i) => {
			const page = pdf.loadPage(i);
			const [x, y, right, bottom] = page.getBounds();
			const [w, h] = [right - x, bottom - y];
			const png = page.toPixmap(Matrix.scale(width / w, width / w), ColorSpace.DeviceRGB, false).asPNG();
			const webp = await sharp(png).webp({ quality: 80, effort: 6 }).toBuffer();
			const links = page
				.getLinks()
				.filter((link) => /^(https?|mailto):/.test(link.getURI()))
				.map((link) => {
					const [x0, y0, x1, y1] = link.getBounds();
					return { url: link.getURI(), style: `left:${((x0 - x) / w) * 100}%;top:${((y0 - y) / h) * 100}%;width:${((x1 - x0) / w) * 100}%;height:${((y1 - y0) / h) * 100}%` };
				});
			return { webp, width, height: Math.round((width * h) / w), links };
		}),
	);
}
