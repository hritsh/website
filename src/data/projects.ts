export const projectTypes = ["hardware", "ai", "apps", "web", "games", "open source"] as const;
export type ProjectType = (typeof projectTypes)[number];

export const typeNotes: Record<ProjectType, string> = {
	hardware: "old phones, watches and kindles",
	ai: "agents, chatbots and models",
	apps: "for macs, phones and the terminal",
	web: "sites and browser extensions",
	games: "one i made, one i got running",
	"open source": "prs to other people's projects",
};

/** A paragraph, or a list. */
type Block = string | string[];

export interface Project {
	slug: string;
	name: string;
	types: ProjectType[];
	year: number;
	icon: string;
	/** Tiles, list view and link previews. */
	blurb: string;
	body: Block[];
	sections?: { title: string; body: Block[] }[];
	stack?: string;
	repo?: string;
	links?: { label: string; url: string }[];
	image?: string;
	/** Muted loop shown instead of image, which becomes its poster. */
	video?: string;
	alt?: string;
	/** More pictures, shown under the text. */
	shots?: { src: string; alt: string }[];
	/** Shown on the homepage. */
	featured?: boolean;
}

const media = (file: string) => `/projects/media/${file}`;
const gh = (repo: string) => `https://github.com/${repo.includes("/") ? repo : `hritsh/${repo}`}`;

export const projectsData: Project[] = [
	{
		slug: "lib5cdac",
		name: "lib5cdac",
		types: ["hardware", "apps"],
		year: 2026,
		icon: "/projects/lib5cdac.png",
		featured: true,
		blurb: "turns an iphone 5c into a bluetooth dac",
		body: [
			"lib5cdac is an app for a jailbroken iphone 5c that turns the phone into a bluetooth receiver. my main phone sees it as a bluetooth speaker called iphone 5c dac, and the music comes out of the 5c's headphone jack.",
			"i wanted to wear my wired earphones to stay performative, without having to deal with the cable. a wireless dac was too expensive, and i carry a 5c around for photos anyways, so i jailbroke it and made this.",
		],
		sections: [
			{
				title: "how it works",
				body: [
					"ios can send bluetooth audio but it can't receive it. so the app takes the bluetooth chip away from ios, runs its own bluetooth stack on it, and gives it back when you turn it off. nothing runs while it's off.",
				],
			},
			{
				title: "what it does",
				body: [
					[
						"looks like a cassette deck, with the track name, artist and cover art",
						"play, pause and skip from the 5c",
						"10 band equaliser, with presets i made for the koss porta pro and earpods",
						"reconnects by itself, and another device can take over like with wireless earbuds",
						"shows the codec, bitrate and battery",
					],
				],
			},
			{ title: "does it work", body: ["on my 5c, on ios 10.3.3, with my z flip 6 and my mac. i haven't tried any other phone."] },
		],
		stack: "c, objective-c",
		repo: gh("lib5cdac"),
		image: media("lib5cdac.webp"),
		alt: "the cassette deck, equaliser and sources screens",
	},
	{
		slug: "gta-saif-extended",
		name: "gta saif extended",
		types: ["games", "open source"],
		year: 2026,
		icon: "/icons/gta-saif-extended.png",
		featured: true,
		blurb: "a 20 city gta san andreas mod, on a mac",
		body: [
			"this runs gta san andreas on apple silicon macs, with project eagle, a mod that puts 20 cities, like liberty city and vice city, on the same map.",
			"it's my fork of saif runtime, which runs the windows version of the game on a mac without wine. project eagle crashed on it, so i fixed what was missing.",
		],
		sections: [
			{
				title: "what i had to fix",
				body: [
					[
						"x86, sse and critical-section instructions that saif was emulating the slow way. translating them natively cut fallbacks by 97% and took project eagle from 62 fps up to around 80–92 fps (peaking at 117 with vsync)",
						"a shader instruction and metal blend factor it didn't know",
						"a crash every time you put a waypoint on the map, because the gps used windows threads that didn't exist",
						"a memory check that broke project2dfx, the mod that lights up the whole map at night. i sent that one back to saif",
						"native macos gamepad support through sdl3, plus a launcher profile switcher and vsync toggle",
					],
				],
			},
			{
				title: "how it runs",
				body: [
					"on my m1 pro, project eagle averages around 80–92 fps with promotion vsync (peaking up to 117), and normal san andreas with all 5 supported mods stays locked at 120. the mod has its own saves so it can't mess up your normal ones.",
					"you need your own copy of the game. it's still experimental, i've only tested it on my mac.",
				],
			},
		],
		stack: "c++, metal",
		repo: gh("gta-saif-extended"),
		links: [
			{ label: "download", url: "https://hritsh.github.io/gta-saif-extended/" },
			{ label: "saif", url: gh("saif-runtime/saif-runtime") },
			{ label: "#34", url: "https://github.com/saif-runtime/saif-runtime/pull/34" },
		],
		image: media("gta-saif-extended.webp"),
		alt: "standing outside cj's house on grove street",
		shots: [
			{ src: media("gta-liberty-city.webp"), alt: "liberty city" },
			{ src: media("gta-vice-city.webp"), alt: "vice city" },
			{ src: media("gta-las-venturas.webp"), alt: "las venturas" },
			{ src: media("gta-map.webp"), alt: "the map with every city on it" },
		],
	},
	{
		slug: "bedroq",
		name: "bedroq",
		types: ["hardware", "ai"],
		year: 2026,
		icon: "/projects/bedroq.png",
		featured: true,
		blurb: "talk to my home server from a pebble watch",
		body: [
			"bedroq is an app for my pebble watch that lets me talk to hermes, the ai agent on my home server. you hold a button and speak, and the answer comes back as a chat.",
			"it's a fork of bucky, a pebble assistant that already did timers, alarms, weather and music.",
		],
		sections: [
			{
				title: "making it fast",
				body: [
					"the first version went through discord, and just getting there and back took 2.6 seconds. now the watch talks to a small server on my macbook air through a cloudflare tunnel, and that takes 0.3. if the tunnel's down it goes back to discord.",
					"waiting 10 seconds for an llm to save a quick note was dumb, so notes, todos and reminders go straight into obsidian. the lights skip the llm too.",
				],
			},
			{
				title: "what else it does",
				body: [
					[
						"ramble: talk for up to 5 minutes, and it gets transcribed at home and saved to obsidian",
						"shows how much claude and codex i have left",
						"tells you the time in any city, with a bar for day and night there",
						"opens old chats so you can carry on from the watch",
					],
				],
			},
		],
		stack: "c, javascript, python",
		repo: gh("bedroq"),
		image: media("bedroq.webp"),
		alt: "bedroq on a pebble: home, thinking, chat, menu and limits",
	},
	{
		slug: "raymarch",
		name: "raymarch",
		types: ["apps", "open source"],
		year: 2026,
		icon: "/setup/raymarch.png",
		featured: true,
		blurb: "my fork of a mac launcher, to replace raycast",
		body: [
			"raymarch is a launcher for macs, like spotlight or raycast. you press a key, type a few letters, and it opens the app or runs the command. it also does dictation, clipboard history and window tiling.",
			"sylvan franklin made the original in plain swift. i use a launcher all day and raycast kept missing key presses, so i forked raymarch and keep adding whatever i miss.",
		],
		sections: [
			{
				title: "why",
				body: [
					"raycast runs a script's hotkey through a hidden web view, then node, then bash. this registers it with macos directly and runs swift, so it doesn't get lost.",
				],
			},
			{
				title: "dictation",
				body: [
					"press a key, talk, and it types where the cursor is, in under half a second. it all runs on the mac.",
					[
						"nvidia's parakeet tdt 0.6b v3, on the neural engine through fluidaudio. it's 460mb and does 25 languages",
						"parakeet ctc 110m listens for a list of names and words, and fixes the ones that got misheard",
						"live captions next to the cursor, and you can edit them before it pastes",
						"takes out um and uh",
						"phonon-2 is there too. it's english only and uses less memory",
					],
				],
			},
			{
				title: "clipboard",
				body: [
					[
						"searches the text inside images, with apple's vision framework",
						"copied files stay files, so pasting gives you the real one",
						"paste and keep it open, for pasting a few things in a row",
						"uploads photos to google photos in original quality",
					],
				],
			},
			{
				title: "windows and apps",
				body: [
					[
						"tiles windows and moves them between screens, leaving room for my bar",
						"jumps to an app on another space without the slide, by messaging a small daemon over a unix socket",
						"caps lock as a hyper key",
					],
				],
			},
			{
				title: "everything else",
				body: [
					[
						"plays spotify songs without opening it, queues them, and adds what's playing to a playlist",
						"screenshots of a window, a region or a screen, and copying text off the screen",
						"a calculator with units, percentages, currency and time zones",
						"vpn, keyboard backlight and keeping the mac awake, all on hotkeys",
						"synonyms, camera preview, quick look and an emoji picker",
						"stats on what i use it for, like spotify wrapped",
					],
				],
			},
			{
				title: "themes",
				body: ["obsidian, borland and matrix in 6 colours. the picker previews them as you scroll, and it changes the launcher, my bar and the window borders together."],
			},
		],
		stack: "swift, lua",
		repo: gh("raymarch"),
		links: [{ label: "original", url: gh("SylvanFranklin/raymarch") }],
		image: media("raymarch.webp"),
		alt: "my raymarch in green, with the theme picker open",
		shots: [
			{ src: "/setup/launcher-borland.webp", alt: "the borland theme" },
			{ src: "/setup/launcher-cyan.webp", alt: "settings in cyan" },
			{ src: "/setup/launcher-emoji.webp", alt: "the emoji picker" },
		],
	},
	{
		slug: "kindle-paint",
		name: "kindle paint",
		types: ["hardware", "apps"],
		year: 2026,
		icon: "/icons/kindle-paint.png",
		featured: true,
		blurb: "macpaint for a jailbroken kindle",
		body: [
			"kindle paint is a drawing app for jailbroken kindles, modelled on macpaint, the one that came with the first mac. it has shapes, a fill bucket, patterns, undo and 8 pages, and it's about 140kb.",
			"i jailbroke my kindle voyage and the only drawing app i found for it had one brush and couldn't save, so i made my own.",
		],
		sections: [
			{
				title: "drawing on e-ink",
				body: [
					"e-ink is slow. while you're drawing it only refreshes the bit you touched, in black and white. when you lift your finger it does a proper refresh to clear the ghosting.",
					"kindles also send every touch to everything, so at first my drawing was opening the home menu underneath. now it pauses the kindle's own software while it's open, and wakes it back up even if the app crashes.",
				],
			},
		],
		stack: "c, fbink",
		repo: gh("kindle-paint"),
		image: media("kindle-paint.webp"),
		alt: "a trollface drawn in kindle paint",
	},
	{
		slug: "edge-finder",
		name: "edge finder",
		types: ["ai"],
		year: 2026,
		icon: "/icons/edge-finder.png",
		featured: true,
		blurb: "a model that tries to beat polymarket",
		body: [
			"edge finder is a model that looks for wrong odds on polymarket, a site where people bet on things like elections and sports. it was a class project.",
			"prices on polymarket are basically odds, so we trained the model on 143,691 finished markets to spot when they were off.",
		],
		sections: [
			{
				title: "did it work",
				body: [
					"on old data, yes. it was slightly but reliably better than the market on 94,294 rows it had never seen. then we ran it live and it wasn't.",
					"knowing what kind of question it was helped the most, mainly for exact scores in sports. giving it the actual text of the question made it worse, because it memorised topics from old markets.",
				],
			},
		],
		stack: "python, gradient boosting, pytorch",
		repo: gh("edgefinder"),
		links: [{ label: "results", url: "https://hritsh.github.io/edgefinder/" }],
		image: media("edgefinder.webp"),
		alt: "chart: the model beats the market on test data but not live",
	},
	{
		slug: "popchat",
		name: "popchat",
		types: ["apps", "ai"],
		year: 2026,
		icon: "/projects/popchat.png",
		featured: true,
		blurb: "every ai chat in one window, on a hotkey",
		body: [
			"popchat is a mac app that puts chatgpt, claude, gemini and grok in one window, which drops down over whatever you're doing when you press a key. they're the actual sites, in tabs, and each one has its own key.",
			"it's under 1mb because it uses the browser that's already in macos, and it doesn't need any api keys.",
			"there's also a small bar for quick questions. it uses a temporary chat so it doesn't fill up your history, and if the answer turns into a real conversation you can move it into a tab.",
		],
		stack: "swift, webkit",
		repo: gh("popchat"),
		image: media("popchat.webp"),
		alt: "popchat with a tab each for chatgpt, claude, gemini and grok",
	},
	{
		slug: "dotfiles",
		name: "dotfiles",
		types: ["apps"],
		year: 2026,
		icon: "/icons/dotfiles.png",
		featured: true,
		blurb: "how my mac looks, and its custom bar",
		body: [
			"dotfiles are the config files that decide how your computer looks and works. these are the ones for my mac: the bar, my code editors, a themed spotify, square window borders and a few small swift tools.",
			"the bar at the top is sketchybar, which replaces the normal menu bar. it shows my spaces, what's playing, how much claude, codex and antigravity i have left, how many watts the mac is using, and the usual battery and volume.",
		],
		sections: [
			{ title: "themes", body: ["matrix in 6 colours, obsidian and borland. switching takes about 30ms, and it changes the bar, my launcher and the window borders together."] },
			{ title: "speed", body: ["the bar used to run 3 helpers that used 1.35% of the cpu. now it's one, and it uses 0.47%."] },
		],
		stack: "shell, lua, swift",
		repo: gh("dotfiles"),
		links: [{ label: "the full setup", url: "/homelab/#setup" }],
		image: media("dotfiles.webp"),
		alt: "the bar in seven themes",
	},
	{
		slug: "cameralite",
		name: "cameralite",
		types: ["hardware", "apps"],
		year: 2026,
		icon: "/icons/cameralite.png",
		featured: true,
		blurb: "a camera tweak for a jailbroken iphone",
		body: [
			"cameralite is a tweak for the camera on a jailbroken iphone 5c. a tweak changes an app that's already on the phone, so this is still the normal ios 10 camera, with the settings apple left out. it installs as a .deb and it's 77kb.",
			"the one i used before this crashed every time i flipped to the front camera, so i made a smaller one.",
		],
		sections: [
			{
				title: "what it adds",
				body: [
					[
						"selfies that save the way you saw them, not flipped",
						"front flash, by turning the screen white",
						"a grid, and 3:2, 16:9 and square photos",
						"flash and timer in one tap instead of a menu",
						"timer shots that take 1 photo and not 10",
					],
				],
			},
		],
		stack: "objective-c",
		repo: gh("CameraLite"),
		image: media("cameralite.webp"),
		alt: "the ios 10 camera with a grid, and the settings page",
	},
	{
		slug: "kindle-frame",
		name: "kindle frame",
		types: ["hardware", "apps"],
		year: 2026,
		icon: "/icons/kindle-frame.png",
		featured: true,
		blurb: "a photo frame app for a jailbroken kindle",
		body: [
			"kindle frame is an app that turns a jailbroken kindle into a photo frame. you point it at a folder of photos and it goes through them. e-ink doesn't use any power to keep a picture up, so it's a good job for an old kindle.",
			"tap the screen and you can change the brightness, contrast, how many greys it uses and the dithering while you look at the photo. there's a sketch mode too. the page buttons skip photos.",
		],
		stack: "c, fbink",
		repo: gh("kindle-frame"),
		image: media("kindle-frame.webp"),
		alt: "nasa's earthrise photo on the kindle, then in dots with the controls open",
	},
	{
		slug: "teauxdeaux",
		name: "teauxdeaux",
		types: ["apps", "web"],
		year: 2026,
		icon: "/icons/teauxdeaux.png",
		featured: true,
		blurb: "a daily planner on my own machine",
		body: [
			"teauxdeaux is a daily planner that runs in the browser, off my own mac. the days are on top, lists are underneath, and you drag stuff between them. the days scroll forever both ways.",
			"it's based on teuxdeux, which i liked, but i wanted lists, subtasks and notes in it. everything's in one sqlite file. it has reminders, keyboard shortcuts for everything, and a skin that looks like a notebook.",
		],
		stack: "typescript, bun, sqlite",
		repo: gh("teauxdeaux"),
		image: media("teauxdeaux.webp"),
		alt: "the planner board with days on top and categories below",
	},
	{
		slug: "clanker-fm",
		name: "clanker-fm",
		types: ["ai", "web"],
		year: 2025,
		icon: "/projects/clanker_fm.png",
		featured: true,
		blurb: "roasts your music taste",
		body: [
			"clanker-fm is a website where an ai judges your music taste. you log in with spotify, it goes through your listening history, asks you 6 questions about it and gives you a score out of 10. there's also a page with your stats, and one that finds people with similar taste.",
			"spotify wrapped got boring and it's only once a year. pudding.cool made a great one of these, but it had fixed rules and i wanted to see what a real model would say.",
		],
		sections: [
			{
				title: "how it works",
				body: [
					"the first version called the ai for every question, so it was slow and kept sending the same data. now it's 2 calls: one for your recent tracks, and one that writes the questions, every possible reaction and the verdict at once. the questions feel instant and it uses about 40% fewer tokens.",
				],
			},
			{ title: "right now", body: ["spotify won't let small apps go public anymore, so i'm adding last.fm."] },
		],
		stack: "next.js, supabase, openai, gemini",
		repo: gh("clanker-fm"),
		links: [{ label: "live", url: "https://clanker-fm.hritish.com" }],
		image: media("clanker-fm.webp"),
		video: media("clanker-fm.mp4"),
		alt: "clanker scanning someone's albums and complaining",
	},
	{
		slug: "jpeg98",
		name: "jpeg98",
		types: ["web"],
		year: 2025,
		icon: "/projects/jpeg98.png",
		featured: true,
		blurb: "deep fries your photos",
		body: [
			"jpeg98 is a website that ruins your photos on purpose, by compressing them until they look like they've been sent through 12 forums. drop in an image, turn the quality down, and there's a loop slider that does it over and over. it all happens in your browser, nothing gets uploaded.",
			"i wanted crunchy photos for this site, and every tool was either too clean or took too many steps.",
		],
		stack: "svelte, 98.css",
		repo: gh("jpeg98"),
		links: [{ label: "live", url: "https://hritsh.github.io/jpeg98/" }],
		image: media("jpeg98.webp"),
		video: media("jpeg98.mp4"),
		alt: "a photo of a lion getting compressed",
	},
	{
		slug: "garmin-g-shock",
		name: "garmin g-shock",
		types: ["hardware"],
		year: 2025,
		icon: "/projects/garmin_gshock.png",
		featured: true,
		blurb: "a g-shock face for garmin watches",
		body: [
			"a watch face for garmin watches that looks like an old casio g-shock. it fits steps, heart rate, body battery, weather, a second time zone and how many days of battery are left, and it comes in grey, red and green.",
			"i missed the lcd look of my old casio, and the casio faces on the garmin store weren't customisable enough, so i drew one in figma. the colours look super bright here because garmin screens are dim.",
		],
		stack: "monkey c, figma",
		repo: gh("garmin-gshock"),
		image: media("garmin-g-shock.webp"),
		alt: "the watch face in grey, green and red",
	},
	{
		slug: "minima",
		name: "minima",
		types: ["games"],
		year: 2022,
		icon: "/projects/minima.png",
		featured: true,
		blurb: "a small rpg about a dying earth",
		body: [
			"minima is a small top down game where you walk around what's left of a base on a dying earth and talk to people. you can play it in the browser. i made it for the hp gaming garage hackathon in 2022, and it came 3rd.",
		],
		stack: "godot, aseprite",
		repo: gh("minima"),
		links: [{ label: "play", url: "https://hritish.itch.io/minima" }],
		image: media("minima.webp"),
		video: media("minima.mp4"),
		alt: "walking around a dark base in minima",
	},
	{
		slug: "discord-autosend",
		name: "discord autosend",
		types: ["apps"],
		year: 2021,
		icon: "/projects/discord_autosend.png",
		featured: true,
		blurb: "sends discord messages on repeat",
		body: [
			"discord autosend is a windows app that sends the same discord message over and over. you give it a channel, a message and a number, and it opens a browser and types it out that many times.",
			"it's my first project, and somehow still the most starred one. it's capped at one a second because discord complains otherwise. i haven't touched it since 2021, and it can get your account banned.",
		],
		stack: "python, selenium, pyqt5",
		repo: gh("discord-autosend"),
		image: media("discordautosend.webp"),
		alt: "the autosend window sending test messages to a channel",
	},
	{
		slug: "oldsend",
		name: "oldsend",
		types: ["apps", "open source"],
		year: 2026,
		icon: "/projects/oldsend.png",
		blurb: "sends files to and from an iphone 5c",
		body: [
			"oldsend is an app for sending files to and from really old iphones over wifi. it works with localsend, which does the same on newer devices. it was made for ios 3, and on my iphone 5c with ios 10 a lot of it was broken, so i forked it.",
		],
		sections: [
			{
				title: "what my fork fixes",
				body: [
					[
						"photos arrive at full size, the right way up, with their original name and date. before, they were shrunk to 800px and rotated",
						"alerts have text in them instead of being blank white boxes",
						"it fills the 4 inch screen",
						"it asks for photo and wifi permissions, which ios 10 needs",
					],
				],
			},
		],
		stack: "objective-c",
		repo: gh("OldSend"),
		links: [{ label: "original", url: gh("lihaoyun6/OldSend") }],
		image: media("oldsend.webp"),
		alt: "oldsend's receive, send and history screens",
	},
	{
		slug: "cra",
		name: "cra",
		types: ["open source"],
		year: 2026,
		icon: "/setup/cra.png",
		blurb: "fixes for the browser i use",
		body: [
			"cra is an open source browser for macs, made to replace arc. i use it all day, so when something annoys me i fix it. four of my fixes are in it now.",
		],
		sections: [
			{
				title: "merged",
				body: [
					[
						"compact tabs, a setting that fits more in the sidebar (#956)",
						"close tab in a favourite's menu actually closes it (#766)",
						"history stays in the profile it came from. almost everything i'd visited was showing up in every profile (#732)",
						"long tooltips don't get cut off (#1120)",
					],
				],
			},
		],
		stack: "swift",
		repo: gh("crabrowser/cra"),
		links: [
			{ label: "#956", url: "https://github.com/crabrowser/cra/pull/956" },
			{ label: "#766", url: "https://github.com/crabrowser/cra/pull/766" },
			{ label: "#732", url: "https://github.com/crabrowser/cra/pull/732" },
			{ label: "#1120", url: "https://github.com/crabrowser/cra/pull/1120" },
		],
		image: media("cra-compact-tabs.webp"),
		alt: "cra's sidebar before and after compact tabs",
	},
	{
		slug: "t3-code",
		name: "t3 code",
		types: ["open source"],
		year: 2026,
		icon: "/setup/t3code.png",
		blurb: "fixed read aloud on safari",
		body: [
			"t3 code is the open source app i run my ai coding agents in. it can read replies aloud, but on safari and iphones it went way too fast: apple's voices count speed on a different scale, so 2x came out closer to 4x. i converted between the two and it got merged.",
		],
		stack: "typescript",
		repo: gh("pingdotgg/t3code"),
		links: [{ label: "#62093", url: "https://github.com/pingdotgg/t3code/pull/62093" }],
		image: media("t3-code.webp"),
		alt: "chart: set to 1.5x, safari read at 2.49x before the fix and 1.43x after",
	},
	{
		slug: "pyhealth",
		name: "pyhealth",
		types: ["open source", "ai"],
		year: 2026,
		icon: "/icons/pyhealth.png",
		blurb: "a hospital records model for pyhealth",
		body: [
			"pyhealth is an open source python library for healthcare machine learning. for class, a classmate and i rebuilt the model from a paper called duett and sent it in to be added. it predicts who's likely to die in the icu from hospital records, which are messy because every patient gets measured at different times.",
			"our pr has the model, the task and the scripts to run it on two public hospital datasets. it's still in review.",
		],
		stack: "python, pytorch",
		repo: gh("sunlabuiuc/PyHealth"),
		links: [
			{ label: "#1791", url: "https://github.com/sunlabuiuc/PyHealth/pull/1791" },
			{ label: "paper", url: "https://arxiv.org/abs/2304.13017" },
		],
		image: media("pyhealth.webp"),
		alt: "chart: our version scores 0.840 and 0.885, the paper's 0.872 and 0.912",
	},
	{
		slug: "intern-radar",
		name: "intern radar",
		types: ["web", "ai"],
		year: 2026,
		icon: "/icons/intern-radar.png",
		blurb: "every internship list i check, in one place",
		body: [
			"intern radar is a page that collects internship postings from everywhere i'd normally check, which is a bunch of github repos and one instagram account's stories. it looks every hour, and i can star jobs, hide them or mark them as applied.",
			"the same job is usually in 3 lists with slightly different names, so it matches them by the application link first and then by how similar the titles are. the instagram ones are screenshots, so a vision model reads them.",
		],
		stack: "python, github actions",
		repo: gh("intern-radar"),
		links: [{ label: "live", url: "https://hritsh.github.io/intern-radar/" }],
		image: media("intern-radar.webp"),
		alt: "intern radar's list of internships, with filters for role, term and degree",
	},
	{
		slug: "wiseways",
		name: "wiseways",
		types: ["web"],
		year: 2026,
		icon: "/icons/wiseways.png",
		blurb: "a chicago trip planner with crime data",
		body: [
			"wiseways is a website for planning a day out in chicago. you add stops to a trip and it shows how much crime and how many crashes each area gets at the hour you'll be there. it was a project for my databases class.",
		],
		stack: "react, leaflet, flask, mysql",
		image: media("wiseways.webp"),
		alt: "wiseways showing crashes and crimes in lincoln park at 6pm",
		shots: [
			{ src: media("wiseways-map.webp"), alt: "the whole city" },
			{ src: media("wiseways-trip.webp"), alt: "a trip with two stops" },
		],
	},
	{
		slug: "keyz",
		name: "keyz",
		types: ["apps"],
		year: 2026,
		icon: "/icons/keyz.png",
		blurb: "whatsapp software for dubai real estate",
		body: [
			"keyz is software for real estate agencies in dubai. most of their work already happens in whatsapp chats, so that's where it works too, instead of being one more app they have to open.",
			"i'm building it with two other people and it takes up most of my time right now. it isn't public yet, so there's nothing to link to.",
		],
	},
	{
		slug: "garmin-pulse",
		name: "garmin pulse",
		types: ["apps"],
		year: 2026,
		icon: "/icons/garmin-pulse.png",
		blurb: "my garmin stats in the terminal",
		body: [
			"garmin pulse shows the stats from my garmin watch in the terminal: steps, resting heart rate, stress, calories and recent activities, as graphs you flip through with the keyboard. it uses garmin's own api so it doesn't need my password.",
		],
		stack: "python",
		image: media("garmin-pulse.webp"),
		alt: "garmin pulse in demo mode, with made up numbers",
	},
	{
		slug: "ifilesync",
		name: "ifilesync",
		types: ["apps"],
		year: 2025,
		icon: "/icons/file-sync.png",
		blurb: "gets photos off an ios 6 iphone",
		body: [
			"ifilesync is a mac app that copies photos off a really old jailbroken iphone over wifi, since new macs make that annoying. you type in the phone's ip, it shows what's on there next to what you already have, and grabs whatever's missing. it never changes anything on the phone.",
		],
		stack: "swiftui",
		repo: gh("iFileSync"),
		image: media("ifilesync.webp"),
		alt: "ifilesync with the phone's photos next to the mac's",
	},
	{
		slug: "medical-referral-parser",
		name: "referral parser",
		types: ["ai", "web"],
		year: 2025,
		icon: "/icons/referral.png",
		blurb: "reads medical referrals",
		body: [
			"a web app that reads referrals for medical equipment suppliers. doctors send them as messy faxes and pdfs, and someone has to type it all in.",
			"you paste one in or upload it, and it pulls out the patient, insurance, diagnosis and supplies, and tells you what's missing. then they go in a table so you can track which ones are still waiting on something.",
		],
		stack: "fastapi, react, gemini",
		repo: gh("medical-referral-parser"),
		links: [{ label: "live", url: "https://medical-referral-parser.vercel.app/" }],
		image: media("medical-referral-parser.webp"),
		alt: "a parsed sample referral",
	},
	{
		slug: "polaris-lite",
		name: "polaris lite",
		types: ["ai", "web"],
		year: 2025,
		icon: "/icons/polaris-lite.png",
		blurb: "a nurse chatbot other bots fact check",
		body: [
			"polaris lite is a chatbot that answers health questions like a nurse would, and has other ai models check the answer before you see it. it's a small version of polaris, by a company called hippocratic ai.",
			"the model playing the nurse is a bit careless on purpose, so the others have something to catch. they check for wrong facts, legal problems and sounding cold, and two more join in if you mention a child or medicines. if any of them object, the answer gets rewritten, and you can see what changed and why.",
			"it's a demo, the api key's probably dead.",
		],
		stack: "next.js, flask, gemini",
		repo: gh("polaris-lite"),
		links: [{ label: "live", url: "https://polaris-lite.vercel.app/" }],
		image: media("polaris-lite.webp"),
		alt: "polaris answering while its checkers show their notes",
	},
	{
		slug: "rcm-denial-copilot",
		name: "rcm denial copilot",
		types: ["ai", "web"],
		year: 2025,
		icon: "/icons/rcm-denial-copilot.png",
		blurb: "explains denied insurance claims",
		body: [
			"a web app for medical billers, the people who get insurance companies to pay for treatment. it takes a claim that got denied and tells you the likely reason, how to fix it, who should handle it, and what to say when you call the insurer. it can also go through all of them by itself and you approve or skip each fix.",
			"the claims are made up and the api key's probably dead.",
		],
		stack: "fastapi, react, gemini",
		repo: gh("rcm-denial-copilot"),
		links: [{ label: "live", url: "https://rcm-denial-copilot.vercel.app/" }],
		image: media("rcm-denial-copilot.webp"),
		alt: "a table of sample claims",
	},
	{
		slug: "movierecengine",
		name: "movierecengine",
		types: ["ai", "web"],
		year: 2024,
		icon: "/icons/movierecengine.png",
		blurb: "pick a movie, get similar ones",
		body: [
			"a website where you pick a movie and it finds similar ones, out of about 5,000. you choose whether it goes by plot, cast, genre or studio.",
			"no llms. it counts the words in each movie's plot, cast and genre, and finds the movies with the most similar counts.",
		],
		stack: "python, streamlit, scikit-learn",
		repo: gh("movierecengine"),
		links: [{ label: "live", url: "https://movierecengine.streamlit.app/" }],
		image: media("movierecengine.webp"),
		video: media("movierecengine.mp4"),
		alt: "looking up avatar in the movie search",
	},
	{
		slug: "pyleraapp",
		name: "pylera app",
		types: ["apps"],
		year: 2023,
		icon: "/projects/pylera_app.png",
		blurb: "medicine reminders for a pharma company",
		body: [
			"a phone app that reminds people to take pylera, a 10 day treatment for a stomach infection. it's 3 capsules 4 times a day, plus another medicine twice a day, which is a lot to keep track of. i built it for newbridge pharmaceuticals.",
			"it tracks what you've taken and how many days are left, and works in english, arabic and urdu.",
		],
		stack: "flutter",
		repo: gh("pylera-app"),
		image: media("pyleraapp.webp"),
		alt: "the pylera app's home, reminder and schedule screens",
	},
	{
		slug: "calorify",
		name: "calorify",
		types: ["web"],
		year: 2022,
		icon: "/projects/calorify.png",
		blurb: "a food store sorted by calories",
		body: [
			"calorify is an online food store where you shop by how many calories you want. you can build your own salad, and it works out your bmi and how much you should be eating. there's an admin side for managing the store. it was a class project at rit.",
		],
		stack: "java, spring boot, angular",
		repo: gh("calorify-estore"),
		image: media("calorify.webp"),
		alt: "calorify's domain model diagram",
	},
	{
		slug: "discordcr",
		name: "discord class reminder",
		types: ["apps"],
		year: 2022,
		icon: "/projects/discordcr.png",
		blurb: "pinged my class before every lecture",
		body: ["a discord bot that read our timetable and pinged everyone with the room and zoom link 5 minutes before class. it only read the timetable once, so i had to restart it every day."],
		stack: "node, discord.js",
		repo: gh("DiscordClassReminder"),
		image: media("discordcr.webp"),
		alt: "the bot posting a class reminder",
	},
	{
		slug: "emojify",
		name: "emojify",
		types: ["web"],
		year: 2022,
		icon: "/projects/emojify.png",
		blurb: "turns text into 9 kinds of unicode",
		body: [
			"emojify is a website that turns normal text into emoji, squares, cursive and so on. type something, copy it, and paste it into anything that won't let you change the font.",
		],
		stack: "angular",
		repo: gh("emojify"),
		links: [{ label: "live", url: "https://hritsh.github.io/emojify/" }],
		image: media("emojify.webp"),
		alt: "sample text in nine unicode styles",
	},
	{
		slug: "shorts-controls",
		name: "shorts controls",
		types: ["web"],
		year: 2022,
		icon: "/icons/shorts-controls.png",
		blurb: "youtube shorts in the normal player",
		body: ["a browser extension that opens youtube shorts as normal videos, so you can scrub, change the speed and read the description. all it does is change the link. works in firefox, chrome dropped the version it was built for."],
		stack: "javascript",
		repo: gh("shorts-controls"),
		image: media("shorts-controls.webp"),
		alt: "a youtube.com/shorts/ link turning into a youtube.com/watch?v= link",
	},
];
