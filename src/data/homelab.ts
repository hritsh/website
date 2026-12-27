import type { App } from "./apps";

// Public page: device and app names only. No hosts, addresses, ports or locations.
export interface Device {
	id: string;
	name: string;
	/** File name in src/assets/gear. */
	sprite: string;
	/** Centre of the box, as a fraction of the graph (desktop, then phone). */
	at: [number, number];
	small: [number, number];
	about: string;
	/** Status glyphs in the title bar. Keys of `glyphs`. */
	status: (keyof typeof glyphs)[];
	/** What runs on it, main things first. */
	apps: App[];
}

export const devices: Device[] = [
	{ id: "pro", name: "macbook pro", sprite: "macbook-pro", at: [0.365, 0.18], small: [0.79, 0.2376], about: "what i work on", status: ["battery", "wifi", "agent"], apps: ["t3code", "claude", "codex", "antigravity", "cursor", "pi", "cra", "spark", "beeper", "obsidian", "spotify", "rex", "raymarch", "nvidia", "popchat", "bar", "zed", "compositor"] },
	{ id: "air", name: "macbook air", sprite: "macbook-air", at: [0.602, 0.4975], small: [0.79, 0.482], about: "home server", status: ["plug", "wifi", "bluetooth", "agent"], apps: ["hermes", "t3code", "spark", "beeper", "obsidian", "couchdb", "jellyfin", "photos", "nvidia", "alexa", "lights", "rex"] },
	{ id: "watch", name: "pebble time 2", sprite: "pebble-time-2", at: [0.1, 0.485], small: [0.21, 0.102], about: "talks to my ai agent", status: ["battery", "bluetooth"], apps: ["bedroq"] },
	{ id: "flip", name: "z flip 6", sprite: "z-flip-6", at: [0.365, 0.716], small: [0.79, 0.083], about: "my phone", status: ["battery", "wifi", "bluetooth"], apps: ["bedroq", "obsidian", "spotify", "localsend"] },
	{ id: "5c", name: "iphone 5c", sprite: "iphone-5c", at: [0.1, 0.837], small: [0.21, 0.2485], about: "music and photos", status: ["battery", "bluetooth"], apps: ["lib5cdac", "cameralite", "oldsend"] },
	{ id: "projector", name: "hy300 projector", sprite: "projector", at: [0.9, 0.425], small: [0.79, 0.65], about: "the air's screen", status: ["plug"], apps: ["android"] },
	{ id: "oneplus", name: "oneplus 8", sprite: "oneplus-8", at: [0.9, 0.851], small: [0.79, 0.9127], about: "stuck on the charging screen", status: ["broken", "usb"], apps: ["android"] },
	{ id: "cloud", name: "cloud", sprite: "cloud", at: [0.9, 0.153], small: [0.21, 0.477], about: "oracle, racknerd", status: ["plug", "lock"], apps: ["wireguard", "adguard", "vaultwarden", "caddy"] },
	{ id: "leds", name: "led strip", sprite: "led-strip", at: [0.9, 0.627], small: [0.79, 0.775], about: "lights in my room", status: ["plug", "bluetooth"], apps: ["lights"] },
];

export const kinds = {
	internet: { label: "internet", color: "#c04a00", icon: "internet", dash: "" },
	tailscale: { label: "tailscale", color: "#222222", icon: "tailscale", dash: "7 4" },
	bluetooth: { label: "bluetooth", color: "#0048c8", icon: "bluetooth", dash: "" },
	cable: { label: "cable", color: "#000000", icon: "cable", dash: "" },
} as const satisfies Record<string, { label: string; color: string; icon: App; dash: string }>;

export interface Link {
	ends: [string, string];
	kind: keyof typeof kinds;
	/** Written on the line, so keep it to a word or two. */
	label: string;
	about: string;
	/** When it isn't the one for its kind. */
	icon?: App;
	/** Which way things move. Nothing moves on a dead one. */
	flow: "there" | "back" | "both" | "dead";
}

export const links: Link[] = [
	{ ends: ["watch", "flip"], kind: "bluetooth", label: "my voice", flow: "both", about: "bedroq sends what i said to the phone, and gets the answer back." },
	{ ends: ["flip", "air"], kind: "internet", icon: "cloudflare", label: "questions", flow: "both", about: "a cloudflare tunnel from bedroq to the air. 0.3 seconds for simple stuff, 3 to 5 when hermes has to think." },
	{ ends: ["flip", "5c"], kind: "bluetooth", label: "music", flow: "there", about: "spotify plays on the flip and comes out of the 5c's headphone jack, through lib5cdac." },
	{ ends: ["pro", "air"], kind: "tailscale", label: "notes, code", flow: "both", about: "obsidian syncs through couchdb on the air, and t3 code can start agents on either mac." },
	{ ends: ["air", "cloud"], kind: "internet", label: "backups", flow: "back", about: "the servers' backups get copied to the air." },
	{ ends: ["air", "projector"], kind: "cable", label: "movies", flow: "there", about: "jellyfin plays on the air, the projector shows it." },
	{ ends: ["air", "leds"], kind: "bluetooth", label: "colours", flow: "there", about: "my watch, my phone, a hotkey and saying alexa all go through the air." },
	{ ends: ["air", "oneplus"], kind: "cable", label: "adb", flow: "dead", about: "it's rooted with a broken screen, so i ran it over usb with adb. now it won't boot past the charging screen." },
];

/** Areas drawn behind the devices that share a network. shade.js has a pattern for each one, in this order. */
export const networks = [
	{ name: "tailscale", icon: "tailscale", members: ["pro", "air", "flip"], from: "air", color: "#4b4846" },
	{ name: "bluetooth", icon: "bluetooth", members: ["watch", "flip", "5c"], from: "flip", color: "#0082fc" },
	{ name: "at home", icon: "home", members: ["air", "projector", "leds", "oneplus"], from: "leds", color: "#00882b" },
	{ name: "internet", icon: "internet", members: ["cloud"], from: "cloud", color: "#d9660a" },
] as const;

/** 9x9 bitmaps. */
export const glyphs = {
	plug: { label: "plugged in", color: "#ffff55", rows: ["..#...#..", "..#...#..", ".#######.", ".#######.", ".#######.", "..#####..", "....#....", "....#....", "....###.."] },
	battery: { label: "on battery", color: "#55ff55", rows: [".........", "########.", "#......#.", "#.####.##", "#.####.##", "#.####.##", "#......#.", "########.", "........."] },
	wifi: { label: "wifi", color: "#ffffff", rows: [".........", "..#####..", ".#.....#.", "#..###..#", "..#...#..", "....#....", "...###...", "....#....", "........."] },
	bluetooth: { label: "bluetooth", color: "#55aaff", rows: ["....#....", "....##...", "..#.#.#..", "...###...", "....#....", "...###...", "..#.#.#..", "....##...", "....#...."] },
	usb: { label: "usb", color: "#c0c0c0", rows: ["...###...", "...#.#...", ".#######.", ".#######.", ".#######.", ".#######.", "...###...", "....#....", "....#...."] },
	agent: { label: "runs agents", color: "#ff8855", rows: ["....#....", "....#....", ".#######.", ".#######.", ".#.###.#.", ".#######.", ".#.....#.", ".#######.", "........."] },
	broken: { label: "broken", color: "#ff5555", rows: ["#.......#", "##.....##", ".##...##.", "..##.##..", "...###...", "..##.##..", ".##...##.", "##.....##", "#.......#"] },
	lock: { label: "private", color: "#ffff55", rows: ["...###...", "..#...#..", "..#...#..", ".#######.", ".#######.", ".###.###.", ".###.###.", ".#######.", "........."] },
};
