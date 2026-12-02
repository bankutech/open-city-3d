import { LANDMARK_LAYOUT } from './landmarkLayout';
export const DESTINATIONS_URLS = {
    personalWebsite: 'https://github.com/bankutech',
    youtube: 'https://www.youtube.com',
    github: 'https://github.com/bankutech',
    openai: 'https://openai.com',
    google: 'https://www.google.com',
    linkedin: 'https://www.linkedin.com/in/sagnik-mitra-5b0028347',
    instagram: 'https://www.instagram.com',
    spotify: 'https://open.spotify.com',
    amazon: 'https://www.amazon.com',
    gaming: 'https://store.steampowered.com',
    cinema: 'https://vimeo.com',
    university: 'https://ocw.mit.edu',
} as const;
export type DistrictId = 'downtown' | 'technology' | 'residential' | 'entertainment' | 'waterfront' | 'university' | 'industrial' | 'suburbs';
export type InteriorId = 'personal-hq' | 'youtube-studio' | 'project-lab' | 'ai-lab' | 'gaming-center' | 'grand-cinema' | 'university' | 'social-hub' | 'soundstage' | 'tech-campus' | 'harbor-commerce';
export interface ProjectEntry {
    id: string;
    title: string;
    tagline: string;
    description: string;
    technologies: string[];
    repoUrl: string;
    liveUrl: string;
    year: string;
    highlight: string;
}
export interface VideoEntry {
    id: string;
    title: string;
    duration: string;
    views: string;
    playlist: string;
    description: string;
    url: string;
}
export interface BuildingDestination {
    id: string;
    name: string;
    signText: string;
    district: DistrictId;
    category: string;
    position: [
        number,
        number,
        number
    ];
    entranceOffset: [
        number,
        number
    ];
    size: [
        number,
        number,
        number
    ];
    exteriorStyle: 'supertall-glass' | 'media-tower' | 'parametric-lab' | 'innovation-campus' | 'dev-foundry' | 'art-deco-cinema' | 'esports-arena' | 'social-loft' | 'acoustic-hall' | 'academic-quad' | 'logistics-hub';
    interiorId: InteriorId;
    websiteUrl: string;
    description: string;
    interactionType: 'interior' | 'website' | 'hybrid';
    accentColor: string;
    landmark: boolean;
    floors: number;
    featuredItems: string[];
}
export const PERSONAL_DESTINATION_IDS: readonly string[] = [
    'personal-hq',
    'youtube-studio',
    'project-lab',
    'social-hub',
];
export function isPersonalDestination(id: string): boolean {
    return PERSONAL_DESTINATION_IDS.includes(id);
}
export const PORTFOLIO_PROFILE = {
    ownerName: 'Sagnik Mitra',
    role: 'Full-Stack & AI Developer · Technical Core Member, SRM Insider Community',
    tagline: 'B.Tech CSE (AI & ML) at SRMIST — building full-stack platforms, AI applications, and backend systems.',
    location: 'Chennai, India · SRMIST',
    bio: 'Computer Science undergraduate specializing in AI & ML at SRM Institute of Science and Technology, Full Stack Developer Intern at Accemberg Technologies, and Technical Core Member at SRM Insider Community. Focused on Python, TypeScript, Next.js, Node.js, SQL, and Google Gemini AI integrations.',
    email: 'sagnikmitra1302@gmail.com',
    stats: [
        { label: 'CGPA', value: '8.51 / 10' },
        { label: 'Skill Trophies', value: '27' },
        { label: 'Hackathon Wins', value: '3' },
    ],
    skills: [
        { group: 'Programming Languages', items: ['Python', 'C', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS'] },
        { group: 'Frameworks & Libraries', items: ['React', 'Next.js', 'Node.js', 'Express.js', 'Tailwind CSS', 'Vite'] },
        { group: 'AI & Machine Learning', items: ['Google Gemini API', 'LLM & Generative AI', 'Pandas', 'NumPy', 'ML Fundamentals'] },
        { group: 'Cloud, DevOps & Backend', items: ['Git', 'GitHub Actions', 'Vercel', 'Render', 'PostgreSQL', 'MySQL', 'SQLite', 'REST APIs', 'JWT Auth'] },
    ],
    experience: [
        {
            period: 'Oct 2026 — Present',
            role: 'Full Stack Developer Intern',
            org: 'Accemberg Technologies Pvt. Ltd. · Chennai (hybrid)',
            summary: 'Working in a small startup team on full-stack development, reporting directly to the CTO.',
        },
        {
            period: 'SRMIST Campus',
            role: 'Technical Core Member',
            org: 'SRM Insider Community',
            summary: 'Contributing to technical initiatives, community engineering sessions, and developer builds.',
        },
    ],
    education: [
        {
            year: '2024 — 2028',
            title: 'B.Tech, Computer Science & Engineering (AI & ML) · CGPA 8.51 / 10',
            institution: 'SRM Institute of Science and Technology, Chennai',
            detail: 'Coursework: Data Structures & Algorithms, Database Management Systems, Object-Oriented Programming, Operating Systems.',
        },
    ],
    certificates: [
        'Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate',
        'Python Certification',
        'Full-Stack Web Development Course',
    ],
    achievements: [
        'ACM-W Make-A-Thon 3.0 — 1st Prize, Open Innovation (80+ teams)',
        'Elite Hack 1.0 — 1st Rank Winner',
        'Digisys Innosol Technical Hackathon — 2nd Prize',
    ],
};
export const GITHUB_PROJECTS: ProjectEntry[] = [
    {
        id: 'bodha-ai',
        title: 'Bodha AI · Marketplace Recommendation & Pricing Engine',
        tagline: 'AI marketplace recommendations & break-even pricing across Amazon, Flipkart and Snapdeal',
        description: 'Built the backend and pricing logic for a team of 5. Playwright scrapers fall back to cached data when a site fails to load. Break-even price is calculated from platform commission, 18% GST and freight cost, paired with AI marketplace recommendations.',
        technologies: ['Node.js', 'Express.js', 'SQLite', 'Playwright', 'Google Gemini API'],
        repoUrl: DESTINATIONS_URLS.github,
        liveUrl: DESTINATIONS_URLS.github,
        year: '2026',
        highlight: '1st Prize (Open Innovation), ACM-W Make-A-Thon 3.0',
    },
    {
        id: 'clauseguard',
        title: 'ClauseGuard · AI Legal Contract Analyzer',
        tagline: 'Flags risky clauses in PDF contracts behind a secured REST API',
        description: 'Extracts text from PDF contracts and flags clauses under 12 risk categories. Results are stored in SQLite behind a REST API, with JWT login and role-based access so users only see their own documents.',
        technologies: ['Node.js', 'Express.js', 'SQLite', 'REST APIs', 'JWT Authentication'],
        repoUrl: DESTINATIONS_URLS.github,
        liveUrl: DESTINATIONS_URLS.github,
        year: '2026',
        highlight: '12 risk categories with per-user access control',
    },
    {
        id: 'ai-memory-assistant',
        title: 'AI Memory Assistant · Dementia Care Application',
        tagline: 'AI-assisted memory recall & daily care companion',
        description: 'Assistive dementia-care web application combining Gemini conversational support, structured routine reminders, and caregiver context tracking.',
        technologies: ['Google Gemini API', 'LLM Integration', 'React', 'Node.js'],
        repoUrl: DESTINATIONS_URLS.github,
        liveUrl: DESTINATIONS_URLS.github,
        year: '2026',
        highlight: 'Healthcare & Dementia Care AI',
    },
    {
        id: 'moodwave',
        title: 'Moodwave · Emotion-Adaptive Music Player',
        tagline: 'Emotion-adaptive music platform backed by normalized MySQL schema',
        description: 'Designed a 3NF MySQL schema with foreign keys for 1,000+ seeded records and playlists, and wrote the JOIN queries behind emotion-adaptive music recommendations.',
        technologies: ['React', 'Node.js', 'Express.js', 'MySQL'],
        repoUrl: DESTINATIONS_URLS.github,
        liveUrl: DESTINATIONS_URLS.github,
        year: '2025',
        highlight: '3NF schema with 1,000+ seeded records',
    },
    {
        id: 'researcx',
        title: 'ResearcX · Scientific Research Intelligence Startup',
        tagline: 'AI-powered scientific literature synthesis & discovery workspace',
        description: 'Research intelligence startup helping students and scientists organize technical literature, surface insights, and accelerate paper analysis with generative AI.',
        technologies: ['Next.js', 'TypeScript', 'Python', 'Google Gemini API'],
        repoUrl: DESTINATIONS_URLS.github,
        liveUrl: DESTINATIONS_URLS.github,
        year: '2026',
        highlight: 'Research Intelligence Startup',
    },
];
export const YOUTUBE_VIDEOS: VideoEntry[] = [
    {
        id: 'vid-1',
        title: 'Architecting a Living 3D City Inside the Browser',
        duration: '18:42',
        views: 'Devlog · Part 01',
        playlist: 'Graphics Engineering',
        description: 'Deep dive into instanced architecture, procedural PBR window lighting, and spatial audio synthesis.',
        url: DESTINATIONS_URLS.youtube,
    },
    {
        id: 'vid-2',
        title: 'Designing Golden-Hour Atmospheric Lighting & Wet Roads',
        duration: '14:15',
        views: 'Devlog · Part 02',
        playlist: 'Cinematic Shaders',
        description: 'How ACES tone mapping, sky scattering, and dynamic roughness transform urban realism at sunset and night.',
        url: DESTINATIONS_URLS.youtube,
    },
    {
        id: 'vid-3',
        title: 'Building Seamless Building Interiors & Elevator Sequences',
        duration: '22:08',
        views: 'Devlog · Part 03',
        playlist: 'Open World Architecture',
        description: 'Scene streaming strategies that keep a massive city and detailed multi-floor offices smooth.',
        url: DESTINATIONS_URLS.youtube,
    },
];
export const FEATURED_CINEMA_MOVIE = {
    id: 'featured-cinema-loop',
    youtubeId: 'Wb8Tq_HD4E8',
    title: 'Grand Cinema · Featured Movie (Auto-Repeat)',
    shareUrl: 'https://youtu.be/Wb8Tq_HD4E8?si=v9-Hn4capwZQc5re',
    embedLoopUrl: 'https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&loop=1&playlist=Wb8Tq_HD4E8&rel=0&playsinline=1&enablejsapi=1',
    embedMutedLoopUrl: 'https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&mute=1&loop=1&playlist=Wb8Tq_HD4E8&controls=1&rel=0&playsinline=1&enablejsapi=1',
    embedSingleUrl: 'https://www.youtube.com/embed/Wb8Tq_HD4E8?autoplay=1&rel=0&playsinline=1&enablejsapi=1',
} as const;
export const CINEMA_SHOWREELS: VideoEntry[] = [
    {
        id: FEATURED_CINEMA_MOVIE.id,
        title: 'Featured Screening · Continuous Loop',
        duration: 'LOOP ∞',
        views: 'Now Showing · Auto-Repeat',
        playlist: 'Featured Movie',
        description: 'Continuous looping feature presentation embedded live in Grand Cinema Auditorium.',
        url: FEATURED_CINEMA_MOVIE.shareUrl,
    },
    {
        id: 'reel-1',
        title: 'Meridian Waterfront Dusk Reel',
        duration: '04:12',
        views: 'Showreel · 4K Master',
        playlist: 'Cinematography',
        description: 'Sweeping harbour passes across Bayview Key, East Meridian Ave, and illuminated skyline silhouettes.',
        url: DESTINATIONS_URLS.cinema,
    },
    {
        id: 'reel-2',
        title: 'Stormfront & Rain Reflections Cut',
        duration: '03:28',
        views: 'Showreel · Grading',
        playlist: 'Lookdev Study',
        description: 'Real-time asphalt specular response, mist attenuation, and intersection light bounces under heavy rain.',
        url: DESTINATIONS_URLS.cinema,
    },
    {
        id: 'reel-3',
        title: 'Interior Architectural Walkthroughs',
        duration: '05:45',
        views: 'Showreel · Spatial',
        playlist: 'Interior Lighting',
        description: 'Curated transitions from bustling coastal avenues into quiet studio lounges, cafés, and lab floors.',
        url: DESTINATIONS_URLS.cinema,
    },
];
export const AI_EXPERIMENTS = [
    {
        id: 'ai-urban-planner',
        name: 'CivicGraph Zoning Model',
        status: 'Online · 99.4% accuracy',
        metric: '12.4 ms latency',
        summary: 'Generative urban block synthesizer ensuring realistic building setbacks, alley clearances, and transit corridors.',
    },
    {
        id: 'ai-crowd-sim',
        name: 'BehaviorTree Crowd Kernel',
        status: 'Active · 56 NPCs',
        metric: '0.4 ms/frame',
        summary: 'Autonomous pedestrian & traffic decision engine obeying traffic phases and dynamic obstacle avoidance.',
    },
    {
        id: 'ai-acoustic-synth',
        name: 'Spatial Acoustic Field',
        status: 'Active · WebAudio',
        metric: '48 kHz DSP',
        summary: 'Context-aware sound synthesizer blending coastal surf, urban traffic hum, weather rain, and interior room tone.',
    },
];
export const GAMING_LIBRARY = [
    {
        id: 'game-drift',
        title: 'Bayview Midnight Drift',
        genre: 'Arcade Driving Challenge',
        status: 'Ready in FreeCity — Press F to enter any Sports Coupe!',
        action: 'spawn-sportscar',
    },
    {
        id: 'game-skyline',
        title: 'Skyline Photomode Tour',
        genre: 'Aerial Cinematography',
        status: 'Available via Aerial / Cinematic camera modes',
        action: 'cinematic-mode',
    },
    {
        id: 'game-external',
        title: 'External Gaming Portal',
        genre: 'Digital Storefront & Profile',
        status: 'Launch external gaming platform',
        action: 'open-url',
    },
];
export const SOCIAL_PROFILES = [
    { platform: 'GitHub', handle: '@bankutech', url: DESTINATIONS_URLS.github, desc: 'Hackathon projects, scrapers, REST APIs and data work' },
    { platform: 'LinkedIn', handle: 'in/sagnik-mitra-5b0028347', url: DESTINATIONS_URLS.linkedin, desc: 'Career history, certifications & hackathon wins' },
    { platform: 'YouTube', handle: '@OpenCityStudio', url: DESTINATIONS_URLS.youtube, desc: 'Graphics breakdowns, devlogs & creative coding sessions' },
    { platform: 'Instagram', handle: '@opencity.visuals', url: DESTINATIONS_URLS.instagram, desc: 'Urban renders, architectural photography & WIP frames' },
];
export const BUILDING_DESTINATIONS: BuildingDestination[] = [
    {
        id: 'personal-hq',
        name: 'Developer Dream House',
        signText: 'DREAM HOUSE',
        district: 'downtown',
        category: 'Developer Residence · 3D Skill Museum',
        position: [...LANDMARK_LAYOUT['personal-hq'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, 44],
        size: [74, 46, 74],
        exteriorStyle: 'supertall-glass',
        interiorId: 'personal-hq',
        websiteUrl: DESTINATIONS_URLS.personalWebsite,
        description: 'Sagnik Mitra’s futuristic multi-floor Developer Dream House — featuring 27 3D skill trophies across 4 dedicated tech rooms, 5 interactive project displays, Achievement Hall, Certification Gallery, and Rooftop Terrace.',
        interactionType: 'hybrid',
        accentColor: '#22d3ee',
        landmark: true,
        floors: 3,
        featuredItems: ['27 Physical 3D Skill Trophies', '5 Interactive 3D Projects', 'Achievement Hall & Cert Gallery'],
    },
    {
        id: 'youtube-studio',
        name: 'YouTube Studio',
        signText: 'YOUTUBE STUDIO',
        district: 'entertainment',
        category: 'Media · Broadcast & Creator Hub',
        position: [...LANDMARK_LAYOUT['youtube-studio'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, -34],
        size: [58, 92, 54],
        exteriorStyle: 'media-tower',
        interiorId: 'youtube-studio',
        websiteUrl: DESTINATIONS_URLS.youtube,
        description: 'Acoustic broadcast studio and creator tower featuring a live recording booth, editing workstations, and a giant screening wall.',
        interactionType: 'hybrid',
        accentColor: '#e04f5f',
        landmark: true,
        floors: 18,
        featuredItems: ['Recording Studio & Gear', 'Channel Playlists & Videos', 'Direct YouTube Launch'],
    },
    {
        id: 'ai-research-center',
        name: 'AI Research Center',
        signText: 'AI LAB',
        district: 'technology',
        category: 'AI / ML · Research Facility',
        position: [...LANDMARK_LAYOUT['ai-research-center'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [-34, 0],
        size: [58, 138, 62],
        exteriorStyle: 'parametric-lab',
        interiorId: 'ai-lab',
        websiteUrl: DESTINATIONS_URLS.openai,
        description: 'Parametric teal-glass laboratory with an isolated server vault, neural telemetry screens, and interactive AI experiment consoles.',
        interactionType: 'hybrid',
        accentColor: '#2ec4b6',
        landmark: true,
        floors: 28,
        featuredItems: ['Server Vault & Telemetry', 'AI Model Dashboards', 'Research Experiments'],
    },
    {
        id: 'project-lab',
        name: 'Project Lab',
        signText: 'PROJECT LAB',
        district: 'technology',
        category: 'Developer · GitHub Showcase',
        position: [...LANDMARK_LAYOUT['project-lab'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [-34, 0],
        size: [58, 72, 54],
        exteriorStyle: 'dev-foundry',
        interiorId: 'project-lab',
        websiteUrl: DESTINATIONS_URLS.github,
        description: 'Software engineering studio with dedicated workstations showcasing GitHub repositories, live architecture specs, and demos.',
        interactionType: 'hybrid',
        accentColor: '#8ea4bd',
        landmark: true,
        floors: 12,
        featuredItems: ['4 Interactive Project Desks', 'Tech Stack & Architecture', 'GitHub Repositories'],
    },
    {
        id: 'tech-campus',
        name: 'Tech Innovation Campus',
        signText: 'TECH CAMPUS',
        district: 'technology',
        category: 'Technology · Search & Cloud',
        position: [...LANDMARK_LAYOUT['tech-campus'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [-38, 0],
        size: [68, 64, 66],
        exteriorStyle: 'innovation-campus',
        interiorId: 'tech-campus',
        websiteUrl: DESTINATIONS_URLS.google,
        description: 'Terraced solar-canopy innovation campus dedicated to cloud productivity tools, search engineering, and architectural systems.',
        interactionType: 'hybrid',
        accentColor: '#4da3ff',
        landmark: true,
        floors: 10,
        featuredItems: ['Cloud Workspace Showcase', 'Search Systems Terminal', 'External Tech Portal'],
    },
    {
        id: 'gaming-center',
        name: 'Gaming Center',
        signText: 'GAMING CENTER',
        district: 'entertainment',
        category: 'Entertainment · Esports & Arcade',
        position: [...LANDMARK_LAYOUT['gaming-center'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, -32],
        size: [56, 48, 52],
        exteriorStyle: 'esports-arena',
        interiorId: 'gaming-center',
        websiteUrl: DESTINATIONS_URLS.gaming,
        description: 'Contemporary esports & gaming arena equipped with competition rigs, console lounge, and interactive game launcher terminals.',
        interactionType: 'hybrid',
        accentColor: '#9b72ff',
        landmark: true,
        floors: 6,
        featuredItems: ['PC & Console Lounge', 'Vehicle Drift Challenge', 'Game Library Launcher'],
    },
    {
        id: 'grand-cinema',
        name: 'Grand Cinema',
        signText: 'CINEMA',
        district: 'entertainment',
        category: 'Media · Film & Presentations',
        position: [...LANDMARK_LAYOUT['grand-cinema'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, -32],
        size: [58, 42, 54],
        exteriorStyle: 'art-deco-cinema',
        interiorId: 'grand-cinema',
        websiteUrl: DESTINATIONS_URLS.cinema,
        description: 'Art Deco heritage cinema palace with illuminated marquee, velvet lobby, and screening room for keynotes and showcase reels.',
        interactionType: 'hybrid',
        accentColor: '#ff7b54',
        landmark: true,
        floors: 4,
        featuredItems: ['Showreel Screening Hall', 'Interactive Presentations', 'Media Archive'],
    },
    {
        id: 'social-hub',
        name: 'Social Media Hub',
        signText: 'SOCIAL HUB',
        district: 'entertainment',
        category: 'Community · Social Profiles',
        position: [...LANDMARK_LAYOUT['social-hub'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [32, 0],
        size: [52, 82, 52],
        exteriorStyle: 'social-loft',
        interiorId: 'social-hub',
        websiteUrl: DESTINATIONS_URLS.instagram,
        description: 'Modern creative gallery connecting LinkedIn, Instagram, GitHub, and YouTube profiles inside an interactive exhibition loft.',
        interactionType: 'hybrid',
        accentColor: '#e082a9',
        landmark: true,
        floors: 15,
        featuredItems: ['LinkedIn & GitHub Links', 'Visual Render Gallery', 'Creator Social Wall'],
    },
    {
        id: 'soundstage',
        name: 'Audio Soundstage',
        signText: 'SOUNDSTAGE',
        district: 'entertainment',
        category: 'Music · Podcasts & Audio',
        position: [...LANDMARK_LAYOUT['soundstage'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [-32, 0],
        size: [54, 46, 52],
        exteriorStyle: 'acoustic-hall',
        interiorId: 'soundstage',
        websiteUrl: DESTINATIONS_URLS.spotify,
        description: 'Warm timber-and-glass music lounge and podcast studio highlighting curated playlists and interactive WebAudio controls.',
        interactionType: 'hybrid',
        accentColor: '#58b874',
        landmark: true,
        floors: 5,
        featuredItems: ['Listening Lounge', 'Curated Engineering Playlists', 'Spotify Launch'],
    },
    {
        id: 'open-university',
        name: 'Open University',
        signText: 'UNIVERSITY',
        district: 'university',
        category: 'Education · Library & Labs',
        position: [...LANDMARK_LAYOUT['open-university'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, -34],
        size: [68, 52, 58],
        exteriorStyle: 'academic-quad',
        interiorId: 'university',
        websiteUrl: DESTINATIONS_URLS.university,
        description: 'Sandstone and brick academic library housing degrees, verified certifications, technical publications, and research coursework.',
        interactionType: 'hybrid',
        accentColor: '#d9a45b',
        landmark: true,
        floors: 7,
        featuredItems: ['Academic Library Hall', 'Degrees & Certifications', 'Research Papers'],
    },
    {
        id: 'harbor-commerce',
        name: 'Harbor Commerce Center',
        signText: 'COMMERCE HUB',
        district: 'industrial',
        category: 'Commerce · Logistics & Cloud',
        position: [...LANDMARK_LAYOUT['harbor-commerce'].world] as [
            number,
            number,
            number
        ],
        entranceOffset: [0, 34],
        size: [74, 44, 58],
        exteriorStyle: 'logistics-hub',
        interiorId: 'harbor-commerce',
        websiteUrl: DESTINATIONS_URLS.amazon,
        description: 'Industrial trade and logistics command hub positioned beside the automated container yard and freight docks.',
        interactionType: 'hybrid',
        accentColor: '#e08e45',
        landmark: true,
        floors: 5,
        featuredItems: ['Supply Chain Telemetry', 'E-Commerce Architecture', 'External Portal'],
    },
];
