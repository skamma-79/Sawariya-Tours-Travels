import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { updatePageMeta } from '../utils/seo';

export default function NotFound() {
  const { language, t } = useLanguage();

  useEffect(() => {
    updatePageMeta({
      title: language === 'en' ? 'Page Not Found (404) | Sawariya Tour and Travels' : `${t('pages.notFoundTitle')} | Sawariya Tour and Travels`,
      description: language === 'en'
        ? 'The requested page could not be found. Browse India destinations, tour packages, private car rentals and outstation rides on Sawariya Tour and Travels.'
        : t('pages.notFoundDesc'),
      canonicalPath: '/',
      robots: 'noindex, follow'
    });
  }, [language, t]);

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 640, textAlign: 'center', padding: '2rem 1rem' }}>
        <span className="section-kicker" style={{ justifyContent: 'center' }}>
          <Compass size={15} /> {t('pages.notFoundKicker')}
        </span>
        <h1 style={{ fontSize: 'clamp(2.2rem, 5vw, 3.2rem)', marginTop: '.4rem' }}>
          {t('pages.notFoundTitle')}
        </h1>
        <p className="muted" style={{ marginBottom: '1.75rem' }}>
          {t('pages.notFoundDesc')}
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '.75rem' }}>
          <Link to="/" className="btn btn-primary">{t('pages.backHome')} <ArrowRight size={15} /></Link>
          <Link to="/explore" className="btn btn-outline">{t('nav.explore')}</Link>
          <Link to="/packages" className="btn btn-outline">{t('nav.packages')}</Link>
          <Link to="/fleet" className="btn btn-outline">{t('nav.fleet')}</Link>
        </div>
      </div>
    </section>
  );
}
