/**
 * Markdown for agents: after a build, each page gets a Markdown copy beside it (index.md next to
 * index.html), so an AI agent can read the page's words without the page's layout. The worker in
 * serverless/markdown answers a request that asks for text/markdown with this copy; browsers
 * still get the HTML.
 *
 * A copy holds the page's title, description and address, then its <main> as Markdown. Left out:
 * pictures, icons and buttons, anything hidden from screen readers as decoration
 * (aria-hidden), and the few parts that only make sense on screen (SKIP). The scrapbook's pages
 * that aren't open are marked inert as well as aria-hidden: those are kept, they are content.
 *
 * Not copied: the first site (v1/), pages that only redirect, and the 404 page.
 *
 * It also writes /llms.txt: the site's name and summary (the homepage's description), then
 * every copied page, linked at its own address with its description: the top-level pages
 * first, then the pages under each of them (a project under /work/) under its name.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';
import TurndownService from 'turndown';

// Only there on screen: Porto's time and weather, the scrapbook's hint, page numbers and the
// chapter's name over each of its pages, and the live line that tells a screen reader which
// page is open
const SKIP = ['.where', '.scrapbook__hint', '.scrapbook__folio', '.scrapbook__chapter-kicker', '[aria-live]'];
const DROP = ['script', 'style', 'noscript', 'template', 'svg', 'img', 'picture', 'video', 'audio', 'iframe', 'canvas', 'button', 'form'];
const INLINE = new Set(['A', 'SPAN', 'STRONG', 'EM', 'B', 'I', 'SMALL', 'TIME', 'MARK', 'CODE']);

const turndown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', emDelimiter: '*' });
// A link with no words of its own (a card's cover link) takes its label; with none, it goes
turndown.addRule('labelled-link', {
  filter: (node) => node.nodeName === 'A' && !node.textContent.replace(/[\s\u2060]/g, ''),
  replacement: (_content, node) => {
    const label = node.getAttribute('aria-label') || node.getAttribute('title');
    return label ? ` [${label}](${node.getAttribute('href')}) ` : '';
  },
});
// A link around whole blocks (a heading and its words): the blocks, then the link on its own
// line; around a few words in blocks of their own, just those words as the link
const BLOCK = 'h1,h2,h3,h4,h5,h6,p,div,ul,ol';
turndown.addRule('block-link', {
  filter: (node) => node.nodeName === 'A' && Boolean(node.querySelector(BLOCK)),
  replacement: (content, node) => {
    const href = node.getAttribute('href');
    if (node.querySelector('h1,h2,h3,h4,h5,h6')) return `\n\n${content.trim()}\n\n<${href}>\n\n`;
    return `[${node.textContent.replace(/\s+/g, ' ').trim()}](${href})`;
  },
});
// A project's facts (a <dl>): "**Role:** Personal Project", one to a line
turndown.addRule('facts', {
  filter: ['dt', 'dd'],
  replacement: (content, node) => (node.nodeName === 'DT' ? `**${content.trim()}:** ` : `${content.trim()}\n\n`),
});

async function pages(dir) {
  const found = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await pages(path)));
    else if (entry.name === 'index.html') found.push(path);
  }
  return found;
}

function toMarkdown(html, url) {
  const { document } = parseHTML(html);
  const main = document.querySelector('main');
  // A redirect page has no <main>
  if (!main) return null;

  for (const node of main.querySelectorAll([...DROP, ...SKIP].join(','))) node.remove();
  for (const node of main.querySelectorAll('[aria-hidden="true"]:not([inert])')) node.remove();
  // Words split across elements (a title and its note, a chapter and its pages) keep a space
  for (const node of main.querySelectorAll('*')) {
    const next = node.nextSibling;
    if (next?.nodeType === 1 && INLINE.has(node.nodeName) && INLINE.has(next.nodeName)) node.after(' ');
  }

  const title = document.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? document.title;
  const description = document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  const body = turndown
    .turndown(main.innerHTML)
    // Invisible joins that keep a link's last word with its arrow, and runs of bold split by
    // the words' own spans
    .replace(/⁠/g, '')
    .replace(/\*\* \*\*/g, ' ')
    // (and no space before punctuation, nor at a line's ends)
    .replace(/(\S) +([,.;:!?])(?=\s|$)/g, '$1$2')
    .replace(/[ \t]+$/gm, '')
    .replace(/^ +(?=\[)/gm, '')
    // List markers with one space after them, and no runs of spaces inside a line
    .replace(/^(\s*(?:-|\d+\.)) +/gm, '$1 ')
    .replace(/(\S) {2,}(?=\S)/g, '$1 ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const quote = (text) => JSON.stringify(text);
  return { title, description, url, markdown: `---\ntitle: ${quote(title)}\ndescription: ${quote(description)}\nurl: ${url}\n---\n\n${body}\n` };
}

/** /llms.txt (llmstxt.org): a page's name is its title without the site's name after it */
function llmsTxt(pages) {
  const home = pages.find((page) => new URL(page.url).pathname === '/');
  const name = (page) => {
    const words = page === home ? 'Home' : page.title.replace(/\s+\|\s+[^|]+$/, '');
    return words[0].toUpperCase() + words.slice(1);
  };
  const entry = (page) => `- [${name(page)}](${page.url})${page.description ? `: ${page.description}` : ''}`;
  const depth = (page) => new URL(page.url).pathname.split('/').filter(Boolean).length;
  // The homepage first, then the other top-level pages; under each of those, its own pages
  const top = pages.filter((page) => depth(page) <= 1).sort((a, b) => depth(a) - depth(b));
  const sections = top
    .filter((parent) => depth(parent) === 1)
    .map((parent) => ({ parent, children: pages.filter((page) => depth(page) > 1 && page.url.startsWith(parent.url)) }))
    .filter((section) => section.children.length);
  const siteName = home ? home.title.replace(/\s+[-|]\s+.*$/, '') : 'Site';
  return [
    `# ${siteName}`,
    '',
    `> ${home?.description ?? ''}`,
    '',
    'Every page here has a Markdown copy: ask for the page with `Accept: text/markdown`, or add `index.md` to its address.',
    '',
    '## Pages',
    '',
    ...top.map(entry),
    ...sections.flatMap(({ parent, children }) => ['', `## ${name(parent)}`, '', ...children.map(entry)]),
    '',
  ].join('\n');
}

/** The Astro integration: writes the copies once the build is done */
export function markdownCopies() {
  let site = '';
  return {
    name: 'markdown-copies',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = (config.site ?? '').replace(/\/$/, '');
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const copied = [];
        for (const file of (await pages(root)).sort()) {
          const path = relative(root, file).replace(/index\.html$/, '');
          if (path.startsWith('v1/')) continue;
          const page = toMarkdown(await readFile(file, 'utf8'), `${site}/${path}`);
          if (!page) continue;
          await writeFile(file.replace(/\.html$/, '.md'), page.markdown);
          copied.push(page);
        }
        await writeFile(join(root, 'llms.txt'), llmsTxt(copied));
        logger.info(`${copied.length} Markdown copies for agents, and llms.txt`);
      },
    },
  };
}
