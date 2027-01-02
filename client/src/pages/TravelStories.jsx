import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, MapPin, Minus, Plus } from 'lucide-react';
import PageBreadcrumb from '../components/common/PageBreadcrumb';
import { buildBreadcrumbListSchema, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta, WEBSITE_ID } from '../utils/seo';

const GUIDE_FAQS = [
  {
    q: 'How far is Agra from Delhi via the Yamuna Expressway?',
    a: 'Delhi to Agra covers roughly 233 km (~4 hours via the Yamuna Expressway). Same-day round-trip Taj excursions start at ₹6,500 by AC Sedan, while fixed one-way Delhi–Agra cab transfers start at ₹3,399.'
  },
  {
    q: 'What is the highway distance and one-way cab fare from Delhi to Jaipur?',
    a: 'New Delhi to Jaipur is approximately 280 km via NH48 / NE4 expressway corridors. Fixed all-inclusive one-way Delhi–Jaipur AC Sedan fares start at ₹3,499.'
  },
  {
    q: 'How much does a 5-day Golden Triangle private car tour cost?',
    a: 'Our classic 5 Days / 4 Nights Delhi–Agra–Jaipur Golden Triangle private car tour starts at ₹26,000 per vehicle (car-only), or choose bundled 3★–5★ hotel packages from ₹28,500 to ₹74,500.'
  }
];

const FIELD_GUIDES = [
  {
    id: 'delhi-agra-highway',
    kicker: 'HIGHWAY FIELD GUIDE · 233 KM / ~4 HRS',
    title: 'Delhi to Agra Same-Day Highway Guide',
    summary:
      'Taking the Yamuna Expressway makes Agra comfortable in a single day from Delhi (233 km, ~4 hrs each way; ₹3,399 fixed one-way cab or ₹6,500 full-day return excursion).',
    highlights: [
      'Departure Window: Depart Delhi NCR around 6:00 AM (2:30 AM for dawn Taj entry) to clear city exit traffic cleanly along the 233 km Yamuna Expressway.',
      'Monument Closures: Note that the Taj Mahal is closed every Friday — plan Saturday through Thursday same-day excursions or Golden Triangle halts accordingly.',
      'Smart Pairing: Visit Taj Mahal first while marble courtyards are cool, break for lunch, tour red sandstone Agra Fort before 3:00 PM, and enjoy Mehtab Bagh sunset views before returning to Delhi.'
    ],
    image: '/images/home/agra-taj-mahal.webp',
    alt: 'Taj Mahal white marble mausoleum in Agra via Yamuna Expressway',
    links: [
      { label: 'Agra Travel Guide', to: '/explore/uttar-pradesh/agra' },
      { label: 'Agra 1D Tour ₹6,500', to: '/packages/agra-taj-same-day' },
      { label: 'Delhi–Agra ₹3,399 Cab', to: '/book-a-ride?state=delhi&pickup=New%20Delhi&destination=Agra' }
    ]
  },
  {
    id: 'rajasthan-season-pacing',
    kicker: 'SEASONAL ROUTE PLANNING · OCT – MAR',
    title: 'Best Season & Route Pacing Guide for Rajasthan',
    summary:
      'Rajasthan rewards unhurried 5–7 day highway loops (₹16,000–₹38,000 car-only circuits) linking pink sandstone forts, Thar dunes, and Aravalli lakes.',
    highlights: [
      'Peak Comfort Months: October through March delivers 12°C–26°C mornings ideal for fort climbs at Amber Fort, Mehrangarh, and Jaisalmer Sonar Quila.',
      'Monsoon vs. Winter Wildlife: July–September turns Udaipur lakes emerald green with lighter crowds, while cooler dry mornings suit Ranthambore and Jawai wildlife transfers.',
      'Logical Highway Order: Travel Jaipur → Pushkar → Jodhpur (335 km from Jaipur) → Ranakpur → Udaipur (395 km from Jaipur) so daily drives stay relaxed; fixed Delhi–Jaipur cabs (280 km) run from ₹3,499.'
    ],
    image: '/images/home/jaipur-amber-fort.webp',
    alt: 'Amber Fort overlooking Maota Lake in Jaipur, Rajasthan',
    links: [
      { label: 'Explore Rajasthan', to: '/explore/rajasthan' },
      { label: 'Jaipur City Guide', to: '/explore/rajasthan/jaipur' },
      { label: 'Rajasthan Packages', to: '/packages?state=rajasthan' }
    ]
  },
  {
    id: 'golden-triangle-pacing',
    kicker: 'FIRST-TIME INDIA ITINERARY · 5D / 4N',
    title: 'Golden Triangle 5-Day Chauffeur Pacing Tips',
    summary:
      'Combining Delhi, Agra, Fatehpur Sikri, and Jaipur with a dedicated AC car from ₹26,000 (5D/4N) avoids tight station queues and luggage transfers.',
    highlights: [
      'Day 1 (Delhi Sightseeing): Group New Delhi boulevards and UNESCO Humayun’s Tomb separately from Old Delhi Chandni Chowk rather than crisscrossing afternoon traffic.',
      'Day 2–3 (Agra & Fatehpur Sikri): Keep one overnight in Agra for calm dawn Taj entry, then visit Fatehpur Sikri en route along the 240 km Agra–Jaipur highway.',
      'Day 4–5 (Jaipur to Delhi IGI): Enter Amber Fort at 8:30 AM before midday coaches arrive, keeping Day 5 afternoon clear for the ~280 km return corridor to Delhi Airport.'
    ],
    image: '/images/home/new-delhi-india-gate.webp',
    alt: 'India Gate memorial at dawn in New Delhi, starting point of Golden Triangle',
    links: [
      { label: '5D Golden Triangle ₹26,000', to: '/packages/golden-triangle-classic' },
      { label: 'Compare Chauffeur Fleet', to: '/fleet' },
      { label: 'Plan Custom Itinerary', to: '/custom-trip' }
    ]
  }
];

export default function TravelStories() {
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    updatePageMeta({
      title: 'India Chauffeur Travel & Highway Guides | Sawariya',
      description: 'Factual India highway guides: Delhi–Agra 233 km Yamuna Expressway (₹3,399 cab / ₹6,500 tour), Delhi–Jaipur 280 km (₹3,499) & 5D Golden Triangle ₹26,000.',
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
            name: 'India Private Chauffeur Field Guides & Highway Planning',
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
          },
          {
            '@type': 'FAQPage',
            mainEntity: GUIDE_FAQS.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a
              }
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
                <h3 style={{ fontSize: '0.88rem', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Key Chauffeur &amp; Highway Notes
                </h3>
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

        <section style={{ marginTop: '2.25rem' }} aria-labelledby="guide-faqs-heading">
          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <div>
              <span className="section-kicker">— &nbsp; QUICK HIGHWAY &amp; TARIFF ANSWERS</span>
              <h2 id="guide-faqs-heading">North India Road Trip Planning FAQs</h2>
            </div>
            <Link to="/book-a-ride" className="text-link">Check one-way cab fares <ArrowRight size={15} /></Link>
          </div>
          <div className="faq-grid">
            {GUIDE_FAQS.map((item, index) => (
              <article className="faq-item" key={item.q}>
                <button
                  type="button"
                  className="faq-trigger"
                  aria-expanded={openFaq === index}
                  onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
                >
                  <span>{item.q}</span>
                  {openFaq === index ? <Minus size={17} /> : <Plus size={17} />}
                </button>
                <div className={`faq-body-wrap ${openFaq === index ? 'faq-open' : ''}`}>
                  <div className="faq-body">{item.a}</div>
                </div>
              </article>
            ))}
          </div>
        </section>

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
            <Link to="/fleet" className="btn btn-outline">Compare Chauffeur Fleet</Link>
            <Link to="/explore/rajasthan" className="btn btn-outline">Rajasthan Guide</Link>
            <Link to="/packages" className="btn btn-outline">Browse Packages</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
