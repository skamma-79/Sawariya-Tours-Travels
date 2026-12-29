import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { createBooking, fetchPackageBySlug } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { normalizePackage, useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl } from '../utils/customTrip';
import { useCurrency } from '../context/CurrencyContext';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';
import { ApiErrorState, LoadingSkeletonGrid } from '../components/common/AsyncState';

export default function PackageDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { formatPrice, currency } = useCurrency();
  const { stateDisplayNames } = useCatalog();
  const [pkg, setPkg] = useState(null);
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
    accommodation: pkg.hotelInfo?.startsWith('No hotel') ? 'No hotel required' : 'Standard Stay',
    preferences: `Interested in customizing: ${pkg.title}`
  });

  const handleBookOnline = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/packages/${pkg.slug}`);
      return;
    }
    setBookingBusy(true);
    setBookingStatus('');
    try {
      const res = await createBooking({ bookingType: 'package', packageSlug: pkg.slug, preferredCurrency: currency });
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
              <p className="muted">Cities: {(pkg.cities || []).join(' → ')} | Vehicle: {pkg.vehicle}</p>
              <p className="muted">{pkg.hotelInfo}</p>
              <h2>Indicative Starting Fare: {formatPrice(pkg.priceINR)}</h2>
              <p className="muted">{pkg.priceBasis}</p>
              <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={bookingBusy}
                  onClick={handleBookOnline}
                >
                  {bookingBusy ? 'Creating Booking…' : 'Book Online'}
                </button>
                <Link to={customUrl} className="btn btn-outline">Customize This Trip <ArrowRight size={15} /></Link>
                <Link to="/contact" className="btn btn-outline">Request Final Quote</Link>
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
      </div>
    </section>
  );
}
