// Tokens per agent over the last 30 days. Drops spend, models and per-day data on purpose.
const DAYS = 30;

export function summarise(profile, now = Date.now()) {
	const since = new Date(now - DAYS * 864e5).toISOString().slice(0, 10);
	const agents = {};
	for (const day of profile.contributions ?? []) {
		if (day.date <= since) continue;
		for (const { client, tokens } of day.clients ?? []) {
			const total = Object.values(tokens ?? {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
			agents[client] = (agents[client] ?? 0) + total;
		}
	}
	return { days: DAYS, agents };
}
