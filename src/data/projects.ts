export interface Project {
  /** The project's anchor on /work: /work/#<slug> */
  slug: string;
  /** What it does, in a line, where there's more to say than its type */
  description?: string;
  name: string;
  type: string;
  company?: string;  // Company name (shown as "@ Company")
  role?: string;     // Role/context when not a company (shown without @)
  /** The project's poster in data/posters.ts, by slug; on /work it takes the card's place,
   *  drawn live and following the cursor */
  poster?: string;
  year?: string;
  url?: string;
  sunset?: boolean;
  /** Where it runs, shown as a tag on /work */
  platform?: Platform;
  /** More about it, a paragraph each: shown on its own page, under its facts */
  story?: string[];
}

export type Platform = 'web' | 'mobile' | 'windows';

/** "live" with a link, "private" without one, or "sunset" */
export function projectStatus(project: Project): 'live' | 'private' | 'sunset' {
  return project.sunset ? 'sunset' : project.url ? 'live' : 'private';
}

export const projects: Project[] = [
  {
    slug: "convencionados",
    platform: "web",
    description: "Find where to get exams covered by the SNS, Portugal's national health service, near you, from the official list of providers, updated every month.",
    name: "Convencionados",
    type: "SNS Provider Search",
    role: "Personal Project",
    poster: "convencionados",
    year: "2026",
    url: "https://convencionados.xyz/"
  },
  {
    slug: "seen",
    platform: "mobile",
    description: "Logs every film, show and Steam game I watch or play. Self-hosted, with a public API that feeds the media pages of my scrapbook.",
    name: "Seen",
    type: "Media Tracker",
    role: "Personal Project",
    poster: "seen",
    year: "2026",
    url: "https://github.com/diogopalhais/seen-media-tracker"
  },
  {
    slug: "applied-blockchain",
    // Enterprise and confidential: no screens, a paragraph instead
    description: "Most of what I build at Applied Blockchain is enterprise work, and confidential: client projects like CCToken, XSY, Toqen and Travel Ledger, and the company's internal products, like Silent Data, Silent Data Rollup and Giano.",
    name: "Applied Blockchain",
    type: "Enterprise Web3",
    company: "Applied Blockchain",
    year: "2021 - Now"
  },
  {
    slug: "wseduca",
    platform: "web",
    description: "Manages every school under a local government's responsibility. Taken from concept to pilot rollout.",
    name: "WSEduca",
    type: "School Management System",
    company: "Medidata",
    poster: "wseduca",
    url: "https://www.medidata.pt/pt/produtos",
    year: "2020"
  },
  {
    slug: "matchfind",
    platform: "web",
    description: "Find players for your next game: open games with spots to fill, who's going, and the price per player.",
    name: "MatchFind",
    type: "Matchmaking Platform",
    role: "Personal Project",
    poster: "matchfind",
    year: "2020",
    url: "https://github.com/diogopalhais/matchfind"
  },
  {
    slug: "scouting",
    platform: "mobile",
    description: "Players, teams, squads and events, all in one place for a club's scouting staff. Built for a client who stays undisclosed.",
    name: "Scouting",
    type: "Scouting Intelligence Platform",
    company: "Red Adviser",
    poster: "scouting",
    year: "2019"
  },
  {
    slug: "framie",
    platform: "mobile",
    description: "Collections of places worth going to, like the must-sees of a city, to get, save and visit in real life.",
    name: "Framie",
    type: "IRL Collections App",
    company: "Red Adviser",
    poster: "framie",
    year: "2018",
    sunset: true
  },
  {
    slug: "bigodds",
    platform: "mobile",
    description: "Football matches read for betting: live scores, the probabilities of each result, predictions and the odds.",
    name: "BigOdds",
    type: "Sports Betting Platform",
    company: "Red Adviser",
    poster: "bigodds",
    year: "2017",
    sunset: true
  },
  {
    slug: "sporttransfers",
    platform: "mobile",
    description: "A transfer market for football: players and clubs post who they're searching for, or what they're offering.",
    name: "SportTransfers",
    type: "Football Transfer Market",
    company: "Red Adviser",
    poster: "sporttransfers",
    year: "2017",
    sunset: true
  },
  {
    slug: "easy2rec",
    platform: "windows",
    description: "A Windows app for recording lessons: slides, PDFs, the whiteboard and the camera, all in one video.",
    name: "Easy2rec",
    type: "Recorder and Video Platform",
    role: "Co-founder",
    poster: "easy2rec",
    year: "2015",
    sunset: true,
    story: [
      "Easy2rec started as my final project at ISEP. A research scholarship turned it into a working product, and that became Edugraal, a VC-backed startup I co-founded, with Easy2rec as its product.",
      "It recorded a whole lesson in one video. The teacher picked what to show from a grid of tiles: slides, PDFs, a web page, images, videos, the whiteboard or the desktop. The camera recorded beside them, with the sound, and one button started the recording.",
      "I led product development and business strategy, from building the Windows app to presenting it at its launch at ISEP.",
    ],
  }
];


/**
 * The tags on /work, each with what it means: shown as the tag's tooltip, and listed in
 * the page's key. A tag not listed here is a plain fact (a year) and has no explanation.
 */
export const TAGS: Record<string, string> = {
  live: 'Running now. The link opens it.',
  'open source': 'The code is public on GitHub.',
  'client work': 'Built for a client. Not public.',
  sunset: 'No longer running.',
  confidential: 'Under NDA, so it is named here but not shown.',
  web: 'Runs in the browser.',
  mobile: 'Made for the phone.',
  windows: 'A desktop app for Windows.',
  shipped: 'Done. Try it on the sandbox page.',
  wip: 'Being built.',
  idea: 'Not started yet.',
};


/**
 * The companies on /work, newest first: what I did there, in a few lines, and the
 * projects from projects.ts to show (by slug). Applied Blockchain's work is confidential:
 * its projects are named, not shown.
 */
export interface Company {
  slug: string;
  name: string;
  role: string;
  years: string;
  url?: string;
  about: string;
  /** Projects in projects.ts, shown as cards */
  projects?: string[];
  /** Confidential work, named only */
  named?: { label: string; items: string[] }[];
}

export const companies: Company[] = [
  {
    slug: 'applied-blockchain',
    name: 'Applied Blockchain',
    role: 'Senior Software Engineer',
    years: '2021 – now',
    url: 'https://www.appliedblockchain.com/',
    about:
      'Full-stack work on blockchain, web3 and regular web apps for enterprise clients: smart contracts on EVM networks, the services around them, and the front ends on top. I also interview candidates and mentor new engineers.',
    named: [
      { label: 'Client projects', items: ['CCToken', 'XSY', 'Toqen', 'Travel Ledger'] },
      { label: 'Internal products', items: ['Silent Data', 'Silent Data Rollup', 'Giano'] },
    ],
  },
  {
    slug: 'medidata',
    name: 'Medidata',
    role: 'Senior Software Engineer',
    years: '2017 – 2021',
    url: 'https://www.medidata.pt/',
    about:
      'A software company for local government, in the market for 30 years. I led the move to a modern tech stack, and built a new product to manage every school a local government runs, from concept to pilot rollout.',
    projects: ['wseduca'],
  },
  {
    slug: 'red-adviser',
    name: 'Red Adviser',
    role: 'Lead Software Engineer',
    years: '2017 – 2021',
    about:
      "Medidata's agency for fast delivery. I built MVPs and full products for clients, many of them in football, advised on technology choices, and mentored junior developers.",
    projects: ['scouting', 'framie', 'bigodds', 'sporttransfers'],
  },
  {
    slug: 'edugraal',
    name: 'Edugraal',
    role: 'Co-founder and developer',
    years: '2014 – 2017',
    about:
      'A VC-backed startup that grew out of my final project at ISEP. Its product was Easy2rec, for recording lessons. I led product development and business strategy.',
    projects: ['easy2rec'],
  },
];
