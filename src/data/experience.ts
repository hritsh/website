export interface ExperienceItem {
	company: string;
	role: string;
	period: string;
	icon: string;
	/** One sentence, shown when the row is opened. */
	summary: string;
}

export const experienceData: ExperienceItem[] = [
	{
		company: "UIUC",
		role: "master's in computer science",
		period: "aug 2026 - now",
		icon: "/png/uiuc.png",
		summary: "taking applied machine learning, deep learning for healthcare and database systems.",
	},
	{
		company: "Deriv",
		role: "AI engineer",
		period: "feb - aug 2026",
		icon: "/png/deriv.png",
		summary: "built two platforms on google cloud, one for buying things and one for paying invoices. they handle 3,000+ requests a month and cut processing time by 40%.",
	},
	{
		company: "Virufy",
		role: "software engineer, part-time",
		period: "dec 2025 - apr 2026",
		icon: "/png/virufy.png",
		summary: "built the app 2 hospitals use to record cough and breath audio, and the aws pipeline behind it.",
	},
	{
		company: "Circum Medtech",
		role: "machine learning engineer, contract",
		period: "jun - nov 2025",
		icon: "/png/circum.png",
		summary: "trained sepsis prediction models on 200,000+ intensive care records and built the app clinicians watch vitals on.",
	},
	{
		company: "Global Payments",
		role: "software engineer intern",
		period: "jun - aug 2024",
		icon: "/png/globalpayments.png",
		summary: "worked on utility billing for 10k+ rental units, and led 3 interns building an app for residents.",
	},
	{
		company: "Unity Infotech",
		role: "software engineer intern",
		period: "may - aug 2023",
		icon: "/png/unityinfotech.png",
		summary: "worked on a banking app and a grocery app in flutter and .net.",
	},
	{
		company: "RIT",
		role: "bachelor's in computing and IT",
		period: "aug 2021 - may 2025",
		icon: "/png/rit.png",
		summary: "3.80, summa cum laude. tech director of student government and vice president of the chess club.",
	},
];
