// The name of whatever icon you point at, straight away instead of after the browser's second of thinking.
const tip = document.createElement("div");
tip.className = "tip-label";
tip.setAttribute("aria-hidden", "true");
document.addEventListener("pointerover", ({ target, pointerType }) => {
	const icon = pointerType === "mouse" && target.closest?.("[data-tip]");
	if (!icon) return void tip.remove();
	tip.textContent = icon.dataset.tip;
	document.body.append(tip);
	const { left, width, top, bottom } = icon.getBoundingClientRect();
	const x = Math.max(4, Math.min(innerWidth - tip.offsetWidth - 4, left + width / 2 - tip.offsetWidth / 2));
	const y = top - tip.offsetHeight - 5;
	tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y < 0 ? bottom + 5 : y)}px)`;
});
addEventListener("scroll", () => tip.remove(), { passive: true });
