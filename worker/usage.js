// Tokens per day, by agent and by model. Leaves out what it cost.
// A few more than 90, so there are still 90 when the last couple haven't been uploaded yet.
const DAYS = 94;

const AGENTS = {
	claude: "claude code",
	codex: "codex",
	"antigravity-cli": "antigravity",
	"antigravity-extension": "antigravity",
	cursor: "cursor",
	pi: "pi",
	hermes: "hermes",
	gemini: "gemini cli",
	"devin-cli": "devin",
};

// "gemini-4-neon-high" and "nvidia/nemotron-3.5-lightning:free" become "gemini 4 neon" and "nemotron 3.5 lightning".
export function modelName(id) {
	const name = id
		.toLowerCase()
		.replace(/^.*\//, "")
		.replace(/:free$|-free$/, "")
		.replace(/^claude-([\d-]+)-(opus|sonnet|haiku|fable)/, "claude-$2-$1")
		.replace(/-(thinking|preview|uncensored|abliterated|a3b|extra-low|low|medium|high|h|n|fast)(?=-|$)/g, "")
		.replace(/(\d)-(\d)(?!\d)/g, "$1.$2")
		.replaceAll("-", " ");
	return /^(unknown|free|summar|tools|auto)/.test(name) ? "other" : name;
}

export function summarise(profile, now = Date.now()) {
	const dates = Array.from({ length: DAYS }, (_, i) => new Date(now - (DAYS - 1 - i) * 864e5).toISOString().slice(0, 10));
	const blank = () => Array(DAYS).fill(0);
	const [agents, models, messages, cached] = [{}, {}, blank(), blank()];
	for (const day of profile.contributions ?? []) {
		const i = dates.indexOf(day.date);
		if (i < 0) continue;
		for (const { client, models: used = {} } of day.clients ?? []) {
			for (const [id, use] of Object.entries(used)) {
				const tokens = Number(use.tokens) || 0;
				(agents[AGENTS[client] ?? "other"] ??= blank())[i] += tokens;
				(models[modelName(id)] ??= blank())[i] += tokens;
				messages[i] += Number(use.messages) || 0;
				cached[i] += Number(use.cacheRead) || 0;
			}
		}
	}
	return { from: dates[0], agents: tidy(agents), models: tidy(models), messages, cached };
}

// Biggest first, and anything under 0.2% goes in with other.
function tidy(groups) {
	const sum = (days) => days.reduce((a, b) => a + b, 0);
	const all = Object.values(groups).reduce((total, days) => total + sum(days), 0);
	const { other = Array(DAYS).fill(0), ...named } = groups;
	const kept = [];
	for (const [name, days] of Object.entries(named)) {
		if (sum(days) > all / 500) kept.push([name, days]);
		else days.forEach((n, i) => (other[i] += n));
	}
	kept.sort((a, b) => sum(b[1]) - sum(a[1]));
	if (sum(other)) kept.push(["other", other]);
	return Object.fromEntries(kept);
}
