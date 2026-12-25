import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CalendarDays, MapPin, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { PACKAGES } from '../data/catalog';
import PackageCard from '../components/packages/PackageCard';
import { updatePageMeta } from '../utils/seo';

const cityDetails = {
  rajasthan: {
    eyebrow: 'ROYAL HERITAGE · FORTS, HAVELIS & DESERT',
    intro: 'Forts on ridgelines, painted havelis, desert dunes and lake palaces. Rajasthan is where Sawariya Tours and Travels began, and where our chauffeurs know every shortcut and sunset point.',
    hero: 'photo-1599661046827-dacff0c0f09a',
    cities: {
      jaipur: ['The Pink City', 'Rajasthan’s capital pairs rose-coloured bazaars with hilltop forts and royal courtyards.', 'photo-1599661046827-dacff0c0f09a', ['Hawa Mahal', 'Amber Fort', 'City Palace']],
      udaipur: ['City of Lakes', 'Marble palaces reflect across Lake Pichola in one of India’s most romantic settings.', 'photo-1514222134-b57cbb8ce073', ['City Palace', 'Lake Pichola', 'Saheliyon ki Bari']],
      jodhpur: ['The Blue City', 'Indigo lanes spill below Mehrangarh Fort, with old-city markets at every turn.', 'photo-1477587458883-47145ed94245', ['Mehrangarh Fort', 'Jaswant Thada', 'Umaid Bhawan Palace']],
      jaisalmer: ['The Golden City', 'A living sandstone fort rises above the Thar, with dunes just beyond the city.', 'photo-1477587458883-47145ed94245', ['Jaisalmer Fort', 'Sam Sand Dunes', 'Patwon ki Haveli']],
      pushkar: ['Sacred lake town', 'A relaxed pilgrimage town known for its ghats, temples and desert-edge sunsets.', 'photo-1606293926075-69a00db5f6ce', ['Pushkar Lake', 'Brahma Temple', 'Savitri Temple']],
      ajmer: ['Sufi heritage', 'A historic city shaped by pilgrimage, lakeside walks and the Aravalli hills.', 'photo-1602643163983-ed0babc39797', ['Ajmer Sharif Dargah', 'Ana Sagar Lake', 'Adhai Din ka Jhonpra']],
      'mount-abu': ['Hill station retreat', 'Cool Aravalli air, forest roads and finely carved marble temples.', 'photo-1500530855697-b586d89ba3ee', ['Dilwara Temples', 'Nakki Lake', 'Guru Shikhar']],
      ranthambore: ['Tiger country', 'A wildlife escape pairing safari country with the ruins of a hilltop fort.', 'photo-1561731216-c3a4d99437d5', ['Ranthambore National Park', 'Ranthambore Fort', 'Padam Talao']],
      bikaner: ['Desert fort city', 'A distinctive desert city known for ornate red sandstone and its lively old quarter.', 'photo-1603262110263-fb0112e7cc33', ['Junagarh Fort', 'Karni Mata Temple', 'National Research Centre on Camel']]
    }
  },
  delhi: { eyebrow: 'CAPITAL GATEWAY · MONUMENTS & OLD CITY', intro: 'Trace Delhi’s layered history from Mughal landmarks to leafy boulevards, lively bazaars and contemporary neighbourhoods. Plan a relaxed city day or begin your Golden Triangle journey here.', hero: 'photo-1587474260584-136574528ed5' },
  'uttar-pradesh': { eyebrow: 'LIVING HERITAGE · TAJ, TEMPLES & GHATS', intro: 'From the Taj Mahal and Agra’s Mughal legacy to the evening aarti on the Ganga, Uttar Pradesh brings together unforgettable architecture and living spiritual traditions.', hero: 'photo-1564507592333-c60657eea523' },
  goa: { eyebrow: 'COASTAL INDIA · BEACHES & OLD QUARTERS', intro: 'Slow down by the coast with palm-lined beaches, Portuguese-era lanes, seafood markets and easy day trips between North and South Goa.', hero: 'photo-1518509562904-e7ef99cdcc86' },
  kerala: { eyebrow: 'SOUTH INDIA · BACKWATERS & TEA HILLS', intro: 'Travel from Kochi’s historic waterfront to Munnar’s tea country and Alleppey’s quiet canals on a flexible private-car journey.', hero: 'photo-1518509562904-e7ef99cdcc86' },
  kashmir: { eyebrow: 'HIMALAYAN SERENITY · LAKES & VALLEYS', intro: 'Discover Srinagar’s gardens and lake life, then venture into mountain valleys for fresh air, local crafts and expansive Himalayan scenery.', hero: 'photo-1530789253388-582c481c54b0' },
  'himachal-pradesh': { eyebrow: 'MOUNTAIN ESCAPE · PINES & HIGH VALLEYS', intro: 'Take the scenic road through pine forests, hillside towns and mountain valleys, with time for local walks and unhurried viewpoints.', hero: 'photo-1519681393784-d120267933ba' }
};
const imageUrl = (id, width = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`;

export default function StateDetails() {
  const { stateId } = useParams();
  const { allThemes, setActiveState } = useTheme();
  const state = allThemes[stateId];
  const detail = cityDetails[stateId] || {};

  useEffect(() => {
    if (!state) return;
    setActiveState(state.id);
    updatePageMeta({ title: `${state.name} Tours, Cities & Packages | Sawariya Tours and Travels`, description: detail.intro || state.tagline, canonicalPath: `/explore/${state.id}` });
  }, [stateId, state, detail.intro, setActiveState]);

  if (!state) return <div className="container section"><h2>Destination not found</h2><Link to="/explore">Back to Explore India</Link></div>;

  const cities = state.cities.map((city) => {
    const entry = detail.cities?.[city.id];
    return { ...city, subtitle: entry?.[0] || 'A memorable stop on your India journey', description: entry?.[1] || `Explore ${city.name} with time for its landmarks, local neighbourhoods and a comfortable private chauffeur.`, image: entry?.[2] || detail.hero, highlights: entry?.[3] || city.attractions.slice(0, 3) };
  });
  const packages = PACKAGES.filter((item) => item.state === state.id);

  return <div className="state-page">
    <div className="state-breadcrumb"><div className="container"><Link to="/explore">India</Link><span>/</span><span>{state.name}</span></div></div>
    <section className="state-hero" style={{ backgroundImage: `linear-gradient(90deg, rgba(12,19,31,.88), rgba(12,19,31,.52) 58%, rgba(12,19,31,.2)), linear-gradient(0deg, rgba(12,19,31,.35), transparent 50%), url('${imageUrl(detail.hero || 'photo-1599661046827-dacff0c0f09a', 2000)}')` }}>
      <div className="container state-hero-content"><span className="state-eyebrow"><Sparkles size={14} />{detail.eyebrow || `${state.themeName} · PRIVATE INDIA JOURNEYS`}</span><h1>{state.name}</h1><p>{detail.intro || state.tagline}</p><div className="state-hero-actions"><span className="state-season"><CalendarDays size={17} /> Best time: October – March</span><Link className="btn btn-accent" to="/custom-trip">Plan a {state.name} trip <ArrowRight size={16} /></Link></div></div>
    </section>

    <section className="section state-cities-section"><div className="container"><div className="section-header"><div><span className="section-kicker">— &nbsp; CITIES</span><h2>Explore cities in {state.name}</h2><p className="muted">Each city opens its own guide with attractions and matching packages.</p></div></div>
      <div className="state-city-grid">{cities.map((city) => <Link to={`/explore/${state.id}/${city.id}`} className="state-city-card" key={city.id}><img src={imageUrl(city.image, 900)} alt={`${city.name}, ${state.name}`} loading="lazy" /><div className="state-city-body"><h3>{city.name}</h3><span>{city.subtitle}</span><p>{city.description}</p><div className="state-tags">{city.highlights.map((item) => <span key={item}>{item}</span>)}</div><span className="state-city-link">Explore city guide <ArrowRight size={15} /></span></div></Link>)}</div>
    </div></section>

    <section className="section state-packages-section"><div className="container"><div className="section-header"><div><span className="section-kicker">— &nbsp; TOUR PACKAGES</span><h2>{state.name} packages</h2><p className="muted">Private-car journeys with clear starting fares, route details and flexible pacing.</p></div><Link className="text-link" to="/packages">View all packages <ArrowRight size={15} /></Link></div>
      <div className="grid-3">{packages.length ? packages.map((pkg) => <PackageCard key={pkg.slug} pkg={pkg} />) : <div className="state-empty-packages"><h3>Your route, your pace</h3><p>Tell us which places you’d like to see. We’ll shape a private itinerary around your travel dates.</p><Link className="btn btn-primary" to="/custom-trip">Build a custom trip <ArrowRight size={15} /></Link></div>}</div>
    </div></section>
  </div>;
}
