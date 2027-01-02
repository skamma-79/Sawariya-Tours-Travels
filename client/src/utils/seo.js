import { SUPPORTED_LANGUAGES } from '../i18n';
import { FOUNDER_PROFILE } from '../data/brand';

const DEFAULT_SITE_URL = 'https://www.sawariyatourtravels.in';
const DEFAULT_SITE_NAME = 'Sawariya Tours and Travels';
const DEFAULT_ALTERNATE_SITE_NAME = 'Sawariya Tours & Travels';
const DEFAULT_LEGAL_NAME = 'Sawariya Tour and Travels';
const DEFAULT_OG_IMAGE = '/images/og-sawariya-tours-travels.jpg';
const DEFAULT_OG_ALT = 'Sawariya Tours and Travels premium private chauffeur vehicle in front of an Indian heritage palace';
const SITE_ROOT_URL = `${DEFAULT_SITE_URL}/`;
export const TRAVEL_AGENCY_ID = `${SITE_ROOT_URL}#travelagency`;
export const WEBSITE_ID = `${SITE_ROOT_URL}#website`;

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

const ALL_LANG_CODES = SUPPORTED_LANGUAGES.map((l) => l.code);

export function getSiteUrl() {
  return DEFAULT_SITE_URL;
}

export function resolveAbsoluteUrl(pathOrUrl = '/') {
  const raw = String(pathOrUrl || '/').trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  const siteUrl = getSiteUrl();
  const normalizedPath = raw.startsWith('/') ? raw : `/${raw}`;
  return `${siteUrl}${normalizedPath}`;
}

function addSiteEntities(schema) {
  const pageNodes = Array.isArray(schema?.['@graph'])
    ? schema['@graph']
    : schema && typeof schema === 'object'
      ? [Object.fromEntries(Object.entries(schema).filter(([key]) => key !== '@context'))]
      : [];
  const siteEntityIds = new Set([TRAVEL_AGENCY_ID, WEBSITE_ID]);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['TravelAgency', 'LocalBusiness', 'Organization'],
        '@id': TRAVEL_AGENCY_ID,
        name: DEFAULT_SITE_NAME,
        alternateName: [DEFAULT_ALTERNATE_SITE_NAME, DEFAULT_LEGAL_NAME],
        legalName: DEFAULT_LEGAL_NAME,
        url: SITE_ROOT_URL,
        logo: {
          '@type': 'ImageObject',
          url: resolveAbsoluteUrl('/images/sawariya-logo.png'),
          width: 900,
          height: 298
        },
        image: resolveAbsoluteUrl(DEFAULT_OG_IMAGE),
        description: 'Private chauffeur-driven car tours, Golden Triangle circuits, Rajasthan itineraries, and outstation cab services in India.',
        foundingDate: String(FOUNDER_PROFILE.foundedYear),
        founder: {
          '@type': 'Person',
          name: FOUNDER_PROFILE.name,
          jobTitle: FOUNDER_PROFILE.role
        },
        email: FOUNDER_PROFILE.companyEmail,
        telephone: FOUNDER_PROFILE.phones.map((phone) => `+91-${phone}`),
        address: {
          '@type': 'PostalAddress',
          addressRegion: 'Delhi, Uttar Pradesh & Rajasthan',
          addressCountry: 'IN'
        },
        areaServed: [
          { '@type': 'AdministrativeArea', name: 'Delhi / NCR' },
          { '@type': 'State', name: 'Rajasthan' },
          { '@type': 'State', name: 'Uttar Pradesh' },
          { '@type': 'Country', name: 'India' }
        ],
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: `+91-${FOUNDER_PROFILE.phones[0]}`,
          email: FOUNDER_PROFILE.companyEmail,
          contactType: 'reservations and customer support',
          areaServed: 'IN'
        }
      },
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: DEFAULT_SITE_NAME,
        alternateName: DEFAULT_ALTERNATE_SITE_NAME,
        url: SITE_ROOT_URL,
        publisher: { '@id': TRAVEL_AGENCY_ID }
      },
      ...pageNodes.filter((node) => node && !siteEntityIds.has(node['@id']))
    ]
  };
}

export function extractLocaleFromPathname(pathname = '/') {
  const clean = `/${String(pathname || '/').replace(/^\/+/, '')}`;
  const seg = clean.split('/').filter(Boolean)[0]?.toLowerCase() || '';
  if (seg && ALL_LANG_CODES.includes(seg)) {
    const remainder = clean.slice(seg.length + 1) || '/';
    return { locale: seg, basePath: remainder.startsWith('/') ? remainder : `/${remainder}` };
  }
  return { locale: null, basePath: clean === '//' ? '/' : clean };
}

export function buildLocalizedPath(basePath = '/', langCode = 'en') {
  const normalizedBase = basePath === '/'
    ? '/'
    : `/${String(basePath || '').replace(/^\/+/, '').replace(/\/+$/, '')}`;
  const cleanLang = String(langCode || 'en').toLowerCase();
  if (!cleanLang || cleanLang === 'en') return normalizedBase;
  return normalizedBase === '/' ? `/${cleanLang}` : `/${cleanLang}${normalizedBase}`;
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

export function syncHreflangAlternates(basePath = '/') {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('link[rel="alternate"][data-stt-hreflang="true"]').forEach((node) => node.remove());
  if (!basePath) return;

  const normalizedBase = basePath === '/'
    ? '/'
    : `/${String(basePath || '').replace(/^\/+/, '').replace(/\/+$/, '')}`;

  const entries = [
    ...ALL_LANG_CODES.map((code) => ({
      hreflang: code,
      href: resolveAbsoluteUrl(buildLocalizedPath(normalizedBase, code))
    })),
    {
      hreflang: 'x-default',
      href: resolveAbsoluteUrl(buildLocalizedPath(normalizedBase, 'en'))
    }
  ];

  entries.forEach(({ hreflang, href }) => {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute('href', href);
    link.setAttribute('data-stt-hreflang', 'true');
    document.head.appendChild(link);
  });
}

export function syncLanguageSeoMeta(langCode = 'en') {
  const normalized = String(langCode || 'en').toLowerCase().split('-')[0];
  upsertMeta('property', 'og:locale', OG_LOCALE_MAP[normalized] || 'en_IN');
}

export function truncateMetaDescription(raw = '', maxLen = 155) {
  const text = String(raw || '').replace(/\s+/g, ' ').trim();
  if (text.length <= maxLen) return text;
  const sliced = text.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 85 ? sliced.slice(0, lastSpace) : sliced).replace(/[.,;:\s]+$/, '')}.`;
}

export function formatSeoTitle(primary, { brand = 'Sawariya Travels', maxLen = 60, fallback = '' } = {}) {
  const suffix = ` | ${brand}`;
  const full = `${String(primary || '').trim()}${suffix}`;
  if (full.length <= maxLen) return full;
  if (fallback) {
    const fb = `${String(fallback).trim()}${suffix}`;
    if (fb.length <= maxLen) return fb;
  }
  const strippedParen = String(primary || '').replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  if (`${strippedParen}${suffix}`.length <= maxLen) {
    return `${strippedParen}${suffix}`;
  }
  const budget = maxLen - suffix.length;
  const trimmed = strippedParen.slice(0, budget);
  const space = trimmed.lastIndexOf(' ');
  const cleanHead = (space > 18 ? trimmed.slice(0, space) : trimmed).replace(/[\s–—:|,\-(]+$/, '');
  return `${cleanHead}${suffix}`;
}

export function updatePageMeta({
  title,
  description,
  canonicalPath = '/',
  robots = 'index, follow',
  ogType = 'website',
  image = DEFAULT_OG_IMAGE,
  imageAlt = '',
  schema = null
} = {}) {
  const hasCanonical = canonicalPath !== null && canonicalPath !== false && canonicalPath !== '';
  const currentPathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const { locale: urlLocale } = extractLocaleFromPathname(currentPathname);
  const baseCanonical = hasCanonical
    ? (canonicalPath === '/' ? '/' : `/${String(canonicalPath).replace(/^\/+/, '').replace(/\/+$/, '')}`)
    : null;
  const effectiveCanonicalPath = hasCanonical
    ? buildLocalizedPath(baseCanonical, urlLocale || 'en')
    : null;
  const canonicalUrl = effectiveCanonicalPath
    ? resolveAbsoluteUrl(effectiveCanonicalPath)
    : resolveAbsoluteUrl(currentPathname || '/');

  const safeDescription = description ? truncateMetaDescription(description, 155) : '';
  const ogImageUrl = resolveAbsoluteUrl(image || DEFAULT_OG_IMAGE);
  const effectiveImageAlt = imageAlt || (title ? `${title} — ${DEFAULT_SITE_NAME}` : DEFAULT_OG_ALT);

  if (title) {
    document.title = title;
  }

  if (safeDescription) {
    upsertMeta('name', 'description', safeDescription);
  }

  if (robots) {
    upsertMeta('name', 'robots', robots);
  } else {
    removeMeta('name', 'robots');
  }

  const existingCanonical = document.querySelector('link[rel="canonical"]');
  if (effectiveCanonicalPath) {
    const link = existingCanonical || document.createElement('link');
    link.setAttribute('rel', 'canonical');
    link.setAttribute('href', canonicalUrl);
    if (!existingCanonical) document.head.appendChild(link);
    syncHreflangAlternates(baseCanonical);
  } else {
    if (existingCanonical) existingCanonical.remove();
    syncHreflangAlternates(null);
  }

  const activeLang = (typeof document !== 'undefined' && document.documentElement?.lang) || 'en';
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:site_name', DEFAULT_SITE_NAME);
  upsertMeta('property', 'og:locale', OG_LOCALE_MAP[activeLang] || 'en_IN');
  upsertMeta('property', 'og:title', title || document.title);
  if (safeDescription) {
    upsertMeta('property', 'og:description', safeDescription);
  }
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('property', 'og:image', ogImageUrl);
  upsertMeta('property', 'og:image:width', '1200');
  upsertMeta('property', 'og:image:height', '630');
  upsertMeta('property', 'og:image:alt', effectiveImageAlt);

  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title || document.title);
  if (safeDescription) {
    upsertMeta('name', 'twitter:description', safeDescription);
  }
  upsertMeta('name', 'twitter:image', ogImageUrl);
  upsertMeta('name', 'twitter:image:alt', effectiveImageAlt);

  const scriptId = 'stt-jsonld';
  const existingScript = document.getElementById(scriptId);
  if (schema) {
    const script = existingScript || document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(addSiteEntities(schema));
    if (!existingScript) {
      document.head.appendChild(script);
    }
  } else if (existingScript) {
    existingScript.remove();
  }
}
