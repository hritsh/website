// Shared so the login window and the footer make one request between them.
export const counters = fetch("https://counters.hritish.com/counters.json", { credentials: "omit" })
	.then((response) => (response.ok ? response.json() : null))
	.catch(() => null);

export const formatCount = (entry) =>
	Number.isSafeInteger(entry?.count) && entry.count >= 0 ? String(entry.count).padStart(6, "0") : null;
