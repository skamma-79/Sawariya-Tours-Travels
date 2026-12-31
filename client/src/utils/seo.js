const DEFAULT_SITE_URL = 'https://sawariyatourstravels.in';
const DEFAULT_SITE_NAME = 'Sawariya Tour and Travels';
const DEFAULT_OG_IMAGE = '/images/home/udxjcriflkl0xxxpvusx.webp';
const OG_LOCALE_MAP = {
  en: 'en_IN',
  hi: 'hi_IN',
  fr: 'fr_FR',
  it: 'it_IT',
  de: 'de_DE',
  es: 'es_ES',
  ru: 'ru_RU',
  ja: 'ja_JP',
  ko: 'ko_KR',
  pt: 'pt_PT',
  nl: 'nl_NL',
  zh: 'zh_CN',
  ar: 'ar_SA'
};

export function getSiteUrl() {
  const configured = import.meta.env.VITE_SITE_URL || DEFAULT_SITE_URL;
  const raw = String(configured).trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(raw);
    return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${parsed.pathname === '/' ? '' : parsed.pathname}`;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export function resolveAbsoluteUrl(pathOrUrl = '/') {
  const raw = String(pathOrUrl || '/').trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const siteUrl = getSiteUrl();
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${siteUrl}${normalizedPath}`;
}

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', String(content));
}

function removeMeta(attrName, attrValue) {
  const el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (el) el.remove();
}

export function buildBreadcrumbListSchema(items = []) {
  const cleanItems = (Array.isArray(items) ? items : []).filter((item) => item && item.name && item.path);
  if (!cleanItems.length) return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: cleanItems.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: resolveAbsoluteUrl(item.path)
    }))
  };
}

export function syncLanguageSeoMeta(langCode = 'en') {
  const normalized = String(langCode || 'en').toLowerCase().split('-')[0];
  upsertMeta('property', 'og:locale', OG_LOCALE_MAP[normalized] || 'en_IN');
}

export function truncateMetaDescription(raw = '', maxLen = 158) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:\s]+$/, '')}.`;
}

export function updatePageMeta({
  title,
  description,
  canonicalPath = '/',
  robots = 'index, follow',
  ogType = 'website',
  image = DEFAULT_OG_IMAGE,
  schema = null
} = {}) {
  const normalizedPath = canonicalPath === '/'
    ? '/'
    : `/${String(canonicalPath || '').replace(/^\/+/, '').replace(/\/+$/, '')}`;
  const canonicalUrl = resolveAbsoluteUrl(normalizedPath);
  const ogImageUrl = resolveAbsoluteUrl(image || DEFAULT_OG_IMAGE);

  if (title) {
    document.title = title;
  }

  if (description) {
    upsertMeta('name', 'description', description);
  }

  if (robots) {
    upsertMeta('name', 'robots', robots);
  } else {
    removeMeta('name', 'robots');
  }

  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);

  const activeLang = (typeof document !== 'undefined' && document.documentElement?.lang) || 'en';
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:site_name', DEFAULT_SITE_NAME);
  upsertMeta('property', 'og:locale', OG_LOCALE_MAP[activeLang] || 'en_IN');
  upsertMeta('property', 'og:title', title || document.title);
  if (description) {
    upsertMeta('property', 'og:description', description);
  }
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title || document.title);
  if (description) {
    upsertMeta('name', 'twitter:description', description);
  }
  upsertMeta('name', 'twitter:image', ogImageUrl);

  const scriptId = 'stt-jsonld';
  const existingScript = document.getElementById(scriptId);
  if (schema) {
    const script = existingScript || document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schema);
    if (!existingScript) {
      document.head.appendChild(script);
    }
  } else if (existingScript) {
    existingScript.remove();
  }
}
