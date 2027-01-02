import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(CLIENT_DIR, '..');
const DIST_DIR = path.join(CLIENT_DIR, 'dist');
const SEED_DIR = path.join(ROOT_DIR, 'server/scripts/seeds/data');
const ADDITIONAL_APP_ROUTES = [
  '/admin',
  '/login',
  '/my-bookings',
  '/register',
  '/stories'
];
const PRIVATE_ROUTE_ROBOTS = new Map([
  ['/admin', 'noindex, nofollow'],
  ['/login', 'noindex, follow'],
  ['/my-bookings', 'noindex, nofollow'],
  ['/register', 'noindex, follow']
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

function readSeed(file) {
  const full = path.join(SEED_DIR, file);
  if (!fs.existsSync(full)) return [];
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function buildSeedCatalogApi() {
  const rawStates = readSeed('states.seed.json');
  const rawCities = readSeed('cities.seed.json').filter((c) => c.active !== false);
  const rawPackages = readSeed('packages.seed.json')
    .filter((p) => p.published !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  const rawVehicles = readSeed('vehicles.seed.json')
    .filter((v) => v.active !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  const rawMoods = readSeed('moods.seed.json')
    .filter((m) => m.active !== false)
    .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  const rawRoutes = readSeed('routes.seed.json');
  const rawOneWay = readSeed('oneWayFares.seed.json');
  const rawReviews = readSeed('reviews.seed.json').filter((r) => r.approved === true && !r.deletedAt);
  const reviewSummary = (() => {
    const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let sum = 0;
    for (const r of rawReviews) {
      const rating = Number(r.rating) || 0;
      if (rating >= 1 && rating <= 5) {
        counts[rating] += 1;
        sum += rating;
      }
    }
    const totalApproved = rawReviews.length;
    return {
      totalApproved,
      averageRating: totalApproved > 0 ? Number((sum / totalApproved).toFixed(1)) : null,
      distribution: counts,
      breakdown: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: counts[stars],
        percentage: totalApproved > 0 ? Number(((counts[stars] / totalApproved) * 100).toFixed(1)) : 0
      }))
    };
  })();
  const rawPricingConfig = readSeed('pricingConfig.seed.json')[0] || {
    key: 'default',
    driverAllowancePerDayINR: 300,
    gstRatePercent: 0,
    minimumDailyKm: 250,
    roundTripMultiplier: 1.8,
    rentalBaseHours: 12,
    rentalBaseKm: 80,
    defaultSedanRatePerKmINR: 12,
    customTripDailyVehicleINR: 3800,
    customTripNightlyHotelINR: 2800
  };

  const citiesByState = new Map();
  for (const city of rawCities) {
    const key = city.stateSlug;
    if (!citiesByState.has(key)) citiesByState.set(key, []);
    citiesByState.get(key).push(city);
  }
  const statesWithCities = rawStates
    .filter((s) => s.active !== false)
    .map((s) => ({
      ...s,
      cities: (citiesByState.get(s.slug) || []).sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99))
    }));

  const jaipurAsCity = rawCities.find((c) => c.slug === 'jaipur');

  return {
    resolve(pathname) {
      const apiPath = pathname.replace(/^\/api/, '') || '/';
      if (apiPath === '/packages') {
        return { status: 200, body: { success: true, data: { items: rawPackages } } };
      }
      if (apiPath.startsWith('/packages/')) {
        const slug = decodeURIComponent(apiPath.slice('/packages/'.length));
        const pkg = rawPackages.find((p) => p.slug === slug);
        if (!pkg) return { status: 404, body: { success: false, message: 'Package not found' } };
        return { status: 200, body: { success: true, data: { package: pkg } } };
      }
      if (apiPath === '/vehicles') {
        return { status: 200, body: { success: true, data: { items: rawVehicles } } };
      }
      if (apiPath.startsWith('/vehicles/')) {
        const slug = decodeURIComponent(apiPath.slice('/vehicles/'.length));
        const vehicle = rawVehicles.find((v) => v.slug === slug);
        if (!vehicle) return { status: 404, body: { success: false, message: 'Vehicle not found' } };
        return { status: 200, body: { success: true, data: { vehicle } } };
      }
      if (apiPath === '/moods') {
        return { status: 200, body: { success: true, data: { items: rawMoods } } };
      }
      if (apiPath === '/destinations/states') {
        return { status: 200, body: { success: true, data: { items: statesWithCities } } };
      }
      if (/^\/destinations\/states\/[^/]+\/cities\/[^/]+$/.test(apiPath)) {
        const parts = apiPath.split('/');
        const stateSlug = decodeURIComponent(parts[3]);
        const citySlug = decodeURIComponent(parts[5]);
        const state = statesWithCities.find((s) => s.slug === stateSlug);
        let city = state?.cities?.find((c) => c.slug === citySlug);
        if (!city && stateSlug === 'jaipur' && jaipurAsCity) city = jaipurAsCity;
        if (!state || !city) return { status: 404, body: { success: false, message: 'City not found' } };
        return { status: 200, body: { success: true, data: { state, city } } };
      }
      if (apiPath.startsWith('/destinations/states/')) {
        const slug = decodeURIComponent(apiPath.slice('/destinations/states/'.length));
        const state = statesWithCities.find((s) => s.slug === slug);
        if (!state) return { status: 404, body: { success: false, message: 'State not found' } };
        return { status: 200, body: { success: true, data: { state } } };
      }
      if (apiPath === '/routes/one-way-fares') {
        return { status: 200, body: { success: true, data: { items: rawOneWay } } };
      }
      if (apiPath === '/routes') {
        return { status: 200, body: { success: true, data: { items: rawRoutes, pricingConfig: rawPricingConfig } } };
      }
      if (apiPath === '/pricing/config') {
        return { status: 200, body: { success: true, data: { pricingConfig: rawPricingConfig } } };
      }
      if (apiPath === '/pricing/estimate') {
        return { status: 200, body: { success: true, data: { totalINR: 1599, breakdown: {} } } };
      }
      if (apiPath === '/reviews') {
        return { status: 200, body: { success: true, data: { items: rawReviews, summary: reviewSummary } } };
      }
      return { status: 200, body: { success: true, data: {} } };
    }
  };
}

async function findBrowserExecutable() {
  const configuredBrowser = process.env.PRERENDER_BROWSER || process.env.CHROME_PATH;
  if (configuredBrowser) {
    if (!fs.existsSync(configuredBrowser)) {
      throw new Error(`Configured prerender browser does not exist: ${configuredBrowser}`);
    }
    return {
      path: configuredBrowser,
      args: ['--headless=new', '--disable-gpu', '--no-sandbox']
    };
  }

  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
  ].filter(Boolean);

  const systemBrowser = candidates.find((p) => fs.existsSync(p));
  if (systemBrowser) {
    return {
      path: systemBrowser,
      args: ['--headless=new', '--disable-gpu', '--no-sandbox']
    };
  }

  const { default: chromium } = await import('@sparticuz/chromium');
  const bundledBrowser = await chromium.executablePath();
  if (!fs.existsSync(bundledBrowser)) {
    throw new Error(`Bundled prerender browser does not exist: ${bundledBrowser}`);
  }
  return {
    path: bundledBrowser,
    args: chromium.args.filter((arg) => arg !== '--disable-web-security')
  };
}

function extractSitemapRoutes() {
  const sitemapPath = path.join(DIST_DIR, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) return ['/'];
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const routes = [];
  const seen = new Set();
  for (const match of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
    try {
      const parsed = new URL(match[1].trim());
      const pathname = parsed.pathname === '/' ? '/' : parsed.pathname.replace(/\/+$/, '');
      if (!seen.has(pathname)) {
        seen.add(pathname);
        routes.push(pathname);
      }
    } catch {
      // Ignore malformed entry
    }
  }
  return routes.length ? routes : ['/'];
}

function getSupportedLanguageCodes() {
  const i18nPath = path.join(CLIENT_DIR, 'src/i18n/index.js');
  const source = fs.readFileSync(i18nPath, 'utf8');
  const codes = [...source.matchAll(/^\s*\{\s*code:\s*'([^']+)'/gm)].map((match) => match[1]);
  if (!codes.includes('en')) {
    throw new Error(`Could not read supported language codes from ${path.relative(CLIENT_DIR, i18nPath)}`);
  }
  return codes;
}

function getStaticRoutePaths() {
  const appRoutes = new Set([...extractSitemapRoutes(), ...ADDITIONAL_APP_ROUTES]);
  const paths = new Set(appRoutes);
  const languageCodes = getSupportedLanguageCodes();

  for (const code of languageCodes) {
    if (code === 'en') continue;
    paths.add(`/${code}`);
    for (const routePath of appRoutes) {
      paths.add(routePath === '/' ? `/${code}` : `/${code}${routePath}`);
    }
  }

  return [...paths];
}

function getRouteOutputPath(routePath) {
  if (routePath === '/') return path.join(DIST_DIR, 'index.html');
  if (routePath === '/does-not-exist-404') return path.join(DIST_DIR, '404.html');
  return path.join(DIST_DIR, `${routePath.replace(/^\/+/, '')}.html`);
}

function getCanonicalPath(routePath, languageCodes) {
  const firstSegment = routePath.split('/')[1];
  let canonicalPath = routePath;
  if (firstSegment === 'en') {
    canonicalPath = routePath.slice('/en'.length) || '/';
  }

  const segments = canonicalPath.split('/');
  const locale = languageCodes.includes(segments[1]) ? segments[1] : '';
  const localePath = locale ? `/${segments.slice(2).join('/')}` : canonicalPath;
  const aliasTargets = {
    '/destinations': '/explore',
    '/travel-styles': '/travel-by-mood'
  };
  const targetPath = aliasTargets[localePath] || localePath || '/';
  if (!locale) return targetPath;
  return targetPath === '/' ? `/${locale}` : `/${locale}${targetPath}`;
}

function createRouteShell(templateHtml, routePath, siteOrigin, languageCodes) {
  const canonicalPath = getCanonicalPath(routePath, languageCodes);
  const canonicalUrl = new URL(canonicalPath, siteOrigin).href;
  const firstSegment = routePath.split('/')[1];
  const localePath = languageCodes.includes(firstSegment)
    ? routePath.slice(firstSegment.length + 1) || '/'
    : routePath;
  const robots = PRIVATE_ROUTE_ROBOTS.get(localePath) || 'index, follow';
  let html = templateHtml;

  const replaceAttribute = (tagPattern, attribute, value) => {
    let replaced = false;
    html = html.replace(tagPattern, (tag) => {
      replaced = true;
      return tag.replace(
        new RegExp(`(${attribute}=")[^"]*(")`, 'i'),
        `$1${escapeHtmlAttr(value)}$2`
      );
    });
    if (!replaced) throw new Error(`Missing ${attribute} tag while creating route shell for ${routePath}`);
  };

  replaceAttribute(/<link\b(?=[^>]*\brel="canonical")[^>]*>/i, 'href', canonicalUrl);
  replaceAttribute(/<meta\b(?=[^>]*\bname="robots")[^>]*>/i, 'content', robots);
  replaceAttribute(/<meta\b(?=[^>]*\bproperty="og:url")[^>]*>/i, 'content', canonicalUrl);
  return html;
}

function writeStaticRouteShells(templateHtml) {
  const canonicalTag = templateHtml.match(/<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"/i);
  if (!canonicalTag) throw new Error('Root HTML template is missing its canonical link');
  const siteOrigin = new URL(canonicalTag[1]).origin;
  const languageCodes = getSupportedLanguageCodes();
  const routePaths = getStaticRoutePaths();

  for (const routePath of routePaths) {
    const outFile = getRouteOutputPath(routePath);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, createRouteShell(templateHtml, routePath, siteOrigin, languageCodes), 'utf8');
  }
  return routePaths;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'));
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safeRel = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let target = path.join(DIST_DIR, safeRel);
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        fs.createReadStream(target).pipe(res);
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(indexHtml);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, origin: `http://127.0.0.1:${addr.port}` });
    });
  });
}

class CdpSession {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message));
          else p.resolve(msg.result);
        }
      } else if (msg.method) {
        const set = this.listeners.get(msg.method);
        if (set) {
          set.forEach((fn) => fn(msg.params));
        }
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

function escapeHtmlAttr(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeText(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function injectPrerenderedSnapshot(templateHtml, snapshot) {
  let html = templateHtml;

  // Sync html lang and dir
  html = html.replace(
    /<html[^>]*>/i,
    `<html lang="${escapeHtmlAttr(snapshot.lang || 'en')}" dir="${escapeHtmlAttr(snapshot.dir || 'ltr')}">`
  );

  // Clean existing SEO head block lines before injecting exact route snapshot
  html = html
    .replace(/<title>[\s\S]*?<\/title>\s*/gi, '')
    .replace(/<meta\b[^>]*name="(description|robots|twitter:[^"]*)"[^>]*>\s*/gi, '')
    .replace(/<meta\b[^>]*property="og:[^"]*"[^>]*>\s*/gi, '')
    .replace(/<link\b[^>]*rel="(canonical|alternate)"[^>]*>\s*/gi, '')
    .replace(/<script\b[^>]*id="stt-jsonld"[^>]*>[\s\S]*?<\/script>\s*/gi, '');

  const seoTags = [];
  if (snapshot.title) seoTags.push(`    <title>${escapeText(snapshot.title)}</title>`);
  for (const m of snapshot.metas || []) {
    seoTags.push(`    <meta ${m.attr}="${escapeHtmlAttr(m.key)}" content="${escapeHtmlAttr(m.content)}" />`);
  }
  if (snapshot.canonical) {
    seoTags.push(`    <link rel="canonical" href="${escapeHtmlAttr(snapshot.canonical)}" />`);
  }
  for (const alt of snapshot.alternates || []) {
    seoTags.push(`    <link rel="alternate" hreflang="${escapeHtmlAttr(alt.hreflang)}" href="${escapeHtmlAttr(alt.href)}" />`);
  }
  if (snapshot.jsonLd) {
    seoTags.push(`    <script id="stt-jsonld" type="application/ld+json">${snapshot.jsonLd}</script>`);
  }

  html = html.replace(/(<meta\s+name="viewport"[^>]*>)/i, `$1\n${seoTags.join('\n')}`);
  html = html.replace(/<div\s+id="root"\s*>[\s\S]*?<\/div>/i, `<div id="root">${snapshot.rootHtml}</div>`);
  return html;
}

async function renderRouteInTab({ browserWsBase, origin, seedApi, templateHtml, routePath }) {
  const newTargetRes = await fetch(`${browserWsBase}/json/new?${encodeURIComponent('about:blank')}`, { method: 'PUT' });
  const target = await newTargetRes.json();
  const cdp = new CdpSession(target.webSocketDebuggerUrl);

  try {
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Fetch.enable', {
      patterns: [
        { urlPattern: '*/api/*' },
        { urlPattern: 'https://fonts.googleapis.com/*' },
        { urlPattern: 'https://fonts.gstatic.com/*' }
      ]
    });

    cdp.on('Fetch.requestPaused', async ({ requestId, request }) => {
      try {
        if (request.method === 'OPTIONS') {
          await cdp.send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 204,
            responseHeaders: [
              { name: 'Access-Control-Allow-Origin', value: '*' },
              { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' },
              { name: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' }
            ],
            body: ''
          });
          return;
        }
        const parsed = new URL(request.url);
        if (parsed.pathname.startsWith('/api/') || parsed.pathname === '/api') {
          const { status, body } = seedApi.resolve(parsed.pathname);
          await cdp.send('Fetch.fulfillRequest', {
            requestId,
            responseCode: status,
            responseHeaders: [
              { name: 'Content-Type', value: 'application/json; charset=utf-8' },
              { name: 'Access-Control-Allow-Origin', value: '*' }
            ],
            body: Buffer.from(JSON.stringify(body), 'utf8').toString('base64')
          });
          return;
        }
        if (parsed.hostname.includes('fonts.googleapis.com')) {
          await cdp.send('Fetch.fulfillRequest', {
            requestId,
            responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'text/css; charset=utf-8' }],
            body: Buffer.from('', 'utf8').toString('base64')
          });
          return;
        }
        await cdp.send('Fetch.failRequest', { requestId, errorReason: 'Aborted' });
      } catch {
        // Ignore paused request errors if target closed
      }
    });

    await cdp.send('Page.navigate', { url: `${origin}${routePath}` });

    // Poll cleanly inside tab until route-specific title, H1 & seed content finish rendering
    const deadline = Date.now() + 12000;
    let snapshot = null;
    while (Date.now() < deadline) {
      const evalRes = await cdp.send('Runtime.evaluate', {
        returnByValue: true,
        expression: `(() => {
          const root = document.getElementById('root');
          if (!root) return null;
          const h1 = root.querySelector('h1');
          const hasSkeleton = Boolean(root.querySelector('.skeleton-grid, .api-skeleton-card'));
          const textLen = (root.innerText || '').trim().length;
          if (!h1 || !h1.textContent.trim() || hasSkeleton || textLen < 80) return null;
          const metas = [];
          document.head.querySelectorAll('meta[name], meta[property]').forEach((el) => {
            const name = el.getAttribute('name');
            const prop = el.getAttribute('property');
            const content = el.getAttribute('content') || '';
            if (name && (name === 'description' || name === 'robots' || name.startsWith('twitter:'))) {
              metas.push({ attr: 'name', key: name, content });
            } else if (prop && prop.startsWith('og:')) {
              metas.push({ attr: 'property', key: prop, content });
            }
          });
          const canonical = document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
          const alternates = [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')].map((el) => ({
            hreflang: el.getAttribute('hreflang'),
            href: el.getAttribute('href')
          }));
          const jsonLd = document.getElementById('stt-jsonld')?.textContent || '';
          return {
            lang: document.documentElement.lang || 'en',
            dir: document.documentElement.dir || 'ltr',
            title: document.title || '',
            canonical,
            alternates,
            metas,
            jsonLd,
            h1: h1.textContent.trim(),
            h1Count: root.querySelectorAll('h1').length,
            h1Visible: (() => {
              const rect = h1.getBoundingClientRect();
              const style = window.getComputedStyle(h1);
              return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
            })(),
            rootHtml: root.innerHTML
          };
        })()`
      });
      if (evalRes?.result?.value) {
        snapshot = evalRes.result.value;
        break;
      }
      await new Promise((r) => setTimeout(r, 80));
    }

    if (!snapshot) {
      throw new Error(`Timed out waiting for prerender snapshot on ${routePath}`);
    }

    // Small settle wait so async useEffect schema/title updates flush reliably
    await new Promise((r) => setTimeout(r, 60));
    const finalEval = await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const root = document.getElementById('root');
        const metas = [];
        document.head.querySelectorAll('meta[name], meta[property]').forEach((el) => {
          const name = el.getAttribute('name');
          const prop = el.getAttribute('property');
          const content = el.getAttribute('content') || '';
          if (name && (name === 'description' || name === 'robots' || name.startsWith('twitter:'))) {
            metas.push({ attr: 'name', key: name, content });
          } else if (prop && prop.startsWith('og:')) {
            metas.push({ attr: 'property', key: prop, content });
          }
        });
        return {
          lang: document.documentElement.lang || 'en',
          dir: document.documentElement.dir || 'ltr',
          title: document.title || '',
          canonical: document.head.querySelector('link[rel="canonical"]')?.getAttribute('href') || '',
          alternates: [...document.head.querySelectorAll('link[rel="alternate"][hreflang]')].map((el) => ({
            hreflang: el.getAttribute('hreflang'),
            href: el.getAttribute('href')
          })),
          metas,
          jsonLd: document.getElementById('stt-jsonld')?.textContent || '',
          h1: root?.querySelector('h1')?.textContent?.trim() || '',
          h1Count: root?.querySelectorAll('h1').length || 0,
          h1Visible: (() => {
            const h1 = root?.querySelector('h1');
            if (!h1) return false;
            const rect = h1.getBoundingClientRect();
            const style = window.getComputedStyle(h1);
            return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
          })(),
          rootHtml: root?.innerHTML || ''
        };
      })()`
    });
    const finalSnapshot = finalEval?.result?.value || snapshot;
    if (finalSnapshot.h1Count !== 1 || !finalSnapshot.h1 || !finalSnapshot.h1Visible) {
      throw new Error(
        `[prerender] ${routePath} must render exactly one visible, non-empty H1 (found ${finalSnapshot.h1Count}).`
      );
    }
    const outputHtml = injectPrerenderedSnapshot(templateHtml, finalSnapshot);
    const outFile = getRouteOutputPath(routePath);
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, outputHtml, 'utf8');
    return { routePath, title: finalSnapshot.title, h1: finalSnapshot.h1 };
  } finally {
    cdp.close();
    await fetch(`${browserWsBase}/json/close/${target.id}`).catch(() => {});
  }
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist directory missing; run vite build first');
  }
  const templateHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const routePaths = writeStaticRouteShells(templateHtml);
  const routes = [...extractSitemapRoutes(), '/does-not-exist-404'];
  const browser = await findBrowserExecutable();

  const seedApi = buildSeedCatalogApi();
  const { server, origin } = await startStaticServer();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'stt-prerender-'));

  const browserProc = spawn(browser.path, [
    ...browser.args,
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let browserWsBase = '';
  try {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Browser CDP startup timed out')), 12000);
      browserProc.stderr.on('data', (chunk) => {
        const text = chunk.toString();
        const m = text.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:\d+)/i);
        if (m) {
          browserWsBase = m[1].replace(/^ws:/, 'http:');
          clearTimeout(timeout);
          resolve();
        }
      });
      browserProc.once('exit', (code) => {
        clearTimeout(timeout);
        if (!browserWsBase) reject(new Error(`Browser exited prematurely (${code})`));
      });
    });

    const CONCURRENCY = 4;
    let cursor = 0;
    const results = [];
    const workers = Array.from({ length: Math.min(CONCURRENCY, routes.length) }, async () => {
      while (cursor < routes.length) {
        const routePath = routes[cursor++];
        const res = await renderRouteInTab({ browserWsBase, origin, seedApi, templateHtml, routePath });
        results.push(res);
      }
    });
    await Promise.all(workers);
    console.log(`[prerender] Rendered ${results.length}/${routes.length} sitemap routes into static HTML files.`);
  } finally {
    const exitPromise = new Promise((resolve) => browserProc.once('exit', resolve));
    try {
      browserProc.kill();
    } catch {
      // ignore
    }
    await Promise.race([exitPromise, new Promise((r) => setTimeout(r, 1500))]);
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Ignore transient temp cache file lock on Windows exit
    }
  }
}

main().catch((err) => {
  console.error('[prerender] Failed:', err);
  process.exit(1);
});
