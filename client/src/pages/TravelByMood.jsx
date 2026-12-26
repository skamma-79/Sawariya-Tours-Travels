import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { MOODS } from '../data/catalog';
import { useLanguage } from '../context/LanguageContext';

const MOOD_DETAILS = {
  'Family Holiday': {
    copy: 'Spacious SUVs, relaxed sightseeing hours, and kid-friendly hotel stays across Rajasthan and North India.',
    image: '/images/cities/ajmer-ana-sagar.jpg',
    state: 'Rajasthan',
    cities: 'Jaipur, Udaipur'
  },
  'Romantic Escape': {
    copy: 'Sunset lake palaces, boutique heritage stays, and quiet scenic drives tailored for couples and honeymoons.',
    image: '/images/home/udaipur-lake-palace.jpg',
    state: 'Rajasthan',
    cities: 'Udaipur, Jaipur'
  },
  Adventure: {
    copy: 'Thar desert dune safaris, mountain valley drives, and high-altitude passes with seasoned local chauffeurs.',
    image: '/images/cities/gulmarg-snow-valley.jpg',
    state: 'Kashmir',
    cities: 'Srinagar, Gulmarg'
  },
  'Spiritual Travel': {
    copy: 'Sacred Ganga Aarti ghats, temple circuits, and senior-friendly darshan pacing across Varanasi, Ayodhya, and Pushkar.',
    image: '/images/cities/pushkar-lake-ghats.jpg',
    state: 'Uttar Pradesh',
    cities: 'Varanasi, Ayodhya, Prayagraj'
  },
  Wildlife: {
    copy: 'Comfortable private transfers to Ranthambore tiger country paired with jungle lodge stays and fort visits.',
    image: '/images/home/ranthambore-tiger.jpg',
    state: 'Rajasthan',
    cities: 'Jaipur, Ranthambore'
  },
  'Luxury Travel': {
    copy: 'Handpicked heritage palaces, 5-star resorts, and chauffeur-driven Innova Crysta journeys with concierge care.',
    image: 'https://upload.wikimedia.org/wikipedia/commons/6/69/City_Palace%2C_Jaipur.jpg',
    state: 'Rajasthan',
    cities: 'Jaipur, Udaipur, Jodhpur'
  },
  'Weekend Getaway': {
    copy: 'Easy 2-to-4-day coastal, heritage, or hill escapes from Delhi and Jaipur with zero transit stress.',
    image: '/images/home/goa-beach.jpg',
    state: 'Goa',
    cities: 'North Goa, South Goa'
  },
  'Nature Retreat': {
    copy: 'Misty tea plantations, tranquil backwater houseboats, and pine-covered mountain valleys at an unhurried pace.',
    image: '/images/cities/munnar-tea-gardens.jpg',
    state: 'Kerala',
    cities: 'Kochi, Munnar, Alleppey'
  },
  'Heritage Experience': {
    copy: 'UNESCO forts, Mughal monuments, and royal havelis explored with route-expert chauffeurs and curated stops.',
    image: '/images/cities/old-delhi-red-fort.jpg',
    state: 'Delhi / NCR',
    cities: 'New Delhi, Old Delhi, Agra'
  },
  'Group Trip': {
    copy: 'Multi-car convoys, Ertiga/Innova fleets, and coordinated hotel stays for extended families and friend groups.',
    image: '/images/cities/ayodhya-ram-mandir.jpg',
    state: 'Rajasthan',
    cities: 'Jaipur, Jodhpur, Jaisalmer'
  }
};

export default function TravelByMood() {
  const { t } = useLanguage();

  return (
    <section className="section">
      <div className="container">
        <span className="section-kicker">{t('moodsSection.kicker')}</span>
        <h1>{t('moodsSection.title')}</h1>
        <p className="muted">Choose your travel style and build a private chauffeur itinerary around what matters most to you.</p>
        <div className="grid-3" style={{ marginTop: '1.5rem' }}>
          {MOODS.map((mood) => {
            const info = MOOD_DETAILS[mood] || {};
            const params = new URLSearchParams({
              state: info.state || 'Rajasthan',
              cities: info.cities || 'Jaipur, Udaipur',
              preferences: `Mood preference: ${mood}`
            });
            return (
              <article className="card pkg-catalog-card" key={mood}>
                {info.image && (
                  <div className="pkg-catalog-media" style={{ height: 170 }}>
                    <img src={info.image} alt={mood} loading="lazy" />
                  </div>
                )}
                <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <h3>{t(`moodsSection.items.${mood}`, mood)}</h3>
                  <p className="muted" style={{ flex: 1 }}>{info.copy}</p>
                  <Link to={`/custom-trip?${params.toString()}`} className="btn btn-outline" style={{ marginTop: '.75rem', alignSelf: 'flex-start' }}>
                    Plan This Mood <ArrowRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
