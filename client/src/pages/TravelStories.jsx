import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, MapPin } from 'lucide-react';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta, WEBSITE_ID } from '../utils/seo';

const FIELD_GUIDES = [
  {
    id: 'delhi-agra-highway',
    kicker: 'HIGHWAY FIELD GUIDE · ~235 KM EACH WAY',
    title: 'Delhi to Agra Same-Day Highway Guide',
    summary:
      'Taking the Yamuna Expressway cut-through makes Agra comfortable in a single day when paced from an early 6:00 AM New Delhi pickup.',
    highlights: [
      'Departure Window: Depart Delhi NCR around 6:00 AM (2:30 AM for sunrise Taj entrance) to clear city traffic smoothly (~3.5 hrs drive).',
      'Monument Closures: Note that the Taj Mahal is closed every Friday — plan Saturday through Thursday itineraries accordingly.',
      'Smart Pairing: Visit Taj Mahal first while marble courtyards are cool, take a relaxed mid-day lunch break, continue to Agra Fort before 3:00 PM, and catch sunset views across the Yamuna from Mehtab Bagh before returning to Delhi.'
    ],
    image: '/images/home/agra-taj-mahal.webp',
    alt: 'Taj Mahal white marble mausoleum in Agra via Yamuna Expressway',
    links: [
      { label: 'Agra Travel Guide', to: '/explore/uttar-pradesh/agra' },
      { label: 'Agra Taj Day Tour', to: '/packages/agra-taj-same-day' },
      { label: 'One-Way Delhi–Agra Fares', to: '/book-a-ride' }
    ]
  },
  {
    id: 'rajasthan-season-pacing',
    kicker: 'SEASONAL ROUTE PLANNING · OCT – MAR',
    title: 'Best Season & Route Pacing Guide for Rajasthan',
    summary:
      'Rajasthan rewards unhurried 6–8 day highway loops linking pink sandstone forts, desert dunes, and Aravalli lakes.',
    highlights: [
      'Peak Comfort Months: October through March offers crisp mornings (12°C–26°C) ideal for fort climbs at Amber, Mehrangarh, and Jaisalmer dunes.',
      'Desert vs. Monsoon Season: July–September turns Udaipur lakes emerald green with lighter crowds, while April–June suits early-morning Ranthambore tiger tracking.',
      'Logical Loop Order: Travel counter-clockwise via Jaipur → Pushkar → Jodhpur → Ranakpur → Udaipur (or add Bikaner & Jaisalmer) so daily drives stay within 4–6 hours.'
    ],
    image: '/images/home/jaipur-amber-fort.webp',
    alt: 'Amber Fort overlooking Maota Lake in Jaipur, Rajasthan',
    links: [
      { label: 'Explore Rajasthan', to: '/explore/rajasthan' },
      { label: 'Jaipur City Guide', to: '/explore/rajasthan/jaipur' },
      { label: 'Royal Rajasthan Packages', to: '/packages?state=rajasthan' }
    ]
  },
  {
    id: 'golden-triangle-pacing',
    kicker: 'FIRST-TIME INDIA ITINERARY · 5D / 4N',
    title: 'Golden Triangle 5-Day Chauffeur Pacing Tips',
    summary:
      'Combining Delhi, Agra, Fatehpur Sikri, and Jaipur with a dedicated AC car eliminates train station queues and tight luggage handling.',
    highlights: [
      'Day 1 (Delhi): Pair Lutyens New Delhi boulevards and Humayun’s Tomb with Old Delhi Chandni Chowk rather than back-tracking across city traffic.',
      'Day 2–3 (Agra & Fatehpur Sikri): Keep one overnight in Agra for calm dawn Taj entry, then stop en route at UNESCO Fatehpur Sikri while driving west toward Jaipur.',
      'Day 4–5 (Jaipur to Delhi Airport): Start Amber Fort at 8:30 AM before mid-day coaches arrive, keeping Day 5 afternoon clear for the ~4.5-hour NE4 expressway return to IGI Airport.'
    ],
    image: '/images/home/new-delhi-india-gate.webp',
    alt: 'India Gate memorial at dawn in New Delhi, starting point of Golden Triangle',
    links: [
      { label: 'Classic Golden Triangle', to: '/packages/golden-triangle-classic' },
      { label: 'Compare Chauffeur Fleet', to: '/fleet' },
      { label: 'Plan Custom Itinerary', to: '/custom-trip' }
    ]
  }
];

export default function TravelStories() {
  useEffect(() => {
    updatePageMeta({
      title: 'India Chauffeur Travel & Highway Guides | Sawariya',
      description: 'Practical India road trip guides for international guests: Delhi-Agra Yamuna Expressway sunrise timing, Rajasthan pacing & 5-day Golden Triangle advice.',
      canonicalPath: '/stories',
      robots: 'index, follow',
      image: '/images/home/jaipur-amber-fort.webp',
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema([
            { name: 'Home', path: '/' },
            { name: 'India Travel Guides', path: '/stories' }
          ]),
          {
            '@type': 'CollectionPage',
            name: 'India Private Chauffeur Field Guides & Planning Tips',
            url: resolveAbsoluteUrl('/stories'),
            isPartOf: { '@id': WEBSITE_ID },
            mainEntity: FIELD_GUIDES.map((guide) => ({
              '@type': 'Article',
              headline: guide.title,
              description: guide.summary,
              image: resolveAbsoluteUrl(guide.image),
              author: { '@id': TRAVEL_AGENCY_ID },
              publisher: { '@id': TRAVEL_AGENCY_ID }
            }))
          }
        ].filter(Boolean)
      }
    });
  }, []);

  return (
    <section className="section">
      <div className="container">
        <PageBreadcrumb items={[{ name: 'Home', path: '/' }, { name: 'India Travel Guides', path: '/stories' }]} />
        <div className="section-header" style={{ marginBottom: '1.5rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; FACTUAL INDIA ROUTE FIELD GUIDES</span>
            <h1>India Chauffeur Road Trip &amp; Highway Planning Guides</h1>
            <p className="muted">
              Practical field notes on highway driving times, early-morning monument gates, and seasonal pacing prepared by our Delhi, Uttar Pradesh, and Rajasthan operations team. We publish factual planning advice only — zero fabricated guest stories or invented reviews.
            </p>
          </div>
        </div>

        <div className="grid-3" style={{ gap: '1.35rem', alignItems: 'stretch' }}>
          {FIELD_GUIDES.map((guide) => (
            <article className="card" key={guide.id} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
              <img
                src={guide.image}
                alt={guide.alt}
                width={640}
                height={360}
                style={{ width: '100%', height: 200, objectFit: 'cover' }}
                loading="lazy"
                decoding="async"
              />
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                <span className="section-kicker" style={{ fontSize: '0.68rem', marginBottom: '0.35rem' }}>
                  <Compass size={13} aria-hidden="true" /> {guide.kicker}
                </span>
                <h2 style={{ fontSize: '1.25rem', marginBottom: '0.45rem' }}>{guide.title}</h2>
                <p className="muted" style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>{guide.summary}</p>
                <ul style={{ paddingLeft: '1.1rem', margin: '0 0 1rem', display: 'grid', gap: '0.45rem', fontSize: '0.84rem' }}>
                  {guide.highlights.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
                <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {guide.links.map((lk) => (
                    <Link key={lk.to} to={lk.to} className="btn btn-outline" style={{ padding: '0.38rem 0.7rem', fontSize: '0.78rem' }}>
                      {lk.label} <ArrowRight size={13} />
                    </Link>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        <aside className="city-stay-box" style={{ marginTop: '2.25rem' }}>
          <div>
            <span className="section-kicker"><MapPin size={14} /> VERIFIED EXPERIENCE DESK</span>
            <h2>Ready to Plan Your Own Route Across India?</h2>
            <p className="muted">
              Combine destinations seamlessly with transparent fares, English-speaking chauffeurs, and optional 3★–5★ heritage hotels tailored around your flight arrival dates.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/custom-trip" className="btn btn-primary"><Calendar size={15} /> Plan a Custom Trip <ArrowRight size={15} /></Link>
            <Link to="/explore" className="btn btn-outline">Explore States</Link>
            <Link to="/packages" className="btn btn-outline">Browse Packages</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
