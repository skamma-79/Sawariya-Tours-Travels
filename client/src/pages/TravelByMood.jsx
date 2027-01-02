import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Calendar, CarFront, Clock, Compass, Hotel, MapPin, Mountain, Sparkles, Users
} from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl, getAccommodationLabel } from '../utils/customTrip';
import { useLanguage } from '../context/LanguageContext';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta, WEBSITE_ID } from '../utils/seo';
import { ApiErrorState, EmptyCatalogState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import './TravelByMood.css';

function MoodActionRow({ profile }) {
  const customUrl = buildCustomTripUrl({
    state: profile.state,
    cities: profile.cities,
    days: profile.days,
    nights: profile.nights,
    accommodation: profile.accommodation,
    vehicle: profile.vehicle
  });

  const rideUrl = `/book-a-ride?state=${encodeURIComponent(profile.stateId)}&tripCategory=${encodeURIComponent(profile.primaryCity)}&vehicle=${encodeURIComponent(profile.vehicle)}`;

  return (
    <div className="mood-card-actions">
      <Link to={customUrl} className="btn btn-primary">
        Plan {profile.mood} <ArrowRight size={15} />
      </Link>
      {profile.packageSlug && (
        <Link to={`/packages/${profile.packageSlug}`} className="btn btn-outline">
          Sample Itinerary
        </Link>
      )}
      <Link to={`/packages?mood=${encodeURIComponent(profile.mood)}`} className="btn btn-quiet">
        Matching Packages
      </Link>
      {profile.stateId && (
        <Link to={`/explore/${profile.stateId}`} className="btn btn-quiet">
          Explore {profile.state}
        </Link>
      )}
      <Link to={rideUrl} className="btn btn-quiet">
        Book Car
      </Link>
    </div>
  );
}

function MoodUniqueBody({ profile }) {
  switch (profile.layout) {
    case 'wide-checklist':
      return (
        <>
          <div className="mood-subpanel-grid">
            {profile.highlights.map((item) => (
              <div className="mood-mini-box" key={item.label}>
                <strong>{item.label}</strong>
                <span>{item.value}</span>
              </div>
            ))}
          </div>
          <div className="mood-route-pills">
            {profile.routePreview.map((stop) => (
              <span key={stop}><MapPin size={12} /> {stop}</span>
            ))}
          </div>
        </>
      );

    case 'editorial-couple':
      return (
        <>
          <div className="mood-moments-list">
            {profile.moments.map((m) => (
              <div className="mood-moment-row" key={m.time}>
                <span className="mood-time-tag">{m.time}</span>
                <span>{m.detail}</span>
              </div>
            ))}
          </div>
          <p className="mood-note-line"><Calendar size={13} /> {profile.seasonNote}</p>
        </>
      );

    case 'terrain-split':
      return (
        <div className="mood-terrain-grid">
          {profile.terrains.map((tItem) => (
            <div className="mood-terrain-box" key={tItem.title}>
              <div className="mood-terrain-top">
                <Mountain size={14} />
                <strong>{tItem.title}</strong>
              </div>
              <small>{tItem.region}</small>
              <p>{tItem.detail}</p>
            </div>
          ))}
        </div>
      );

    case 'darshan-schedule':
      return (
        <ol className="mood-schedule-list">
          {profile.schedule.map((item) => (
            <li key={item.slot}>
              <span className="mood-slot-badge">{item.slot}</span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.note}</p>
              </div>
            </li>
          ))}
        </ol>
      );

    case 'safari-card':
      return (
        <dl className="mood-safari-specs">
          {profile.safariFacts.map((fact) => (
            <div key={fact.k}>
              <dt>{fact.k}</dt>
              <dd>{fact.v}</dd>
            </div>
          ))}
        </dl>
      );

    case 'luxury-banner':
      return (
        <ul className="mood-concierge-list">
          {profile.conciergePoints.map((pt) => (
            <li key={pt}><Sparkles size={13} /> <span>{pt}</span></li>
          ))}
        </ul>
      );

    case 'weekend-matrix':
      return (
        <div className="mood-escapes-stack">
          {profile.escapes.map((esc) => (
            <div className="mood-escape-row" key={esc.route}>
              <strong>{esc.route}</strong>
              <span><Clock size={12} /> {esc.drive}</span>
            </div>
          ))}
        </div>
      );

    case 'scenic-wellness':
      return (
        <div className="mood-landscapes-grid">
          {profile.landscapes.map((land) => (
            <div className="mood-landscape-tile" key={land.name}>
              <span className="mood-landscape-tag">{land.tag}</span>
              <strong>{land.name}</strong>
              <p>{land.note}</p>
            </div>
          ))}
        </div>
      );

    case 'era-timeline':
      return (
        <div className="mood-era-strip">
          {profile.eras.map((era) => (
            <div className="mood-era-node" key={era.century}>
              <strong>{era.century}</strong>
              <span>{era.sites}</span>
            </div>
          ))}
        </div>
      );

    case 'convoy-capacity':
      return (
        <div className="mood-convoy-tiers">
          {profile.tiers.map((tier) => (
            <div className="mood-tier-row" key={tier.size}>
              <span className="mood-tier-size"><Users size={12} /> {tier.size}</span>
              <span>{tier.setup}</span>
            </div>
          ))}
        </div>
      );

    default:
      return null;
  }
}

export default function TravelByMood() {
  const { language, t } = useLanguage();
  const { moods, moodsLoading, moodsError, reloadMoods } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeMood = searchParams.get('mood') || 'all';

  useEffect(() => {
    const moodItems = moods.map((m, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: m.mood || m.name,
      url: resolveAbsoluteUrl(`/travel-by-mood?mood=${encodeURIComponent(m.mood || m.name)}`)
    }));

    updatePageMeta({
      title: language === 'en'
        ? 'India Private Tours by Travel Mood | Sawariya Travels'
        : `${t('moodsSection.title')} | Sawariya Travels`,
      description: 'Explore India private tours by style: luxury private tours India, Rajasthan family tour, India spiritual tours & wildlife safaris with private AC cars.',
      canonicalPath: '/travel-by-mood',
      robots: 'index, follow',
      image: moods[0]?.image || '/images/home/udaipur-lake-pichola.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'Travel by Mood', path: '/travel-by-mood' }
          ]),
          {
            '@type': 'CollectionPage',
            name: 'India Tours by Travel Mood & Style',
            url: resolveAbsoluteUrl('/travel-by-mood'),
            isPartOf: { '@id': WEBSITE_ID },
            about: { '@id': TRAVEL_AGENCY_ID },
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: moodItems
            }
          }
        ].filter(Boolean)
      }
    });
  }, [moods, language, t]);

  const visibleProfiles = activeMood === 'all'
    ? moods
    : moods.filter((p) => (p.mood || p.name || '').toLowerCase() === activeMood.toLowerCase() || (p.slug || '').toLowerCase() === activeMood.toLowerCase());

  const profilesToRender = visibleProfiles.length ? visibleProfiles : moods;

  const selectMood = (mood) => {
    const next = new URLSearchParams(searchParams);
    if (mood === 'all') next.delete('mood');
    else next.set('mood', mood);
    setSearchParams(next, { replace: true });
  };

  return (
    <section className="section">
      <div className="container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'Travel by Mood', path: '/travel-by-mood' }]} />
        <div className="mood-page-head">
          <span className="section-kicker">{t('moodsSection.kicker')}</span>
          <h1>{language === 'en' ? 'India Private Tours by Travel Mood & Style' : t('moodsSection.title')}</h1>
          <p className="muted">
            Match your journey style — whether planning luxury private tours in India with 5★ heritage stays, an unhurried Rajasthan family tour in a 6–7 seater Innova Crysta, India spiritual tours across Varanasi &amp; Ayodhya, or Ranthambore &amp; Jawai wildlife safari tours, or compare our{' '}
            <Link to="/packages" style={{ textDecoration: 'underline', fontWeight: 600 }}>fixed India tour packages</Link>.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: '0.85rem' }}>
            <Link to="/packages" className="btn btn-outline">Browse All Tour Packages</Link>
            <Link to="/custom-trip" className="btn btn-outline">Design a Custom Trip</Link>
            <Link to="/explore" className="btn btn-outline">Explore States &amp; Cities</Link>
          </div>
        </div>

        <div className="mood-filter-bar" role="tablist" aria-label="Filter by travel mood">
          <button
            type="button"
            role="tab"
            aria-selected={activeMood === 'all'}
            className={`mood-filter-pill ${activeMood === 'all' ? 'is-active' : ''}`}
            onClick={() => selectMood('all')}
          >
            All Moods ({moods.length})
          </button>
          {moods.map((item) => {
            const label = item.mood || item.name;
            const isSelected = activeMood.toLowerCase() === label.toLowerCase() || activeMood.toLowerCase() === (item.slug || '').toLowerCase();
            return (
              <button
                key={item.slug || label}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className={`mood-filter-pill ${isSelected ? 'is-active' : ''}`}
                onClick={() => selectMood(label)}
              >
                {t(`moodsSection.items.${label}`, label)}
              </button>
            );
          })}
        </div>

        {moodsLoading ? (
          <LoadingSkeletonGrid count={4} columns={2} />
        ) : moodsError ? (
          <ApiErrorState message={moodsError} onRetry={reloadMoods} />
        ) : !profilesToRender.length ? (
          <EmptyCatalogState title="No travel moods published yet" />
        ) : (
          <div className="mood-showcase-board">
            {profilesToRender.map((profile) => {
              const label = profile.mood || profile.name;
              return (
                <article
                  key={profile.slug || label}
                  className={`mood-feature-card layout-${profile.layout}`}
                >
                  <div className="mood-feature-media">
                    <img src={profile.image} alt={`${label} private India tour in ${profile.state}`} width={640} height={420} loading="lazy" decoding="async" />
                    <span className="mood-media-badge">{profile.badge}</span>
                    <div className="mood-media-meta">
                      <span><Compass size={12} /> {profile.state}</span>
                      <span><Clock size={12} /> {profile.days}D / {profile.nights}N</span>
                      <span><CarFront size={12} /> {profile.vehicle}</span>
                      <span><Hotel size={12} /> {getAccommodationLabel(profile.accommodation)}</span>
                    </div>
                  </div>

                  <div className="mood-feature-body">
                    <div className="mood-feature-header">
                      <span className="section-kicker">{profile.eyebrow}</span>
                      <h2>{t(`moodsSection.items.${label}`, label)}</h2>
                      <p className="mood-tagline">{profile.tagline}</p>
                      <p className="muted" style={{ fontSize: '0.84rem', marginTop: '0.35rem' }}>
                        Recommended circuit: {profile.cities} ({profile.days}D / {profile.nights}N) in a private AC {profile.vehicle} with {getAccommodationLabel(profile.accommodation).toLowerCase()}.
                      </p>
                    </div>

                    <MoodUniqueBody profile={profile} />
                    <MoodActionRow profile={profile} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
