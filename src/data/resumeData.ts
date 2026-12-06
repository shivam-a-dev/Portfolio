export type IslandId = 'origin' | 'foundry' | 'archive' | 'signal';

export interface IslandMeta {
  id: IslandId;
  chapterLabel: string;
  name: string;
  subtitle: string;
  coordinates: string;
  position: [number, number, number];
  dockPosition: [number, number, number];
  dockRadius: number;
  beaconColor: string;
}

export interface EvalTier {
  tier: string;
  title: string;
  detail: string;
  costNote?: string;
}

export interface ProjectItem {
  title: string;
  role: string;
  statusOrPeriod: string;
  repoUrl?: string;
  liveUrl?: string;
  liveLabel?: string;
  summary: string;
  highlights: string[];
  evalTiers?: EvalTier[];
  stack: string[];
}

export interface SkillDomain {
  id: string;
  domain: string;
  shortLabel: string;
  items: string[];
}

export const PROFILE = {
  name: 'Shivam Singh',
  role: 'Full Stack Developer · Modern Web & Generative AI',
  shortRole: 'Full Stack Developer & AI Engineer',
  location: 'Bangalore, India',
  phone: '8081787322',
  phoneHref: 'tel:+918081787322',
  email: 'shivamarise68@gmail.com',
  linkedin: 'https://www.linkedin.com/in/shivam-singh-343003331',
  github: 'https://github.com/shivam-a-dev',
  resumeUrl: '/assets/aistudio/Full_Stack_Developer_Resume__1__89951a1e.pdf',
  targetRoles: 'Open to Full Stack Engineer & Applied Engineer roles',
  summary:
    'Full Stack Developer specializing in modern web applications and Generative AI solutions using React, Next.js, Python, and FastAPI. Experienced in building end-to-end AI workflows with LLMs, LangChain, LangGraph, Retrieval-Augmented Generation (RAG), and Model Context Protocol (MCP), alongside real-time event-driven architectures and Microsoft Office (Word & Outlook) add-ins. Proven technical lead adept at code reviews, cross-functional collaboration, and driving bug-resolution initiatives.',
};

export const ISLANDS: IslandMeta[] = [
  {
    id: 'origin',
    chapterLabel: 'Chapter 01',
    name: 'Origin Island',
    subtitle: 'About, Education & Core Identity',
    coordinates: '12.97° N · 77.59° E',
    position: [-18, 0, 10],
    dockPosition: [-11.5, 0, 7],
    dockRadius: 6.8,
    beaconColor: '#fbbf24',
  },
  {
    id: 'foundry',
    chapterLabel: 'Chapter 02',
    name: 'Foundry Island',
    subtitle: 'Flagship AI & Full-Stack Engineering',
    coordinates: '13.04° N · 77.52° E',
    position: [-17, 0, -15],
    dockPosition: [-10.5, 0, -10.5],
    dockRadius: 7.0,
    beaconColor: '#f59e0b',
  },
  {
    id: 'archive',
    chapterLabel: 'Chapter 03',
    name: 'Archive Atoll',
    subtitle: 'Enterprise Platforms & Product Engineering',
    coordinates: '13.06° N · 77.68° E',
    position: [18, 0, -14],
    dockPosition: [11.5, 0, -9.5],
    dockRadius: 7.0,
    beaconColor: '#22d3ee',
  },
  {
    id: 'signal',
    chapterLabel: 'Chapter 04',
    name: 'Signal Peak',
    subtitle: 'Technical Stack & Contact Lighthouse',
    coordinates: '12.92° N · 77.69° E',
    position: [18, 0, 11],
    dockPosition: [11.5, 0, 7.5],
    dockRadius: 7.2,
    beaconColor: '#fbbf24',
  },
];

export const BUOY_WAYPOINTS: Array<{
  id: string;
  position: [number, number, number];
  targetIsland: IslandId;
  label: string;
}> = [
  { id: 'buoy-west', position: [-14.5, 0, -2.5], targetIsland: 'foundry', label: 'Foundry Channel' },
  { id: 'buoy-north', position: [0.5, 0, -13], targetIsland: 'archive', label: 'Archive Strait' },
  { id: 'buoy-east', position: [14.5, 0, -1.5], targetIsland: 'signal', label: 'Lighthouse Approach' },
  { id: 'buoy-south', position: [0, 0, 9.5], targetIsland: 'origin', label: 'Origin Harbor' },
];

export const ORIGIN_CONTENT = {
  philosophy: [
    'End-to-end ownership from LangGraph multi-agent orchestration and FastAPI services to crisp, responsive React & Next.js interfaces.',
    'Rigorous engineering standards shaped by pull request leadership, TypeScript validation, automated visual QA, and cross-functional bug resolution.',
    'Bridging AI capabilities directly into everyday tools—from browser studios to custom Microsoft Word and Outlook add-ins.',
  ],
  education: {
    degree: 'Master of Computer Applications (MCA)',
    institution: 'Maharaja Agrasen Himalayan Garhwal University',
    period: 'April 2024',
  },
  certification: {
    title: 'Full Stack Development',
    issuer: 'AlmaBetter',
  },
  languages: [
    { name: 'Hindi', level: 'Native' },
    { name: 'English', level: 'B1 Intermediate' },
  ],
};

export const FOUNDRY_CONTENT = {
  experience: {
    role: 'Full Stack Developer',
    company: 'Inspiron Labs',
    location: 'Bangalore, India',
    period: 'April 2025 – Present',
    highlights: [
      'Architect and develop scalable, responsive full-stack web applications using React, Next.js, and modern JavaScript technologies.',
      'Engineer backend services and RESTful APIs using Python, FastAPI, and Node.js, managing application data flows with MongoDB.',
      'Design and integrate Generative AI capabilities using LLMs, LangChain, LangGraph, Retrieval-Augmented Generation (RAG), and Model Context Protocol (MCP) workflows.',
      'Build custom Microsoft Word and Outlook add-ins to embed AI and web application functionality directly within Microsoft Office environments.',
      'Implement efficient client-side data fetching, caching, and state synchronization using Redux Toolkit and RTK Query.',
      'Conduct pull request reviews, enforce code quality standards, identify architectural bottlenecks, and coordinate team bug-resolution efforts.',
      'Collaborate with cross-functional teams on system architecture, feature delivery, and technical improvements.',
    ],
  },
  projects: [
    {
      title: 'ForgeUI — Autonomous Multi-Agent React Prototype & UI Engineering Platform',
      role: 'Personal Project',
      statusOrPeriod: 'Currently Developing',
      repoUrl: 'https://github.com/shivam-a-dev/ForgeUi',
      liveUrl: 'https://forge-ui-shivams-projects-6272d9b3.vercel.app/',
      liveLabel: 'Live Demo',
      summary:
        'An autonomous multi-agent UI engineering platform that plans, generates, type-checks, and visually audits interactive React and Tailwind applications inside a live headless browser.',
      highlights: [
        'Architected an adaptive multi-agent LangGraph swarm using Python and FastAPI with dedicated nodes for guardrails, dynamic clarification, semantic intent routing, specialist planning, SVG generation, and streaming code generation.',
        'Built a Next.js App Router studio workspace featuring live Sandpack ESM rendering, real-time agent progress streaming, and Supabase authentication, Postgres checkpointing, and storage.',
        'Implemented an in-memory TypeScript pre-flight validator and Universal ESM linker to verify exports, icon dependencies, and custom RGB CSS design tokens before browser boot.',
        'Engineered a self-healing visual QA pipeline powered by Playwright and Chrome DevTools Protocol (CDP) to audit desktop, mid-scroll, and mobile viewports with WCAG 2.1 pixel-sampling contrast checks and automated visual refinement.',
      ],
      evalTiers: [
        {
          tier: 'Tier 1',
          title: 'Guardrail & Intent Router Eval',
          detail:
            'Measures precision, recall, F1, false-positive rate, and latency across labeled prompts including valid builds, follow-up edits, prompt injections, and off-topic or unsafe inputs.',
          costNote: '$0 on Nemotron Lightning',
        },
        {
          tier: 'Tier 2',
          title: 'Deterministic Self-Healing & Compiler Regression Eval',
          detail:
            'Tracks Raw Vite Compile Rate to Post-Healer Compile Rate across real LLM failure modes (missing @/lib/store, foreign @heroicons/react, TDZ bugs, missing cn, hallucinated routes).',
          costNote: '$0 · deterministic',
        },
        {
          tier: 'Tier 3',
          title: 'End-to-End Golden Prompt Benchmark',
          detail:
            'Runs the real LangGraph pipeline, Vite bundler, Playwright headless browser, and Vision Critic on diverse prompts — recording compile pass@1, zero-runtime-error rate, route coverage, desktop/mobile overflow, DOM hygiene, pre- vs post-refiner visual score lift, stage latency, and cost per app.',
        },
        {
          tier: 'Tier 4',
          title: 'A/B Run Comparison',
          detail:
            'CLI comparison (--compare runA.json runB.json) to verify quantitative gains across model and prompt iterations.',
        },
      ],
      stack: ['Python', 'FastAPI', 'LangGraph', 'Next.js App Router', 'Sandpack ESM', 'Supabase', 'Playwright CDP'],
    },
    {
      title: 'AI-Powered Applicant Tracking System (ATS) Platform',
      role: 'Frontend Developer',
      statusOrPeriod: 'Currently Developing',
      summary:
        'An end-to-end recruitment and hiring pipeline platform automating job creation, resume screening, technical assessments, live AI voice interviews, and panel scheduling.',
      highlights: [
        'Developed frontend workflows across the full recruitment lifecycle, including AI-assisted job description creation, resume scoring, talent pool re-screening, shared inbox triage, and phone screening kits.',
        'Built candidate assessment interfaces supporting theory, multiple-choice, and live-compiling coding exams alongside real-time AI voice interview scheduling and unified candidate decision views.',
        'Integrated REST APIs for multi-channel candidate sourcing (LinkedIn, Naukri, Indeed), hiring drive registration and check-in flows, and Microsoft Teams panel scheduling with RSVP and feedback tracking.',
        'Reviewed pull requests, maintained frontend code quality standards, and collaborated with backend engineers on API contracts and state synchronization.',
      ],
      stack: ['React.js', 'Next.js', 'REST APIs', 'AI Voice Interviews', 'Live Code Compiler', 'MS Teams Integration'],
    },
  ] as ProjectItem[],
};

export const ARCHIVE_CONTENT: ProjectItem[] = [
  {
    title: 'NYAI — AI-Powered Legal Technology Platform',
    role: 'Full Stack Developer / Frontend Lead',
    statusOrPeriod: 'Enterprise Platform',
    liveUrl: 'https://nyai.ai/',
    liveLabel: 'Product Site',
    summary:
      'An AI-driven legal technology platform designed to streamline legal research, document drafting, document review, redlining, and workspace workflows.',
    highlights: [
      'Engineered full-stack product features and interactive user interfaces using Next.js, React, TanStack, and Ant Design.',
      'Developed rich-text document drafting and editing workflows using TipTap tailored for legal document creation and review.',
      'Built Microsoft Word and Outlook add-ins to bring NYAI’s AI-assisted legal workflows directly into Microsoft Office applications.',
      'Integrated Pusher to deliver real-time server-side events and synchronize UI state across active user sessions.',
      'Connected frontend modules with backend REST APIs to support document operations, conversational AI chat interfaces, and folder-based workspace navigation.',
      'Led frontend development initiatives by reviewing pull requests, providing technical feedback, and maintaining consistent UI patterns and reusable components.',
    ],
    stack: ['Next.js', 'React', 'TanStack', 'Ant Design', 'TipTap', 'Pusher', 'MS Word & Outlook Add-ins'],
  },
  {
    title: 'DYP Florida — Healthcare Technology Platform',
    role: 'Full Stack / Frontend Developer',
    statusOrPeriod: 'Healthcare Platform',
    liveUrl: 'https://hhstechgroup.com/mmis-solutions/',
    liveLabel: 'Product Site',
    summary:
      'A modular healthcare technology platform focused on high-reliability data workflows, reusable design system components, and coordinated stability engineering.',
    highlights: [
      'Built responsive, modular user interfaces using React and Material UI, developing reusable component libraries documented and tested in Storybook.',
      'Integrated backend REST APIs using Redux Toolkit Query (RTK Query) to manage data fetching, caching, and server-state synchronization.',
      'Partnered with backend engineers to align API contracts, troubleshoot integration bottlenecks, and improve end-to-end reliability.',
      'Led the bug-resolution team, triaging issues, coordinating debugging workflows, and driving timely fixes to enhance application stability and user experience.',
    ],
    stack: ['React.js', 'Material UI', 'Storybook', 'Redux Toolkit Query', 'REST APIs'],
  },
];

export const SKILL_DOMAINS: SkillDomain[] = [
  {
    id: 'genai',
    domain: 'Generative AI & LLMs',
    shortLabel: 'Generative AI',
    items: [
      'Generative AI',
      'LLM Integration',
      'LangChain',
      'LangGraph',
      'Retrieval-Augmented Generation (RAG)',
      'Prompt Engineering',
      'Embeddings',
      'Vector Search',
      'Semantic Retrieval',
      'AI Agents',
      'Tool Calling',
      'Model Context Protocol (MCP)',
      'MCP Servers',
    ],
  },
  {
    id: 'backend',
    domain: 'Backend & Databases',
    shortLabel: 'Backend & DB',
    items: ['Python', 'FastAPI', 'Node.js', 'REST API Development', 'API Integration', 'MongoDB'],
  },
  {
    id: 'frontend',
    domain: 'Frontend Engineering',
    shortLabel: 'Frontend',
    items: [
      'React.js',
      'Next.js',
      'JavaScript',
      'HTML5',
      'CSS3',
      'TanStack',
      'Ant Design',
      'Material UI (MUI)',
      'Tailwind CSS',
      'Bootstrap',
      'Shadcn UI',
    ],
  },
  {
    id: 'realtime',
    domain: 'State Management & Real-Time',
    shortLabel: 'State & Real-Time',
    items: ['Redux Toolkit', 'RTK Query', 'Pusher', 'Event-Driven Updates', 'Real-Time Data Synchronization'],
  },
  {
    id: 'tools',
    domain: 'Developer Tools & AI Assistants',
    shortLabel: 'Dev Tools',
    items: ['Cursor', 'Claude Code', 'Google Antigravity', 'Git', 'GitHub', 'VS Code', 'Postman', 'Swagger', 'Storybook'],
  },
];
