export interface ExperienceItem {
	company: string;
	role: string;
	website: string;
	period: string;
	icon: string;
	/** One sentence, shown when the row is opened. */
	summary: string;
}

export const experienceData: ExperienceItem[] = [
	{
		company: "UIUC",
		role: "MS CS",
		website: "https://siebelschool.illinois.edu",
		period: "aug 2026 - now",
		icon: "/png/uiuc.png",
		summary: "taking applied ml, deep learning for healthcare and database systems.",
	},
	{
		company: "Deriv",
		role: "AI eng",
		website: "https://deriv.com",
		period: "feb - aug 2026",
		icon: "/png/deriv.png",
		summary: "built two internal platforms on gcp that run procurement and accounts payable, 3,000+ requests and invoices a month. cut processing time by 40%.",
	},
	{
		company: "Virufy",
		role: "SWE, part-time",
		website: "https://virufy.org",
		period: "dec 2025 - apr 2026",
		icon: "/png/virufy.png",
		summary: "healthcare non-profit. built the app 2 hospitals use to record cough and breath audio, and the aws pipeline behind it.",
	},
	{
		company: "Circum Medtech",
		role: "ML eng, contract",
		website: "https://www.circummedtechpharma.com",
		period: "jun - nov 2025",
		icon: "/png/circum.png",
		summary: "trained sepsis prediction models on 200,000+ icu records and built the app clinicians watch vitals on.",
	},
	{
		company: "Global Payments",
		role: "SWE intern",
		website: "https://www.globalpayments.com",
		period: "jun - aug 2024",
		icon: "/png/globalpayments.png",
		summary: "worked on zego's property management software: utility billing for 10k+ rental units, and led 3 interns building an app for residents.",
	},
	{
		company: "Unity Infotech",
		role: "SWE intern",
		website: "https://www.unityinfotech.com",
		period: "may - aug 2023",
		icon: "/png/unityinfotech.png",
		summary: "flutter and .net work on a corporate banking app and a grocery app, including porting the grocery app to the web.",
	},
	{
		company: "RIT",
		role: "BS CIT",
		website: "https://www.rit.edu",
		period: "aug 2021 - may 2025",
		icon: "/png/rit.png",
		summary: "3.80, summa cum laude. also tech director of student government, tech lead at the google dev group, and vp of the chess club.",
	},
];
