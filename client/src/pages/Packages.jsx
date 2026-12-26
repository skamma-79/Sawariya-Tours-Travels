import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PACKAGES } from '../data/catalog';
import { STATE_DISPLAY_NAMES } from '../data/stateContent';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import PackageCard from '../components/packages/PackageCard';

const MIN_BUDGET_INR = 2000;
const MAX_BUDGET_INR = 50000;

export default function Packages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { currency, currencies, formatPrice } = useCurrency();
  const { t } = useLanguage();

  const categoryOptions = useMemo(
    () => ['All', ...Array.from(new Set(PACKAGES.map((p) => p.category)))],
    []
  );

  const stateOptions = useMemo(() => {
    const uniqueStates = Array.from(new Set(PACKAGES.map((p) => p.state)));
    return [
      ['all', t('pages.allStates')],
      ...uniqueStates.map((id) => [id, STATE_DISPLAY_NAMES[id] || id])
    ];
  }, [t]);

  const initialCategory = searchParams.get('category');
  const initialState = searchParams.get('state');
  const [category, setCategory] = useState(categoryOptions.includes(initialCategory) ? initialCategory : 'All');
  const [stateFilter, setStateFilter] = useState(stateOptions.some(([value]) => value === initialState) ? initialState : 'all');
  const [maxBudgetINR, setMaxBudgetINR] = useState(MAX_BUDGET_INR);

  useEffect(() => {
    const paramCategory = searchParams.get('category');
    const paramState = searchParams.get('state');
    setCategory(categoryOptions.includes(paramCategory) ? paramCategory : 'All');
    setStateFilter(stateOptions.some(([value]) => value === paramState) ? paramState : 'all');
  }, [searchParams, categoryOptions, stateOptions]);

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

  const filtered = useMemo(() => PACKAGES.filter((p) =>
    (category === 'All' || p.category === category) &&
    (stateFilter === 'all' || p.state === stateFilter) &&
    p.priceINR <= maxBudgetINR
  ), [category, stateFilter, maxBudgetINR]);

  return (
    <section className="section">
      <div className="container">
        <h1>{t('pages.packagesTitle')}</h1>
        <p className="muted">{t('pages.packagesSubtitle')}</p>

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
                <img src="/images/home/delhi-india-gate.jpg" alt="New Delhi — India Gate" loading="lazy" />
                <span>01 · Delhi</span>
              </Link>
              <Link to="/packages/golden-triangle-classic" className="gt-strip-tile">
                <img src="/images/home/agra-taj-mahal.jpg" alt="Agra — Taj Mahal" loading="lazy" />
                <span>02 · Agra</span>
              </Link>
              <Link to="/packages/golden-triangle-classic" className="gt-strip-tile">
                <img src="/images/home/jaipur-hawa-mahal.jpg" alt="Jaipur — Hawa Mahal" loading="lazy" />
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
              {t('pages.maxBudget', { currency, amount: formatPrice(maxBudgetINR) })}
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
              <span>{formatPrice(MIN_BUDGET_INR)}</span>
              <span>{formatPrice(MAX_BUDGET_INR)}</span>
            </div>
          </div>
        </div>
        {filtered.length ? (
          <div className="grid-3">{filtered.map((p) => <PackageCard key={p.slug} pkg={p} />)}</div>
        ) : (
          <div className="card"><div className="card-body">
            <h3>{t('pages.noPackages')}</h3>
            <p className="muted">{t('pages.noPackagesHint')}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => { updateCategory('All'); updateStateFilter('all'); setMaxBudgetINR(MAX_BUDGET_INR); }}
            >
              {t('pages.resetFilters')}
            </button>
          </div></div>
        )}
      </div>
    </section>
  );
}
