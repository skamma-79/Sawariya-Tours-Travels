import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, MapPin, PlaneLanding, PlaneTakeoff, Users } from 'lucide-react';
import { createBooking, fetchPackageBySlug } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { normalizePackage, useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl } from '../utils/customTrip';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';
import PackageTierPreview from '../components/packages/PackageTierPreview';
import SawariyaStandardBanner from '../components/packages/SawariyaStandardBanner';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { ApiErrorState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PriceWithUsd from '../components/common/PriceWithUsd';
import { buildBreadcrumbListSchema, formatSeoTitle, resolveAbsoluteUrl, updatePageMeta } from '../utils/seo';

const resolveAccommodationPreset = (hotel = '') => {
  const lower = String(hotel).toLowerCase();
  if (lower.includes('5-star')) return 'Luxury Stay';
  if (lower.includes('4-star')) return 'Premium Stay';
  if (lower.includes('3-star')) return 'Standard Stay';
  if (lower.includes('no hotel') || lower.includes('vehicle & chauffeur')) return 'No hotel required';
  return 'Standard Stay';
};

export default function PackageDetails() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const { stateDisplayNames } = useCatalog();
  const [pkg, setPkg] = useState(null);
  const [selectedTierKey, setSelectedTierKey] = useState(() => searchParams.get('tier') || '');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [bookingStatus, setBookingStatus] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  const loadPackage = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError('');
    try {
      const res = await fetchPackageBySlug(slug);
      const rawPkg = res?.data?.data?.package || res?.data?.package;
      if (!rawPkg) {
        setNotFound(true);
        setPkg(null);
      } else {
        setPkg(normalizePackage(rawPkg));
      }
    } catch (err) {
      setPkg(null);
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError(
          (err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') ||
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          (err?.code === 'ECONNABORTED' ? 'Server is waking up — please tap Retry.' : '') ||
          'Unable to load package details right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPackage();
  }, [loadPackage]);

  useEffect(() => {
    const paramTier = searchParams.get('tier') || '';
    if (paramTier) {
      setSelectedTierKey(paramTier);
    } else if (pkg?.tiers?.length) {
      setSelectedTierKey(pkg.tiers[0].key || pkg.tiers[0].label || '');
    } else {
      setSelectedTierKey('');
    }
  }, [pkg, searchParams]);

  useEffect(() => {
    if (loading) return;
    if (notFound || !pkg) {
      updatePageMeta({
        title: 'Tour Package Not Found | Sawariya Travels',
        description: 'This tour package could not be found. Explore verified Golden Triangle, Rajasthan, UP spiritual and Pan-India chauffeur tours.',
        canonicalPath: null,
        robots: 'noindex, follow'
      });
      return;
    }

    const pkgUrlPath = `/packages/${pkg.slug}`;
    const pkgStateName = stateDisplayNames[pkg.state] || pkg.state;
    const pkgImage = pkg.heroImage || pkg.images?.[0]?.src || '/images/home/agra-taj-mahal.webp';
    const citiesText = (pkg.cities || []).join(', ');
    const tierPrices = Array.isArray(pkg.tiers) && pkg.tiers.length
      ? pkg.tiers.map((t) => Number(t.priceINR)).filter((n) => Number.isFinite(n) && n > 0)
      : [];
    const basePrice = Number(pkg.priceINR) || 0;
    const offerSchema = tierPrices.length > 1
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: Math.min(...tierPrices),
          highPrice: Math.max(...tierPrices),
          offerCount: tierPrices.length,
          availability: 'https://schema.org/InStock',
          url: resolveAbsoluteUrl(pkgUrlPath)
        }
      : basePrice > 0
        ? {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: basePrice,
            availability: 'https://schema.org/InStock',
            url: resolveAbsoluteUrl(pkgUrlPath)
          }
        : undefined;

    const breadcrumbItems = [
      { name: 'Home', path: '/' },
      { name: 'Packages', path: '/packages' },
      ...(pkg.state ? [{ name: pkgStateName, path: `/explore/${pkg.state}` }] : []),
      { name: pkg.title, path: pkgUrlPath }
    ];

    const shortDuration = String(pkg.duration || '').split('(')[0].trim();
    const shortTitle = String(pkg.title || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || pkg.title;
    updatePageMeta({
      title: formatSeoTitle(`${shortTitle}${shortDuration ? ` (${shortDuration})` : ''}`, { fallback: shortTitle }),
      description: `Book ${shortTitle}${shortDuration ? ` (${shortDuration})` : ''}${citiesText ? ` covering ${citiesText}` : ''} with private AC car, chauffeur & fuel${basePrice > 0 ? ` from ₹${basePrice.toLocaleString('en-IN')}` : ''}.`,
      canonicalPath: pkgUrlPath,
      robots: 'index, follow',
      image: pkgImage,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema(breadcrumbItems),
          {
            '@type': 'TouristTrip',
            name: pkg.title,
            description: `${pkg.title} (${pkg.duration}) — ${pkg.routeSummary || citiesText}. ${pkg.hotelInfo || ''}`.trim(),
            url: resolveAbsoluteUrl(pkgUrlPath),
            image: resolveAbsoluteUrl(pkgImage),
            touristType: pkg.category || 'Private Tour',
            itinerary: {
              '@type': 'ItemList',
              itemListElement: (pkg.cities || []).map((cityName, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: cityName
              }))
            },
            ...(offerSchema ? { offers: offerSchema } : {})
          }
        ].filter(Boolean)
      }
    });
  }, [loading, notFound, pkg, stateDisplayNames]);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <LoadingSkeletonGrid count={2} columns={2} />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <ApiErrorState message={error} onRetry={loadPackage} />
        </div>
      </section>
    );
  }

  if (notFound || !pkg) {
    return (
      <div className="container section">
        <h1>Package not found</h1>
        <p className="muted">This tour package may have moved or is currently unavailable.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link className="btn btn-primary" to="/packages">Back to Packages</Link>
          <Link className="btn btn-outline" to="/explore">Explore India Destinations</Link>
        </div>
      </div>
    );
  }

  const tiers = Array.isArray(pkg.tiers) ? pkg.tiers : [];
  const activeTier = tiers.length
    ? tiers.find((t) => String(t.key || t.label).toLowerCase() === String(selectedTierKey).toLowerCase()) || tiers[0]
    : null;
  const activePriceINR = activeTier ? activeTier.priceINR : pkg.priceINR;
  const activeVehicleLabel = activeTier ? activeTier.vehicle : pkg.vehicle;
  const activeHotelLabel = activeTier ? activeTier.hotel : pkg.hotelInfo;
  const pkgStateName = stateDisplayNames[pkg.state] || pkg.state;
  const pkgCityTrail = (pkg.cities || []).join(' → ');
  const pkgOverviewCopy = [
    `This ${pkg.duration} ${String(pkg.category || 'private').toLowerCase()} journey focuses on ${pkg.routeSummary || pkgCityTrail || pkgStateName}.`,
    pkg.arrival && pkg.departure
      ? `Arrivals start in ${pkg.arrival} and conclude at ${pkg.departure}.`
      : pkgStateName
        ? `Operated across ${pkgStateName} with a dedicated private AC vehicle (${activeVehicleLabel}) and English-conversant chauffeur.`
        : '',
    tiers.length > 1
      ? `Compare ${tiers.length} configurable tiers (${tiers.map((tItem) => tItem.label).join(' / ')}) with stays arranged per selection or tailor your stops.`
      : (pkg.highlights?.[0] ? `Highlight focus: ${pkg.highlights[0]}.` : `Flexible arrangement: ${activeHotelLabel}.`)
  ].filter(Boolean).join(' ');

  const isInteractiveShowcase =
    pkg.slug === 'golden-triangle-classic' ||
    pkg.slug === 'delhi-vrindavan-mathura-agra-2d1n';
  const heroImage = pkg.heroImage || pkg.images?.[0]?.src || '';
  const daysMatch = (pkg.duration || '').match(/(\d+)\s*Day/i);
  const nightsMatch = (pkg.duration || '').match(/(\d+)\s*Night/i);
  const customUrl = buildCustomTripUrl({
    state: stateDisplayNames[pkg.state] || pkg.state,
    cities: (pkg.cities || []).join(', '),
    days: pkg.days || (daysMatch ? Number(daysMatch[1]) : 4),
    nights: pkg.nights ?? (nightsMatch ? Number(nightsMatch[1]) : 0),
    accommodation: resolveAccommodationPreset(activeHotelLabel),
    vehicle: activeVehicleLabel
  });

  const whatsappTierUrl = buildWhatsAppUrl({
    page: `/packages/${pkg.slug}`,
    item: activeTier
      ? `${pkg.title} — ${activeTier.label} (${activeTier.vehicle} · ${activeTier.hotel})`
      : pkg.title,
    currency,
    language
  });

  const whatsappGroupUrl = buildWhatsAppUrl({
    page: `/packages/${pkg.slug}`,
    item: `${pkg.title} — Group Upgrade (3–4 / 5–7 / Tempo Traveller / 35+ Coach)`,
    currency,
    language
  });

  const handleBookOnline = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/packages/${pkg.slug}`);
      return;
    }
    setBookingBusy(true);
    setBookingStatus('');
    try {
      const res = await createBooking({
        bookingType: 'package',
        packageSlug: pkg.slug,
        ...(activeTier ? { packageTier: activeTier.key || activeTier.label } : {}),
        preferredCurrency: currency
      });
      const bk = res?.data?.data?.booking || res?.data?.booking;
      setBookingStatus(`Booking request ${bk?.bookingNumber || ''} created! View it anytime in My Bookings.`);
    } catch (err) {
      setBookingStatus(err?.response?.data?.message || 'Unable to create booking right now.');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <nav className="pkg-breadcrumb" aria-label="Breadcrumbs">
          <ol className="breadcrumb-list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/packages">Packages</Link></li>
            {pkg.state && (
              <li><Link to={`/explore/${pkg.state}`}>{stateDisplayNames[pkg.state] || pkg.state}</Link></li>
            )}
            <li><span aria-current="page">{pkg.title}</span></li>
          </ol>
        </nav>

        {isInteractiveShowcase ? (
          <div className="gt-page-hero-wrap">
            <GoldenTriangleShowcase
              pkg={pkg}
              mode="page"
              onBookOnline={handleBookOnline}
              bookingBusy={bookingBusy}
              bookingStatus={bookingStatus}
            />
          </div>
        ) : (
          <div className="pkg-detail-hero">
            {heroImage && (
              <div className="pkg-detail-photo">
                <img
                  src={heroImage}
                  alt={`${pkg.title}${pkg.cities?.length ? ` — ${pkg.cities.slice(0, 3).join(', ')} private chauffeur tour` : ''}`}
                  width={800}
                  height={450}
                  fetchpriority="high"
                  decoding="async"
                />
              </div>
            )}
            <div className="pkg-detail-summary">
              <span className="badge">{pkg.category} • {pkg.duration}</span>
              <h1>{pkg.title}</h1>
              <p className="muted">{pkg.routeSummary ? `Route: ${pkg.routeSummary}` : `Cities: ${(pkg.cities || []).join(' → ')}`} | {activeVehicleLabel}</p>
              <p style={{ margin: '0.45rem 0 0.85rem', lineHeight: 1.55 }}>{pkgOverviewCopy}</p>

              {(pkg.arrival || pkg.departure || pkg.snapshot) && (
                <div className="pkg-meta-facts">
                  {pkg.arrival && <span><PlaneLanding size={14} /> <strong>Arrival:</strong> {pkg.arrival}</span>}
                  {pkg.departure && <span><PlaneTakeoff size={14} /> <strong>Departure:</strong> {pkg.departure}</span>}
                  {pkg.snapshot && <span><Compass size={14} /> <strong>Snapshot:</strong> {pkg.snapshot}</span>}
                </div>
              )}

              {Array.isArray(pkg.highlights) && pkg.highlights.length > 0 && (
                <ul className="pkg-highlights-grid">
                  {pkg.highlights.map((hl) => (
                    <li key={hl}><CheckCircle2 size={14} /> <span>{hl}</span></li>
                  ))}
                </ul>
              )}

              <PackageTierPreview
                pkg={pkg}
                variant="selector"
                selectedTierKey={activeTier?.key || activeTier?.label}
                onSelectTier={(tier) => setSelectedTierKey(tier.key || tier.label)}
              />

              <p className="muted">{activeHotelLabel}</p>
              <div className="pkg-fare-heading" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '0.4rem' }}>
                <span>{activeTier ? `${activeTier.label} Total Fare:` : 'Indicative Starting Fare:'}</span>
                <PriceWithUsd amount={activePriceINR} className="price-dual-heading" />
              </div>
              <p className="muted">{activeTier ? `${activeTier.guestScope} · ${activeTier.vehicle}` : pkg.priceBasis}</p>

              {pkg.groupUpgrade && (
                <div className="pkg-group-upgrade-note">
                  <Users size={15} />
                  <span><strong>Group Upgrade:</strong> {pkg.groupUpgrade}</span>
                  <a href={whatsappGroupUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-sm">
                    <WhatsAppIcon size={14} /> Quote Group
                  </a>
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={bookingBusy}
                  onClick={handleBookOnline}
                >
                  {bookingBusy ? 'Creating Booking…' : activeTier ? `Book ${activeTier.label} Online` : 'Book Online'}
                </button>
                <Link to={customUrl} className="btn btn-outline">Customize This Trip <ArrowRight size={15} /></Link>
                <a href={whatsappTierUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                  <WhatsAppIcon size={15} /> Request WhatsApp Quote
                </a>
              </div>
              {bookingStatus && (
                <p style={{ marginTop: 10, fontWeight: 600 }}>
                  {bookingStatus} <Link to="/my-bookings" style={{ textDecoration: 'underline' }}>Go to My Bookings</Link>
                </p>
              )}
            </div>
          </div>
        )}

        <PackageItineraryDetails pkg={pkg} variant="page" />

        <aside className="city-stay-box" style={{ marginTop: '2rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; DESTINATION GUIDES, FLEET &amp; POLICIES</span>
            <h2>Explore Connected Guides &amp; Booking Terms for {pkg.title}</h2>
            <p className="muted">
              Review all inclusions and exclusions listed above, explore local sightseeing details{pkgStateName ? ` in ${pkgStateName}` : ''}, or adjust pickup dates, vehicle class, and hotel stays before confirming under our{' '}
              <Link to="/policies/booking" style={{ textDecoration: 'underline' }}>Booking Policy</Link> and <Link to="/policies/cancellation" style={{ textDecoration: 'underline' }}>Cancellation Policy</Link>.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {pkg.state && (
              <Link to={`/explore/${pkg.state}`} className="btn btn-outline">Explore {pkgStateName} Guide</Link>
            )}
            <Link to="/fleet" className="btn btn-outline">Compare Chauffeur Fleet</Link>
            <Link to={`/book-a-ride${pkg.state ? `?state=${encodeURIComponent(pkg.state)}` : ''}`} className="btn btn-outline">Outstation Cab Rates</Link>
            <Link to={customUrl} className="btn btn-primary">Tailor This Itinerary <ArrowRight size={15} /></Link>
          </div>
        </aside>

        <div style={{ marginTop: '2.25rem' }}>
          <SawariyaStandardBanner pagePath={`/packages/${pkg.slug}`} pkgTitle={pkg.title} />
        </div>
      </div>
    </section>
  );
}
