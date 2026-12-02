import type { PersonalHqFloor } from '../store/useGameStore';
export type TrophyLevel = 1 | 2 | 3 | 4;
export type DreamHouseRoomId = 'foyer' | 'projects' | 'achievements' | 'certifications' | 'programming' | 'web' | 'ai-ml' | 'backend' | 'terrace';
export type TrophyEmblemKind = 'python' | 'c' | 'cpp' | 'javascript' | 'typescript' | 'sql' | 'html' | 'css' | 'react' | 'nextjs' | 'nodejs' | 'express' | 'tailwind' | 'vite' | 'gemini' | 'llm' | 'pandas' | 'numpy' | 'ml' | 'mysql' | 'sqlite' | 'rest' | 'jwt' | 'git' | 'actions' | 'vercel' | 'render';
export interface TrophyTierMeta {
    level: TrophyLevel;
    title: string;
    shortLabel: string;
    metalHex: string;
    trimHex: string;
    glowHex: string;
    plinthHex: string;
}
export const TROPHY_TIERS: Record<TrophyLevel, TrophyTierMeta> = {
    1: {
        level: 1,
        title: 'Level 1 · Bronze Cup',
        shortLabel: 'BRONZE CUP',
        metalHex: '#c07a42',
        trimHex: '#7c4a21',
        glowHex: '#f59e0b',
        plinthHex: '#1f1c1a',
    },
    2: {
        level: 2,
        title: 'Level 2 · Silver Cup',
        shortLabel: 'SILVER CUP',
        metalHex: '#d8dee9',
        trimHex: '#94a3b8',
        glowHex: '#38bdf8',
        plinthHex: '#1c2430',
    },
    3: {
        level: 3,
        title: 'Level 3 · Gold Cup',
        shortLabel: 'GOLD CUP',
        metalHex: '#fbbf24',
        trimHex: '#d97706',
        glowHex: '#ffc23a',
        plinthHex: '#241e14',
    },
    4: {
        level: 4,
        title: 'Level 4 · Platinum Cup',
        shortLabel: 'PLATINUM CUP',
        metalHex: '#f1f5f9',
        trimHex: '#38bdf8',
        glowHex: '#22d3ee',
        plinthHex: '#0f172a',
    },
};
export interface SkillTrophyConfig {
    id: string;
    name: string;
    room: 'programming' | 'web' | 'ai-ml' | 'backend';
    category: string;
    level: TrophyLevel;
    progressPct?: number;
    relatedProjects: string[];
    description: string;
    accentColor: string;
    emblem: TrophyEmblemKind;
    position: [
        number,
        number,
        number
    ];
    rotationY?: number;
}
export interface ProjectExhibitConfig {
    id: string;
    title: string;
    subtitle: string;
    technologies: string[];
    description: string;
    highlight: string;
    year: string;
    accentColor: string;
    diorama: 'bodha' | 'clauseguard' | 'memory' | 'moodwave' | 'researcx';
    position: [
        number,
        number,
        number
    ];
}
export interface AchievementAwardConfig {
    id: string;
    title: string;
    placement: string;
    tier: 1 | 2;
    subtitle: string;
    description: string;
    relatedProject: string;
    accentColor: string;
    position: [
        number,
        number,
        number
    ];
}
export interface CertificationExhibitConfig {
    id: string;
    title: string;
    issuer: string;
    year: string;
    category: string;
    description: string;
    relatedSkills: string[];
    accentColor: string;
    position: [
        number,
        number,
        number
    ];
    rotationY?: number;
}
export interface DreamHouseRoomNav {
    id: DreamHouseRoomId;
    label: string;
    floor: PersonalHqFloor;
    accentColor: string;
    entryPos: [
        number,
        number,
        number
    ];
    entryYaw: number;
    subtitle: string;
}
export const DREAM_HOUSE_ROOMS: readonly DreamHouseRoomNav[] = [
    {
        id: 'foyer',
        label: 'Smart Foyer',
        floor: 1,
        accentColor: '#ffc23a',
        entryPos: [0, 0, 12.2],
        entryYaw: Math.PI,
        subtitle: 'Central Atrium & Holographic Identity Core',
    },
    {
        id: 'projects',
        label: 'Projects',
        floor: 1,
        accentColor: '#8b5cf6',
        entryPos: [-9.2, 0, -1.5],
        entryYaw: -Math.PI / 2,
        subtitle: '5 Interactive 3D Engineering Builds',
    },
    {
        id: 'achievements',
        label: 'Achievements',
        floor: 1,
        accentColor: '#f59e0b',
        entryPos: [9.8, 0, 8.5],
        entryYaw: Math.PI / 2,
        subtitle: 'Hackathon Wins & Championship Cups',
    },
    {
        id: 'certifications',
        label: 'Certifications',
        floor: 1,
        accentColor: '#38bdf8',
        entryPos: [9.8, 0, -8.5],
        entryYaw: Math.PI / 2,
        subtitle: 'Verified Technical Credentials',
    },
    {
        id: 'programming',
        label: 'Programming',
        floor: 25,
        accentColor: '#f59e0b',
        entryPos: [-7.2, 0, -8.8],
        entryYaw: -Math.PI / 2,
        subtitle: 'Core Languages Trophy Gallery',
    },
    {
        id: 'web',
        label: 'Web Dev',
        floor: 25,
        accentColor: '#38bdf8',
        entryPos: [7.2, 0, -8.8],
        entryYaw: Math.PI / 2,
        subtitle: 'Frontend & Full-Stack Frameworks',
    },
    {
        id: 'ai-ml',
        label: 'AI / ML Lab',
        floor: 25,
        accentColor: '#22d3ee',
        entryPos: [-7.2, 0, 8.8],
        entryYaw: -Math.PI / 2,
        subtitle: 'Gemini, LLMs & Applied Machine Learning',
    },
    {
        id: 'backend',
        label: 'Backend',
        floor: 25,
        accentColor: '#10b981',
        entryPos: [7.2, 0, 8.8],
        entryYaw: Math.PI / 2,
        subtitle: 'Databases, APIs, Auth & Deployment',
    },
    {
        id: 'terrace',
        label: 'Sky Terrace',
        floor: 30,
        accentColor: '#22d3ee',
        entryPos: [0, 0, 11.5],
        entryYaw: Math.PI,
        subtitle: 'Rooftop Garden & Skyline Observatory',
    },
] as const;
export const SKILL_TROPHIES: readonly SkillTrophyConfig[] = [
    {
        id: 'skill-python',
        name: 'Python',
        room: 'programming',
        category: 'Programming Languages',
        level: 3,
        progressPct: 86,
        relatedProjects: ['Movie Recommendation System', 'Real-Time Drowsiness Detection', 'ResearcX'],
        description: 'Primary language for data pipelines, machine learning preprocessing, automation scripts, and AI services.',
        accentColor: '#3b82f6',
        emblem: 'python',
        position: [-18.4, 0, -14.8],
        rotationY: 0,
    },
    {
        id: 'skill-c',
        name: 'C',
        room: 'programming',
        category: 'Programming Languages',
        level: 2,
        progressPct: 72,
        relatedProjects: ['SRMIST Systems & DSA Coursework'],
        description: 'Foundational systems programming covering pointers, memory management, and low-level data structures.',
        accentColor: '#60a5fa',
        emblem: 'c',
        position: [-14.8, 0, -14.8],
        rotationY: 0,
    },
    {
        id: 'skill-cpp',
        name: 'C++',
        room: 'programming',
        category: 'Programming Languages',
        level: 2,
        progressPct: 75,
        relatedProjects: ['Algorithmic Problem Solving & OOP Labs'],
        description: 'Object-oriented programming, STL containers, and algorithmic problem solving at SRMIST.',
        accentColor: '#2563eb',
        emblem: 'cpp',
        position: [-11.2, 0, -14.8],
        rotationY: 0,
    },
    {
        id: 'skill-javascript',
        name: 'JavaScript',
        room: 'programming',
        category: 'Programming Languages',
        level: 3,
        progressPct: 84,
        relatedProjects: ['Bodha AI', 'ClauseGuard', 'Moodwave'],
        description: 'Asynchronous full-stack JavaScript across browser interfaces, Express APIs, and scraping automation.',
        accentColor: '#eab308',
        emblem: 'javascript',
        position: [-7.6, 0, -14.8],
        rotationY: 0,
    },
    {
        id: 'skill-typescript',
        name: 'TypeScript',
        room: 'programming',
        category: 'Programming Languages',
        level: 2,
        progressPct: 78,
        relatedProjects: ['Open City 3D', 'ResearcX'],
        description: 'Strongly typed application architecture for scalable React interfaces, 3D engines, and REST clients.',
        accentColor: '#38bdf8',
        emblem: 'typescript',
        position: [-18.4, 0, -3.2],
        rotationY: Math.PI,
    },
    {
        id: 'skill-sql',
        name: 'SQL',
        room: 'programming',
        category: 'Programming Languages',
        level: 3,
        progressPct: 85,
        relatedProjects: ['Moodwave', 'Bodha AI', 'ClauseGuard'],
        description: 'Normalized relational schema design, foreign-key constraints, analytical JOIN queries, and persistence layers.',
        accentColor: '#f59e0b',
        emblem: 'sql',
        position: [-14.8, 0, -3.2],
        rotationY: Math.PI,
    },
    {
        id: 'skill-html',
        name: 'HTML',
        room: 'programming',
        category: 'Programming Languages',
        level: 3,
        progressPct: 88,
        relatedProjects: ['Bodha AI', 'Moodwave', 'Open City 3D'],
        description: 'Semantic, accessible document structure with landmark regions, forms, and responsive viewport foundations.',
        accentColor: '#f97316',
        emblem: 'html',
        position: [-11.2, 0, -3.2],
        rotationY: Math.PI,
    },
    {
        id: 'skill-css',
        name: 'CSS',
        room: 'programming',
        category: 'Programming Languages',
        level: 2,
        progressPct: 80,
        relatedProjects: ['Moodwave', 'Open City 3D', 'ResearcX'],
        description: 'Responsive grid/flexbox layouts, modern typography, custom variables, and adaptive dark-theme UI styling.',
        accentColor: '#06b6d4',
        emblem: 'css',
        position: [-7.6, 0, -3.2],
        rotationY: Math.PI,
    },
    {
        id: 'skill-react',
        name: 'React',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 3,
        progressPct: 84,
        relatedProjects: ['Moodwave', 'AI Memory Assistant', 'Open City 3D'],
        description: 'Component-driven UI engineering with hooks, state synchronization, and interactive Three.js integration.',
        accentColor: '#22d3ee',
        emblem: 'react',
        position: [8.8, 0, -14.6],
        rotationY: 0,
    },
    {
        id: 'skill-nextjs',
        name: 'Next.js',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 2,
        progressPct: 74,
        relatedProjects: ['ResearcX', 'Full-Stack Web Builds'],
        description: 'App-router full-stack web architecture, server-rendered interfaces, and API route workflows.',
        accentColor: '#e2e8f0',
        emblem: 'nextjs',
        position: [13.5, 0, -14.6],
        rotationY: 0,
    },
    {
        id: 'skill-nodejs',
        name: 'Node.js',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 3,
        progressPct: 83,
        relatedProjects: ['Bodha AI', 'ClauseGuard', 'Moodwave'],
        description: 'Event-driven backend runtime powering REST servers, scraping workers, and production API services.',
        accentColor: '#22c55e',
        emblem: 'nodejs',
        position: [18.2, 0, -14.6],
        rotationY: 0,
    },
    {
        id: 'skill-express',
        name: 'Express.js',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 3,
        progressPct: 82,
        relatedProjects: ['Bodha AI', 'ClauseGuard', 'Moodwave'],
        description: 'Modular middleware routing, JWT auth guards, input validation, and database-backed REST endpoints.',
        accentColor: '#94a3b8',
        emblem: 'express',
        position: [8.8, 0, -3.4],
        rotationY: Math.PI,
    },
    {
        id: 'skill-tailwind',
        name: 'Tailwind CSS',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 2,
        progressPct: 80,
        relatedProjects: ['Open City 3D', 'ResearcX', 'AI Memory Assistant'],
        description: 'Utility-first responsive design system for fast, consistent mobile and desktop interface layouts.',
        accentColor: '#38bdf8',
        emblem: 'tailwind',
        position: [13.5, 0, -3.4],
        rotationY: Math.PI,
    },
    {
        id: 'skill-vite',
        name: 'Vite',
        room: 'web',
        category: 'Frameworks & Libraries',
        level: 2,
        progressPct: 77,
        relatedProjects: ['Open City 3D', 'Moodwave'],
        description: 'Fast HMR bundling, manual chunk splitting for 3D engines, and clean static asset pipelines.',
        accentColor: '#a78bfa',
        emblem: 'vite',
        position: [18.2, 0, -3.4],
        rotationY: Math.PI,
    },
    {
        id: 'skill-gemini',
        name: 'Google Gemini API',
        room: 'ai-ml',
        category: 'AI & Machine Learning',
        level: 3,
        progressPct: 82,
        relatedProjects: ['Bodha AI', 'AI Memory Assistant', 'ResearcX'],
        description: 'Integrating Gemini generative reasoning, structured responses, and intelligent assistance workflows.',
        accentColor: '#38bdf8',
        emblem: 'gemini',
        position: [-18.4, 0, 14.6],
        rotationY: Math.PI,
    },
    {
        id: 'skill-llm',
        name: 'LLM & Generative AI',
        room: 'ai-ml',
        category: 'AI & Machine Learning',
        level: 2,
        progressPct: 79,
        relatedProjects: ['ClauseGuard', 'AI Memory Assistant', 'ResearcX'],
        description: 'Prompt engineering, document synthesis, clause risk extraction, and conversational care assistants.',
        accentColor: '#a78bfa',
        emblem: 'llm',
        position: [-13.5, 0, 14.6],
        rotationY: Math.PI,
    },
    {
        id: 'skill-pandas',
        name: 'Pandas',
        room: 'ai-ml',
        category: 'AI & Machine Learning',
        level: 3,
        progressPct: 84,
        relatedProjects: ['Movie Recommendation System', 'Bodha AI'],
        description: 'Tabular data cleaning, JSON string parsing, feature engineering, and dataset normalization.',
        accentColor: '#22d3ee',
        emblem: 'pandas',
        position: [-17.0, 0, 3.4],
        rotationY: 0,
    },
    {
        id: 'skill-numpy',
        name: 'NumPy',
        room: 'ai-ml',
        category: 'AI & Machine Learning',
        level: 2,
        progressPct: 78,
        relatedProjects: ['Movie Recommendation System', 'Real-Time Drowsiness Detection'],
        description: 'Vectorized numeric computing, cosine-similarity matrix operations, and telemetry signal processing.',
        accentColor: '#60a5fa',
        emblem: 'numpy',
        position: [-10.0, 0, 3.4],
        rotationY: 0,
    },
    {
        id: 'skill-ml',
        name: 'ML Fundamentals',
        room: 'ai-ml',
        category: 'AI & Machine Learning',
        level: 2,
        progressPct: 76,
        relatedProjects: ['Movie Recommendation System', 'Real-Time Drowsiness Detection'],
        description: 'Supervised classification evaluation, stratified splits, vectorization, and model comparison pipelines.',
        accentColor: '#34d399',
        emblem: 'ml',
        position: [-8.6, 0, 14.6],
        rotationY: Math.PI,
    },
    {
        id: 'skill-mysql',
        name: 'MySQL',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 3,
        progressPct: 83,
        relatedProjects: ['Moodwave'],
        description: '3NF normalized relational database schemas, indexing, foreign keys, and multi-table JOIN queries.',
        accentColor: '#38bdf8',
        emblem: 'mysql',
        position: [7.6, 0, 3.2],
        rotationY: 0,
    },
    {
        id: 'skill-sqlite',
        name: 'SQLite',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 3,
        progressPct: 84,
        relatedProjects: ['Bodha AI', 'ClauseGuard', 'Open City 3D'],
        description: 'Embedded transactional storage for resilient APIs, inquiry persistence, and fast local deployments.',
        accentColor: '#60a5fa',
        emblem: 'sqlite',
        position: [11.2, 0, 3.2],
        rotationY: 0,
    },
    {
        id: 'skill-rest',
        name: 'REST APIs',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 3,
        progressPct: 85,
        relatedProjects: ['ClauseGuard', 'Bodha AI', 'Moodwave'],
        description: 'Structured HTTP resource endpoints, status codes, schema validation, and client-server integration.',
        accentColor: '#10b981',
        emblem: 'rest',
        position: [14.8, 0, 3.2],
        rotationY: 0,
    },
    {
        id: 'skill-jwt',
        name: 'JWT Auth',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 2,
        progressPct: 78,
        relatedProjects: ['ClauseGuard'],
        description: 'Stateless token authentication, route guards, and per-user role-based document access control.',
        accentColor: '#f59e0b',
        emblem: 'jwt',
        position: [18.4, 0, 3.2],
        rotationY: 0,
    },
    {
        id: 'skill-git',
        name: 'Git',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 3,
        progressPct: 86,
        relatedProjects: ['All Team & Open Source Repositories'],
        description: 'Branch workflows, clean commits, code review iteration, and collaborative hackathon delivery.',
        accentColor: '#f97316',
        emblem: 'git',
        position: [7.6, 0, 14.8],
        rotationY: Math.PI,
    },
    {
        id: 'skill-actions',
        name: 'GitHub Actions',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 2,
        progressPct: 74,
        relatedProjects: ['CI/CD Test & Build Pipelines'],
        description: 'Automated test runs, typecheck gates, and continuous integration workflows on push and pull requests.',
        accentColor: '#818cf8',
        emblem: 'actions',
        position: [11.2, 0, 14.8],
        rotationY: Math.PI,
    },
    {
        id: 'skill-vercel',
        name: 'Vercel',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 2,
        progressPct: 79,
        relatedProjects: ['Open City 3D', 'ResearcX'],
        description: 'Production frontend & serverless deployment with preview branches and environment configuration.',
        accentColor: '#f8fafc',
        emblem: 'vercel',
        position: [14.8, 0, 14.8],
        rotationY: Math.PI,
    },
    {
        id: 'skill-render',
        name: 'Render',
        room: 'backend',
        category: 'Cloud, DevOps & Backend',
        level: 2,
        progressPct: 75,
        relatedProjects: ['ClauseGuard', 'Bodha AI'],
        description: 'Managed web-service hosting for Node.js/Express REST backends and automated deploy hooks.',
        accentColor: '#34d399',
        emblem: 'render',
        position: [18.4, 0, 14.8],
        rotationY: Math.PI,
    },
];
export const DREAM_HOUSE_PROJECTS: readonly ProjectExhibitConfig[] = [
    {
        id: 'bodha-ai',
        title: 'Bodha AI',
        subtitle: 'AI Marketplace Recommendation & Pricing Engine',
        technologies: ['Node.js', 'Express.js', 'SQLite', 'Playwright', 'Google Gemini API'],
        description: 'Built the backend and pricing engine for a team of 5 across Amazon, Flipkart, and Snapdeal with resilient cached scraper fallback, GST + commission + freight break-even logic, and AI marketplace recommendations.',
        highlight: '1st Prize (Open Innovation) · ACM-W Make-A-Thon 3.0',
        year: '2026',
        accentColor: '#ffc23a',
        diorama: 'bodha',
        position: [-17.8, 0, -11.0],
    },
    {
        id: 'clauseguard',
        title: 'ClauseGuard',
        subtitle: 'AI Legal Contract Analyzer',
        technologies: ['Node.js', 'Express.js', 'SQLite', 'REST APIs', 'JWT Authentication'],
        description: 'Extracts text from uploaded PDF contracts and flags clauses under 12 risk categories. Persists audit results in SQLite behind a JWT-authenticated REST API with strict per-user access control.',
        highlight: '12 Risk Categories · Role-Scoped Security',
        year: '2026',
        accentColor: '#22d3ee',
        diorama: 'clauseguard',
        position: [-11.4, 0, -11.0],
    },
    {
        id: 'ai-memory-assistant',
        title: 'AI Memory Assistant',
        subtitle: 'Dementia Care Application',
        technologies: ['Google Gemini API', 'LLM Integration', 'React', 'Node.js'],
        description: 'Assistive AI companion built for dementia care — helping patients and caregivers track daily routines, gentle reminders, familiar faces, and calm conversational recall support.',
        highlight: 'Human-Centered Healthcare AI',
        year: '2026',
        accentColor: '#fb7185',
        diorama: 'memory',
        position: [-18.2, 0, 0.0],
    },
    {
        id: 'moodwave',
        title: 'Moodwave',
        subtitle: 'Emotion-Adaptive Music Player',
        technologies: ['React', 'Node.js', 'Express.js', 'MySQL'],
        description: 'Emotion-adaptive music streaming platform backed by a normalized 3NF MySQL schema with foreign keys across 1,000+ seeded tracks and SQL JOIN playlist recommendation queries.',
        highlight: '3NF MySQL Schema · 1,000+ Seeded Tracks',
        year: '2025',
        accentColor: '#34d399',
        diorama: 'moodwave',
        position: [-17.8, 0, 11.0],
    },
    {
        id: 'researcx',
        title: 'ResearcX',
        subtitle: 'Scientific Research Intelligence Startup',
        technologies: ['Next.js', 'TypeScript', 'Python', 'Google Gemini API'],
        description: 'Scientific research intelligence platform designed to accelerate literature exploration, structured paper synthesis, and insight discovery for students and researchers.',
        highlight: 'Founder / Builder · Research Intelligence',
        year: '2026',
        accentColor: '#a78bfa',
        diorama: 'researcx',
        position: [-11.4, 0, 11.0],
    },
];
export const DREAM_HOUSE_AWARDS: readonly AchievementAwardConfig[] = [
    {
        id: 'award-makeathon',
        title: 'ACM-W Make-A-Thon 3.0',
        placement: '1st Prize · Open Innovation',
        tier: 1,
        subtitle: '80+ Competing Teams · SRMIST',
        description: 'Won 1st Prize in the Open Innovation track among 80+ teams by architecting the Bodha AI marketplace pricing & recommendation backend.',
        relatedProject: 'Bodha AI',
        accentColor: '#ffc23a',
        position: [18.0, 0, 13.0],
    },
    {
        id: 'award-elitehack',
        title: 'Elite Hack 1.0',
        placement: '1st Rank Winner',
        tier: 1,
        subtitle: 'National Hackathon Champion',
        description: 'Secured 1st Rank overall against competing student engineering teams with end-to-end rapid architecture and live demo execution.',
        relatedProject: 'Full-Stack & AI Systems',
        accentColor: '#10b981',
        position: [18.4, 0, 7.2],
    },
    {
        id: 'award-digisys',
        title: 'Digisys Innosol Technical Hackathon',
        placement: '2nd Prize',
        tier: 2,
        subtitle: 'Technical Innovation Podium',
        description: 'Awarded 2nd Prize for engineering a reliable, full-stack technical prototype under tight hackathon deadlines.',
        relatedProject: 'Applied Engineering Prototype',
        accentColor: '#cbd5e1',
        position: [13.0, 0, 13.2],
    },
];
export const DREAM_HOUSE_CERTIFICATIONS: readonly CertificationExhibitConfig[] = [
    {
        id: 'cert-oci-ai',
        title: 'Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate',
        issuer: 'Oracle University',
        year: '2025',
        category: 'Cloud & AI Foundations',
        description: 'Verified certification covering AI/ML fundamentals, deep learning concepts, generative AI workflows, and OCI AI services.',
        relatedSkills: ['Google Gemini API', 'LLM & Generative AI', 'ML Fundamentals'],
        accentColor: '#f97316',
        position: [18.2, 0, -13.2],
        rotationY: -Math.PI / 2,
    },
    {
        id: 'cert-python',
        title: 'Python Certification',
        issuer: 'Verified Credential',
        year: '2025',
        category: 'Programming Language',
        description: 'Covers core Python programming, data structures, scripting, file & JSON handling, and foundational problem solving.',
        relatedSkills: ['Python', 'Pandas', 'NumPy'],
        accentColor: '#3b82f6',
        position: [18.2, 0, -7.2],
        rotationY: -Math.PI / 2,
    },
    {
        id: 'cert-fullstack',
        title: 'Full-Stack Web Development Course',
        issuer: 'Verified Credential',
        year: '2025',
        category: 'Web & Backend Engineering',
        description: 'Comprehensive full-stack training spanning HTML, CSS, JavaScript, React, Node.js, Express.js, REST APIs, and relational databases.',
        relatedSkills: ['React', 'Node.js', 'Express.js', 'SQL'],
        accentColor: '#22d3ee',
        position: [13.0, 0, -13.2],
        rotationY: 0,
    },
];
export const DREAM_HOUSE_FOOTPRINT = {
    width: 44,
    depth: 36,
    halfW: 22,
    halfD: 18,
} as const;
