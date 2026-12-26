import { Link, useLocation } from 'react-router-dom';
import { CarFront, Send } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function MobileBottomBar() {
  const { pathname, hash } = useLocation();
  const { t } = useLanguage();

  const isInquiryActive = pathname === '/contact' || (pathname === '/about' && hash === '#send-inquiry');
  const isRideActive = pathname === '/book-a-ride' || pathname === '/fleet';

  return (
    <nav className="mobile-bottom-bar" aria-label="Mobile quick actions">
      <Link
        to="/contact#send-inquiry"
        className={`mobile-dock-item mobile-dock-secondary ${isInquiryActive ? 'is-active' : ''}`}
        aria-current={isInquiryActive ? 'page' : undefined}
      >
        <Send size={17} aria-hidden="true" />
        <span>{t('mobileBar.sendInquiry', 'Send Inquiry')}</span>
      </Link>

      <Link
        to="/book-a-ride"
        className={`mobile-dock-item mobile-dock-primary ${isRideActive ? 'is-active' : ''}`}
        aria-current={isRideActive ? 'page' : undefined}
      >
        <CarFront size={18} aria-hidden="true" />
        <span>{t('mobileBar.bookRide', 'Book a Ride')}</span>
      </Link>
    </nav>
  );
}
