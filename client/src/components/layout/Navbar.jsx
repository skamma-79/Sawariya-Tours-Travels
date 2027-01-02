import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, X, ArrowRight, ChevronDown, Trash2 } from 'lucide-react';
import { useCatalog } from '../../context/CatalogContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import BrandLogo from './BrandLogo';
import { buildNavItems } from './navData';

export default function Navbar() {
  const { pathname, search } = useLocation();
  const { vehicles, packages, states, featuredCities, allCities, routes } = useCatalog();
  const { formatPrice, formatUsd } = useCurrency();
  const { language, t } = useLanguage();
  const { setActiveState } = useTheme();
  const [drawer, setDrawer] = useState('');
  const [openMenu, setOpenMenu] = useState('');
  const [expandedDrawerItem, setExpandedDrawerItem] = useState('');
  const closeTimerRef = useRef(null);
  const navRef = useRef(null);
  const progressBarRef = useRef(null);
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

  const navItems = useMemo(
    () => buildNavItems((amt) => `${formatPrice(amt)} · ${formatUsd(amt)}`, t, { vehicles, packages, states, featuredCities, allCities, routes }),
    [formatPrice, formatUsd, language, t, vehicles, packages, states, featuredCities, allCities, routes]
  );

  useEffect(() => {
    const updateSavedTrips = (event) => {
      setSavedTrips(event.detail || []);
    };
    let ticking = false;
    const applyProgress = () => {
      ticking = false;
      const bar = progressBarRef.current;
      if (!bar) return;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollableHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollableHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
    };
    const updateProgress = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(applyProgress);
    };
    window.addEventListener('stt:wishlist-updated', updateSavedTrips);
    window.addEventListener('scroll', updateProgress, { passive: true });
    applyProgress();
    return () => {
      window.removeEventListener('stt:wishlist-updated', updateSavedTrips);
      window.removeEventListener('scroll', updateProgress);
    };
  }, []);

  useEffect(() => {
    setOpenMenu('');
    setDrawer('');
    setExpandedDrawerItem('');
  }, [pathname, search]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpenMenu('');
        setDrawer('');
      }
    };
    const closeOnOutsideClick = (event) => {
      if (navRef.current && !navRef.current.contains(event.target)) {
        setOpenMenu('');
      }
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('mousedown', closeOnOutsideClick);
      window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!drawer) return undefined;
    document.body.classList.add('drawer-open');
    return () => {
      document.body.classList.remove('drawer-open');
    };
  }, [drawer]);

  const handleMenuEnter = (id) => {
    window.clearTimeout(closeTimerRef.current);
    setOpenMenu(id);
  };

  const handleMenuLeave = () => {
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => setOpenMenu(''), 140);
  };

  const handleNavLinkClick = (item) => {
    if (item.stateId) setActiveState(item.stateId);
    setOpenMenu('');
    setDrawer('');
  };

  const isItemActive = (item) => {
    if (item.to === '/') return pathname === '/';
    const prefixes = item.matchPaths || [item.to];
    return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  };

  const savedPackages = savedTrips.map((slug) => packages.find((pkg) => pkg.slug === slug)).filter(Boolean);

  const removeSavedTrip = (slug) => {
    const next = savedTrips.filter((saved) => saved !== slug);
    setSavedTrips(next);
    localStorage.setItem('stt_wishlist', JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('stt:wishlist-updated', { detail: next }));
  };

  const clearSavedTrips = () => {
    setSavedTrips([]);
    localStorage.setItem('stt_wishlist', JSON.stringify([]));
    window.dispatchEvent(new CustomEvent('stt:wishlist-updated', { detail: [] }));
  };

  return (
    <>
      <header className="navbar">
        <div className="scroll-progress" aria-hidden="true"><i ref={progressBarRef} style={{ transform: 'scaleX(0)' }} /></div>
        <div className="container nav-inner">
          <Link to="/" className="brand-home" aria-label="Sawariya Tour and Travels home" data-no-translate><BrandLogo /></Link>

          <nav className="desktop-nav" ref={navRef} aria-label="Primary navigation">
            {navItems.map((item) => {
              const hasDropdown = Boolean(item.columns?.length);
              const isOpen = openMenu === item.id;
              const isActive = isItemActive(item);

              if (!hasDropdown) {
                return (
                  <div key={item.id} className="nav-item">
                    <Link
                      to={item.to}
                      className={`nav-trigger ${isActive ? 'is-active' : ''}`}
                      onClick={() => handleNavLinkClick(item)}
                    >
                      {item.label}
                    </Link>
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  className={`nav-item has-dropdown ${isOpen ? 'is-open' : ''}`}
                  onMouseEnter={() => handleMenuEnter(item.id)}
                  onMouseLeave={handleMenuLeave}
                  onFocus={() => handleMenuEnter(item.id)}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setOpenMenu('');
                    }
                  }}
                >
                  <Link
                    to={item.to}
                    className={`nav-trigger ${isActive ? 'is-active' : ''}`}
                    aria-haspopup="true"
                    aria-expanded={isOpen}
                    onClick={() => handleNavLinkClick(item)}
                  >
                    <span>{item.label}</span>
                    <ChevronDown size={13} className="nav-chevron" aria-hidden="true" />
                  </Link>

                  <div
                    className={`nav-dropdown nav-dropdown-${item.align || 'left'} ${item.wide ? 'nav-dropdown-wide' : 'nav-dropdown-compact'} ${isOpen ? 'is-open' : ''}`}
                    role="region"
                    aria-label={`${item.label} menu`}
                    aria-hidden={!isOpen || undefined}
                  >
                    <div className={`nav-dropdown-grid ${item.columns.length > 1 ? 'cols-2' : 'cols-1'}`}>
                      {item.columns.map((column) => (
                        <div className="nav-dropdown-col" key={column.heading}>
                          <div className="nav-dropdown-heading">{column.heading}</div>
                          <ul className="nav-dropdown-list">
                            {column.items.map((subItem) => (
                              <li key={`${column.heading}-${subItem.label}`}>
                                <Link
                                  to={subItem.to}
                                  className="nav-dropdown-link"
                                  tabIndex={isOpen ? 0 : -1}
                                  onClick={() => handleNavLinkClick(subItem)}
                                >
                                  {subItem.image && (
                                    <img
                                      src={subItem.image}
                                      alt=""
                                      width={46}
                                      height={34}
                                      className="nav-dropdown-thumb"
                                      loading="lazy"
                                      fetchpriority="low"
                                      decoding="async"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="nav-dropdown-copy">
                                    <strong>{subItem.label}</strong>
                                    {subItem.detail && <small>{subItem.detail}</small>}
                                  </span>
                                  <ArrowRight size={13} className="nav-dropdown-arrow" aria-hidden="true" />
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>

                    {item.footerLinks?.length > 0 && (
                      <div className="nav-dropdown-footer">
                        {item.footerLinks.map((footerLink) => (
                          <Link
                            key={footerLink.label}
                            to={footerLink.to}
                            tabIndex={isOpen ? 0 : -1}
                            onClick={() => handleNavLinkClick(footerLink)}
                          >
                            {footerLink.label} <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="nav-actions">
            <button className="nav-icon-button wishlist-header-button" aria-label={`${t('nav.savedTrips')}, ${savedTrips.length}`} onClick={() => setDrawer('wishlist')}><Heart size={20} />{savedTrips.length > 0 && <span className="wishlist-count">{savedTrips.length}</span>}</button>
            <Link to="/custom-trip" className="btn btn-primary nav-plan-button">{t('nav.planTrip')}</Link>
            <button className="nav-icon-button menu-toggle" aria-label="Open navigation menu" onClick={() => setDrawer('menu')}><Menu size={21} /></button>
          </div>
        </div>
      </header>

      {drawer && <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(''); }}>
        <aside className="side-drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-heading">
          <div className="drawer-heading"><div><span className="section-kicker">{drawer === 'wishlist' ? t('nav.yourShortlist') : t('nav.brandKicker')}</span><h2 id="drawer-heading">{drawer === 'wishlist' ? t('nav.savedTrips') : t('nav.exploreHeading')}</h2></div><button className="nav-icon-button" aria-label="Close drawer" onClick={() => setDrawer('')}><X /></button></div>
          {drawer === 'wishlist' ? (
            <div className="saved-trip-list">
              {savedPackages.length ? (
                <>
                  {savedPackages.map((pkg) => (
                    <div key={pkg.slug} className="saved-trip-item">
                      <Link className="saved-trip-link" to={`/packages/${pkg.slug}`} onClick={() => setDrawer('')}>
                        <span className="saved-trip-info">
                          <Heart size={17} fill="currentColor" />
                          <strong>{pkg.title}</strong>
                          <small>{pkg.duration}</small>
                        </span>
                        <ArrowRight size={16} />
                      </Link>
                      <button
                        type="button"
                        className="saved-trip-remove"
                        aria-label={`${t('nav.removeTrip', 'Remove')} ${pkg.title}`}
                        title={t('nav.removeTrip', 'Remove')}
                        onClick={() => removeSavedTrip(pkg.slug)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                  <div className="wishlist-drawer-actions">
                    <button type="button" className="btn btn-outline wishlist-clear-btn" onClick={clearSavedTrips}>
                      <Trash2 size={15} /> {t('nav.clearAll', 'Clear all')}
                    </button>
                    <Link className="btn btn-primary" to="/packages" onClick={() => setDrawer('')}>
                      {t('nav.explorePackages')}
                    </Link>
                  </div>
                </>
              ) : (
                <div className="wishlist-empty">
                  <Heart size={34} />
                  <p>{t('nav.emptyWishlist')}</p>
                  <Link className="btn btn-primary" to="/packages" onClick={() => setDrawer('')}>{t('nav.explorePackages')}</Link>
                </div>
              )}
            </div>
          ) : (
            <nav className="drawer-links" aria-label="Site navigation">
              {navItems.map((item, index) => {
                const hasDropdown = Boolean(item.columns?.length);
                const isExpanded = expandedDrawerItem === item.id;

                if (!hasDropdown) {
                  return (
                    <div className="drawer-item" key={item.id}>
                      <div className="drawer-item-row">
                        <Link to={item.to} className="drawer-item-link" onClick={() => handleNavLinkClick(item)}>
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          {item.label}
                          <ArrowRight size={15} />
                        </Link>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className={`drawer-item ${isExpanded ? 'is-expanded' : ''}`} key={item.id}>
                    <div className="drawer-item-row">
                      <Link to={item.to} className="drawer-item-link" onClick={() => handleNavLinkClick(item)}>
                        <span>{String(index + 1).padStart(2, '0')}</span>
                        {item.label}
                      </Link>
                      <button
                        type="button"
                        className="drawer-expand-btn"
                        aria-label={`Toggle ${item.label} submenu`}
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedDrawerItem(isExpanded ? '' : item.id)}
                      >
                        <ChevronDown size={17} />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="drawer-submenu">
                        {item.columns.map((column) => (
                          <div className="drawer-submenu-group" key={column.heading}>
                            <div className="drawer-submenu-heading">{column.heading}</div>
                            {column.items.map((subItem) => (
                              <Link
                                key={`${column.heading}-${subItem.label}`}
                                to={subItem.to}
                                className={`drawer-submenu-link ${subItem.image ? 'has-thumb' : ''}`}
                                onClick={() => handleNavLinkClick(subItem)}
                              >
                                {subItem.image && (
                                  <img
                                    src={subItem.image}
                                    alt=""
                                    width={40}
                                    height={40}
                                    className="drawer-submenu-thumb"
                                    loading="lazy"
                                    fetchpriority="low"
                                    decoding="async"
                                    aria-hidden="true"
                                  />
                                )}
                                <span className="drawer-submenu-copy">
                                  <strong>{subItem.label}</strong>
                                  {subItem.detail && <small>{subItem.detail}</small>}
                                </span>
                              </Link>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>
          )}
          <div className="drawer-contact"><span>{t('nav.needHelp')}</span><a href="tel:7374817474">+91 73748 17474</a></div>
        </aside>
      </div>}
    </>
  );
}
