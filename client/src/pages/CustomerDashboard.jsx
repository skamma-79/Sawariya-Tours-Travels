import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarDays, CheckCircle2, Heart, LogIn, LogOut, Phone, Search, Star, XCircle } from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../context/CatalogContext';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { cancelBooking, createBooking, fetchMyBookings, submitReview } from '../services/api';
import { countMeaningfulWords, createReviewIdempotencyKey, REVIEW_MESSAGE_MAX, REVIEW_MIN_WORDS, SERVICE_TYPE_OPTIONS, validateReviewForm } from '../utils/reviewValidation';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PriceWithUsd from '../components/common/PriceWithUsd';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { updatePageMeta } from '../utils/seo';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth();
  const { packages } = useCatalog();
  const { currency, formatPrice } = useCurrency();
  const { language } = useLanguage();

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [confirmCancelId, setConfirmCancelId] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [actionBusyId, setActionBusyId] = useState('');

  const [bookingRef, setBookingRef] = useState('');
  const [contact, setContact] = useState('');
  const [statusResult, setStatusResult] = useState(null);

  const [reviewForm, setReviewForm] = useState({ customerName: '', serviceType: 'Private Chauffeur Tour', city: '', country: '', rating: '', reviewText: '', bookingNumber: '' });
  const [reviewStatus, setReviewStatus] = useState({ message: '', isError: false });
  const [reviewBusy, setReviewBusy] = useState(false);

  useEffect(() => {
    updatePageMeta({
      title: 'My Bookings & Shortlist | Sawariya Tours and Travels',
      description: 'Track your confirmed chauffeur bookings, check quote status, and submit verified guest reviews.',
      canonicalPath: '/my-bookings',
      robots: 'noindex, nofollow'
    });
  }, []);

  const loadBookings = useCallback(async () => {
    if (!isAuthenticated) {
      setBookings([]);
      setBookingsLoading(false);
      return;
    }
    setBookingsLoading(true);
    setBookingsError('');
    try {
      const res = await fetchMyBookings();
      const items = res?.data?.data?.items || res?.data?.items || [];
      setBookings(items);
    } catch (err) {
      setBookings([]);
      setBookingsError(err?.response?.data?.message || 'Unable to load your bookings right now.');
    } finally {
      setBookingsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      loadBookings();
    }
  }, [authLoading, loadBookings]);

  const savedSlugs = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('stt_wishlist') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();
  const savedPackages = savedSlugs.map((slug) => packages.find((p) => p.slug === slug)).filter(Boolean);

  const handleBookPackage = async (pkg) => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/my-bookings`);
      return;
    }
    setActionBusyId(pkg.slug);
    setActionMsg('');
    try {
      const res = await createBooking({
        bookingType: 'package',
        packageSlug: pkg.slug,
        preferredCurrency: currency
      });
      const created = res?.data?.data?.booking || res?.data?.booking;
      setActionMsg(`Booking ${created?.bookingNumber || ''} requested cleanly. Our desk will confirm soon.`);
      loadBookings();
    } catch (err) {
      setActionMsg(err?.response?.data?.message || 'Unable to create booking right now.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleCancelBooking = async (bookingId) => {
    setActionBusyId(bookingId);
    setActionMsg('');
    try {
      await cancelBooking(bookingId, { reason: 'Cancelled by guest from My Bookings' });
      setConfirmCancelId('');
      setActionMsg('Booking cancelled successfully.');
      loadBookings();
    } catch (err) {
      setActionMsg(err?.response?.data?.message || 'Unable to cancel booking.');
    } finally {
      setActionBusyId('');
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (reviewBusy) return;
    const candidateName = (reviewForm.customerName || user?.name || '').trim();
    const check = validateReviewForm({
      customerName: candidateName,
      rating: Number(reviewForm.rating),
      reviewText: reviewForm.reviewText,
      city: reviewForm.city,
      country: reviewForm.country,
      customerEmail: user?.email || ''
    });
    if (!check.valid) {
      const firstErr = Object.values(check.errors)[0] || 'Please review all required fields.';
      setReviewStatus({ message: firstErr, isError: true });
      return;
    }

    setReviewBusy(true);
    setReviewStatus({ message: 'Submitting…', isError: false });
    try {
      await submitReview({
        customerName: candidateName,
        city: reviewForm.city.trim(),
        country: reviewForm.country.trim(),
        serviceType: reviewForm.serviceType,
        rating: Number(reviewForm.rating),
        reviewText: reviewForm.reviewText.trim(),
        ...(user?.email ? { customerEmail: user.email } : {}),
        ...(reviewForm.bookingNumber.trim() ? { bookingNumber: reviewForm.bookingNumber.trim() } : {})
      }, createReviewIdempotencyKey());
      setReviewStatus({
        message: 'Thank you! Your review has been submitted and is pending admin moderation.',
        isError: false
      });
      setReviewForm({ customerName: user?.name || '', serviceType: 'Private Chauffeur Tour', city: '', country: '', rating: '', reviewText: '', bookingNumber: '' });
    } catch (err) {
      setReviewStatus({
        message: err?.response?.data?.message || 'Unable to submit review right now.',
        isError: true
      });
    } finally {
      setReviewBusy(false);
    }
  };

  const handleCheckStatus = (event) => {
    event.preventDefault();
    const cleanRef = bookingRef.trim().toUpperCase();
    const cleanContact = contact.trim();
    if (!cleanRef || !cleanContact) return;

    setStatusResult({
      reference: cleanRef,
      contact: cleanContact,
      whatsappUrl: buildWhatsAppUrl({
        page: '/my-bookings',
        item: `Booking Status Check (${cleanRef})`,
        currency,
        language,
        message: `Please share the latest status for my booking reference ${cleanRef} (Contact: ${cleanContact}).`
      })
    });
  };

  return (
    <section className="section">
      <div className="container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span className="section-kicker">— BOOKINGS, STATUS &amp; SHORTLIST</span>
            <h1>My Bookings</h1>
            <p className="muted" style={{ maxWidth: 680 }}>
              {isAuthenticated
                ? `Signed in as ${user?.name || user?.email}. Track server-verified bookings, status updates, and trip feedback below.`
                : 'Sign in to track your online bookings and manage trips, or use the quick reference check and shortlist below.'}
            </p>
          </div>
          <div>
            {isAuthenticated ? (
              <button type="button" className="btn btn-outline" onClick={logout}>
                <LogOut size={15} /> Sign Out
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <Link to="/login?redirect=/my-bookings" className="btn btn-primary">
                  <LogIn size={15} /> Sign In
                </Link>
                <Link to="/register?redirect=/my-bookings" className="btn btn-outline">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {actionMsg && (
          <div style={{ marginTop: '1rem', padding: '0.85rem 1rem', borderRadius: 10, background: 'var(--theme-secondary)', fontWeight: 600 }}>
            {actionMsg}
          </div>
        )}

        {isAuthenticated && (
          <div style={{ marginTop: '1.5rem' }}>
            {bookingsLoading ? (
              <LoadingSkeletonGrid count={2} columns={2} compact />
            ) : bookingsError ? (
              <ApiErrorState message={bookingsError} onRetry={loadBookings} />
            ) : bookings.length === 0 ? (
              <EmptyCatalogState
                title="No bookings yet"
                description="Explore tour packages or build a custom trip to submit your first booking request."
                action={<Link to="/packages" className="btn btn-primary">Explore Packages</Link>}
              />
            ) : (
              <div className="grid-2">
                {bookings.map((b) => {
                  const canCancel = b.bookingStatus !== 'Cancelled' && b.bookingStatus !== 'Completed';
                  return (
                    <article className="card" key={b._id || b.bookingNumber}>
                      <div className="card-body">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          <span className="badge">{b.bookingNumber}</span>
                          <span className="badge" style={{ background: b.bookingStatus === 'Cancelled' ? '#fee2e2' : 'var(--theme-secondary)', color: b.bookingStatus === 'Cancelled' ? '#991b1b' : 'var(--theme-primary)' }}>
                            {b.bookingStatus}
                          </span>
                        </div>
                        <h2 style={{ fontSize: '1.15rem' }}>{b.packageTitle || b.routeSlug || b.bookingType || 'Private Tour Booking'}</h2>
                        <p className="muted" style={{ fontSize: '0.86rem' }}>
                          {b.vehicleName && <span>Vehicle: {b.vehicleName} · </span>}
                          {b.pickupCity && <span>Pickup: {b.pickupCity} · </span>}
                          Payment: <strong>{b.paymentStatus}</strong>
                        </p>
                        {b.pickupDate && (
                          <p className="muted" style={{ fontSize: '0.82rem' }}>
                            <CalendarDays size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                            Travel Date: {b.pickupDate}
                          </p>
                        )}
                        <div style={{ margin: '0.8rem 0', fontSize: '1.1rem', color: 'var(--theme-primary)' }}>
                          <PriceWithUsd amount={b.finalAmountINR} className="price-dual-pkgcard" />
                        </div>

                        {canCancel && (
                          confirmCancelId === (b._id || b.bookingNumber) ? (
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                              <button
                                type="button"
                                className="btn btn-primary"
                                disabled={actionBusyId === (b._id || b.bookingNumber)}
                                onClick={() => handleCancelBooking(b._id || b.bookingNumber)}
                              >
                                Confirm Cancel
                              </button>
                              <button type="button" className="btn btn-outline" onClick={() => setConfirmCancelId('')}>
                                Keep Booking
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline"
                              onClick={() => setConfirmCancelId(b._id || b.bookingNumber)}
                            >
                              <XCircle size={15} /> Cancel Booking
                            </button>
                          )
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="grid-2" style={{ marginTop: '1.75rem', alignItems: 'start' }}>
          <form className="card" onSubmit={handleCheckStatus}>
            <div className="card-body">
              <h2 style={{ fontSize: '1.15rem' }}><Search size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Quick Reference Inquiry</h2>
              <p className="muted" style={{ fontSize: '0.86rem' }}>
                Enter your booking or quote reference ID for an instant WhatsApp status check with our Jaipur dispatch desk.
              </p>
              <div className="form-group">
                <label className="label" htmlFor="booking-ref-input">Booking / Quote Reference ID</label>
                <input
                  id="booking-ref-input"
                  className="input"
                  required
                  placeholder="e.g. STT-BK-2026-1042"
                  value={bookingRef}
                  onChange={(e) => setBookingRef(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="label" htmlFor="booking-contact-input">Registered Phone or Email</label>
                <input
                  id="booking-contact-input"
                  className="input"
                  required
                  placeholder="e.g. +91 98765 43210 or name@email.com"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Check Status <ArrowRight size={15} />
              </button>

              {statusResult && (
                <div style={{ marginTop: '1.25rem', padding: '1rem', borderRadius: 12, background: 'var(--theme-secondary)', border: '1px solid var(--theme-border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--theme-primary)' }}>
                    <CheckCircle2 size={18} /> Reference {statusResult.reference} ready
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: '0.75rem' }}>
                    <a href={statusResult.whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                      <WhatsAppIcon size={16} /> Check on WhatsApp
                    </a>
                    <a href="tel:7374817474" className="btn btn-outline">
                      <Phone size={15} /> Call +91 7374817474
                    </a>
                  </div>
                </div>
              )}
            </div>
          </form>

          <div className="card">
            <div className="card-body">
              <h2 style={{ fontSize: '1.15rem' }}><Heart size={18} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--theme-accent)' }} />Saved Trips Shortlist ({savedPackages.length})</h2>
              {savedPackages.length ? (
                <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
                  {savedPackages.map((pkg) => (
                    <div
                      key={pkg.slug}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '0.75rem 0.9rem', borderRadius: 10, border: '1px solid var(--theme-border)', flexWrap: 'wrap' }}
                    >
                      <Link to={`/packages/${pkg.slug}`}>
                        <strong style={{ display: 'block', fontSize: '0.92rem' }}>{pkg.title}</strong>
                        <small className="muted">{pkg.duration} · {pkg.cities.join(' → ')}</small>
                      </Link>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={actionBusyId === pkg.slug}
                        onClick={() => handleBookPackage(pkg)}
                        style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
                      >
                        {actionBusyId === pkg.slug ? 'Booking…' : 'Book Online'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted" style={{ fontSize: '0.88rem' }}>
                  No saved packages yet. Tap the heart icon on any tour package to shortlist trips here.
                </p>
              )}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: '1.15rem' }}>
                <Link to="/packages" className="btn btn-primary">Explore Packages</Link>
                <Link to="/custom-trip" className="btn btn-outline">Build Custom Trip</Link>
              </div>
            </div>
          </div>
        </div>

        {isAuthenticated && (
          <form className="card" style={{ marginTop: '1.75rem' }} onSubmit={handleSubmitReview} noValidate>
            <div className="card-body">
              <h2 style={{ fontSize: '1.15rem' }}><Star size={17} style={{ verticalAlign: '-2px', marginRight: 6 }} />Share Guest Feedback</h2>
              <p className="muted" style={{ fontSize: '0.86rem' }}>
                Completed a trip with Sawariya Tours and Travels? Share your review (published only after admin moderation).
              </p>
              <div className="grid-3" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="label" htmlFor="rev-name">Full Name *</label>
                  <input id="rev-name" className="input" required maxLength={80} placeholder={user?.name || 'Your full name'} value={reviewForm.customerName || user?.name || ''} onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="rev-trip">Service / Trip Type</label>
                  <select id="rev-trip" className="select" value={reviewForm.serviceType} onChange={(e) => setReviewForm({ ...reviewForm, serviceType: e.target.value })}>
                    {SERVICE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="rev-rating">Star Rating *</label>
                  <select id="rev-rating" required className="select" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}>
                    <option value="">Select 1–5 stars</option>
                    <option value={5}>5 Stars — Exceptional</option>
                    <option value={4}>4 Stars — Very Good</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Fair</option>
                    <option value={1}>1 Star — Poor</option>
                  </select>
                </div>
              </div>
              <div className="grid-3" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="label" htmlFor="rev-city">City (Optional)</label>
                  <input id="rev-city" className="input" maxLength={80} placeholder="e.g. Mumbai" value={reviewForm.city} onChange={(e) => setReviewForm({ ...reviewForm, city: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="rev-country">Country (Optional)</label>
                  <input id="rev-country" className="input" maxLength={80} placeholder="e.g. India" value={reviewForm.country} onChange={(e) => setReviewForm({ ...reviewForm, country: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="label" htmlFor="rev-booking">Booking Reference (Optional)</label>
                  <input id="rev-booking" className="input" maxLength={40} placeholder="e.g. STT-BK-2026-..." value={reviewForm.bookingNumber} onChange={(e) => setReviewForm({ ...reviewForm, bookingNumber: e.target.value })} />
                </div>
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <label className="label" htmlFor="rev-text" style={{ marginBottom: 4 }}>Your Experience *</label>
                  <small className="muted">{countMeaningfulWords(reviewForm.reviewText)}/{REVIEW_MIN_WORDS} min words · {reviewForm.reviewText.length}/{REVIEW_MESSAGE_MAX}</small>
                </div>
                <textarea id="rev-text" required maxLength={REVIEW_MESSAGE_MAX} rows={3} className="textarea" placeholder="Tell future travellers about your chauffeur, car comfort & route..." value={reviewForm.reviewText} onChange={(e) => setReviewForm({ ...reviewForm, reviewText: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" disabled={reviewBusy}>
                {reviewBusy ? 'Submitting…' : 'Submit Review'}
              </button>
              {reviewStatus?.message && (
                <p role="status" style={{ marginTop: 10, fontWeight: 600, color: reviewStatus.isError ? '#991b1b' : '#166534' }}>
                  {reviewStatus.message}
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
