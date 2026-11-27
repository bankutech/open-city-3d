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

export type DistrictId =
  | 'downtown'
  | 'technology'
  | 'residential'
  | 'entertainment'
  | 'waterfront'
  | 'university'
  | 'industrial'
  | 'suburbs';

export type InteriorId =
  | 'personal-hq'
  | 'youtube-studio'
  | 'project-lab'
  | 'ai-lab'
  | 'gaming-center'
  | 'grand-cinema'
  | 'university'
  | 'social-hub'
  | 'soundstage'
  | 'tech-campus'
  | 'harbor-commerce';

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
  position: [number, number, number];

  entranceOffset: [number, number];
  size: [number, number, number];
  exteriorStyle:
    | 'supertall-glass'
    | 'media-tower'
    | 'parametric-lab'
    | 'innovation-campus'
    | 'dev-foundry'
    | 'art-deco-cinema'
    | 'esports-arena'
    | 'social-loft'
    | 'acoustic-hall'
    | 'academic-quad'
    | 'logistics-hub';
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
  role: 'Full Stack Developer Intern · Backend & Data',
  tagline: 'Python, SQL and REST APIs: scraping, data cleaning, schema design and backend services.',
  location: 'Chennai, India · Floor 25',
  bio: 'Pre-final-year B.Tech CSE (AI & ML) student. I work mainly in Python and SQL: web scraping, data cleaning with Pandas, relational schema design and REST APIs. Currently a Full Stack Developer intern, comfortable building from a specification and taking code review.',
  email: 'sagnikmitra1302@gmail.com',
  stats: [
    { label: 'CGPA', value: '8.51 / 10' },
    { label: 'Projects Built', value: '5' },
    { label: 'Hackathon Placements', value: '3' },
  ],
  skills: [
    { group: 'Languages', items: ['Python', 'SQL', 'JavaScript', 'HTML5', 'CSS3'] },
    { group: 'Data', items: ['Pandas', 'NumPy', 'Data Cleaning', 'Text Matching', 'Web Scraping (Playwright)', 'PDF Text Extraction'] },
    { group: 'Databases & Backend', items: ['PostgreSQL', 'MySQL', 'SQLite', 'REST API Design', 'Node.js', 'Express.js', 'JWT Auth'] },
    { group: 'ML & Tools', items: ['scikit-learn', 'CountVectorizer', 'Git', 'GitHub Actions', 'unittest'] },
  ],
  experience: [
    {
      period: 'Oct 2026 — Present',
      role: 'Full Stack Developer Intern',
      org: 'Accemberg Technologies Pvt. Ltd. · Chennai (hybrid)',
      summary: 'Working in a small startup team on full-stack development, reporting directly to the CTO.',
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
    'Python & Full-Stack Web Development (Coursera)',
  ],
  achievements: [
    '1st Prize (Open Innovation), ACM-W Make-A-Thon 3.0 · 80+ teams',
    '1st Rank, Elite Hack 1.0',
    '2nd Prize, Digisys Innosol Hackathon',
  ],
};

export const GITHUB_PROJECTS: ProjectEntry[] = [
  {
    id: 'bodha-ai',
    title: 'Bodha AI · E-Commerce Pricing Engine',
    tagline: 'Break-even pricing across Amazon, Flipkart and Snapdeal',
    description:
      'Built the backend and pricing logic for a team of 5. Playwright scrapers fall back to cached data when a site fails to load. Break-even price is calculated from platform commission, 18% GST and freight cost.',
    technologies: ['Node.js', 'Express', 'SQLite', 'Playwright', 'Gemini API'],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: '2026',
    highlight: '1st Prize (Open Innovation), ACM-W Make-A-Thon 3.0',
  },
  {
    id: 'clauseguard',
    title: 'ClauseGuard · Contract Analysis Service',
    tagline: 'Flags risky clauses in PDF contracts behind a secured REST API',
    description:
      'Extracts text from PDF contracts and flags clauses under 12 risk categories. Results are stored in SQLite behind a REST API, with JWT login and role-based access so users only see their own documents.',
    technologies: ['Node.js', 'Express', 'SQLite', 'REST APIs', 'JWT'],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: '2026',
    highlight: '12 risk categories with per-user access control',
  },
  {
    id: 'moodwave',
    title: 'Moodwave · Mood-Based Music Platform',
    tagline: 'Normalised MySQL schema behind playlist recommendations',
    description:
      'Designed a 3NF MySQL schema with foreign keys for 1,000+ seeded records and playlists, and wrote the JOIN queries behind the recommendations.',
    technologies: ['Node.js', 'Express', 'MySQL', 'React'],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: '2025',
    highlight: '3NF schema with 1,000+ seeded records',
  },
  {
    id: 'movie-recommender',
    title: 'Movie Recommendation System',
    tagline: 'Content-based recommendations from the TMDB 5000 dataset',
    description:
      'Cleaned the TMDB 5000 dataset by parsing JSON-like genre and keyword strings into lists and merging them with overviews into text tags. Vectorised the tags with CountVectorizer (stopwords removed) and used cosine similarity to return the top 5 similar movies.',
    technologies: ['Python', 'Pandas', 'NumPy', 'scikit-learn'],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: '—',
    highlight: 'Top-5 similar movies via cosine similarity',
  },
  {
    id: 'drowsiness-detection',
    title: 'Real-Time Drowsiness Detection System',
    tagline: 'Computer-vision pipeline with a model-comparison dashboard (team of 4)',
    description:
      'Built a feature pipeline from video (eye and mouth aspect ratios, PERCLOS) and compared 8 classifiers on a stratified 80/20 split. Added a web dashboard with REST endpoints for telemetry and model switching, CSV/JSON alert logs, and 10 automated test phases.',
    technologies: ['Python', 'OpenCV', 'MediaPipe', 'scikit-learn', 'NumPy'],
    repoUrl: DESTINATIONS_URLS.github,
    liveUrl: DESTINATIONS_URLS.github,
    year: '—',
    highlight: 'Compared 8 classifiers with 10 automated test phases',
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

export const CINEMA_SHOWREELS: VideoEntry[] = [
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
    status: 'Ready in Open City — Press F to enter any Sports Coupe!',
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
    name: 'Personal Headquarters',
    signText: 'PERSONAL HQ',
    district: 'downtown',
    category: 'Portfolio · Flagship Tower',
    position: [...LANDMARK_LAYOUT['personal-hq'].world] as [number, number, number],
    entranceOffset: [0, 44],
    size: [74, 184, 74],
    exteriorStyle: 'supertall-glass',
    interiorId: 'personal-hq',
    websiteUrl: DESTINATIONS_URLS.personalWebsite,
    description:
      'Flagship 50-story Downtown glass tower housing Sagnik Mitra’s executive portfolio. Step into the marble lobby and ride the elevator to Floor 25.',
    interactionType: 'hybrid',
    accentColor: '#ffc23a',
    landmark: true,
    floors: 50,
    featuredItems: ['Floor 25 Executive Portfolio', 'Interactive Resume & Skills', 'Project Gallery & Contact'],
  },
  {
    id: 'youtube-studio',
    name: 'YouTube Studio',
    signText: 'YOUTUBE STUDIO',
    district: 'entertainment',
    category: 'Media · Broadcast & Creator Hub',
    position: [...LANDMARK_LAYOUT['youtube-studio'].world] as [number, number, number],
    entranceOffset: [0, -34],
    size: [58, 92, 54],
    exteriorStyle: 'media-tower',
    interiorId: 'youtube-studio',
    websiteUrl: DESTINATIONS_URLS.youtube,
    description:
      'Acoustic broadcast studio and creator tower featuring a live recording booth, editing workstations, and a giant screening wall.',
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
    position: [...LANDMARK_LAYOUT['ai-research-center'].world] as [number, number, number],
    entranceOffset: [-34, 0],
    size: [58, 138, 62],
    exteriorStyle: 'parametric-lab',
    interiorId: 'ai-lab',
    websiteUrl: DESTINATIONS_URLS.openai,
    description:
      'Parametric teal-glass laboratory with an isolated server vault, neural telemetry screens, and interactive AI experiment consoles.',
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
    position: [...LANDMARK_LAYOUT['project-lab'].world] as [number, number, number],
    entranceOffset: [-34, 0],
    size: [58, 72, 54],
    exteriorStyle: 'dev-foundry',
    interiorId: 'project-lab',
    websiteUrl: DESTINATIONS_URLS.github,
    description:
      'Software engineering studio with dedicated workstations showcasing GitHub repositories, live architecture specs, and demos.',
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
    position: [...LANDMARK_LAYOUT['tech-campus'].world] as [number, number, number],
    entranceOffset: [-38, 0],
    size: [68, 64, 66],
    exteriorStyle: 'innovation-campus',
    interiorId: 'tech-campus',
    websiteUrl: DESTINATIONS_URLS.google,
    description:
      'Terraced solar-canopy innovation campus dedicated to cloud productivity tools, search engineering, and architectural systems.',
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
    position: [...LANDMARK_LAYOUT['gaming-center'].world] as [number, number, number],
    entranceOffset: [0, -32],
    size: [56, 48, 52],
    exteriorStyle: 'esports-arena',
    interiorId: 'gaming-center',
    websiteUrl: DESTINATIONS_URLS.gaming,
    description:
      'Contemporary esports & gaming arena equipped with competition rigs, console lounge, and interactive game launcher terminals.',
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
    position: [...LANDMARK_LAYOUT['grand-cinema'].world] as [number, number, number],
    entranceOffset: [0, -32],
    size: [58, 42, 54],
    exteriorStyle: 'art-deco-cinema',
    interiorId: 'grand-cinema',
    websiteUrl: DESTINATIONS_URLS.cinema,
    description:
      'Art Deco heritage cinema palace with illuminated marquee, velvet lobby, and screening room for keynotes and showcase reels.',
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
    position: [...LANDMARK_LAYOUT['social-hub'].world] as [number, number, number],
    entranceOffset: [32, 0],
    size: [52, 82, 52],
    exteriorStyle: 'social-loft',
    interiorId: 'social-hub',
    websiteUrl: DESTINATIONS_URLS.instagram,
    description:
      'Modern creative gallery connecting LinkedIn, Instagram, GitHub, and YouTube profiles inside an interactive exhibition loft.',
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
    position: [...LANDMARK_LAYOUT['soundstage'].world] as [number, number, number],
    entranceOffset: [-32, 0],
    size: [54, 46, 52],
    exteriorStyle: 'acoustic-hall',
    interiorId: 'soundstage',
    websiteUrl: DESTINATIONS_URLS.spotify,
    description:
      'Warm timber-and-glass music lounge and podcast studio highlighting curated playlists and interactive WebAudio controls.',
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
    position: [...LANDMARK_LAYOUT['open-university'].world] as [number, number, number],
    entranceOffset: [0, -34],
    size: [68, 52, 58],
    exteriorStyle: 'academic-quad',
    interiorId: 'university',
    websiteUrl: DESTINATIONS_URLS.university,
    description:
      'Sandstone and brick academic library housing degrees, verified certifications, technical publications, and research coursework.',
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
    position: [...LANDMARK_LAYOUT['harbor-commerce'].world] as [number, number, number],
    entranceOffset: [0, 34],
    size: [74, 44, 58],
    exteriorStyle: 'logistics-hub',
    interiorId: 'harbor-commerce',
    websiteUrl: DESTINATIONS_URLS.amazon,
    description:
      'Industrial trade and logistics command hub positioned beside the automated container yard and freight docks.',
    interactionType: 'hybrid',
    accentColor: '#e08e45',
    landmark: true,
    floors: 5,
    featuredItems: ['Supply Chain Telemetry', 'E-Commerce Architecture', 'External Portal'],
  },
];
