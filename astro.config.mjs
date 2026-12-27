import { defineConfig } from "astro/config";

export default defineConfig({
	site: "https://hritish.com",
	output: "static",
	prefetch: { prefetchAll: true, defaultStrategy: "hover" },
	build: {
		assets: "assets",
	},
});
