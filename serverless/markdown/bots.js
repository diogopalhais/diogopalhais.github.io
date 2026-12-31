/**
 * The bots and agents that name themselves in their User-Agent, the first match first: what
 * they're called, who runs them and what they come for (kind: the site words it,
 * src/lib/live.ts). It's their own word: a User-Agent is easy to fake.
 */
const BOTS = [
  // Agents reading a page for someone who asked
  [/ChatGPT-User/i, 'chatgpt', 'ChatGPT', 'OpenAI', 'reader'],
  [/Claude-User|claude-code/i, 'claude', 'Claude', 'Anthropic', 'reader'],
  [/Perplexity-User/i, 'perplexity-user', 'Perplexity', null, 'reader'],
  [/MistralAI-User/i, 'mistral', 'Le Chat', 'Mistral', 'reader'],
  [/Google-Agent|Gemini-Deep-Research/i, 'gemini', 'Gemini', 'Google', 'reader'],
  // AI search
  [/OAI-SearchBot/i, 'oai-search', 'OAI-SearchBot', 'OpenAI', 'ai-search'],
  [/Claude-SearchBot/i, 'claude-search', 'Claude-SearchBot', 'Anthropic', 'ai-search'],
  [/PerplexityBot/i, 'perplexity', 'PerplexityBot', null, 'ai-search'],
  // AI training
  [/GPTBot/i, 'gptbot', 'GPTBot', 'OpenAI', 'ai-training'],
  [/ClaudeBot|anthropic-ai/i, 'claudebot', 'ClaudeBot', 'Anthropic', 'ai-training'],
  [/meta-externalagent/i, 'meta-ai', 'Meta AI', null, 'ai-training'],
  [/Bytespider/i, 'bytespider', 'Bytespider', 'ByteDance', 'ai-training'],
  [/CCBot/i, 'ccbot', 'CCBot', 'Common Crawl', 'ai-training'],
  [/Amazonbot/i, 'amazonbot', 'Amazonbot', null, 'ai-training'],
  // Search
  [/Googlebot|Google-InspectionTool|GoogleOther/i, 'googlebot', 'Googlebot', null, 'search'],
  [/bingbot|BingPreview/i, 'bingbot', 'Bingbot', 'Microsoft', 'search'],
  [/DuckDuckBot|DuckAssistBot/i, 'duckduckbot', 'DuckDuckBot', null, 'search'],
  [/Applebot/i, 'applebot', 'Applebot', null, 'search'],
  [/Baiduspider/i, 'baiduspider', 'Baiduspider', null, 'search'],
  [/YandexBot|YandexRender/i, 'yandexbot', 'YandexBot', null, 'search'],
  [/PetalBot/i, 'petalbot', 'PetalBot', 'Huawei', 'search'],
  [/SeznamBot/i, 'seznambot', 'SeznamBot', null, 'search'],
  // Link previews
  [/facebookexternalhit|facebookcatalog/i, 'facebook', 'Facebook', 'Meta', 'preview'],
  [/WhatsApp/i, 'whatsapp', 'WhatsApp', 'Meta', 'preview'],
  [/Twitterbot/i, 'x', 'X', null, 'preview'],
  [/LinkedInBot/i, 'linkedin', 'LinkedIn', null, 'preview'],
  [/Slackbot|Slack-ImgProxy/i, 'slack', 'Slack', null, 'preview'],
  [/Discordbot/i, 'discord', 'Discord', null, 'preview'],
  [/TelegramBot/i, 'telegram', 'Telegram', null, 'preview'],
  [/redditbot/i, 'reddit', 'Reddit', null, 'preview'],
  [/Pinterestbot/i, 'pinterest', 'Pinterest', null, 'preview'],
  [/Mastodon/i, 'mastodon', 'Mastodon', null, 'preview'],
  [/Bluesky/i, 'bluesky', 'Bluesky', null, 'preview'],
  // The rest that have a name
  [/archive\.org_bot|ia_archiver/i, 'archive', 'Internet Archive', null, 'archive'],
  [/SemrushBot/i, 'semrush', 'SemrushBot', null, 'seo'],
  [/AhrefsBot|AhrefsSiteAudit/i, 'ahrefs', 'AhrefsBot', null, 'seo'],
  [/MJ12bot|DotBot|BLEXBot|DataForSeoBot/i, 'seo', 'An SEO crawler', null, 'seo'],
  [/UptimeRobot|Pingdom|StatusCake|Better Uptime/i, 'uptime', 'An uptime monitor', null, 'monitor'],
  [/Lighthouse|PageSpeed/i, 'lighthouse', 'Lighthouse', 'Google', 'seo'],
  [/HeadlessChrome|Playwright|Puppeteer/i, 'headless', 'Headless Chrome', null, 'headless'],
  // And those that don't
  // (not Cubot, which makes phones)
  [/(?<!cu)bot\b|crawl|spider|slurp|scan|monitor|preview/i, 'other', 'An unnamed bot', null, 'other'],
  [/^(curl|wget|python|go-http|node|axios|okhttp|java|ruby|undici|libwww|httpx|aiohttp|got|postman)/i, 'script', 'A script', null, 'script'],
];

/** Which bot a request comes from, or null for a person's browser */
export function botOf(headers) {
  const agent = headers.get('user-agent') ?? '';
  const found = BOTS.find(([pattern]) => pattern.test(agent));
  // One that asks for Markdown and has no name of its own is an agent
  const markdown = /text\/markdown/i.test(headers.get('accept') ?? '');
  if (markdown && (!found || found[1] === 'script' || found[1] === 'other')) return { key: 'agent', name: 'An AI agent', operator: null, kind: 'reader' };
  if (found) return { key: found[1], name: found[2], operator: found[3], kind: found[4] };
  return agent ? null : { key: 'script', name: 'A script', operator: null, kind: 'script' };
}
