import { FLEET_IMAGES, INITIAL_FLEET, OUTSTATION_ROUTES, PACKAGES } from '../../data/catalog';
import { findRideCity } from '../../data/rideDestinations';
import { STATE_THEMES } from '../../themes/stateThemes';

const STATE_DROPDOWN_IMAGES = {
  rajasthan: '/images/home/rajasthan-amber-fort.jpg',
  delhi: '/images/home/delhi-india-gate.jpg',
  'uttar-pradesh': '/images/home/agra-taj-mahal.jpg',
  goa: '/images/home/goa-beach.jpg',
  kerala: '/images/home/kerala-backwaters.jpg',
  kashmir: '/images/home/kashmir-dal-lake.jpg',
  'himachal-pradesh': '/images/home/himachal-manali.jpg'
};

const FEATURED_CITIES = [
  { label: 'Jaipur', detail: 'The Pink City', to: '/explore/rajasthan/jaipur', image: '/images/home/jaipur-hawa-mahal.jpg' },
  { label: 'Agra', detail: 'Taj Mahal & Fort', to: '/explore/uttar-pradesh/agra', image: '/images/home/agra-taj-mahal.jpg' },
  { label: 'Varanasi', detail: 'Sacred Ganga Ghats', to: '/explore/uttar-pradesh/varanasi', image: '/images/home/varanasi-ghats.jpg' },
  { label: 'Ayodhya', detail: 'Ram Janmabhoomi', to: '/explore/uttar-pradesh/ayodhya', image: '/images/cities/ayodhya-ram-mandir.jpg' },
  { label: 'Udaipur', detail: 'City of Lakes', to: '/explore/rajasthan/udaipur', image: '/images/home/udaipur-lake-palace.jpg' },
  { label: 'Jodhpur', detail: 'The Blue City', to: '/explore/rajasthan/jodhpur', image: '/images/home/jodhpur-blue-city.jpg' },
  { label: 'Jaisalmer', detail: 'The Golden City', to: '/explore/rajasthan/jaisalmer', image: '/images/home/jaisalmer-desert.jpg' }
];

const PACKAGE_CATEGORIES = [
  { label: 'All Tour Packages', detail: 'Full catalog & filters', to: '/packages', image: '/images/home/rajasthan-amber-fort.jpg' },
  { label: 'Golden Triangle', detail: 'Delhi · Agra · Jaipur', to: '/packages?category=Golden%20Triangle', image: '/images/cities/old-delhi-red-fort.jpg' },
  { label: 'Same-Day Tours', detail: 'Jaipur, Delhi & Agra', to: '/packages?category=Same-Day%20Tours', image: '/images/cities/south-delhi-qutub.jpg' },
  { label: 'Rajasthan Tours', detail: 'Forts, lakes & desert', to: '/packages?category=Rajasthan', image: '/images/home/jaisalmer-desert.jpg' },
  { label: 'Delhi & UP Spiritual', detail: 'Varanasi, Ayodhya & Prayagraj', to: '/packages?category=Delhi%20%26%20UP', image: '/images/cities/mathura-prem-mandir.jpg' },
  { label: 'Multi-Day Heritage', detail: 'Private palace circuits', to: '/packages?category=Multi-Day%20Heritage', image: '/images/home/udaipur-lake-palace.jpg' },
  { label: 'Pan-India Escapes', detail: 'Himachal & Kerala', to: '/packages?category=Pan-India', image: '/images/cities/munnar-tea-gardens.jpg' }
];

const POPULAR_PACKAGE_SLUGS = [
  'golden-triangle-classic',
  'royal-rajasthan-heritage',
  'jaipur-same-day-sightseeing',
  'varanasi-ayodhya-spiritual-tour',
  'agra-taj-same-day',
  'udaipur-lakes-escape'
];

const POPULAR_PACKAGE_THUMBNAILS = {
  'golden-triangle-classic': '/images/home/agra-taj-mahal.jpg',
  'royal-rajasthan-heritage': '/images/home/jodhpur-blue-city.jpg',
  'jaipur-same-day-sightseeing': '/images/home/jaipur-hawa-mahal.jpg',
  'varanasi-ayodhya-spiritual-tour': '/images/home/varanasi-ghats.jpg',
  'agra-taj-same-day': '/images/cities/mathura-prem-mandir.jpg',
  'udaipur-lakes-escape': '/images/home/udaipur-lake-palace.jpg'
};

const parseRoute = (route) => {
  const [pickup, destination] = route.split('→').map((part) => part.trim());
  return { pickup, destination };
};

export const buildNavItems = (formatPrice, t = (key) => key) => {
  const stateLinks = Object.values(STATE_THEMES)
    .filter((st) => st.id !== 'all-india' && st.id !== 'jaipur')
    .map((st) => ({
      label: st.name,
      detail: st.themeName,
      to: `/explore/${st.id}`,
      image: STATE_DROPDOWN_IMAGES[st.id],
      stateId: st.id
    }));

  const popularPackages = POPULAR_PACKAGE_SLUGS.map((slug) => PACKAGES.find((pkg) => pkg.slug === slug))
    .filter(Boolean)
    .map((pkg) => ({
      label: pkg.title,
      detail: `${pkg.duration} · From ${formatPrice(pkg.priceINR)}`,
      to: `/packages/${pkg.slug}`,
      image: POPULAR_PACKAGE_THUMBNAILS[pkg.slug]
    }));

  const fleetLinks = INITIAL_FLEET.map((vehicle) => ({
    label: vehicle.name,
    detail: `${formatPrice(vehicle.rental12h80kmINR)} · 12h/80km · +${formatPrice(vehicle.extraHourINR)}/hr`,
    to: `/fleet?vehicle=${vehicle.id}#car-rental-builder`,
    image: FLEET_IMAGES[vehicle.id]
  }));

  const routeLinks = OUTSTATION_ROUTES.slice(0, 8).map((item) => {
    const { pickup, destination } = parseRoute(item.route);
    const destCity = findRideCity(destination);
    const params = new URLSearchParams({
      ...(destCity?.stateId ? { state: destCity.stateId } : {}),
      tripCategory: destCity?.name || destination,
      pickup,
      destination
    });
    return {
      label: item.route,
      detail: `${item.distance} · ${item.duration} · From ${formatPrice(item.fareINR)}`,
      to: `/book-a-ride?${params.toString()}`
    };
  });

  return [
    { id: 'home', label: t('nav.home'), to: '/' },
    { id: 'about', label: t('nav.about'), to: '/about', matchPaths: ['/about', '/contact'] },
    {
      id: 'explore',
      label: t('nav.explore'),
      to: '/explore',
      matchPaths: ['/explore', '/travel-by-mood'],
      wide: true,
      align: 'left',
      columns: [
        {
          heading: t('nav.exploreByState'),
          items: stateLinks
        },
        {
          heading: t('nav.topCities'),
          items: FEATURED_CITIES
        }
      ],
      footerLinks: [
        { label: t('nav.viewAllDestinations'), to: '/explore' },
        { label: t('nav.travelByMood'), to: '/travel-by-mood' }
      ]
    },
    {
      id: 'packages',
      label: t('nav.packages'),
      to: '/packages',
      matchPaths: ['/packages'],
      wide: true,
      align: 'center',
      columns: [
        {
          heading: t('nav.byCategory'),
          items: PACKAGE_CATEGORIES
        },
        {
          heading: t('nav.popularPackages'),
          items: popularPackages
        }
      ],
      footerLinks: [
        { label: t('nav.browseAllPackages'), to: '/packages' },
        { label: t('nav.customizeYourTrip'), to: '/custom-trip' }
      ]
    },
    {
      id: 'fleet',
      label: t('nav.fleet'),
      to: '/fleet',
      matchPaths: ['/fleet'],
      wide: true,
      align: 'center',
      columns: [
        {
          heading: t('nav.ourFleet'),
          items: fleetLinks
        },
        {
          heading: t('nav.rentalOptions'),
          items: [
            { label: '12 Hrs / 80 km Flexible Pack', detail: 'No fixed destination · Extra hr & km clear', to: '/fleet#car-rental-builder', image: '/images/fleet/dzire-side.jpg' },
            { label: 'With Private Chauffeur', detail: 'Checked by default · Driver included', to: '/fleet?chauffeur=true#car-rental-builder', image: '/images/fleet/dzire-dashboard.jpg' },
            { label: 'Car-Only Rental (No Driver)', detail: 'Uncheck chauffeur option for car-only hire', to: '/fleet?chauffeur=false#car-rental-builder', image: '/images/fleet/etios-dashboard.jpg' },
            { label: 'Compare Full Rental Fleet', detail: 'Dzire, Etios, Ertiga & Innova Crysta', to: '/fleet', image: '/images/fleet/dzire-cabin.jpg' }
          ]
        }
      ],
      footerLinks: [
        { label: t('nav.compareFullFleet'), to: '/fleet' },
        { label: t('nav.bookVehicle'), to: '/book-a-ride' }
      ]
    },
    {
      id: 'routes',
      label: t('nav.routes'),
      to: '/book-a-ride',
      matchPaths: ['/book-a-ride'],
      wide: true,
      align: 'right',
      columns: [
        {
          heading: t('nav.popularNorthRoutes'),
          items: routeLinks.slice(0, 4)
        },
        {
          heading: t('nav.moreIntercityRoutes'),
          items: routeLinks.slice(4)
        }
      ],
      footerLinks: [
        { label: t('nav.bookVehicle'), to: '/book-a-ride' },
        { label: t('nav.compareFullFleet'), to: '/fleet' }
      ]
    },
    {
      id: 'custom',
      label: t('nav.customTrip'),
      to: '/custom-trip',
      matchPaths: ['/custom-trip', '/stories', '/my-bookings'],
      wide: false,
      align: 'right',
      columns: [
        {
          heading: t('nav.planYourJourney'),
          items: [
            { label: 'Custom Trip Builder', detail: '8-step tailored quote wizard', to: '/custom-trip' },
            { label: 'Travel by Mood', detail: 'Family, Heritage, Spiritual & more', to: '/travel-by-mood' },
            { label: 'Travel Stories & Guides', detail: 'Verified field guides', to: '/stories' },
            { label: 'My Bookings', detail: 'Track trips & wishlists', to: '/my-bookings' }
          ]
        }
      ]
    },
    {
      id: 'policies',
      label: t('nav.policies', 'Privacy and Policy'),
      to: '/policies/privacy',
      matchPaths: ['/policies'],
      wide: false,
      align: 'right',
      columns: [
        {
          heading: t('nav.legalPolicies', 'Privacy & Policies'),
          items: [
            { label: 'Booking Policy', detail: 'Confirmation & quote terms', to: '/policies/booking' },
            { label: 'Cancellation Policy', detail: 'Slab-based cancellation rules', to: '/policies/cancellation' },
            { label: 'Refund Policy', detail: '5–7 working days timeline', to: '/policies/refund' },
            { label: 'Payment Policy', detail: 'Accepted payment methods', to: '/policies/payment' },
            { label: 'Privacy Policy', detail: 'Data protection & usage', to: '/policies/privacy' },
            { label: 'Terms & Conditions', detail: 'Service scope & terms', to: '/policies/terms' }
          ]
        }
      ]
    }
  ];
};
