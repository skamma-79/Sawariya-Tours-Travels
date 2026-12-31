import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(CLIENT_DIR, '..');
const SEED_DIR = path.join(ROOT_DIR, 'server/scripts/seeds/data');
const OUT_SITEMAP = path.join(CLIENT_DIR, 'public/sitemap.xml');
const SITE_URL = String(process.env.VITE_SITE_URL || 'https://sawariyatourstravels.in').trim().replace(/\/+$/, '');

function readSeed(name) {
  const fullPath = path.join(SEED_DIR, name);
  if (!fs.existsSync(fullPath)) return [];
  return JSON.parse(fs.readFileSync(fullPath, 'utf8'));
}

function resolveLastMod() {
  try {
    const out = execSync('git log -1 --format=%cs', { cwd: ROOT_DIR, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // Fallback cleanly when .git is absent in isolated CI builds
  }
  return new Date().toISOString().slice(0, 10);
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function main() {
  const states = readSeed('states.seed.json');
  const cities = readSeed('cities.seed.json');
  const packages = readSeed('packages.seed.json');
  const lastmod = resolveLastMod();

  const urlEntries = [];
  const seen = new Set();

  const pushEntry = (routePath, priority, changefreq) => {
    const normalized = routePath === '/' ? '/' : `/${String(routePath).replace(/^\/+/, '').replace(/\/+$/, '')}`;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    urlEntries.push({
      loc: `${SITE_URL}${normalized}`,
      lastmod,
      changefreq,
      priority
    });
  };

  // Core hubs
  pushEntry('/', '1.0', 'weekly');
  pushEntry('/explore', '0.9', 'weekly');
  pushEntry('/packages', '0.9', 'weekly');
  pushEntry('/custom-trip', '0.9', 'monthly');
  pushEntry('/fleet', '0.9', 'weekly');
  pushEntry('/book-a-ride', '0.9', 'weekly');
  pushEntry('/travel-by-mood', '0.8', 'monthly');
  pushEntry('/stories', '0.8', 'monthly');
  pushEntry('/about', '0.7', 'monthly');
  pushEntry('/contact', '0.8', 'monthly');

  // Active States (7 Explore States)
  states
    .filter((s) => s.active !== false && s.showInExplore !== false)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
    .forEach((s) => {
      pushEntry(`/explore/${s.slug}`, s.featuredOrder <= 3 ? '0.9' : '0.8', 'weekly');
    });

  // Active Cities
  cities
    .filter((c) => c.active !== false && c.stateSlug && c.slug)
    .forEach((c) => {
      const highPriority = ['jaipur', 'agra', 'varanasi', 'new-delhi', 'old-delhi', 'udaipur', 'jodhpur'].includes(c.slug);
      pushEntry(`/explore/${c.stateSlug}/${c.slug}`, highPriority ? '0.8' : '0.7', 'weekly');
    });

  // Published Packages
  packages
    .filter((p) => p.published !== false && p.slug)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
    .forEach((p) => {
      const highPriority = p.featured || p.popular;
      pushEntry(`/packages/${p.slug}`, highPriority ? '0.9' : '0.8', 'weekly');
    });

  // Policy Pages
  ['booking', 'cancellation', 'refund', 'payment', 'privacy', 'terms'].forEach((policyKey) => {
    pushEntry(`/policies/${policyKey}`, '0.3', 'yearly');
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlEntries.map(
      (entry) =>
        `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${entry.lastmod}</lastmod><changefreq>${entry.changefreq}</changefreq><priority>${entry.priority}</priority></url>`
    ),
    '</urlset>',
    ''
  ].join('\n');

  fs.mkdirSync(path.dirname(OUT_SITEMAP), { recursive: true });
  fs.writeFileSync(OUT_SITEMAP, xml, 'utf8');
  console.log(`[sitemap] Generated ${urlEntries.length} URLs (lastmod ${lastmod}) -> ${path.relative(CLIENT_DIR, OUT_SITEMAP)}`);
}

main();
