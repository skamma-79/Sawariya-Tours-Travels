// Canonical local WebP landmark photo per city/stop so every PackageCard
// renders one distinct picture for every city in `pkg.cities`.
const CITY_PRIMARY_WEBP = {
  jaipur: '/images/home/hdd8b9bsyrsefrzqkgan.webp',
  pushkar: '/images/cities/uberyryvptrxuzylewec.webp',
  jodhpur: '/images/home/azpklnlvrpecw6w6hvly.webp',
  ranakpur: '/images/cities/ranakpur-jain-temple.webp',
  udaipur: '/images/home/ezvikiqgdffpxbrb5ibh.webp',
  mandawa: '/images/cities/mandawa-painted-havelis.webp',
  bikaner: '/images/cities/bikaner-junagarh.webp',
  jaisalmer: '/images/home/nanakwn53zxbnvn6fgik.webp',
  ranthambore: '/images/home/t3y1i54plfw7t9k8rd4m.webp',
  jawai: '/images/cities/jawai-leopard-hills.webp',
  ajmer: '/images/cities/ajmer-ana-sagar.webp',
  delhi: '/images/home/udxjcriflkl0xxxpvusx.webp',
  'new delhi': '/images/home/udxjcriflkl0xxxpvusx.webp',
  'old delhi': '/images/cities/xqibsk7bizmgmszjliqn.webp',
  'south delhi': '/images/cities/uebrnu0idgwx9jfyjphq.webp',
  agra: '/images/home/kex3kcdk0qyf5p9xh8ez.webp',
  'fatehpur sikri': '/images/cities/fatehpur-sikri.webp',
  vrindavan: '/images/cities/mathura-prem-mandir.webp',
  mathura: '/images/cities/mathura-vishram-ghat.webp',
  varanasi: '/images/home/wuinhpvqjkib8cupbfdr.webp',
  sarnath: '/images/cities/sarnath-dhamek-stupa.webp',
  ayodhya: '/images/cities/ayodhya-ram-mandir.webp',
  prayagraj: '/images/cities/cfrr0v7rgaenz4erxhyj.webp',
  shimla: '/images/cities/zcfmdd4tmcwzwgwyo4pm.webp',
  manali: '/images/home/zuhkpr568u58aeewylrr.webp',
  kochi: '/images/cities/fort-kochi.webp',
  'fort kochi': '/images/cities/fort-kochi.webp',
  munnar: '/images/cities/pnjll99kezijugudivy7.webp',
  alleppey: '/images/home/yvc8uxuvifvpvl0kd1yy.webp',
  'north goa': '/images/cities/bkhovelk3i2ue4soag7m.webp',
  'south goa': '/images/home/e7v2hxxtut0cbvlsmiej.webp',
  goa: '/images/home/e7v2hxxtut0cbvlsmiej.webp',
  srinagar: '/images/home/vxmxa6ioypv07bvz5wur.webp',
  gulmarg: '/images/cities/gulmarg-snow-valley.webp',
};

// Optional alternate verified local photos when two packages or fallback cities need variety
const CITY_ALTERNATES_WEBP = {
  jaipur: [
    '/images/home/po71el3cayjwxmtjszgb.webp',
    '/images/cities/jaipur-jal-mahal.webp',
    '/images/home/hdd8b9bsyrsefrzqkgan.webp',
  ],
  udaipur: ['/images/cities/ls3uylikaoujt8uhygdx.webp', '/images/home/ezvikiqgdffpxbrb5ibh.webp'],
  agra: ['/images/cities/agra-fort.webp', '/images/home/kex3kcdk0qyf5p9xh8ez.webp'],
  manali: ['/images/cities/j2atvq2bwtz3wlrqyd2s.webp', '/images/home/zuhkpr568u58aeewylrr.webp'],
  delhi: ['/images/cities/xqibsk7bizmgmszjliqn.webp', '/images/cities/uebrnu0idgwx9jfyjphq.webp'],
};

const SINGLE_CITY_PACKAGE_HERO = {
  'jaipur-same-day-sightseeing': '/images/cities/jaipur-jal-mahal.webp',
  'jaipur-offbeat-heritage-artisan-tour': '/images/home/po71el3cayjwxmtjszgb.webp',
};

function normalizeKey(value = '') {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function findCityRecordImage(cityName, allCities = []) {
  const target = normalizeKey(cityName);
  if (!target || !Array.isArray(allCities)) return '';
  const exact = allCities.find((c) => normalizeKey(c?.name) === target);
  const partial =
    exact ||
    allCities.find((c) => {
      const n = normalizeKey(c?.name);
      return n && (n.includes(target) || target.includes(n));
    });
  const candidate = partial?.image || partial?.homeCardImage || '';
  return candidate.startsWith('/images/') ? candidate : '';
}

function pickUniqueImageForCity(cityName, pkg, allCities, usedSrcs, cityIndex) {
  const key = normalizeKey(cityName);
  const candidates = [];

  if (pkg?.cities?.length === 1 && SINGLE_CITY_PACKAGE_HERO[pkg.slug]) {
    candidates.push(SINGLE_CITY_PACKAGE_HERO[pkg.slug]);
  }

  // Prefer rotating alternates for multi-city Jaipur tours when helpful (e.g. Painted Havelis uses Amber Fort)
  if (key === 'jaipur' && cityIndex === 0 && pkg?.slug === 'painted-havelis-thar-desert-experience') {
    candidates.push('/images/home/po71el3cayjwxmtjszgb.webp');
  }

  if (CITY_PRIMARY_WEBP[key]) {
    candidates.push(CITY_PRIMARY_WEBP[key]);
  }

  // Fuzzy prefix/substring match against CITY_PRIMARY_WEBP
  for (const [mapKey, mapSrc] of Object.entries(CITY_PRIMARY_WEBP)) {
    if (key.includes(mapKey) || mapKey.includes(key)) {
      candidates.push(mapSrc);
    }
  }

  const catalogImg = findCityRecordImage(cityName, allCities);
  if (catalogImg) candidates.push(catalogImg);

  // Check pkg.images matching this city's label
  if (Array.isArray(pkg?.images)) {
    for (const imgObj of pkg.images) {
      const lbl = normalizeKey(imgObj?.label);
      if (imgObj?.src && lbl && (lbl.includes(key) || key.includes(lbl))) {
        candidates.push(imgObj.src);
      }
    }
  }

  if (CITY_ALTERNATES_WEBP[key]) {
    candidates.push(...CITY_ALTERNATES_WEBP[key]);
  }

  // Fallback pool from pkg.images or state local images if an unfamiliar admin city is added later
  if (Array.isArray(pkg?.images)) {
    for (const imgObj of pkg.images) {
      if (imgObj?.src) candidates.push(imgObj.src);
    }
  }
  if (pkg?.heroImage) candidates.push(pkg.heroImage);

  const uniquePick = candidates.find((src) => src && !usedSrcs.has(src));
  const chosen = uniquePick || candidates.find(Boolean) || '';
  if (chosen) usedSrcs.add(chosen);
  return chosen;
}

/**
 * Returns one distinct image slide for each city in `pkg.cities`
 * (or falls back to package images if `cities` is empty).
 */
export function resolvePackageCitySlides(pkg, allCities = []) {
  const citiesList = Array.isArray(pkg?.cities) ? pkg.cities.filter(Boolean) : [];
  if (!citiesList.length) {
    const fallbackSrc = pkg?.heroImage || pkg?.images?.[0]?.src || '';
    return fallbackSrc
      ? [{ city: pkg?.title || 'India', src: fallbackSrc, alt: pkg?.title || 'Tour package' }]
      : [];
  }

  const usedSrcs = new Set();
  const slides = [];
  citiesList.forEach((cityName, idx) => {
    const src = pickUniqueImageForCity(cityName, pkg, allCities, usedSrcs, idx);
    if (src) {
      slides.push({
        city: cityName,
        src,
        alt: `${pkg?.title || 'Tour package'} — ${cityName}`,
      });
    }
  });

  return slides;
}
