import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Phone, ArrowUp, ArrowUpRight, Github } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { FOUNDER_PROFILE } from '../../data/brand';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import BrandLogo from './BrandLogo';

export default function Footer() {
  const { currency } = useCurrency();
  const { language, t } = useLanguage();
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
            <p className="footer-intro">{t('footer.intro')}</p>
            <p style={{ fontSize: '0.88rem' }}>{t('brand.legal')} · Since {FOUNDER_PROFILE.foundedYear}</p>
            <p style={{ fontSize: '0.88rem' }}>Founder: {FOUNDER_PROFILE.name} ({FOUNDER_PROFILE.experienceYears} yrs exp.)</p>
            <p style={{ fontSize: '0.88rem' }}>
              Email: <a href={`mailto:${FOUNDER_PROFILE.email}`} style={{ textDecoration: 'underline' }}>{FOUNDER_PROFILE.email}</a>
            </p>
            <p style={{ fontSize: '0.88rem' }}>{t('brand.base')}</p>
            <p style={{ fontSize: '0.88rem' }}>{t('footer.phoneLabel')}: 7374817474, 8561997438</p>
            <p style={{ fontSize: '0.8rem', opacity: 0.75 }}>{t('footer.currencyDisclaimer')}</p>
          </div>
          <div>
            <h2 className="footer-heading">{t('footer.topDestinations')}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/explore">Explore All India States</Link></li>
              <li><Link to="/explore/rajasthan">{t('footer.rajasthanTours')}</Link></li>
              <li><Link to="/explore/rajasthan/jaipur">{t('footer.jaipurSightseeing')}</Link></li>
              <li><Link to="/explore/delhi">{t('footer.delhiGateway')}</Link></li>
              <li><Link to="/explore/uttar-pradesh">{t('footer.upHeritage')}</Link></li>
              <li><Link to="/explore/goa">Goa Coastal Tours</Link></li>
              <li><Link to="/explore/kerala">{t('footer.keralaBackwaters')}</Link></li>
              <li><Link to="/explore/kashmir">Kashmir Valley Tours</Link></li>
              <li><Link to="/explore/himachal-pradesh">Himachal Mountain Tours</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t('footer.coreServices')}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/packages">{t('footer.fixedPackages')}</Link></li>
              <li><Link to="/custom-trip">{t('footer.customTripBuilder')}</Link></li>
              <li><Link to="/fleet">{t('footer.vehicleRental')}</Link></li>
              <li><Link to="/book-a-ride">{t('footer.outstationRides')}</Link></li>
              <li><Link to="/travel-by-mood">{t('nav.travelByMood')}</Link></li>
              <li><Link to="/stories">India Travel Guides</Link></li>
              <li><Link to="/about">About Us</Link></li>
              <li><Link to="/contact">Contact Desk</Link></li>
              <li><Link to="/my-bookings">{t('footer.myBookings')}</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="footer-heading">{t('footer.policiesSupport')}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6, fontSize: '0.88rem' }}>
              <li><Link to="/policies/terms">{t('footer.terms')}</Link></li>
              <li><Link to="/policies/privacy">{t('footer.privacy')}</Link></li>
              <li><Link to="/policies/cancellation">{t('footer.cancellation')}</Link></li>
              <li><Link to="/policies/refund">{t('footer.refund')}</Link></li>
              <li><Link to="/policies/payment">{t('footer.payment')}</Link></li>
              <li><Link to="/policies/booking">{t('footer.bookingPolicy')}</Link></li>
              <li>
                <button
                  type="button"
                  className="footer-link-btn"
                  onClick={() => window.dispatchEvent(new CustomEvent('sawariya:open-promise'))}
                >
                  The Sawariya Promise
                </button>
              </li>
            </ul>
          </div>
        </div>
        <div className="container footer-bottom-bar">
          <span className="footer-rights">© {new Date().getFullYear()} {t('footer.rights')}</span>
          <div className="footer-dev-credit">
            <span>Designed by <strong>Sandeep Kamma</strong></span>
            <a
              href="https://github.com/skamma-79"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Sandeep Kamma on GitHub"
              title="https://github.com/skamma-79"
            >
              <Github size={12} aria-hidden="true" />
              <span>GitHub</span>
              <ArrowUpRight size={11} aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>

      <a href="tel:7374817474" className="float-call" aria-label="Call Sawariya Tour and Travels">
        <Phone size={19} />
      </a>

      <div className="floating-cta-stack" aria-label="Quick contact actions">
        <button
          type="button"
          className={`float-top ${showTop ? 'float-top-visible' : ''}`}
          aria-label="Scroll to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          tabIndex={showTop ? 0 : -1}
        >
          <ArrowUp size={18} />
        </button>
        <a
          href={buildWhatsAppUrl({ page: window.location.pathname, currency, language })}
          target="_blank"
          rel="noreferrer"
          className="float-wa"
          aria-label="Chat on WhatsApp"
        >
          <WhatsAppIcon size={22} />
        </a>
      </div>
    </>
  );
}
