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
	apps: string[];
	/** Agents that run here. Keys match the usage bars. */
	agents?: string[];
}

export const devices: Device[] = [
	{ id: "pro", name: "macbook pro", sprite: "macbook-pro", at: [0.365, 0.115], small: [0.755, 0.353], about: "what i work on", status: ["battery", "wifi", "agent"], agents: ["claude", "codex", "antigravity-cli", "cursor", "pi"], apps: ["t3 code", "raymarch", "popchat"] },
	{ id: "air", name: "macbook air", sprite: "macbook-air", at: [0.632, 0.4], small: [0.755, 0.500], about: "home server, always on", status: ["plug", "wifi", "bluetooth", "agent"], agents: ["hermes"], apps: ["obsidian sync", "jellyfin", "t3 code", "photo backups", "alexa for the lights"] },
	{ id: "watch", name: "pebble time 2", sprite: "pebble-time-2", at: [0.1, 0.5], small: [0.245, 0.092], about: "how i talk to hermes", status: ["battery", "bluetooth"], apps: ["bedroq"] },
	{ id: "flip", name: "z flip 6", sprite: "z-flip-6", at: [0.365, 0.64], small: [0.755, 0.151], about: "my phone", status: ["battery", "wifi", "bluetooth"], apps: ["bedroq", "obsidian"] },
	{ id: "5c", name: "iphone 5c", sprite: "iphone-5c", at: [0.1, 0.86], small: [0.245, 0.225], about: "music and photos", status: ["battery", "bluetooth"], apps: ["lib5cdac", "cameralite", "oldsend"] },
	{ id: "kindle", name: "kindle voyage", sprite: "kindle-voyage", at: [0.1, 0.13], small: [0.245, 0.353], about: "drawing, photo frame", status: ["battery", "usb"], apps: ["kindle paint", "kindle frame"] },
	{ id: "projector", name: "projector", sprite: "projector", at: [0.9, 0.38], small: [0.755, 0.647], about: "the air's screen", status: ["plug"], apps: ["rooted android"] },
	{ id: "oneplus", name: "oneplus 8", sprite: "oneplus-8", at: [0.9, 0.87], small: [0.755, 0.904], about: "ran an llm, now it's stuck charging", status: ["broken", "usb"], apps: ["rooted", "local llm"] },
	{ id: "cloud", name: "cloud", sprite: "cloud", at: [0.9, 0.115], small: [0.245, 0.500], about: "two free servers and one i pay for", status: ["plug", "lock"], apps: ["vaultwarden", "vpn", "ad blocking"] },
	{ id: "leds", name: "led strip", sprite: "led-strip", at: [0.9, 0.625], small: [0.755, 0.761], about: "lights in my room", status: ["plug", "bluetooth"], apps: ["my own app", "voice control"] },
];

export const kinds = {
	internet: { label: "internet", color: "#ff5500" },
	tailscale: { label: "tailscale", color: "#0055ff" },
	bluetooth: { label: "bluetooth", color: "#aa00aa" },
	cable: { label: "cable", color: "#000000" },
} as const;

export interface Link {
	ends: [string, string];
	kind: keyof typeof kinds;
	/** Written on the line, so keep it to a word or two. */
	label: string;
	about: string;
	/** Which way things move. Nothing moves on a dead one. */
	flow: "there" | "back" | "both" | "dead";
}

export const links: Link[] = [
	{ ends: ["watch", "flip"], kind: "bluetooth", label: "my voice", flow: "both", about: "what i said goes out, the answer comes back." },
	{ ends: ["flip", "air"], kind: "internet", label: "questions", flow: "both", about: "what i asked the watch goes to hermes through a cloudflare tunnel, so it works from anywhere." },
	{ ends: ["flip", "5c"], kind: "bluetooth", label: "music", flow: "there", about: "spotify plays on the flip and comes out of the 5c's headphone jack." },
	{ ends: ["pro", "air"], kind: "tailscale", label: "notes, code", flow: "both", about: "obsidian notes stay in sync, and i can start coding agents on the air from the pro." },
	{ ends: ["pro", "kindle"], kind: "cable", label: "apps", flow: "there", about: "how the apps i make get onto it." },
	{ ends: ["air", "cloud"], kind: "internet", label: "backups", flow: "back", about: "my passwords get backed up to the air every 5 minutes." },
	{ ends: ["air", "projector"], kind: "cable", label: "movies", flow: "there", about: "the air plays, the projector shows it." },
	{ ends: ["air", "leds"], kind: "bluetooth", label: "colours", flow: "there", about: "from my phone, my watch, or by saying alexa." },
	{ ends: ["air", "oneplus"], kind: "cable", label: "nothing", flow: "dead", about: "it ran a small llm until it got stuck on the charging screen." },
];

/** Boxes drawn around the devices that share a network. */
export const networks = [
	{ name: "tailscale", members: ["pro", "air", "flip"], color: "#0055ff" },
	{ name: "bluetooth", members: ["watch", "flip", "5c"], color: "#aa00aa" },
	{ name: "at home", members: ["air", "projector", "leds", "oneplus"], color: "#00882b" },
];

export const agentNames: Record<string, string> = {
	claude: "claude code",
	codex: "codex",
	"antigravity-cli": "antigravity",
	cursor: "cursor",
	pi: "pi",
	hermes: "hermes",
};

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
