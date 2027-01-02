import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Minus, PlaneLanding, PlaneTakeoff, Plus, Users } from 'lucide-react';
import { createBooking, fetchPackageBySlug } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { normalizePackage, useCatalog } from '../context/CatalogContext';
import { buildCustomTripUrl } from '../utils/customTrip';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import GoldenTriangleShowcase from '../components/packages/GoldenTriangleShowcase';
import PackageCard from '../components/packages/PackageCard';
import PackageItineraryDetails from '../components/packages/PackageItineraryDetails';
import PackageTierPreview from '../components/packages/PackageTierPreview';
import SawariyaStandardBanner from '../components/packages/SawariyaStandardBanner';
import WhatsAppIcon from '../components/layout/WhatsAppIcon';
import { ApiErrorState, LoadingSkeletonGrid } from '../components/common/AsyncState';
import PriceWithUsd from '../components/common/PriceWithUsd';
import { buildBreadcrumbListSchema, formatSeoTitle, resolveAbsoluteUrl, TRAVEL_AGENCY_ID, updatePageMeta } from '../utils/seo';

const resolveAccommodationPreset = (hotel = '') => {
  const lower = String(hotel).toLowerCase();
  if (lower.includes('5-star')) return 'Luxury Stay';
  if (lower.includes('4-star')) return 'Premium Stay';
  if (lower.includes('3-star')) return 'Standard Stay';
  if (lower.includes('no hotel') || lower.includes('vehicle & chauffeur')) return 'No hotel required';
  return 'Standard Stay';
};

const GOLDEN_TRIANGLE_FAQS = [
  {
    q: 'How much does the 5-day Golden Triangle tour by car cost from Delhi?',
    a: 'Our 5 Days / 4 Nights Golden Triangle tour by private AC car starts at ₹26,000 (under ₹30,000) per vehicle for car-only touring across Delhi, Agra & Jaipur. If you prefer hotels bundled in one package, choose our Classic Golden Triangle Private Tour with 3★ (₹28,500), 4★ (₹45,000), or 5★ (₹74,500) tiers.'
  },
  {
    q: 'What route and sights are included in this Delhi Agra Jaipur tour?',
    a: 'Day 1 begins with Delhi hotel pickup & local monuments, Day 2 covers Delhi to Agra (Taj Mahal & Agra Fort), Day 3 continues from Agra to Jaipur via Fatehpur Sikri, Day 4 visits Amber Fort, Hawa Mahal, City Palace & Jal Mahal, and Day 5 concludes with Jaipur drop or Delhi return.'
  },
  {
    q: 'Can we customize hotel categories (3★–5★) or vehicle type for international families?',
    a: 'Yes. This private Golden Triangle tour package uses AC Innova Hycross / Innova Crysta by default (or Sedans / Tempo Travellers / Urbania for small or large groups) and accepts 3★ Boutique, 4★ Heritage, or 5★ Luxury hotel add-ons on request.'
  },
  {
    q: 'What is included vs excluded in the ₹26,000 car-only fare?',
    a: 'The ₹26,000 starting rate includes your private AC car, experienced chauffeur, flexible pickup/drop, and planned sightseeing. Monument tickets, meals, and tolls, parking & border permits (unless bundled in a custom written quote) are excluded and listed transparently.'
  }
];

const PACKAGE_SEO_OVERRIDES = {
  'golden-triangle-classic': {
    title: 'Golden Triangle Tour 5 Days by Car | Sawariya Travels',
    description: 'Book our 5-day Golden Triangle tour by car covering the Delhi Agra Jaipur route from ₹26,000 (under ₹30,000) with private AC car, driver, tolls & permits.',
    h1: 'Golden Triangle Tour — 5 Days Delhi Agra Jaipur by Car'
  },
  'classic-golden-triangle-private-tour': {
    title: 'Golden Triangle Private Tour 3★–5★ Stays | Sawariya',
    description: 'Book a Golden Triangle private tour from Delhi (5D/4N) with a dedicated private driver & 3★–5★ stays: Standard ₹28,500, Superior ₹45,000, Luxury ₹74,500.',
    h1: 'Classic Golden Triangle Private Tour with 3★–5★ Stays',
    overview: 'Built for international couples, families, and small groups seeking a Golden Triangle India private driver with accommodations pre-arranged. Compare Golden Triangle India tour package prices for 1–2 guests (1 room + breakfast): Standard (Swift Dzire + 3★ Boutique) ₹28,500, Superior (Maruti Ertiga + 4★ Heritage) ₹45,000, and Luxury (Innova Crysta + 5★ Luxury) ₹74,500 on our 5D/4N route from Delhi.',
    crossLinkPath: '/packages/golden-triangle-classic',
    crossLinkLabel: 'Prefer car-only (₹26,000)? View Golden Triangle Tour by Car'
  },
  'jaipur-same-day-sightseeing': {
    title: 'Jaipur One Day Tour Package by Car ₹3,500 | Sawariya',
    description: 'Book a Jaipur one day tour package by car at ₹3,500 (under ₹5,000) for Amber Fort, Hawa Mahal & City Palace with private AC Jaipur sightseeing cab.',
    h1: 'Jaipur One Day Tour Package by Car (Sightseeing Cab)',
    overview: 'Explore Jaipur’s royal palaces and hilltop forts in 8–10 unhurried hours with our Jaipur one day tour package by car at ₹3,500 (under ₹5,000). Your dedicated AC Jaipur sightseeing cab and Jaipur darshan cab covers Amber Fort, Jal Mahal, Hawa Mahal, City Palace, Jantar Mantar & Nahargarh Sunset with clear Jaipur city tour taxi fare.',
    crossLinkPath: '/explore/rajasthan/jaipur',
    crossLinkLabel: 'Explore complete Jaipur Sightseeing Guide & hourly car rentals (₹1,599)'
  },
  'royal-rajasthan-heritage': {
    title: 'Royal Rajasthan Tour Package 7 Days | Sawariya Travels',
    description: 'Book our Royal Rajasthan tour package 7 days from Jaipur at ₹38,000 covering Jaipur, Jodhpur, Jaisalmer & Udaipur in a private AC car with chauffeur.',
    h1: 'Royal Rajasthan Tour Package 7 Days from Jaipur',
    overview: 'One of our most popular Rajasthan tour packages from Jaipur, this 7 Days / 6 Nights royal circuit starts at ₹38,000 in an AC Innova Hycross / Innova Crysta. Travel privately from Jaipur through Jodhpur (Mehrangarh Fort), Jaisalmer (Sonar Quila & Sam Sand Dunes), and Udaipur with optional 3★–5★ heritage stays.',
    crossLinkPath: '/explore/rajasthan',
    crossLinkLabel: 'Compare all Rajasthan Tour Packages (₹16,000–₹95,500)'
  },
  'agra-taj-same-day': {
    title: 'Delhi to Agra Taj Mahal Same Day Tour by Car | Sawariya',
    description: 'Book a Delhi to Agra Taj Mahal same day tour by car at ₹6,500 (under ₹10,000) covering Taj Mahal & Agra Fort, or one-way Delhi–Agra cab from ₹3,399.',
    h1: 'Delhi to Agra Taj Mahal Same Day Tour by Car',
    overview: 'Take a same-day private round trip from Delhi with our Delhi to Agra Taj Mahal same day tour by car at ₹6,500 (under ₹10,000) for 12–14 hours in an AC Sedan. Covers sunrise Taj Mahal visit, lunch break, and Agra Fort with experienced driver support.',
    crossLinkPath: '/book-a-ride?state=delhi&pickup=New%20Delhi&destination=Agra',
    crossLinkLabel: 'Need a single drop? Book fixed One-Way Delhi–Agra Cab from ₹3,399'
  },
  'varanasi-ayodhya-spiritual-tour': {
    title: 'Varanasi Ayodhya Prayagraj 4 Days Tour | Sawariya Tours',
    description: 'Book our 4 Days / 3 Nights Varanasi Ayodhya Prayagraj tour package from ₹25,000 in a private AC Innova covering Kashi Ganga Aarti, Sarnath & Ram Mandir.',
    h1: 'Varanasi Ayodhya Prayagraj Tour Package 4 Days',
    overview: 'Travel comfortably across Uttar Pradesh’s sacred triangle on a 4 Days / 3 Nights Varanasi Ayodhya Prayagraj tour package starting at ₹25,000 in a private AC Innova Hycross / Crysta. Covers Kashi Vishwanath, Ganga Aarti, Sarnath, Ram Janmabhoomi Mandir, and Prayagraj Triveni Sangam.',
    crossLinkPath: '/explore/uttar-pradesh',
    crossLinkLabel: 'Explore all Uttar Pradesh Spiritual & Agra Tours'
  },
  'delhi-vrindavan-mathura-agra-2d1n': {
    title: 'Delhi Mathura Vrindavan Agra 2 Days Tour | Sawariya',
    description: 'Take a 2 Days / 1 Night Delhi Mathura Vrindavan Agra tour by private AC Innova from ₹17,000 covering Banke Bihari, Prem Mandir, Taj Mahal & Agra Fort.',
    h1: 'Delhi Mathura Vrindavan Agra 2 Days Tour'
  },
  'sacred-ganga-divine-heartland-tour': {
    title: 'Varanasi Ayodhya 5 Days Private Tour | Sawariya Travels',
    description: 'Book our 5D/4N Sacred Ganga Varanasi–Sarnath–Ayodhya–Prayagraj tour with 3★–5★ stays & private AC car: Standard ₹31,000, Superior ₹48,500, Luxury ₹78,000.',
    h1: 'Varanasi Ayodhya 5 Days Private Tour (3★–5★)',
    overview: 'Start and conclude in Varanasi on our 5 Days / 4 Nights Sacred Ganga & Divine Heartland private tour with daily breakfast & vetted AC chauffeur tiers: Standard (3★ Hotel + Dzire) ₹31,000, Superior (4★ + Ertiga) ₹48,500, and Luxury (5★ + Innova Crysta) ₹78,000.',
    crossLinkPath: '/explore/uttar-pradesh/ayodhya',
    crossLinkLabel: 'View Ayodhya Ram Mandir & Saryu Ghat travel notes'
  },
  'grand-spiritual-triangle-delhi-to-kashi': {
    title: 'Delhi to Varanasi Ayodhya Spiritual Tour | Sawariya',
    description: 'Travel our 6D/5N Delhi–Ayodhya–Prayagraj–Varanasi–Sarnath Grand Spiritual Triangle by AC car with 3★–5★ stays: ₹39,500 Standard, ₹61,000 Superior, ₹96,000.',
    h1: 'Delhi to Varanasi Ayodhya Spiritual Circuit Tour',
    overview: 'Journey round-trip from Delhi Airport, hotel, or rail station across Ayodhya, Prayagraj, Varanasi & Sarnath on a 6 Days / 5 Nights Grand Spiritual Triangle package: Standard 3★ ₹39,500, Superior 4★ ₹61,000, or Luxury 5★ ₹96,000 for 1–2 guests.',
    crossLinkPath: '/explore/uttar-pradesh/varanasi',
    crossLinkLabel: 'Explore Varanasi Ganga Aarti & Kashi Vishwanath Guide'
  },
  'delhi-heritage-day-tour': {
    title: 'Delhi One Day Sightseeing Tour by Car | Sawariya Tours',
    description: 'Explore Old & New Delhi on a Delhi one day sightseeing tour by car at ₹3,500 (under ₹5,000) covering Red Fort, Qutub Minar, India Gate & Humayun’s Tomb.',
    h1: 'Delhi One Day Sightseeing Tour by Car (Under ₹5,000)',
    overview: 'Discover Mughal Old Delhi and imperial New Delhi landmarks over 8–10 unhurried hours on a private AC Sedan Delhi one day sightseeing tour by car at ₹3,500 (under ₹5,000), covering Red Fort, Jama Masjid, Humayun’s Tomb, Qutub Minar & India Gate.',
    crossLinkPath: '/explore/delhi',
    crossLinkLabel: 'View Delhi Travel Agency & hourly chauffeur options'
  },
  'udaipur-lakes-escape': {
    title: 'Udaipur 4 Days Tour Package by Car | Sawariya Travels',
    description: 'Book a 4 Days / 3 Nights Udaipur tour package by private AC car starting from ₹23,000 covering City Palace, Lake Pichola, Monsoon Palace & Aravalli drives.',
    h1: 'Udaipur 4 Days Tour Package by Private Car',
    overview: 'Spend 4 Days / 3 Nights touring the City of Lakes by private AC Innova Hycross / Crysta from ₹23,000, covering Udaipur City Palace, Lake Pichola, Jag Mandir boat jetties, Saheliyon Ki Bari & Sajjangarh Monsoon Palace with optional lakeside stays.',
    crossLinkPath: '/explore/rajasthan/udaipur',
    crossLinkLabel: 'View Udaipur Sightseeing Guide & Jaipur–Udaipur cabs (₹5,399)'
  },
  'royal-rajasthan-blue-city-tour': {
    title: 'Jaipur Jodhpur Udaipur 6 Days Private Tour | Sawariya',
    description: 'Tour Jaipur, Pushkar, Jodhpur, Ranakpur & Udaipur on our 6D/5N Royal Rajasthan private tour with 3★–5★ stays: ₹34,500 Standard, ₹54,500, or ₹91,500 Luxury.',
    h1: 'Jaipur Jodhpur Udaipur 6 Days Private Tour',
    overview: 'Enjoy a curated 6 Days / 5 Nights Jaipur, Pushkar, Jodhpur, Ranakpur & Udaipur private tour with 1–2 guest hotel + breakfast tiers: Standard 3★ Boutique ₹34,500, Superior 4★ Heritage ₹54,500, and Luxury 5★ Palace ₹91,500 including private sunset boat ride on Lake Pichola.',
    crossLinkPath: '/explore/rajasthan/jodhpur',
    crossLinkLabel: 'Explore Jodhpur Mehrangarh Fort & Blue City guide'
  },
  'painted-havelis-thar-desert-experience': {
    title: 'Shekhawati & Jaisalmer Thar Desert Tour 6D | Sawariya',
    description: 'Experience Mandawa havelis, Bikaner, Jaisalmer Fort & Sam Sand Dunes over 6D/5N: Standard ₹37,500, Superior ₹57,500, or 5-Star Luxury Thar camp at ₹95,500.',
    h1: 'Shekhawati & Jaisalmer Thar Desert Tour 6 Days',
    overview: 'Trace frescoed Mandawa havelis, Bikaner Junagarh Fort, Jaisalmer Golden Fort, Patwon Ki Haveli & sunset camel rides at Sam Sand Dunes finishing in Jodhpur over 6 Days / 5 Nights: Standard ₹37,500, Superior ₹57,500, or Luxury ₹95,500.',
    crossLinkPath: '/explore/rajasthan/jaisalmer',
    crossLinkLabel: 'View Jaisalmer Desert & Sam Dunes guide (cab ₹7,499)'
  },
  'desert-lakes-rajasthan': {
    title: 'Rajasthan Desert & Lakes 6 Days Car Tour | Sawariya',
    description: 'Discover Bikaner, Jaisalmer Sam Sand Dunes & Udaipur lakes on a 6 Days / 5 Nights private AC Innova car tour of Rajasthan starting at ₹32,000 per vehicle.',
    h1: 'Rajasthan Desert & Lakes 6 Days Car Tour',
    overview: 'Compare our car-only 6 Days / 5 Nights Rajasthan Desert & Lakes circuit at ₹32,000 by AC Innova, uniting Bikaner forts, Jaisalmer golden dunes & serene Udaipur lakes with complete flexibility over hotel choices.',
    crossLinkPath: '/explore/rajasthan',
    crossLinkLabel: 'Compare all Rajasthan Tour Packages & stay options'
  },
  'rajasthan-wildlife-leopard-safari-escape': {
    title: 'Ranthambore & Jawai Leopard Safari Tour 3D | Sawariya',
    description: 'Book a 3D/2N Ranthambore & Jawai leopard safari tour across Rajasthan with private AC car & 3★–5★ lodge tiers: Standard ₹16,000, Superior ₹25,000, ₹40,000.',
    h1: 'Ranthambore & Jawai Leopard Safari Tour 3 Days',
    overview: 'Combine wildlife tracking with private chauffeur comfort across Ranthambore, Jawai granite leopard hills, or Aravalli forest routes over 3 Days / 2 Nights: Standard ₹16,000, Superior ₹25,000, or Luxury ₹40,000 (safari Gypsy fees transparent extras).',
    crossLinkPath: '/explore/rajasthan/ranthambore',
    crossLinkLabel: 'Read Ranthambore Safari transfer notes (cab ₹2,799)'
  },
  'jaipur-offbeat-heritage-artisan-tour': {
    title: 'Jaipur Offbeat Heritage & Artisan Day Tour | Sawariya',
    description: 'Explore Jaipur offbeat stepwells, Bagru & Sanganer block-printing artisans and Nahargarh sunsets by AC car: Sedan ₹2,900, SUV ₹3,800, Innova ₹4,500.',
    h1: 'Jaipur Offbeat Heritage & Artisan Day Tour',
    overview: 'Go beyond standard Pink City postcards on a full-day offbeat heritage & artisan circuit covering Panna Meena Stepwell, Bagru or Sanganer block-printing studios, local markets & Nahargarh Fort sunset: Sedan ₹2,900, SUV ₹3,800, Innova ₹4,500.',
    crossLinkPath: '/packages/jaipur-same-day-sightseeing',
    crossLinkLabel: 'Looking for classic Amber & Hawa Mahal 1D? View ₹3,500 Jaipur Tour'
  },
  'goa-coastal-escape': {
    title: 'Goa Beaches & Old Heritage 4 Days Tour | Sawariya Tours',
    description: 'Book a 4 Days / 3 Nights Goa coastal escape from ₹18,000 in a private AC Sedan covering North & South Goa beaches, Fort Aguada and Old Goa heritage sites.',
    h1: 'Goa Beaches & Old Heritage 4 Days Tour',
    overview: 'Unwind across North and South Goa with a dedicated private AC Sedan over 4 Days / 3 Nights from ₹18,000 — linking coastal Fort Aguada cliffs, UNESCO Old Goa basilicas, and relaxed Palolem/Colva drives.',
    crossLinkPath: '/explore/goa',
    crossLinkLabel: 'Explore North & South Goa travel guides'
  },
  'kashmir-paradise-tour': {
    title: 'Kashmir Srinagar & Gulmarg 5 Days Tour | Sawariya Tours',
    description: 'Enjoy a 5 Days / 4 Nights Kashmir Valley tour of Srinagar Dal Lake, Mughal Gardens & Gulmarg slopes in a private AC car starting from ₹26,000 per vehicle.',
    h1: 'Kashmir Valley Srinagar & Gulmarg 5 Days Tour',
    overview: 'Experience Srinagar’s Dal Lake waterfronts, Nishat & Shalimar Mughal Gardens, and pine-ringed Gulmarg meadows in 5 Days / 4 Nights starting at ₹26,000 by AC Innova with dedicated mountain chauffeur and optional houseboat stays.',
    crossLinkPath: '/explore/kashmir',
    crossLinkLabel: 'Explore Srinagar & Gulmarg Valley guide'
  },
  'himalayan-escape': {
    title: 'Shimla Manali Himalayan 6 Days Car Tour | Sawariya',
    description: 'Explore Shimla Mall Road, Solang Valley & Manali alpine peaks on a 6 Days / 5 Nights private AC Innova tour of Himachal Pradesh starting from ₹29,000.',
    h1: 'Shimla & Manali Himalayan 6 Days Car Tour',
    overview: 'Ascend pine-covered ridges to Shimla & Kufri before continuing through scenic Beas valleys to Hadimba Temple and Solang Valley in Manali over 6 Days / 5 Nights from ₹29,000 per AC Innova.',
    crossLinkPath: '/explore/himachal-pradesh',
    crossLinkLabel: 'Explore Himachal Pradesh Shimla & Manali guide'
  },
  'kerala-backwaters': {
    title: 'Kerala Backwaters & Munnar 6 Days Tour | Sawariya Tours',
    description: 'Tour Kochi, Munnar tea plantations & Alleppey houseboats on a 6 Days / 5 Nights private AC Innova Kerala backwaters package starting from ₹29,000 per car.',
    h1: 'Kerala Backwaters & Munnar 6 Days Private Car Tour',
    overview: 'Explore Fort Kochi heritage streets, emerald Munnar tea plantations, and serene Alleppey backwater houseboats across 6 Days / 5 Nights starting at ₹29,000 by private AC Innova with optional houseboat & resort stays.',
    crossLinkPath: '/explore/kerala',
    crossLinkLabel: 'Explore Munnar & Alleppey backwaters guide'
  }
};

export default function PackageDetails() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { currency } = useCurrency();
  const { language } = useLanguage();
  const { stateDisplayNames, packages: allCatalogPackages } = useCatalog();
  const [pkg, setPkg] = useState(null);
  const [selectedTierKey, setSelectedTierKey] = useState(() => searchParams.get('tier') || '');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState('');
  const [bookingStatus, setBookingStatus] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const loadPackage = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setError('');
    try {
      const res = await fetchPackageBySlug(slug);
      const rawPkg = res?.data?.data?.package || res?.data?.package;
      if (!rawPkg) {
        setNotFound(true);
        setPkg(null);
      } else {
        setPkg(normalizePackage(rawPkg));
      }
    } catch (err) {
      setPkg(null);
      if (err?.response?.status === 404) {
        setNotFound(true);
      } else {
        setError(
          (err?.code === 'HTML_RESPONSE_ERROR' ? err.message : '') ||
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          (err?.code === 'ECONNABORTED' ? 'Server is waking up — please tap Retry.' : '') ||
          'Unable to load package details right now.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadPackage();
  }, [loadPackage]);

  useEffect(() => {
    const paramTier = searchParams.get('tier') || '';
    if (paramTier) {
      setSelectedTierKey(paramTier);
    } else if (pkg?.tiers?.length) {
      setSelectedTierKey(pkg.tiers[0].key || pkg.tiers[0].label || '');
    } else {
      setSelectedTierKey('');
    }
  }, [pkg, searchParams]);

  useEffect(() => {
    if (loading) return;
    if (notFound || !pkg) {
      updatePageMeta({
        title: 'Tour Package Not Found | Sawariya Travels',
        description: 'This tour package could not be found. Explore verified Golden Triangle, Rajasthan, UP spiritual and Pan-India chauffeur tours.',
        canonicalPath: null,
        robots: 'noindex, follow'
      });
      return;
    }

    const pkgUrlPath = `/packages/${pkg.slug}`;
    const pkgStateName = stateDisplayNames[pkg.state] || pkg.state;
    const pkgImage = pkg.heroImage || pkg.images?.[0]?.src || '/images/home/agra-taj-mahal.webp';
    const citiesText = (pkg.cities || []).join(', ');
    const tierPrices = Array.isArray(pkg.tiers) && pkg.tiers.length
      ? pkg.tiers.map((t) => Number(t.priceINR)).filter((n) => Number.isFinite(n) && n > 0)
      : [];
    const basePrice = Number(pkg.priceINR) || 0;
    const offerSchema = tierPrices.length > 1
      ? {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: Math.min(...tierPrices),
          highPrice: Math.max(...tierPrices),
          offerCount: tierPrices.length,
          availability: 'https://schema.org/InStock',
          url: resolveAbsoluteUrl(pkgUrlPath),
          seller: { '@id': TRAVEL_AGENCY_ID }
        }
      : basePrice > 0
        ? {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: basePrice,
            availability: 'https://schema.org/InStock',
            url: resolveAbsoluteUrl(pkgUrlPath),
            seller: { '@id': TRAVEL_AGENCY_ID }
          }
        : undefined;

    const breadcrumbItems = [
      { name: 'Home', path: '/' },
      { name: 'Packages', path: '/packages' },
      ...(pkg.state ? [{ name: pkgStateName, path: `/explore/${pkg.state}` }] : []),
      { name: pkg.title, path: pkgUrlPath }
    ];

    const shortDuration = String(pkg.duration || '').split('(')[0].trim();
    const shortTitle = String(pkg.title || '').replace(/\s*\([^)]*\)\s*$/, '').trim() || pkg.title;
    const pkgSeo = PACKAGE_SEO_OVERRIDES[pkg.slug] || null;
    const faqSchemaNode = pkg.slug === 'golden-triangle-classic'
      ? {
          '@type': 'FAQPage',
          mainEntity: GOLDEN_TRIANGLE_FAQS.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a
            }
          }))
        }
      : null;

    updatePageMeta({
      title: pkgSeo?.title || formatSeoTitle(`${shortTitle}${shortDuration ? ` (${shortDuration})` : ''}`, { fallback: shortTitle }),
      description: pkgSeo?.description || `Book ${shortTitle}${shortDuration ? ` (${shortDuration})` : ''}${citiesText ? ` covering ${citiesText}` : ''} with private AC car, chauffeur & fuel${basePrice > 0 ? ` from ₹${basePrice.toLocaleString('en-IN')}` : ''}.`,
      canonicalPath: pkgUrlPath,
      robots: 'index, follow',
      image: pkgImage,
      schema: {
        '@context': 'https://schema.org',
        '@graph': [
          buildBreadcrumbListSchema(breadcrumbItems),
          {
            '@type': 'TouristTrip',
            name: pkgSeo?.h1 || pkg.title,
            description: pkgSeo?.description || `${pkg.title} (${pkg.duration}) — ${pkg.routeSummary || citiesText}. ${pkg.hotelInfo || ''}`.trim(),
            url: resolveAbsoluteUrl(pkgUrlPath),
            image: resolveAbsoluteUrl(pkgImage),
            touristType: pkg.category || 'Private Tour',
            provider: { '@id': TRAVEL_AGENCY_ID },
            itinerary: {
              '@type': 'ItemList',
              itemListElement: (pkg.cities || []).map((cityName, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: cityName
              }))
            },
            ...(offerSchema ? { offers: offerSchema } : {})
          },
          faqSchemaNode
        ].filter(Boolean)
      }
    });
  }, [loading, notFound, pkg, stateDisplayNames]);

  if (loading) {
    return (
      <section className="section">
        <div className="container">
          <LoadingSkeletonGrid count={2} columns={2} />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <ApiErrorState message={error} onRetry={loadPackage} />
        </div>
      </section>
    );
  }

  if (notFound || !pkg) {
    return (
      <div className="container section">
        <h1>Package not found</h1>
        <p className="muted">This tour package may have moved or is currently unavailable.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link className="btn btn-primary" to="/packages">Back to Packages</Link>
          <Link className="btn btn-outline" to="/explore">Explore India Destinations</Link>
        </div>
      </div>
    );
  }

  const tiers = Array.isArray(pkg.tiers) ? pkg.tiers : [];
  const activeTier = tiers.length
    ? tiers.find((t) => String(t.key || t.label).toLowerCase() === String(selectedTierKey).toLowerCase()) || tiers[0]
    : null;
  const activePriceINR = activeTier ? activeTier.priceINR : pkg.priceINR;
  const activeVehicleLabel = activeTier ? activeTier.vehicle : pkg.vehicle;
  const activeHotelLabel = activeTier ? activeTier.hotel : pkg.hotelInfo;
  const pkgStateName = stateDisplayNames[pkg.state] || pkg.state;
  const pkgCityTrail = (pkg.cities || []).join(' → ');
  const pkgOverviewCopy = [
    `This ${pkg.duration} ${String(pkg.category || 'private').toLowerCase()} journey focuses on ${pkg.routeSummary || pkgCityTrail || pkgStateName}.`,
    pkg.arrival && pkg.departure
      ? `Arrivals start in ${pkg.arrival} and conclude at ${pkg.departure}.`
      : pkgStateName
        ? `Operated across ${pkgStateName} with a dedicated private AC vehicle (${activeVehicleLabel}) and English-conversant chauffeur.`
        : '',
    tiers.length > 1
      ? `Compare ${tiers.length} configurable tiers (${tiers.map((tItem) => tItem.label).join(' / ')}) with stays arranged per selection or tailor your stops.`
      : (pkg.highlights?.[0] ? `Highlight focus: ${pkg.highlights[0]}.` : `Flexible arrangement: ${activeHotelLabel}.`)
  ].filter(Boolean).join(' ');

  const isInteractiveShowcase =
    pkg.slug === 'golden-triangle-classic' ||
    pkg.slug === 'delhi-vrindavan-mathura-agra-2d1n';
  const pkgSeo = PACKAGE_SEO_OVERRIDES[pkg.slug] || null;
  const seenRelated = new Set([pkg.slug]);
  const relatedPackages = [];
  for (const candidate of [
    ...(allCatalogPackages || []).filter((item) => item && item.state === pkg.state),
    ...(allCatalogPackages || []).filter((item) => item && item.category === pkg.category),
    ...(allCatalogPackages || [])
  ]) {
    if (!candidate || seenRelated.has(candidate.slug)) continue;
    seenRelated.add(candidate.slug);
    relatedPackages.push(candidate);
    if (relatedPackages.length >= 3) break;
  }
  const heroImage = pkg.heroImage || pkg.images?.[0]?.src || '';
  const daysMatch = (pkg.duration || '').match(/(\d+)\s*Day/i);
  const nightsMatch = (pkg.duration || '').match(/(\d+)\s*Night/i);
  const customUrl = buildCustomTripUrl({
    state: stateDisplayNames[pkg.state] || pkg.state,
    cities: (pkg.cities || []).join(', '),
    days: pkg.days || (daysMatch ? Number(daysMatch[1]) : 4),
    nights: pkg.nights ?? (nightsMatch ? Number(nightsMatch[1]) : 0),
    accommodation: resolveAccommodationPreset(activeHotelLabel),
    vehicle: activeVehicleLabel
  });

  const whatsappTierUrl = buildWhatsAppUrl({
    page: `/packages/${pkg.slug}`,
    item: activeTier
      ? `${pkg.title} — ${activeTier.label} (${activeTier.vehicle} · ${activeTier.hotel})`
      : pkg.title,
    currency,
    language
  });

  const whatsappGroupUrl = buildWhatsAppUrl({
    page: `/packages/${pkg.slug}`,
    item: `${pkg.title} — Group Upgrade (3–4 / 5–7 / Tempo Traveller / 35+ Coach)`,
    currency,
    language
  });

  const handleBookOnline = async () => {
    if (!isAuthenticated) {
      navigate(`/login?redirect=/packages/${pkg.slug}`);
      return;
    }
    setBookingBusy(true);
    setBookingStatus('');
    try {
      const res = await createBooking({
        bookingType: 'package',
        packageSlug: pkg.slug,
        ...(activeTier ? { packageTier: activeTier.key || activeTier.label } : {}),
        preferredCurrency: currency
      });
      const bk = res?.data?.data?.booking || res?.data?.booking;
      setBookingStatus(`Booking request ${bk?.bookingNumber || ''} created! View it anytime in My Bookings.`);
    } catch (err) {
      setBookingStatus(err?.response?.data?.message || 'Unable to create booking right now.');
    } finally {
      setBookingBusy(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <nav className="pkg-breadcrumb" aria-label="Breadcrumbs">
          <ol className="breadcrumb-list">
            <li><Link to="/">Home</Link></li>
            <li><Link to="/packages">Packages</Link></li>
            {pkg.state && (
              <li><Link to={`/explore/${pkg.state}`}>{stateDisplayNames[pkg.state] || pkg.state}</Link></li>
            )}
            <li><span aria-current="page">{pkg.title}</span></li>
          </ol>
        </nav>

        {isInteractiveShowcase ? (
          <div className="gt-page-hero-wrap">
            <GoldenTriangleShowcase
              pkg={pkg}
              mode="page"
              onBookOnline={handleBookOnline}
              bookingBusy={bookingBusy}
              bookingStatus={bookingStatus}
            />
          </div>
        ) : (
          <div className="pkg-detail-hero">
            {heroImage && (
              <div className="pkg-detail-photo">
                <img
                  src={heroImage}
                  alt={`${pkg.title}${pkg.cities?.length ? ` — ${pkg.cities.slice(0, 3).join(', ')} private chauffeur tour` : ''}`}
                  width={800}
                  height={450}
                  fetchpriority="high"
                  decoding="async"
                />
              </div>
            )}
            <div className="pkg-detail-summary">
              <span className="badge">{pkg.category} • {pkg.duration}</span>
              <h1>{pkgSeo?.h1 || pkg.title}</h1>
              <p className="muted">{pkg.routeSummary ? `Route: ${pkg.routeSummary}` : `Cities: ${(pkg.cities || []).join(' → ')}`} | {activeVehicleLabel}</p>
              <p style={{ margin: '0.45rem 0 0.85rem', lineHeight: 1.55 }}>
                {pkgSeo?.overview || pkgOverviewCopy}
                {pkgSeo?.crossLinkPath && (
                  <>
                    {' '}
                    <Link to={pkgSeo.crossLinkPath} style={{ textDecoration: 'underline', fontWeight: 600 }}>
                      {pkgSeo.crossLinkLabel}
                    </Link>
                  </>
                )}
              </p>

              {(pkg.arrival || pkg.departure || pkg.snapshot) && (
                <div className="pkg-meta-facts">
                  {pkg.arrival && <span><PlaneLanding size={14} /> <strong>Arrival:</strong> {pkg.arrival}</span>}
                  {pkg.departure && <span><PlaneTakeoff size={14} /> <strong>Departure:</strong> {pkg.departure}</span>}
                  {pkg.snapshot && <span><Compass size={14} /> <strong>Snapshot:</strong> {pkg.snapshot}</span>}
                </div>
              )}

              {Array.isArray(pkg.highlights) && pkg.highlights.length > 0 && (
                <ul className="pkg-highlights-grid">
                  {pkg.highlights.map((hl) => (
                    <li key={hl}><CheckCircle2 size={14} /> <span>{hl}</span></li>
                  ))}
                </ul>
              )}

              <PackageTierPreview
                pkg={pkg}
                variant="selector"
                selectedTierKey={activeTier?.key || activeTier?.label}
                onSelectTier={(tier) => setSelectedTierKey(tier.key || tier.label)}
              />

              <p className="muted">{activeHotelLabel}</p>
              <div className="pkg-fare-heading" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '0.4rem' }}>
                <span>{activeTier ? `${activeTier.label} Total Fare:` : 'Indicative Starting Fare:'}</span>
                <PriceWithUsd amount={activePriceINR} className="price-dual-heading" />
              </div>
              <p className="muted">{activeTier ? `${activeTier.guestScope} · ${activeTier.vehicle}` : pkg.priceBasis}</p>

              {pkg.groupUpgrade && (
                <div className="pkg-group-upgrade-note">
                  <Users size={15} />
                  <span><strong>Group Upgrade:</strong> {pkg.groupUpgrade}</span>
                  <a href={whatsappGroupUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp btn-sm">
                    <WhatsAppIcon size={14} /> Quote Group
                  </a>
                </div>
              )}

              <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={bookingBusy}
                  onClick={handleBookOnline}
                >
                  {bookingBusy ? 'Creating Booking…' : activeTier ? `Book ${activeTier.label} Online` : 'Book Online'}
                </button>
                <Link to={customUrl} className="btn btn-outline">Customize This Trip <ArrowRight size={15} /></Link>
                <a href={whatsappTierUrl} target="_blank" rel="noreferrer" className="btn btn-whatsapp">
                  <WhatsAppIcon size={15} /> Request WhatsApp Quote
                </a>
              </div>
              {bookingStatus && (
                <p style={{ marginTop: 10, fontWeight: 600 }}>
                  {bookingStatus} <Link to="/my-bookings" style={{ textDecoration: 'underline' }}>Go to My Bookings</Link>
                </p>
              )}
            </div>
          </div>
        )}

        <PackageItineraryDetails pkg={pkg} variant="page" />

        {pkg.slug === 'golden-triangle-classic' && (
          <section style={{ marginTop: '2.25rem' }} aria-labelledby="gt-faqs-heading">
            <div className="section-header" style={{ marginBottom: '1rem' }}>
              <div>
                <span className="section-kicker">— &nbsp; GOLDEN TRIANGLE FAQ</span>
                <h2 id="gt-faqs-heading">Golden Triangle Tour 5 Days FAQs</h2>
              </div>
              <Link className="text-link" to="/packages/classic-golden-triangle-private-tour">
                Compare 3★–5★ hotel tier package <ArrowRight size={15} />
              </Link>
            </div>
            <div className="faq-grid">
              {GOLDEN_TRIANGLE_FAQS.map((item, index) => (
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
        )}

        {relatedPackages.length > 0 && (
          <section style={{ marginTop: '2.25rem' }} aria-labelledby="related-packages-heading">
            <div className="section-header" style={{ marginBottom: '1rem' }}>
              <div>
                <span className="section-kicker">— &nbsp; MORE PRIVATE CIRCUITS</span>
                <h2 id="related-packages-heading">
                  Related {pkgStateName ? `${pkgStateName} & India` : 'India'} Tour Packages
                </h2>
              </div>
              <Link className="text-link" to="/packages">
                All India packages <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid-3">
              {relatedPackages.map((item) => <PackageCard key={item.slug} pkg={item} />)}
            </div>
          </section>
        )}

        <aside className="city-stay-box" style={{ marginTop: '2rem' }}>
          <div>
            <span className="section-kicker">— &nbsp; DESTINATION GUIDES, FLEET &amp; POLICIES</span>
            <h2>Explore Connected Guides &amp; Booking Terms for {pkg.title}</h2>
            <p className="muted">
              Review all inclusions and exclusions listed above, explore local sightseeing details{pkgStateName ? ` in ${pkgStateName}` : ''}, or adjust pickup dates, vehicle class, and hotel stays before confirming under our{' '}
              <Link to="/policies/booking" style={{ textDecoration: 'underline' }}>Booking Policy</Link> and <Link to="/policies/cancellation" style={{ textDecoration: 'underline' }}>Cancellation Policy</Link>.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {pkg.state && (
              <Link to={`/explore/${pkg.state}`} className="btn btn-outline">Explore {pkgStateName} Guide</Link>
            )}
            <Link to="/fleet" className="btn btn-outline">Compare Chauffeur Fleet</Link>
            <Link to={`/book-a-ride${pkg.state ? `?state=${encodeURIComponent(pkg.state)}` : ''}`} className="btn btn-outline">Outstation Cab Rates</Link>
            <Link to={customUrl} className="btn btn-primary">Tailor This Itinerary <ArrowRight size={15} /></Link>
          </div>
        </aside>

        <div style={{ marginTop: '2.25rem' }}>
          <SawariyaStandardBanner pagePath={`/packages/${pkg.slug}`} pkgTitle={pkg.title} />
        </div>
      </div>
    </section>
  );
}
