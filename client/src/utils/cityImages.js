// Canonical local WebP landmark photo per city/stop so every PackageCard
// renders one distinct picture for every city in `pkg.cities`.
const CITY_PRIMARY_WEBP = {
  jaipur: '/images/home/jaipur-hawa-mahal.webp',
  pushkar: '/images/cities/pushkar-sacred-lake.webp',
  jodhpur: '/images/home/jodhpur-mehrangarh-fort.webp',
  ranakpur: '/images/cities/ranakpur-jain-temple.webp',
  udaipur: '/images/home/udaipur-lake-pichola.webp',
  mandawa: '/images/cities/mandawa-painted-havelis.webp',
  bikaner: '/images/cities/bikaner-junagarh.webp',
  jaisalmer: '/images/home/jaisalmer-thar-sand-dunes.webp',
  ranthambore: '/images/home/ranthambore-tiger-reserve.webp',
  jawai: '/images/cities/jawai-leopard-hills.webp',
  ajmer: '/images/cities/ajmer-ana-sagar.webp',
  delhi: '/images/home/new-delhi-india-gate.webp',
  'new delhi': '/images/home/new-delhi-india-gate.webp',
  'old delhi': '/images/cities/red-fort-old-delhi.webp',
  'south delhi': '/images/cities/qutub-minar-south-delhi.webp',
  agra: '/images/home/agra-taj-mahal.webp',
  'fatehpur sikri': '/images/cities/fatehpur-sikri.webp',
  vrindavan: '/images/cities/mathura-prem-mandir.webp',
  mathura: '/images/cities/mathura-vishram-ghat.webp',
  varanasi: '/images/home/varanasi-ganges-ghats.webp',
  sarnath: '/images/cities/sarnath-dhamek-stupa.webp',
  ayodhya: '/images/cities/ayodhya-ram-mandir.webp',
  prayagraj: '/images/cities/prayagraj-triveni-sangam.webp',
  shimla: '/images/cities/shimla-the-ridge.webp',
  manali: '/images/home/manali-mountain-valley.webp',
  kochi: '/images/cities/fort-kochi.webp',
  'fort kochi': '/images/cities/fort-kochi.webp',
  munnar: '/images/cities/munnar-tea-estates.webp',
  alleppey: '/images/home/alleppey-backwaters-kerala.webp',
  'north goa': '/images/cities/fort-aguada-north-goa.webp',
  'south goa': '/images/home/south-goa-palolem-beach.webp',
  goa: '/images/home/south-goa-palolem-beach.webp',
  srinagar: '/images/home/srinagar-dal-lake.webp',
  gulmarg: '/images/cities/gulmarg-snow-valley.webp',
};

// Optional alternate verified local photos when two packages or fallback cities need variety
const CITY_ALTERNATES_WEBP = {
  jaipur: [
    '/images/home/jaipur-amber-fort.webp',
    '/images/cities/jaipur-jal-mahal.webp',
    '/images/home/jaipur-hawa-mahal.webp',
  ],
  udaipur: ['/images/cities/udaipur-city-palace.webp', '/images/home/udaipur-lake-pichola.webp'],
  agra: ['/images/cities/agra-fort.webp', '/images/home/agra-taj-mahal.webp'],
  manali: ['/images/cities/manali-solang-valley.webp', '/images/home/manali-mountain-valley.webp'],
  delhi: ['/images/cities/red-fort-old-delhi.webp', '/images/cities/qutub-minar-south-delhi.webp'],
};

const SINGLE_CITY_PACKAGE_HERO = {
  'jaipur-same-day-sightseeing': '/images/cities/jaipur-jal-mahal.webp',
  'jaipur-offbeat-heritage-artisan-tour': '/images/home/jaipur-amber-fort.webp',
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
    candidates.push('/images/home/jaipur-amber-fort.webp');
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
  return resolveAssetPath(chosen);
}

const LEGACY_IMAGE_ALIAS_MAP = {
  '/images/cities/bkhovelk3i2ue4soag7m.webp': '/images/cities/fort-aguada-north-goa.webp',
  '/images/cities/cfrr0v7rgaenz4erxhyj.webp': '/images/cities/prayagraj-triveni-sangam.webp',
  '/images/cities/j2atvq2bwtz3wlrqyd2s.webp': '/images/cities/manali-solang-valley.webp',
  '/images/cities/ls3uylikaoujt8uhygdx.webp': '/images/cities/udaipur-city-palace.webp',
  '/images/cities/pnjll99kezijugudivy7.webp': '/images/cities/munnar-tea-estates.webp',
  '/images/cities/uberyryvptrxuzylewec.webp': '/images/cities/pushkar-sacred-lake.webp',
  '/images/cities/uebrnu0idgwx9jfyjphq.webp': '/images/cities/qutub-minar-south-delhi.webp',
  '/images/cities/xqibsk7bizmgmszjliqn.webp': '/images/cities/red-fort-old-delhi.webp',
  '/images/cities/zcfmdd4tmcwzwgwyo4pm.webp': '/images/cities/shimla-the-ridge.webp',
  '/images/cities/zf7va5tab2o9vmz8gtjy.webp': '/images/cities/old-goa-heritage-churches.webp',
  '/images/fleet/gnc7krgggnioyhtn6rdg.webp': '/images/fleet/swift-dzire-side-rear.webp',
  '/images/fleet/imscfmvywmaqhfijpsfl.webp': '/images/fleet/swift-dzire-rear-cabin.webp',
  '/images/fleet/m6oupfjlt1degnilv6ka.webp': '/images/fleet/swift-dzire-dashboard.webp',
  '/images/fleet/om0vmb98ijb08vswt0oa.webp': '/images/fleet/toyota-etios-dashboard.webp',
  '/images/home/azpklnlvrpecw6w6hvly.webp': '/images/home/jodhpur-mehrangarh-fort.webp',
  '/images/home/da1gszdhainqiyegqiqb.webp': '/images/home/maruti-ertiga-exterior.webp',
  '/images/home/e7v2hxxtut0cbvlsmiej.webp': '/images/home/south-goa-palolem-beach.webp',
  '/images/home/ezvikiqgdffpxbrb5ibh.webp': '/images/home/udaipur-lake-pichola.webp',
  '/images/home/hdd8b9bsyrsefrzqkgan.webp': '/images/home/jaipur-hawa-mahal.webp',
  '/images/home/k9fjyam6po5mtykkgfhr.webp': '/images/home/toyota-innova-crysta-exterior.webp',
  '/images/home/kex3kcdk0qyf5p9xh8ez.webp': '/images/home/agra-taj-mahal.webp',
  '/images/home/mpo9xevxtcen5u2lr9py.webp': '/images/home/maruti-swift-dzire-exterior.webp',
  '/images/home/nanakwn53zxbnvn6fgik.webp': '/images/home/jaisalmer-thar-sand-dunes.webp',
  '/images/home/po71el3cayjwxmtjszgb.webp': '/images/home/jaipur-amber-fort.webp',
  '/images/home/t3y1i54plfw7t9k8rd4m.webp': '/images/home/ranthambore-tiger-reserve.webp',
  '/images/home/udxjcriflkl0xxxpvusx.webp': '/images/home/new-delhi-india-gate.webp',
  '/images/home/vxmxa6ioypv07bvz5wur.webp': '/images/home/srinagar-dal-lake.webp',
  '/images/home/wuinhpvqjkib8cupbfdr.webp': '/images/home/varanasi-ganges-ghats.webp',
  '/images/home/yvc8uxuvifvpvl0kd1yy.webp': '/images/home/alleppey-backwaters-kerala.webp',
  '/images/home/zuhkpr568u58aeewylrr.webp': '/images/home/manali-mountain-valley.webp',
  '/images/home/zznqmqbcp93msj8ds7qq.webp': '/images/home/toyota-etios-exterior.webp'
};

export function resolveAssetPath(src = '') {
  const clean = String(src || '').trim();
  if (!clean) return '';
  return LEGACY_IMAGE_ALIAS_MAP[clean] || clean;
}

/**
 * Returns one distinct image slide for each city in `pkg.cities`
 * (or falls back to package images if `cities` is empty).
 */
export function resolvePackageCitySlides(pkg, allCities = []) {
  const citiesList = Array.isArray(pkg?.cities) ? pkg.cities.filter(Boolean) : [];
  if (!citiesList.length) {
    const fallbackSrc = resolveAssetPath(pkg?.heroImage || pkg?.images?.[0]?.src || '');
    return fallbackSrc
      ? [{ city: pkg?.title || 'India', src: fallbackSrc, alt: pkg?.title || 'Tour package' }]
      : [];
  }

  const usedSrcs = new Set();
  const slides = [];
  citiesList.forEach((cityName, idx) => {
    const src = resolveAssetPath(pickUniqueImageForCity(cityName, pkg, allCities, usedSrcs, idx));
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
