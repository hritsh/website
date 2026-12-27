export interface Gear {
	/** File name in src/assets/gear. */
	id: string;
	name: string;
	status: string;
	/** Colour of the status light. */
	state: "good" | "meh" | "dead";
	note?: string;
}

export const gearData: Gear[] = [
	{ id: "macbook-pro", name: "macbook pro 14", status: "daily", state: "good", note: "m1 pro." },
	{ id: "flipper-zero", name: "flipper zero", status: "lost", state: "dead", note: "it fell out while i was running to catch a bus." },
	{ id: "iphone-5c", name: "iphone 5c", status: "jailbroken", state: "good", note: "bluetooth dac and camera." },
	{ id: "koss-porta-pro", name: "koss porta pro", status: "works", state: "good", note: "christmas gift." },
	{ id: "iphone-se", name: "iphone se", status: "dead", state: "dead", note: "1st gen." },
	{ id: "canon-ixus", name: "canon ixus 960 is", status: "works", state: "good", note: "from 2007. runs chdk." },
	{ id: "pebble-time-2", name: "pebble time 2", status: "daily", state: "good", note: "runs bedroq." },
	{ id: "ipad-air", name: "ipad air 3", status: "second monitor", state: "good" },
	{ id: "t-embed", name: "t-embed cc1101 plus", status: "works", state: "good", note: "runs bruce, with a pip-boy theme." },
	{ id: "razr-50s", name: "razr 50s", status: "bricked", state: "dead", note: "died while i was flashing it." },
	{ id: "z-flip-6", name: "z flip 6", status: "daily", state: "good", note: "650 aed on facebook marketplace." },
	{ id: "kindle-voyage", name: "kindle voyage", status: "jailbroken", state: "good", note: "runs kindle paint and kindle frame." },
	{ id: "earpods", name: "earpods", status: "works", state: "good" },
	{ id: "iphone-15", name: "iphone 15", status: "cracked", state: "meh", note: "front and back." },
	{ id: "projector", name: "hy300 projector", status: "rooted", state: "good", note: "connected to the macbook air." },
	{ id: "forerunner-255", name: "forerunner 255", status: "second hand", state: "good", note: "runs my g-shock face." },
	{ id: "jcally-jm12", name: "jcally jm12", status: "half works", state: "meh", note: "the volume buttons don't do anything." },
	{ id: "macbook-air", name: "macbook air", status: "always on", state: "good", note: "home server." },
	{ id: "oneplus-8", name: "oneplus 8", status: "stuck charging", state: "meh", note: "rooted. the screen's broken." },
	{ id: "buds-core", name: "galaxy buds core", status: "works", state: "good" },
	{ id: "pixel-8", name: "pixel 8", status: "spare", state: "good", note: "takes better snapchat photos than the samsung." },
	{ id: "kobo-aura-h2o", name: "kobo aura h2o", status: "works", state: "good", note: "runs koreader." },
	{ id: "iphone-13-mini", name: "iphone 13 mini", status: "retired", state: "meh", note: "the earpiece is dead and the battery's bad." },
	{ id: "iphone-5", name: "iphone 5", status: "dual boots", state: "good", note: "ios 6 and ios 8." },
	{ id: "led-strip", name: "led strip", status: "voice controlled", state: "good", note: "with an app i made." },
];
