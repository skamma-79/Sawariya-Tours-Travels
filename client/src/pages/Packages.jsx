import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchPackages } from '../services/api';
import { normalizePackage, useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import PackageCard from '../components/packages/PackageCard';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import SawariyaStandardBanner from '../components/packages/SawariyaStandardBanner';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, formatSeoTitle, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta, WEBSITE_ID } from '../utils/seo';

const MIN_BUDGET_INR = 2000;
const MAX_BUDGET_INR = 100000;

export default function Packages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { packages: allCatalogPackages, stateDisplayNames } = useCatalog();
  const { currency, currencies, formatPrice, formatUsd } = useCurrency();
  const { language, t } = useLanguage();

  const [category, setCategory] = useState(() => searchParams.get('category') || 'All');
  const [stateFilter, setStateFilter] = useState(() => searchParams.get('state') || 'all');
  const [maxBudgetINR, setMaxBudgetINR] = useState(MAX_BUDGET_INR);
  const [debouncedBudgetINR, setDebouncedBudgetINR] = useState(MAX_BUDGET_INR);

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const activeCatLabel = category && category !== 'All' ? category : 'All Categories';
    const activeStateLabel = stateFilter && stateFilter !== 'all' ? (stateDisplayNames[stateFilter] || stateFilter) : 'India';
    const isDefaultAllPackages = (!category || category === 'All') && (!stateFilter || stateFilter === 'all');
    const titlePrefix = category && category !== 'All'
      ? `${category} Private Tour Packages`
      : stateFilter && stateFilter !== 'all'
        ? `${activeStateLabel} Private Tour Packages`
        : 'India Private Tour Packages with Price';

    const sourceList = (items.length ? items : allCatalogPackages).slice(0, 15);
    const activeDescription = category && category !== 'All'
      ? `Browse private ${category} chauffeur tour packages in India${stateFilter !== 'all' ? ` covering ${activeStateLabel}` : ''}. Transparent INR & USD starting fares with 3★–5★ hotels.`
      : stateFilter && stateFilter !== 'all'
        ? `Compare curated ${activeStateLabel} private car tour packages with vetted chauffeurs, day-wise itineraries, and flexible car-only or 3★–5★ stay tiers.`
        : 'Compare India tour packages with price: same-day tours ₹2,900–₹6,500, Rajasthan & Golden Triangle ₹16,000–₹38,000 & 4★–5★ car tours ₹45,000–₹96,000.';

    updatePageMeta({
      title: language === 'en'
        ? (isDefaultAllPackages
          ? 'India Private Tour Packages with Price | Sawariya Travels'
          : formatSeoTitle(titlePrefix, { fallback: 'India Private Tour Packages' }))
        : formatSeoTitle(t('pages.packagesTitle')),
      description: language === 'en'
        ? activeDescription
        : t('pages.packagesSubtitle'),
      canonicalPath: '/packages',
      robots: 'index, follow',
      image: '/images/home/agra-taj-mahal.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Tour Packages', path: '/packages' }
          ]),
          {
            '@type': 'CollectionPage',
            name: `${titlePrefix} (${activeCatLabel})`,
            url: resolveAbsoluteUrl('/packages'),
            isPartOf: { '@id': WEBSITE_ID },
            about: { '@id': TRAVEL_AGENCY_ID },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: sourceList.map((p, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: p.title,
                url: resolveAbsoluteUrl(`/packages/${p.slug}`)
              }))
            }
          }
        ].filter(Boolean)
      }
    });
  }, [category, stateFilter, stateDisplayNames, items, allCatalogPackages, language, t]);

  useEffect(() => {
    setCategory(searchParams.get('category') || 'All');
    setStateFilter(searchParams.get('state') || 'all');
  }, [searchParams]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedBudgetINR(maxBudgetINR), 220);
    return () => window.clearTimeout(id);
  }, [maxBudgetINR]);

  const loadFilteredPackages = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (category && category !== 'All') params.category = category;
      if (stateFilter && stateFilter !== 'all') params.state = stateFilter;
      if (debouncedBudgetINR < MAX_BUDGET_INR) params.maxBudget = debouncedBudgetINR;

      const moodParam = searchParams.get('mood');
      if (moodParam && moodParam !== 'all') params.mood = moodParam;

      const res = await fetchPackages(params);
      const rawItems = res?.data?.data?.items || res?.data?.items || [];
      setItems(rawItems.map(normalizePackage).filter(Boolean));
    } catch (err) {
      setItems([]);
      setError(
        (err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') ||
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (err?.code === 'ECONNABORTED' ? 'Server is waking up — please tap Retry in a moment.' : '') ||
        'Unable to load tour packages right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [category, stateFilter, debouncedBudgetINR, searchParams]);

  useEffect(() => {
    loadFilteredPackages();
  }, [loadFilteredPackages]);

  const optionSource = allCatalogPackages.length ? allCatalogPackages : items;

  const categoryOptions = useMemo(() => {
    const base = Array.from(new Set(optionSource.map((p) => p.category).filter(Boolean)));
    if (category !== 'All' && !base.includes(category)) base.push(category);
    return ['All', ...base];
  }, [optionSource, category]);

  const stateOptions = useMemo(() => {
    const uniqueStates = Array.from(new Set(optionSource.map((p) => p.state).filter(Boolean)));
    if (stateFilter !== 'all' && !uniqueStates.includes(stateFilter)) uniqueStates.push(stateFilter);
    return [
      ['all', t('pages.allStates')],
      ...uniqueStates.map((id) => [id, stateDisplayNames[id] || id])
    ];
  }, [optionSource, stateFilter, stateDisplayNames, t]);

  const currencyInfo = currencies[currency] || currencies.INR;
  const convertedMin = Math.max(1, Math.round(MIN_BUDGET_INR * currencyInfo.rate));
  const convertedMax = Math.max(convertedMin + 10, Math.ceil(MAX_BUDGET_INR * currencyInfo.rate));
  const convertedStep = convertedMax <= 250 ? 5 : convertedMax <= 2000 ? 25 : 1000;
  const sliderValue = Math.min(convertedMax, Math.max(convertedMin, Math.round(maxBudgetINR * currencyInfo.rate)));

  const handleBudgetSlide = (rawValue) => {
    const numeric = Number(rawValue);
    if (numeric >= convertedMax) {
      setMaxBudgetINR(MAX_BUDGET_INR);
      return;
    }
    const nextInr = Math.min(MAX_BUDGET_INR, Math.max(MIN_BUDGET_INR, Math.round(numeric / currencyInfo.rate)));
    setMaxBudgetINR(nextInr);
  };

  const updateCategory = (next) => {
    setCategory(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'All') params.delete('category');
    else params.set('category', next);
    setSearchParams(params, { replace: true });
  };

  const updateStateFilter = (next) => {
    setStateFilter(next);
    const params = new URLSearchParams(searchParams);
    if (next === 'all') params.delete('state');
    else params.set('state', next);
    setSearchParams(params, { replace: true });
  };

  const resetFilters = () => {
    setCategory('All');
    setStateFilter('all');
    setMaxBudgetINR(MAX_BUDGET_INR);
    setDebouncedBudgetINR(MAX_BUDGET_INR);
    const params = new URLSearchParams(searchParams);
    params.delete('category');
    params.delete('state');
    params.delete('mood');
    setSearchParams(params, { replace: true });
  };

  return (
    <section className="section">
      <div className="container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Tour Packages', path: '/packages' }]} />
        <h1>{t('pages.packagesTitle')}</h1>
        <p className="muted">
          {language === 'en' ? (
            <>
              Browse curated India tour packages with upfront transparent prices —{' '}
              <Link to="/explore/rajasthan" style={{ textDecoration: 'underline', textUnderlineOffset: 3, fontWeight: 600 }}>Rajasthan tour packages</Link> and{' '}
              <Link to="/packages/golden-triangle-classic" style={{ textDecoration: 'underline', textUnderlineOffset: 3, fontWeight: 600 }}>Golden Triangle tour packages</Link>{' '}
              from ₹16,000–₹38,000, same-day sightseeing tours under ₹5,000–₹6,500 (₹2,900–₹3,500 Jaipur &amp; ₹6,500 Delhi–Agra), and Superior 4★ &amp; Luxury 5★ private driver tiers ₹45,000–₹96,000.
            </>
          ) : (
            t('pages.packagesSubtitle')
          )}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '0.85rem 0 1.35rem' }}>
          <Link to="/custom-trip" className="btn btn-primary">Customize Your Own Itinerary <ArrowRight size={15} /></Link>
          <Link to="/explore" className="btn btn-outline">Explore Destinations by State</Link>
          <Link to="/fleet" className="btn btn-outline">Compare Chauffeur Fleet</Link>
          <Link to="/book-a-ride" className="btn btn-outline">Outstation Cab Fares</Link>
        </div>

        {(category === 'All' || category === 'Golden Triangle') && (
          <div className="gt-packages-strip">
            <div className="gt-packages-strip-copy">
              <span className="section-kicker">{t('flagship.kicker')}</span>
              <h2>{t('flagship.title')}</h2>
              <p className="muted">{t('flagship.desc')}</p>
              <Link to="/packages/golden-triangle-classic" className="btn btn-primary">
                {t('flagship.viewItinerary')} <ArrowRight size={15} />
              </Link>
            </div>
            <div className="gt-packages-strip-photos">
              <Link to="/packages/golden-triangle-classic" className="gt-strip-tile">
                <img src="/images/home/new-delhi-india-gate.webp" alt="New Delhi — India Gate" width={480} height={300} loading="lazy" />
                <span>01 · Delhi</span>
              </Link>
              <Link to="/packages/golden-triangle-classic" className="gt-strip-tile">
                <img src="/images/home/agra-taj-mahal.webp" alt="Agra — Taj Mahal" width={480} height={300} loading="lazy" />
                <span>02 · Agra</span>
              </Link>
              <Link to="/packages/golden-triangle-classic" className="gt-strip-tile">
                <img src="/images/home/jaipur-hawa-mahal.webp" alt="Jaipur — Hawa Mahal" width={480} height={300} loading="lazy" />
                <span>03 · Jaipur</span>
              </Link>
            </div>
          </div>
        )}

        <div className="grid-3" style={{ margin: '1.25rem 0', alignItems: 'end' }}>
          <select className="select" value={category} onChange={(e) => updateCategory(e.target.value)}>
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option === 'All' ? t('pages.allCategories') : t(`packagesSection.tabs.${option}`, option)}
              </option>
            ))}
          </select>
          <select className="select" value={stateFilter} onChange={(e) => updateStateFilter(e.target.value)}>
            {stateOptions.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <div>
            <label className="label" htmlFor="packages-budget-slider">
              {t('pages.maxBudget', { currency, amount: formatPrice(maxBudgetINR) })}{' '}
              <span className="usd-inline-tag">({formatUsd(maxBudgetINR)})</span>
            </label>
            <input
              id="packages-budget-slider"
              type="range"
              min={convertedMin}
              max={convertedMax}
              step={convertedStep}
              value={sliderValue}
              onChange={(e) => handleBudgetSlide(e.target.value)}
              style={{ width: '100%' }}
            />
            <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem' }}>
              <span>{formatPrice(MIN_BUDGET_INR)} <small>({formatUsd(MIN_BUDGET_INR)})</small></span>
              <span>{formatPrice(MAX_BUDGET_INR)} <small>({formatUsd(MAX_BUDGET_INR)})</small></span>
            </div>
          </div>
        </div>

        <div className="section-header" style={{ marginTop: '0.75rem', marginBottom: '1rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; TRANSPARENT FIXED &amp; TIERED TARIFFS</span>
            <h2>{category === 'All' ? 'All India Private Tour Packages' : `${category} Tour Packages`}</h2>
          </div>
        </div>

        {loading ? (
          <LoadingSkeletonGrid count={6} columns={3} />
        ) : error ? (
          <ApiErrorState message={error} onRetry={loadFilteredPackages} />
        ) : items.length ? (
          <>
            <div className="grid-3">{items.map((p) => <PackageCard key={p.slug} pkg={p} />)}</div>
            <div style={{ marginTop: '2.75rem' }}>
              <GoldenTriangleShowcase
                pkg={allCatalogPackages.find((p) => p.slug === 'delhi-vrindavan-mathura-agra-2d1n') || null}
                variantSlug="delhi-vrindavan-mathura-agra-2d1n"
                mode="home"
              />
            </div>
            <div style={{ marginTop: '2.5rem' }}>
              <SawariyaStandardBanner pagePath="/packages" />
            </div>
            <aside className="city-stay-box" style={{ marginTop: '2rem' }}>
              <div>
                <span className="section-kicker">— &nbsp; FLEXIBLE PLANNING &amp; TRANSPARENT POLICIES</span>
                <h2>Need Car-Only Hire, Custom Stops, or Pre-Booking Policy Details?</h2>
                <p className="muted">
                  Review full confirmation steps under our <Link to="/policies/booking" style={{ textDecoration: 'underline' }}>Booking Policy</Link> and <Link to="/policies/cancellation" style={{ textDecoration: 'underline' }}>Cancellation Policy</Link>, or switch to point-to-point cab tariffs and destination city guides.
                </p>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/explore" className="btn btn-outline">State &amp; City Guides</Link>
                <Link to="/fleet" className="btn btn-outline">6h–12h Fleet Rentals</Link>
                <Link to="/book-a-ride" className="btn btn-primary">Check Route Cab Rates <ArrowRight size={15} /></Link>
              </div>
            </aside>
          </>
        ) : (
          <EmptyCatalogState
            title={t('pages.noPackages')}
            description={t('pages.noPackagesHint')}
            action={
              <button type="button" className="btn btn-primary" onClick={resetFilters}>
                {t('pages.resetFilters')}
              </button>
            }
          />
        )}
      </div>
    </section>
  );
}
