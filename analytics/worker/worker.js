// Serves the homepage counters from Workers KV at the edge.
// The analytics VPS pushes updates with PUT and a shared bearer token; anyone can GET.
const KEY = "counters";
const HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "public, max-age=30",
  "X-Content-Type-Options": "nosniff",
};

function authorized(request, secret) {
  const given = new TextEncoder().encode(request.headers.get("Authorization") ?? "");
  const expected = new TextEncoder().encode(`Bearer ${secret}`);
  return !!secret && given.byteLength === expected.byteLength && crypto.subtle.timingSafeEqual(given, expected);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== "/" && pathname !== "/counters.json") return new Response("Not found", { status: 404 });
    if (request.method === "GET" || request.method === "HEAD") {
      // cacheTtl keeps the value hot in each data center, so reads skip the central store.
      const body = (await env.COUNTERS.get(KEY, { cacheTtl: 30 })) ?? "{}";
      return new Response(request.method === "HEAD" ? null : body, { headers: HEADERS });
    }
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: HEADERS });
    if (request.method !== "PUT") return new Response("Method not allowed", { status: 405 });
    if (!authorized(request, env.PUBLISH_TOKEN)) return new Response("Unauthorized", { status: 401 });
    const body = await request.text();
    if (body.length > 4096) return new Response("Too large", { status: 413 });
    try {
      const data = JSON.parse(body);
      if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error();
    } catch {
      return new Response("Expected a JSON object", { status: 400 });
    }
    await env.COUNTERS.put(KEY, body);
    return new Response(null, { status: 204 });
  },
};
