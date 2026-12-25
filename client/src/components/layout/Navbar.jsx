import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Menu, X, ArrowRight } from 'lucide-react';
import { PACKAGES } from '../../data/catalog';
import BrandLogo from './BrandLogo';

export default function Navbar() {
  const [drawer, setDrawer] = useState('');
  const [savedTrips, setSavedTrips] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('stt_wishlist') || '[]');
      if (!Array.isArray(saved)) throw new TypeError('Saved trips data must be a list');
      return saved.filter((slug) => typeof slug === 'string');
    } catch (error) {
      console.error('Unable to read saved trips.', error);
      return [];
    }
  });
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const updateSavedTrips = (event) => {
      setSavedTrips(event.detail || []);
    };
    const updateProgress = () => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0);
    };
    window.addEventListener('stt:wishlist-updated', updateSavedTrips);
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
    return () => {
      window.removeEventListener('stt:wishlist-updated', updateSavedTrips);
      window.removeEventListener('scroll', updateProgress);
    };
  }, []);

  useEffect(() => {
    if (!drawer) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setDrawer('');
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.classList.add('drawer-open');
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('drawer-open');
    };
  }, [drawer]);

  const links = [
    ['Home', '/'], ['Explore India', '/explore'], ['Tour Packages', '/packages'],
    ['Car Rental', '/fleet'], ['Airport Transfers', '/book-a-ride'], ['Outstation Routes', '/book-a-ride'],
    ['Custom Trip Builder', '/custom-trip'], ['Travel by Mood', '/travel-by-mood'], ['Travel Stories', '/stories'],
    ['My Bookings', '/my-bookings'], ['About & Contact', '/about']
  ];
  const savedPackages = savedTrips.map((slug) => PACKAGES.find((pkg) => pkg.slug === slug)).filter(Boolean);

  return (
    <>
      <header className="navbar">
        <div className="scroll-progress" aria-hidden="true"><i style={{ transform: `scaleX(${scrollProgress / 100})` }} /></div>
        <div className="container nav-inner">
          <Link to="/" className="brand-home" aria-label="Sawariya Tours and Travels home"><BrandLogo /></Link>
          <nav className="desktop-nav" aria-label="Primary navigation">
            {[['Home', '/'], ['Explore India', '/explore'], ['Tour Packages', '/packages'], ['Car Rental', '/fleet'], ['Airport Transfers', '/book-a-ride'], ['Outstation Routes', '/book-a-ride'], ['Custom Trip Builder', '/custom-trip'], ['About & Contact', '/about']].map(([label, to], index) => <Link key={`${label}-${index}`} to={to}>{label}</Link>)}
          </nav>
          <div className="nav-actions">
            <button className="nav-icon-button wishlist-header-button" aria-label={`Saved trips, ${savedTrips.length} saved`} onClick={() => setDrawer('wishlist')}><Heart size={20} />{savedTrips.length > 0 && <span className="wishlist-count">{savedTrips.length}</span>}</button>
            <Link to="/custom-trip" className="btn btn-primary nav-plan-button">Plan My Trip</Link>
            <button className="nav-icon-button menu-toggle" aria-label="Open navigation menu" onClick={() => setDrawer('menu')}><Menu size={21} /></button>
          </div>
        </div>
      </header>

      {drawer && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(''); }}>
        <aside className="side-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-heading">
          <div className="drawer-heading"><div><span className="section-kicker">{drawer === 'wishlist' ? 'YOUR SHORTLIST' : 'SAWARIYA JOURNEYS'}</span><h2 id="drawer-heading">{drawer === 'wishlist' ? 'Saved trips' : 'Explore'}</h2></div><button className="nav-icon-button" aria-label="Close drawer" onClick={() => setDrawer('')}><X /></button></div>
          {drawer === 'wishlist' ? <div className="saved-trip-list">{savedPackages.length ? savedPackages.map((pkg) => <Link key={pkg.slug} className="saved-trip-item" to={`/packages/${pkg.slug}`} onClick={() => setDrawer('')}><span><Heart size={17} fill="currentColor" /><strong>{pkg.title}</strong><small>{pkg.duration}</small></span><ArrowRight size={17} /></Link>) : <div className="wishlist-empty"><Heart size={34} /><p>Tap the heart on any tour package to save it here.</p><Link className="btn btn-primary" to="/packages" onClick={() => setDrawer('')}>Explore tour packages</Link></div>}</div> : <nav className="drawer-links" aria-label="Site navigation">{links.map(([label, to], index) => <Link key={`${label}-${index}`} to={to} onClick={() => setDrawer('')}><span>{String(index + 1).padStart(2, '0')}</span>{label}<ArrowRight size={15} /></Link>)}</nav>}
          <div className="drawer-contact"><span>Need help planning?</span><a href="tel:7374817474">+91 73748 17474</a></div>
        </aside>
      </div>}
    </>
  );
}
