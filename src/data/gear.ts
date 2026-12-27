export interface Gear {
	/** File name in src/assets/gear. */
	id: string;
	name: string;
	status: string;
	/** Colour of the status light. */
	state: "good" | "meh" | "dead";
	note: string;
}

export const gearData: Gear[] = [
	{ id: "macbook-pro", name: "macbook pro 14", status: "main machine", state: "good", note: "m1 pro. most of my agents live here." },
	{ id: "flipper-zero", name: "flipper zero", status: "works", state: "good", note: "had it since august 2024." },
	{ id: "iphone-5c", name: "iphone 5c", status: "jailbroken", state: "good", note: "my bluetooth dac and photo phone." },
	{ id: "koss-porta-pro", name: "koss porta pro", status: "wired", state: "good", note: "christmas gift." },
	{ id: "iphone-se", name: "iphone se", status: "dead", state: "dead", note: "1st gen. rip." },
	{ id: "canon-ixus", name: "canon ixus 960 is", status: "runs chdk", state: "good", note: "custom firmware on a camera from 2007." },
	{ id: "pebble-time-2", name: "pebble time 2", status: "on my wrist", state: "good", note: "runs bedroq, so i can talk to my server." },
	{ id: "ipad-air", name: "ipad air 3", status: "second monitor", state: "good", note: "it just runs sidecar." },
	{ id: "t-embed", name: "t-embed cc1101 plus", status: "runs bruce", state: "good", note: "pip-boy theme. i flashed something else once and my mac stopped seeing it." },
	{ id: "razr-50s", name: "razr 50s", status: "bricked", state: "dead", note: "died while i was flashing stock firmware." },
	{ id: "z-flip-6", name: "z flip 6", status: "daily", state: "good", note: "650 aed off facebook marketplace, down from 800." },
	{ id: "kindle-voyage", name: "kindle voyage", status: "jailbroken", state: "good", note: "runs kindle paint and kindle frame." },
	{ id: "earpods", name: "earpods", status: "performative", state: "good", note: "the reason lib5cdac exists." },
	{ id: "iphone-15", name: "iphone 15", status: "cracked", state: "meh", note: "main iphone. front and back glass, both gone." },
	{ id: "projector", name: "hy300 projector", status: "rooted", state: "good", note: "cheap chinese projector. i airplay to it." },
	{ id: "forerunner-255", name: "forerunner 255", status: "second hand", state: "good", note: "about 600 aed. runs my g-shock face." },
	{ id: "jcally-jm12", name: "jcally jm12", status: "half works", state: "meh", note: "usb-c dac. the volume buttons don't do anything." },
	{ id: "macbook-air", name: "macbook air", status: "always on", state: "good", note: "m1. it's my home server now." },
	{ id: "oneplus-8", name: "oneplus 8", status: "stuck charging", state: "meh", note: "rooted, broken screen, used as a tiny server." },
	{ id: "buds-core", name: "galaxy buds core", status: "wireless", state: "good", note: "not performative enough." },
	{ id: "pixel-8", name: "pixel 8", status: "spare", state: "good", note: "still takes better snapchat photos than the samsung." },
	{ id: "kobo-aura-h2o", name: "kobo aura h2o", status: "runs koreader", state: "good", note: "the waterproof one." },
	{ id: "iphone-13-mini", name: "iphone 13 mini", status: "retired", state: "meh", note: "best size. earpiece is dead, battery's bad." },
	{ id: "iphone-5", name: "iphone 5", status: "dual boots", state: "good", note: "ios 6 and ios 8." },
	{ id: "led-strip", name: "led strip", status: "voice controlled", state: "good", note: "i made the app and the voice part." },
];
