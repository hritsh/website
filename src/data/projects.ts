export interface Project {
    name: string;
    description: string;
    url: string;
    icon: string;
    title?: string;
    demoUrl?: string;
    technologies?: string[];
    imageUrl?: string;
    /** Muted loop shown instead of imageUrl, which becomes its poster. */
    videoUrl?: string;
}

export const projectsData: Project[] = [
    {
        name: "clanker-fm",
        title: "Clanker that Roasts your Spotify",
        url: "https://github.com/hritsh/clanker-fm",
        icon: "/projects/clanker_fm.png",
        description: "An AI-powered interactive bot that roasts your spotify music taste, and connects you with users who share your questionable preferences.",
        demoUrl: "https://clanker-fm.hritish.com",
        technologies: [
            "Next.js",
            "React",
            "OpenAI API(openai)",
            "Spotify API(spotify)",
            "Gemini API(googlegemini)",
            "Tailwind CSS",
            "Framer Motion(framer)",
            "Supabase",
            "PostgreSQL",
            "Vercel"
        ],
        imageUrl: "/projects/media/clanker-fm.webp",
        videoUrl: "/projects/media/clanker-fm.mp4"
    },
    {
        name: "Polaris Lite",
        title: "Multi-Agent Safety AI Nurse Chatbot",
        url: "https://github.com/hritsh/polaris-lite",
        icon: "/projects/polaris_lite.svg",
        description: "A multi-agent safety AI chatbot system for healthcare that uses multiple specialized auditors to verify and correct responses before they reach users.",
        demoUrl: "https://polaris-lite.vercel.app/",
        technologies: [
            "Next.js",
            "React",
            "TypeScript",
            "Flask(python)",
            "Shadcn(tailwindcss)",
            "Gemini API(googlegemini)",
            "Render.com(googlecloud)",
            "Vercel"
        ],
        imageUrl: "/projects/media/polaris-lite.webp"
    },
    {
        name: "RCM Denial Copilot",
        title: "AI-Powered Medical Claim Denial Assistant",
        url: "https://github.com/hritsh/rcm-denial-copilot",
        icon: "/projects/rcm_denial_copilot.svg",
        description: "A tool to help medical billers automate the process of analyzing and addressing medical claim denials using generative AI.",
        demoUrl: "https://rcm-denial-copilot.vercel.app/",
        technologies: [
            "React",
            "TypeScript",
            "FastAPI",
            "Vite",
            "Gemini API(googlegemini)",
            "Shadcn(tailwindcss)",
            "Render.com(googlecloud)",
            "Vercel"
        ],
        imageUrl: "/projects/media/rcm-denial-copilot.webp"
    },

    {
        name: "MovieRecEngine",
        title: "Clanker Movie Recommendation Engine",
        url: "https://github.com/hritsh/movierecengine",
        icon: "/projects/movierecengine.svg",
        description: "An interactive NLP-powered movie recommendation engine that uses cosine similarity and bag of words to find similar movies by the field selected.",
        demoUrl: "https://movierecengine.streamlit.app/",
        technologies: ["Python", "Streamlit", "NLTK(python)", "Pandas", "Scikit-learn", "Numpy"],
        imageUrl: "/projects/media/movierecengine.webp",
        videoUrl: "/projects/media/movierecengine.mp4"
    },
    {
        name: "PyleraApp",
        title: "Pylera Medication Tracker & Reminder",
        url: "https://github.com/hritsh/pylera-app",
        icon: "/projects/pylera_app.png",
        description: "A Flutter mobile app that helps patients follow their Pylera dosage schedule with timely reminders and tracking. Built for Neubridge Pharmaceuticals.",
        technologies: ["Flutter", "Dart", "Material UI(google)", "i18n(globus)"],
        imageUrl: "/projects/media/pyleraapp.webp"
    },
    {
        name: "jpeg98",
        title: "Retro Win98 JPEG Compressor",
        url: "https://github.com/hritsh/jpeg98",
        icon: "/projects/jpeg98.png",
        description: "A Windows 98-themed image compressor that lets you add compression and artifacting to your photos right in your browser",
        demoUrl: "https://hritsh.github.io/jpeg98/",
        technologies: ["Svelte", "Vite", "TypeScript", "98.css(css)"],
        imageUrl: "/projects/media/jpeg98.webp",
        videoUrl: "/projects/media/jpeg98.mp4"
    },
    {
        name: "Garmin G-Shock",
        title: "G-Shock Watch Face for Garmin",
        url: "https://github.com/hritsh/garmin-gshock",
        icon: "/projects/garmin_gshock.png",
        description: "Digital watch faces for the Garmin forerunner 255 that mimic the classic Casio G-Shock design.",
        technologies: ["Garmin SDK(garmin)", "Monkey C(c++)", "Figma"],
        imageUrl: "/projects/media/garmin-g-shock.webp"
    },
    {
        name: "Minima",
        title: "Post Apocalyptic RPG",
        url: "https://github.com/hritsh/minima",
        icon: "/projects/minima.png",
        description: "A top-down RPG built in Godot, set in a post-apocalyptic world. Awarded 3rd place at the HP Gaming Garage Hackathon 2022 for its gameplay and design.",
        demoUrl: "https://hritish.itch.io/minima",
        technologies: ["Godot Engine", "GDScript(godotengine)", "Aseprite", "itch.io"],
        imageUrl: "/projects/media/minima.webp",
        videoUrl: "/projects/media/minima.mp4"
    },
    {
        name: "nonsense",
        title: "Nonsense Linkedin Post Generator",
        url: "https://github.com/hritsh/nonsense",
        icon: "/svg/linkedin.svg",
        description: "stupid website that generates nonsensical linkedin posts.",
        demoUrl: "https://hritsh.github.io/nonsense/",
        technologies: ["HTML5", "CSS", "JavaScript", "Github Pages"],
        imageUrl: "/projects/media/nonsense.webp"
    },
    {
        name: "DiscordAutosend",
        title: "Automated Discord Message Sender",
        url: "https://github.com/hritsh/discord-autosend",
        icon: "/projects/discord_autosend.png",
        description: "A Python + Selenium GUI tool that sends automated messages to Discord channels (totally not built for spam)",
        technologies: ["Python", "Selenium", "PyQt5(qt)"],
        imageUrl: "/projects/media/discordautosend.webp"
    },
    {
        name: "Spotistats",
        title: "Spotify Listening Insights & Charts",
        url: "https://github.com/hritsh/spotistats",
        icon: "/projects/spotistats.svg",
        description: "A React-powered dashboard that visualizes your Spotify listening habits with interactive charts, trends, and artist breakdowns.",
        demoUrl: "https://hritsh.github.io/spotistats/",
        technologies: ["React", "JavaScript", "Spotify API(spotify)", "Chart.js", "Github Pages"],
        imageUrl: "/projects/media/spotistats.webp"
    },
    {
        name: "Calorify",
        title: "Calorie-Based Food Store Platform",
        url: "https://github.com/hritsh/calorify-estore",
        icon: "/projects/calorify.png",
        description: "A Java Spring Boot + Angular e-commerce platform where food products are organized and sold based on calorie count and nutritional data.",
        technologies: ["Java(openjdk)", "Spring Boot", "Angular", "TypeScript", "Spring Security"],
        imageUrl: "/projects/media/calorify.webp"
    },
    {
        name: "Emojify",
        title: "Text to Emoji Formatter",
        url: "https://github.com/hritsh/emojify",
        icon: "/projects/emojify.png",
        description: "A fun text transformation tool that decorates your words with emojis and Unicode characters for maximum flair.",
        demoUrl: "https://hritsh.github.io/emojify/",
        technologies: ["Angular", "TypeScript", "CSS", "Github Pages"],
        imageUrl: "/projects/media/emojify.webp"
    },
    {
        name: "DiscordCR",
        title: "Discord Class Reminder Bot",
        url: "https://github.com/hritsh/DiscordClassReminder",
        icon: "/projects/discordcr.png",
        description: "An Express.js Discord bot hosted on Replit that sends automated class reminders to Discord servers.",
        technologies: ["Node.js", "Express.js(express)", "Discord API(discord)", "Replit"],
        imageUrl: "/projects/media/discordcr.webp"
    },
];


