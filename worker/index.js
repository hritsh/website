import { summarise } from "./usage.js";

const HOUR = 3600;

async function usage() {
	const upstream = await fetch("https://tokscale.ai/api/users/hritsh", { cf: { cacheTtl: HOUR, cacheEverything: true } });
	if (!upstream.ok) return new Response(null, { status: 502 });
	return Response.json(summarise(await upstream.json()), { headers: { "cache-control": `public, max-age=${HOUR}` } });
}

// Static assets ignore Range requests, and Safari won't play video without them.
async function video(request, env) {
	const asset = await env.ASSETS.fetch(new Request(request.url, { method: "GET" }));
	const match = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
	const headers = new Headers(asset.headers);
	headers.set("accept-ranges", "bytes");
	if (!asset.ok || !match || (!match[1] && !match[2])) return new Response(asset.body, { status: asset.status, headers });

	const body = await asset.arrayBuffer();
	const size = body.byteLength;
	const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
	const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
	if (start > end) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
	headers.set("content-range", `bytes ${start}-${end}/${size}`);
	headers.set("content-length", String(end - start + 1));
	return new Response(body.slice(start, end + 1), { status: 206, headers });
}

export default {
	async fetch(request, env) {
		const { pathname } = new URL(request.url);
		if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405 });
		if (pathname === "/api/usage") return usage();
		if (pathname.endsWith(".mp4")) return video(request, env);
		return env.ASSETS.fetch(request);
	},
};
