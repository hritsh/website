// Public page: device and app names only. No hosts, addresses, ports or locations.
export interface Device {
	id: string;
	name: string;
	/** File name in src/assets/gear. */
	sprite: string;
	/** Resting spot, as a fraction of the graph (desktop, then phone). */
	at: [number, number];
	small: [number, number];
	apps: string[];
	/** Agents that run here. Keys match the usage bars. */
	agents?: string[];
}

export const devices: Device[] = [
	{ id: "pro", name: "macbook pro", sprite: "macbook-pro", at: [0.33, 0.25], small: [0.3, 0.12], agents: ["claude", "codex", "antigravity-cli", "cursor", "pi"], apps: ["t3 code", "popchat"] },
	{ id: "air", name: "macbook air", sprite: "macbook-air", at: [0.6, 0.67], small: [0.64, 0.46], agents: ["hermes"], apps: ["obsidian sync", "jellyfin", "t3 code"] },
	{ id: "watch", name: "pebble time 2", sprite: "pebble-time-2", at: [0.09, 0.6], small: [0.15, 0.72], apps: ["bedroq"] },
	{ id: "flip", name: "z flip 6", sprite: "z-flip-6", at: [0.34, 0.76], small: [0.46, 0.7], apps: ["the phone i use"] },
	{ id: "5c", name: "iphone 5c", sprite: "iphone-5c", at: [0.2, 0.84], small: [0.3, 0.9], apps: ["lib5cdac", "cameralite"] },
	{ id: "kindle", name: "kindle voyage", sprite: "kindle-voyage", at: [0.09, 0.22], small: [0.14, 0.37], apps: ["kindle paint", "kindle frame"] },
	{ id: "projector", name: "projector", sprite: "projector", at: [0.57, 0.2], small: [0.8, 0.1], apps: ["airplay"] },
	{ id: "oneplus", name: "oneplus 8", sprite: "oneplus-8", at: [0.92, 0.77], small: [0.86, 0.7], apps: ["local llm", "broken screen"] },
	{ id: "cloud", name: "cloud", sprite: "cloud", at: [0.9, 0.3], small: [0.17, 0.55], apps: ["vaultwarden", "vpn", "ad blocking"] },
	{ id: "leds", name: "led strip", sprite: "led-strip", at: [0.74, 0.16], small: [0.76, 0.27], apps: ["my own app", "voice control"] },
];

/** The third value marks bluetooth and wifi links, which are drawn dotted. */
export const cables: [string, string, boolean?][] = [
	["pro", "air"],
	["pro", "kindle"],
	["pro", "projector", true],
	["watch", "flip", true],
	["5c", "flip", true],
	["flip", "air", true],
	["oneplus", "air"],
	["cloud", "air"],
	["leds", "air", true],
];

export const agentNames: Record<string, string> = {
	claude: "claude code",
	codex: "codex",
	"antigravity-cli": "antigravity",
	cursor: "cursor",
	pi: "pi",
	hermes: "hermes",
};
