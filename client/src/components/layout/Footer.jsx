import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Phone, MessageCircle, ArrowUp } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setShowTop(window.scrollY > 300);
    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  return (
    <>
      <footer className="footer">
        <div className="container grid-4">
          <div>
            <Link className="footer-brand" to="/"><BrandLogo variant="dark" /></Link>
            <p className="footer-intro">Private chauffeur tours, car rentals and airport transfers from Jaipur, Rajasthan.</p>
            <p style={{ fontSize: '0.88rem' }}>Legal Name: Sawariya Tour & Travel</p>
            <p style={{ fontSize: '0.88rem' }}>Base: Jaipur, Rajasthan, India</p>
            <p style={{ fontSize: '0.88rem' }}>Phone / WhatsApp: 7374817474, 8561997438</p>
            <p style={{ fontSize: '0.8rem', opacity: 0.75 }}>
              Indicative foreign currency prices are estimates. Final confirmation & settlement can be reviewed in INR.
            </p>
          </div>
          <div>
            <h4>Top Destinations</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/explore/rajasthan">Rajasthan Tours</Link></li>
              <li><Link to="/explore/rajasthan/jaipur">Jaipur Sightseeing</Link></li>
              <li><Link to="/explore/delhi">Delhi / NCR Gateway</Link></li>
              <li><Link to="/explore/uttar-pradesh">Uttar Pradesh Heritage</Link></li>
              <li><Link to="/explore/kerala">Kerala Backwaters</Link></li>
            </ul>
          </div>
          <div>
            <h4>Core Services</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/packages">Fixed Tour Packages</Link></li>
              <li><Link to="/custom-trip">Custom Trip Builder</Link></li>
              <li><Link to="/fleet">Vehicle Rental / Fleet</Link></li>
              <li><Link to="/book-a-ride">Airport & Outstation Cab</Link></li>
              <li><Link to="/my-bookings">My Bookings</Link></li>
            </ul>
          </div>
          <div>
            <h4>Policies & Support</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/policies/terms">Terms & Conditions</Link></li>
              <li><Link to="/policies/privacy">Privacy Policy</Link></li>
              <li><Link to="/policies/cancellation">Cancellation Policy</Link></li>
              <li><Link to="/policies/refund">Refund Policy</Link></li>
              <li><Link to="/policies/payment">Payment Policy</Link></li>
              <li><Link to="/policies/booking">Booking Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="container" style={{ borderTop: '1px solid #2b2b2b', marginTop: '2rem', paddingTop: '1rem', fontSize: '0.8rem', textAlign: 'center' }}>
          © {new Date().getFullYear()} Sawariya Tours and Travels (SawariyaToursTravels.in). All rights reserved.
        </div>
      </footer>

      <a href="tel:7374817474" className="float-call" aria-label="Call Sawariya Tours and Travels">
        <Phone size={22} />
      </a>
      <a
        href={buildWhatsAppUrl({ page: window.location.pathname, currency, language })}
        target="_blank"
        rel="noreferrer"
        className="float-wa"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle size={22} />
      </a>
      <button className={`float-top ${showTop ? 'float-top-visible' : ''}`} aria-label="Scroll to top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} tabIndex={showTop ? 0 : -1}>
        <ArrowUp size={20} />
      </button>
    </>
  );
}
