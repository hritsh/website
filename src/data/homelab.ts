// Public page: device and app names only. No hosts, addresses, ports or locations.
export interface Device {
	id: string;
	name: string;
	/** Resting spot, as a fraction of the graph (desktop, then phone). */
	at: [number, number];
	small: [number, number];
	apps: string[];
	/** Agents that run here. Keys match the usage bars. */
	agents?: string[];
}

export const devices: Device[] = [
	{ id: "pro", name: "macbook pro", at: [0.5, 0.27], small: [0.27, 0.14], agents: ["claude", "codex", "antigravity-cli", "cursor", "pi"], apps: ["t3 code", "popchat"] },
	{ id: "air", name: "macbook air", at: [0.5, 0.75], small: [0.73, 0.42], agents: ["hermes"], apps: ["obsidian sync", "jellyfin", "t3 code"] },
	{ id: "watch", name: "pebble time 2", at: [0.12, 0.24], small: [0.74, 0.08], apps: ["bedroq"] },
	{ id: "flip", name: "z flip 6", at: [0.21, 0.52], small: [0.74, 0.22], apps: ["the phone i use"] },
	{ id: "5c", name: "iphone 5c", at: [0.12, 0.82], small: [0.27, 0.42], apps: ["lib5cdac", "cameralite"] },
	{ id: "kindle", name: "kindle voyage", at: [0.88, 0.22], small: [0.27, 0.6], apps: ["kindle paint", "kindle frame"] },
	{ id: "oneplus", name: "oneplus 8", at: [0.8, 0.53], small: [0.27, 0.78], apps: ["local llm", "broken screen"] },
	{ id: "cloud", name: "cloud boxes", at: [0.88, 0.84], small: [0.73, 0.66], apps: ["passwords", "vpn", "ad blocking"] },
	{ id: "leds", name: "led strip", at: [0.3, 0.91], small: [0.73, 0.84], apps: ["does what it's told"] },
];

export const cables: [string, string][] = [
	["pro", "air"],
	["watch", "flip"],
	["flip", "air"],
	["flip", "5c"],
	["pro", "kindle"],
	["oneplus", "air"],
	["cloud", "air"],
	["leds", "air"],
	["pro", "flip"],
];

export const agentNames: Record<string, string> = {
	claude: "claude code",
	codex: "codex",
	"antigravity-cli": "antigravity",
	cursor: "cursor",
	pi: "pi",
	hermes: "hermes",
};
