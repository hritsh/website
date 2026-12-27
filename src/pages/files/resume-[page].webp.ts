import { resumePages } from "../../data/resume";

export async function getStaticPaths() {
	return (await resumePages()).map(({ webp }, i) => ({ params: { page: String(i + 1) }, props: { webp } }));
}

export const GET = ({ props }: { props: { webp: Buffer } }) => new Response(new Uint8Array(props.webp), { headers: { "content-type": "image/webp" } });
