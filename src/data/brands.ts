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

  // Who runs the bots that read the site (LiveVisitors)
  google: { icon: 'google' },
  openai: {
    path: 'M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z',
    hex: '412991',
  },
  bing: {
    path: 'M20.176 15.406a6.48 6.48 0 01-1.736 4.414c1.338-1.47.803-3.869-1.003-4.635-.862-.305-2.488-.85-3.367-1.158a1.834 1.834 0 01-.932-.818c-.381-.975-1.163-2.968-1.548-3.948-.095-.285-.31-.625-.265-.938.046-.598.724-1.003 1.276-.754l3.682 1.888c.621.292 1.305.692 1.796 1.172a6.486 6.486 0 012.097 4.777zm-1.44 1.888c-.264-1.194-1.135-1.744-2.216-2.028-1.527.902-4.853 2.878-6.952 4.13-1.103.68-2.13 1.35-2.919 1.242a2.866 2.866 0 01-2.77-2.325c-.012-.048-.008-.03-.001.01a6.4 6.4 0 00.947 2.653 6.498 6.498 0 005.486 3.022c1.908.062 3.536-1.153 5.099-2.096.292-.188.804-.496 1.332-.831l1.423-1.51c.553-.577.764-1.426.571-2.267zm-12.04 2.97c.422 0 .822-.1 1.173-.29.355-.215.964-.579 1.7-1.018L9.57 4.502c0-.99-.497-1.864-1.257-2.382-.08-.059-2.91-1.901-2.99-1.956-.605-.432-1.523.045-1.5.797v14.887l.417 2.36a2.488 2.488 0 002.455 2.056z',
    hex: '258FFA',
  },
  slack: {
    path: 'M5.042 15.165a2.528 2.528 0 0 1-2.52 2.523A2.528 2.528 0 0 1 0 15.165a2.527 2.527 0 0 1 2.522-2.52h2.52v2.52zM6.313 15.165a2.527 2.527 0 0 1 2.521-2.52 2.527 2.527 0 0 1 2.521 2.52v6.313A2.528 2.528 0 0 1 8.834 24a2.528 2.528 0 0 1-2.521-2.522v-6.313zM8.834 5.042a2.528 2.528 0 0 1-2.521-2.52A2.528 2.528 0 0 1 8.834 0a2.528 2.528 0 0 1 2.521 2.522v2.52H8.834zM8.834 6.313a2.528 2.528 0 0 1 2.521 2.521 2.528 2.528 0 0 1-2.521 2.521H2.522A2.528 2.528 0 0 1 0 8.834a2.528 2.528 0 0 1 2.522-2.521h6.312zM18.956 8.834a2.528 2.528 0 0 1 2.522-2.521A2.528 2.528 0 0 1 24 8.834a2.528 2.528 0 0 1-2.522 2.521h-2.522V8.834zM17.688 8.834a2.528 2.528 0 0 1-2.523 2.521 2.527 2.527 0 0 1-2.52-2.521V2.522A2.527 2.527 0 0 1 15.165 0a2.528 2.528 0 0 1 2.523 2.522v6.312zM15.165 18.956a2.528 2.528 0 0 1 2.523 2.522A2.528 2.528 0 0 1 15.165 24a2.527 2.527 0 0 1-2.52-2.522v-2.522h2.52zM15.165 17.688a2.527 2.527 0 0 1-2.52-2.523 2.526 2.526 0 0 1 2.52-2.52h6.313A2.527 2.527 0 0 1 24 15.165a2.528 2.528 0 0 1-2.522 2.523h-6.313z',
    hex: 'E01E5A',
  },
  amazon: {
    path: 'M.045 18.02c.072-.116.187-.124.348-.022 3.636 2.11 7.594 3.166 11.87 3.166 2.852 0 5.668-.533 8.447-1.595l.315-.14c.138-.06.234-.1.293-.13.226-.088.39-.046.525.13.12.174.09.336-.12.48-.256.19-.6.41-1.006.654-1.244.743-2.64 1.316-4.185 1.726a17.617 17.617 0 01-10.951-.577 17.88 17.88 0 01-5.43-3.35c-.1-.074-.151-.15-.151-.22 0-.047.021-.09.051-.13zm6.565-6.218c0-1.005.247-1.863.743-2.577.495-.71 1.17-1.25 2.04-1.615.796-.335 1.756-.575 2.912-.72.39-.046 1.033-.103 1.92-.174v-.37c0-.93-.105-1.558-.3-1.875-.302-.43-.78-.65-1.44-.65h-.182c-.48.046-.896.196-1.246.46-.35.27-.575.63-.675 1.096-.06.3-.206.465-.435.51l-2.52-.315c-.248-.06-.372-.18-.372-.39 0-.046.007-.09.022-.15.247-1.29.855-2.25 1.82-2.88.976-.616 2.1-.975 3.39-1.05h.54c1.65 0 2.957.434 3.888 1.29.135.15.27.3.405.48.12.165.224.314.283.45.075.134.15.33.195.57.06.254.105.42.135.51.03.104.062.3.076.615.01.313.02.493.02.553v5.28c0 .376.06.72.165 1.036.105.313.21.54.315.674l.51.674c.09.136.136.256.136.36 0 .12-.06.226-.18.314-1.2 1.05-1.86 1.62-1.963 1.71-.165.135-.375.15-.63.045a6.062 6.062 0 01-.526-.496l-.31-.347a9.391 9.391 0 01-.317-.42l-.3-.435c-.81.886-1.603 1.44-2.4 1.665-.494.15-1.093.227-1.83.227-1.11 0-2.04-.343-2.76-1.034-.72-.69-1.08-1.665-1.08-2.94l-.05-.076zm3.753-.438c0 .566.14 1.02.425 1.364.285.34.675.512 1.155.512.045 0 .106-.007.195-.02.09-.016.134-.023.166-.023.614-.16 1.08-.553 1.424-1.178.165-.28.285-.58.36-.91.09-.32.12-.59.135-.8.015-.195.015-.54.015-1.005v-.54c-.84 0-1.484.06-1.92.18-1.275.36-1.92 1.17-1.92 2.43l-.035-.02zm9.162 7.027c.03-.06.075-.11.132-.17.362-.243.714-.41 1.05-.5a8.094 8.094 0 011.612-.24c.14-.012.28 0 .41.03.65.06 1.05.168 1.172.33.063.09.099.228.099.39v.15c0 .51-.149 1.11-.424 1.8-.278.69-.664 1.248-1.156 1.68-.073.06-.14.09-.197.09-.03 0-.06 0-.09-.012-.09-.044-.107-.12-.064-.24.54-1.26.806-2.143.806-2.64 0-.15-.03-.27-.087-.344-.145-.166-.55-.257-1.224-.257-.243 0-.533.016-.87.046-.363.045-.7.09-1 .135-.09 0-.148-.014-.18-.044-.03-.03-.036-.047-.02-.077 0-.017.006-.03.02-.063v-.06z',
    hex: 'FF9900',
  },
  mistralai: { icon: 'mistralai' },
  meta: { icon: 'meta' },
  bytedance: { icon: 'bytedance' },
  duckduckgo: { icon: 'duckduckgo' },
  baidu: { icon: 'baidu' },
  facebook: { icon: 'facebook' },
  whatsapp: { icon: 'whatsapp' },
  discord: { icon: 'discord' },
  telegram: { icon: 'telegram' },
  reddit: { icon: 'reddit' },
  pinterest: { icon: 'pinterest' },
  mastodon: { icon: 'mastodon' },
  bluesky: { icon: 'bluesky' },
  internetarchive: { icon: 'internetarchive' },
  semrush: { icon: 'semrush' },
  lighthouse: { icon: 'lighthouse' },
  googlechrome: { icon: 'googlechrome' },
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
