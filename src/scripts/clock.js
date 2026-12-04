// Show Hritish's local time (not the visitor's), e.g. "7:21PM CST".
const HOME_TIME_ZONE = "America/Chicago";

document.addEventListener("DOMContentLoaded", function () {
	const clock = document.getElementById("navbar-clock");
	if (!clock) return;
	const formatter = new Intl.DateTimeFormat("en-US", {
		timeZone: HOME_TIME_ZONE,
		hour: "numeric",
		minute: "2-digit",
		hour12: true,
		timeZoneName: "short",
	});

	function updateClock() {
		const parts = Object.fromEntries(formatter.formatToParts(new Date()).map((p) => [p.type, p.value]));
		clock.innerHTML = `${parts.hour}:${parts.minute}<c>${parts.dayPeriod}</c> <c>${parts.timeZoneName}</c>`;
		clock.title = "Hritish's local time (Chicago)";
	}
	updateClock();
	setInterval(updateClock, 10000);
});
