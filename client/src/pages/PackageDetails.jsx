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
  const { formatPrice, formatUsd, currency } = useCurrency();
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
        <h2>Package not found</h2>
        <p className="muted">This tour package may have moved or is currently unavailable.</p>
        <Link className="btn btn-primary" to="/packages">Back to Packages</Link>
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

  const isInteractiveShowcase =
    pkg.slug === 'golden-triangle-classic' ||
    pkg.slug === 'delhi-vrindavan-mathura-agra-2d1n';
  const heroImage = pkg.heroImage || pkg.images?.[0]?.src || '';
  const daysMatch = (pkg.duration || '').match(/(\d+)\s*Day/i);
  const nightsMatch = (pkg.duration || '').match(/(\d+)\s*Night/i);
  const pkgDays = Math.max(1, Number(pkg.days || (daysMatch ? daysMatch[1] : 1)));
  const waivedBataINR = pkgDays * 300;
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
        <div style={{ marginBottom: '1rem', fontSize: '0.82rem', color: 'var(--theme-muted)' }}>
          <Link to="/packages">Packages</Link> / <span>{pkg.title}</span>
        </div>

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
                <img src={heroImage} alt={pkg.title} />
              </div>
            )}
            <div className="pkg-detail-summary">
              <span className="badge">{pkg.category} • {pkg.duration}</span>
              <h1>{pkg.title}</h1>
              <p className="muted">{pkg.routeSummary ? `Route: ${pkg.routeSummary}` : `Cities: ${(pkg.cities || []).join(' → ')}`} | {activeVehicleLabel}</p>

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
              <h2 style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '0.4rem' }}>
                <span>{activeTier ? `${activeTier.label} Total Fare:` : 'Indicative Starting Fare:'}</span>
                <PriceWithUsd amount={activePriceINR} className="price-dual-heading" />
              </h2>
              <p className="muted">{activeTier ? `${activeTier.guestScope} · ${activeTier.vehicle}` : pkg.priceBasis}</p>
              <div className="pkg-waived-line">
                Chauffeur Highway Allowance ({pkgDays}D): <del>{formatPrice(waivedBataINR)}</del>{' '}
                <strong>Free ({formatPrice(0)})</strong>{' '}
                <span className="pkg-waived-usd">(<del>{formatUsd(waivedBataINR)}</del> · {formatUsd(0)})</span>
              </div>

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

        <div style={{ marginTop: '2.25rem' }}>
          <SawariyaStandardBanner pagePath={`/packages/${pkg.slug}`} pkgTitle={pkg.title} />
        </div>
      </div>
    </section>
  );
}
