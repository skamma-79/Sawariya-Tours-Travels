import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Heart, Phone, Search } from 'lucide-react';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { PACKAGES } from '../data/catalog';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export default function CustomerDashboard() {
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const [bookingRef, setBookingRef] = useState('');
  const [contact, setContact] = useState('');
  const [statusResult, setStatusResult] = useState(null);

  const savedSlugs = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('stt_wishlist') || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();
  const savedPackages = savedSlugs.map((slug) => PACKAGES.find((p) => p.slug === slug)).filter(Boolean);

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
        <span className="section-kicker">— BOOKING STATUS &amp; SHORTLIST</span>
        <h1>My Bookings</h1>
        <p className="muted" style={{ maxWidth: 680 }}>
          Check your booking or quotation status directly with our Jaipur dispatch desk. Self-service portal login &amp; downloadable GST invoices will arrive in Phase 3.
        </p>

        <div className="grid-2" style={{ marginTop: '1.75rem', alignItems: 'start' }}>
          <form className="card" onSubmit={handleCheckStatus}>
            <div className="card-body">
              <h3><Search size={18} style={{ verticalAlign: '-3px', marginRight: 6 }} />Check Booking Status</h3>
              <p className="muted" style={{ fontSize: '0.86rem' }}>
                Enter your booking or quote reference ID along with the phone number or email used at enquiry time.
              </p>
              <div className="form-group">
                <label className="label" htmlFor="booking-ref-input">Booking / Quote Reference ID</label>
                <input
                  id="booking-ref-input"
                  className="input"
                  required
                  placeholder="e.g. STT-2026-1042"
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
                    <CheckCircle2 size={18} /> Reference {statusResult.reference} ready for instant lookup
                  </div>
                  <p className="muted" style={{ fontSize: '0.84rem', margin: '0.45rem 0 0.85rem' }}>
                    Online self-service status lookup is being connected for Phase 3. Verify live chauffeur assignment, pickup time, and confirmation status directly with our desk right now:
                  </p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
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
              <h3><Heart size={18} style={{ verticalAlign: '-3px', marginRight: 6, color: 'var(--theme-accent)' }} />Saved Trips Shortlist ({savedPackages.length})</h3>
              {savedPackages.length ? (
                <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.85rem' }}>
                  {savedPackages.map((pkg) => (
                    <Link
                      key={pkg.slug}
                      to={`/packages/${pkg.slug}`}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0.9rem', borderRadius: 10, border: '1px solid var(--theme-border)' }}
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.92rem' }}>{pkg.title}</strong>
                        <small className="muted">{pkg.duration} · {pkg.cities.join(' → ')}</small>
                      </div>
                      <ArrowRight size={16} />
                    </Link>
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
      </div>
    </section>
  );
}
