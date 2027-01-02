import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '..');
const OUT_ROBOTS = path.join(CLIENT_DIR, 'public/robots.txt');
const CANONICAL_FALLBACK_URL = 'https://www.sawariyatourtravels.in';

const AI_SEARCH_AND_WEB_CRAWLERS = [
  'Googlebot',
  'Bingbot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Applebot',
  'DuckAssistBot',
  'YouBot'
];

const BLOCKED_TRAINING_SCRAPERS = ['CCBot', 'Bytespider'];

const PRIVATE_DISALLOW_PATHS = [
  '/admin',
  '/my-bookings',
  '/login',
  '/register',
  '/api/',
  '/*/admin',
  '/*/my-bookings',
  '/*/login',
  '/*/register'
];

function parseBooleanFlag(value, defaultValue = false) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return defaultValue;
  }
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'allow', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'disallow', 'deny', 'off'].includes(normalized)) return false;
  return defaultValue;
}

function readLocalClientEnv(key) {
  const envPath = path.join(CLIENT_DIR, '.env');
  if (!fs.existsSync(envPath)) return undefined;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const k = trimmed.slice(0, eqIndex).trim();
    if (k === key) {
      return trimmed.slice(eqIndex + 1).trim();
    }
  }
  return undefined;
}

function resolveSiteUrl() {
  const raw = process.env.VITE_SITE_URL || readLocalClientEnv('VITE_SITE_URL') || CANONICAL_FALLBACK_URL;
  try {
    const parsed = new URL(String(raw).trim());
    if (parsed.hostname.includes('sawariyatourstravels')) {
      return CANONICAL_FALLBACK_URL;
    }
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return CANONICAL_FALLBACK_URL;
  }
}

function resolveAllowGptBot() {
  const cliArg = process.argv.find((arg) => arg.startsWith('--allow-gptbot='));
  if (cliArg) {
    return parseBooleanFlag(cliArg.split('=')[1], false);
  }
  const raw =
    process.env.ALLOW_GPTBOT ??
    process.env.VITE_ALLOW_GPTBOT ??
    readLocalClientEnv('ALLOW_GPTBOT') ??
    readLocalClientEnv('VITE_ALLOW_GPTBOT');
  return parseBooleanFlag(raw, false);
}

function buildAllowGroup(agent) {
  return [
    `User-agent: ${agent}`,
    'Allow: /',
    ...PRIVATE_DISALLOW_PATHS.map((p) => `Disallow: ${p}`)
  ].join('\n');
}

function main() {
  const siteUrl = resolveSiteUrl();
  const allowGptBot = resolveAllowGptBot();

  const gptBotBlock = allowGptBot
    ? buildAllowGroup('GPTBot')
    : ['User-agent: GPTBot', 'Disallow: /'].join('\n');

  const lines = [
    '# Sawariya Tours and Travels - Search Engine & AI Search Crawler Policy (GEO)',
    '# AI Search & Answer Engine crawlers are allowed on public pages while private routes remain protected.',
    `# GPTBot (AI training crawler) permission is configured separately (currently: ${allowGptBot ? 'ALLOW public pages' : 'DISALLOW /'}; set VITE_ALLOW_GPTBOT=true to allow).`,
    '',
    '# --- Recognized Search Engines & AI Search / Citation Crawlers ---',
    ...AI_SEARCH_AND_WEB_CRAWLERS.flatMap((agent) => [buildAllowGroup(agent), '']),
    '# --- Separately Configurable AI Training Crawler (GPTBot) ---',
    gptBotBlock,
    '',
    '# --- Bulk Non-Search Web Scrapers (Blocked) ---',
    ...BLOCKED_TRAINING_SCRAPERS.flatMap((agent) => [`User-agent: ${agent}`, 'Disallow: /', '']),
    '# --- Default Rule for Other Compliant Crawlers ---',
    buildAllowGroup('*'),
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    ''
  ];

  fs.mkdirSync(path.dirname(OUT_ROBOTS), { recursive: true });
  fs.writeFileSync(OUT_ROBOTS, lines.join('\n'), 'utf8');
  console.log(
    `[robots] Generated ${path.relative(CLIENT_DIR, OUT_ROBOTS)} (GPTBot=${allowGptBot ? 'allow' : 'disallow'}, Sitemap=${siteUrl}/sitemap.xml)`
  );
}

main();
