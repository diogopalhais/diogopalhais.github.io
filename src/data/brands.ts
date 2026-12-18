/**
 * Brands and tools that get their logo next to their name when written in a sentence.
 * Logos come from Simple Icons (CC0) by slug, or from a local image for the ones it
 * doesn't carry. A markdown link is matched by where it points (`sites`), a bolded
 * name by what it says (`names`); a component can ask for one by key.
 */
import * as icons from 'simple-icons';

interface Brand {
  /** Simple Icons slug */
  icon?: string;
  /** A local image, for a logo Simple Icons doesn't have */
  image?: string;
  /** Or its mark as an SVG path (24×24) and colour, for one Simple Icons has dropped */
  path?: string;
  hex?: string;
  /** Host plus optional path prefix, without www. */
  sites?: string[];
  /** Names as written, lowercase, version numbers left off */
  names?: string[];
}

export const BRANDS: Record<string, Brand> = {
  // Work and study
  appliedblockchain: { image: '/images/brands/applied-blockchain.webp', sites: ['appliedblockchain.com'], names: ['applied blockchain'] },

  // The stack
  astro: { icon: 'astro', sites: ['astro.build'], names: ['astro'] },
  react: { icon: 'react', sites: ['react.dev'], names: ['react'] },
  tailwindcss: { icon: 'tailwindcss', sites: ['tailwindcss.com'], names: ['tailwind css', 'tailwind'] },
  mdx: { icon: 'mdx', sites: ['mdxjs.com'], names: ['mdx'] },
  typescript: { icon: 'typescript', sites: ['typescriptlang.org'], names: ['typescript'] },
  nodedotjs: { icon: 'nodedotjs', sites: ['nodejs.org'], names: ['node.js', 'node'] },
  solidity: { icon: 'solidity', sites: ['soliditylang.org'], names: ['solidity'] },
  ethereum: { icon: 'ethereum', sites: ['ethereum.org'], names: ['ethereum'] },
  optimism: { icon: 'optimism', sites: ['optimism.io'], names: ['optimism'] },
  laravel: { icon: 'laravel', sites: ['laravel.com'], names: ['laravel'] },
  postgresql: { icon: 'postgresql', sites: ['postgresql.org'], names: ['postgresql'] },
  docker: { icon: 'docker', sites: ['docker.com'], names: ['docker'] },
  redis: { icon: 'redis', sites: ['redis.io'], names: ['redis'] },
  jetbrains: { icon: 'jetbrains', sites: ['jetbrains.com'], names: ['jetbrains mono'] },
  cloudflareworkers: { icon: 'cloudflareworkers', sites: ['workers.cloudflare.com'], names: ['cloudflare workers'] },
  cloudflare: { icon: 'cloudflare', sites: ['cloudflare.com'], names: ['cloudflare'] },
  githubpages: { icon: 'githubpages', sites: ['pages.github.com', 'docs.github.com/pages'], names: ['github pages'] },
  githubcopilot: { icon: 'githubcopilot', sites: ['github.com/features/copilot'], names: ['github copilot'] },
  github: { icon: 'github', sites: ['github.com'], names: ['github'] },
  linkedin: {
    path: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
    hex: '0A66C2',
    sites: ['linkedin.com'],
  },

  // Elsewhere (the homepage's ways to reach me)
  x: { icon: 'x', sites: ['x.com', 'twitter.com'] },
  instagram: { icon: 'instagram', sites: ['instagram.com'] },
  unsplash: { icon: 'unsplash', sites: ['unsplash.com'] },
  gmail: { icon: 'gmail', sites: ['mail.google.com'] },

  // Tools and apps
  vscode: { image: '/images/brands/vscode.svg', sites: ['code.visualstudio.com'], names: ['visual studio code', 'vs code'] },
  cursor: { icon: 'cursor', sites: ['cursor.com'] },
  zed: { icon: 'zedindustries', sites: ['zed.dev'] },
  iterm2: { icon: 'iterm2', sites: ['iterm2.com'] },
  zsh: { icon: 'zsh', sites: ['ohmyzsh.com', 'ohmyz.sh'] },
  raycast: { icon: 'raycast', sites: ['raycast.com'] },
  youtube: { icon: 'youtube', sites: ['youtube.com'], names: ['youtube'] },
  spotify: { icon: 'spotify', sites: ['spotify.com', 'open.spotify.com'], names: ['spotify'] },
  nordvpn: { icon: 'nordvpn', sites: ['nordvpn.com'] },
  namecheap: { icon: 'namecheap', sites: ['namecheap.com'] },
  applenotes: { icon: 'apple', sites: ['icloud.com/notes'] },
  googlecalendar: { icon: 'googlecalendar', sites: ['calendar.google.com'] },
  trakt: { icon: 'trakt', sites: ['trakt.tv'], names: ['trakt'] },
  strava: { icon: 'strava', sites: ['strava.com'] },
  '1password': { icon: '1password', sites: ['1password.com'] },
  notion: { icon: 'notion', sites: ['notion.com', 'notion.so'] },
  postman: { icon: 'postman', sites: ['postman.com'] },
  jira: { icon: 'jira', sites: ['atlassian.com/software/jira'] },
  zoom: { icon: 'zoom', sites: ['zoom.com', 'zoom.us'] },
  ethers: { icon: 'ethers', sites: ['ethers.org'], names: ['ethers.js'] },
  openzeppelin: { icon: 'openzeppelin', sites: ['openzeppelin.com'] },
  claude: { icon: 'claude', sites: ['claude.ai', 'claude.com'], names: ['claude'] },
  perplexity: { icon: 'perplexity', sites: ['perplexity.ai'] },
  gemini: { icon: 'googlegemini', sites: ['gemini.google', 'gemini.google.com'] },
  razer: { icon: 'razer', sites: ['razer.com'] },
  steelseries: { icon: 'steelseries', sites: ['steelseries.com'] },
  sony: { icon: 'sony', sites: ['electronics.sony.com', 'sony.com'] },
  apple: { icon: 'apple', sites: ['apple.com', 'support.apple.com'] },
  lg: { icon: 'lg', sites: ['lg.com'] },
  creativecommons: { icon: 'creativecommons', sites: ['creativecommons.org'] },
};

const bySlug = new Map(
  Object.values(icons as Record<string, unknown>)
    .filter((v): v is { slug: string; path: string; hex: string; title: string } => !!v && typeof v === 'object' && 'slug' in v)
    .map((icon) => [icon.slug, icon]),
);

/** A logo, ready to draw: an SVG path in a colour that holds up on black, or an image */
export type Logo = { kind: 'svg'; path: string; color: string } | { kind: 'image'; src: string };

/**
 * Brand colours as they are, unless they'd vanish on black: near-greys take the text's
 * colour, dark hues are lifted to a readable lightness and keep their hue.
 */
function legible(hex: string): string {
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  if (Math.max(r, g, b) - Math.min(r, g, b) < 48) return 'currentColor';
  return `oklch(from #${hex} max(l, 0.68) c h)`;
}

export function logoFor(key: string): Logo | undefined {
  const brand = BRANDS[key];
  if (!brand) return undefined;
  if (brand.image) return { kind: 'image', src: brand.image };
  if (brand.path) return { kind: 'svg', path: brand.path, color: legible(brand.hex ?? '000000') };
  const icon = brand.icon && bySlug.get(brand.icon);
  return icon ? { kind: 'svg', path: icon.path, color: legible(icon.hex) } : undefined;
}

/**
 * A brand's mark in its own colour, unchanged, for a sticker on light paper (the scrapbook):
 * by its key here, or by any Simple Icons slug
 */
export function markFor(key: string): Logo | undefined {
  const brand = BRANDS[key];
  if (brand?.image) return { kind: 'image', src: brand.image };
  if (brand?.path) return { kind: 'svg', path: brand.path, color: `#${brand.hex ?? '000000'}` };
  const icon = bySlug.get(brand?.icon ?? key);
  return icon ? { kind: 'svg', path: icon.path, color: `#${icon.hex}` } : undefined;
}

// Longest prefix first, so github.com/features/copilot wins over github.com
const SITES = Object.entries(BRANDS)
  .flatMap(([key, b]) => (b.sites ?? []).map((site) => [site, key] as const))
  .sort((a, b) => b[0].length - a[0].length);

/** The brand a URL belongs to, if any */
export function brandForUrl(href: string): string | undefined {
  let url: URL;
  try {
    url = new URL(href.includes('://') ? href : `https://${href}`);
  } catch {
    return undefined;
  }
  const where = url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/$/, '');
  return SITES.find(([site]) => where === site || where.startsWith(`${site}/`))?.[1];
}

/** The brand a name refers to, if any ("React 19" and "Tailwind CSS v4" count) */
export function brandForName(name: string): string | undefined {
  const plain = name.trim().toLowerCase().replace(/\s+v?\d+(\.\d+)*$/, '');
  return Object.entries(BRANDS).find(([, b]) => b.names?.includes(plain))?.[0];
}
