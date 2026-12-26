import { INITIAL_FLEET, OUTSTATION_ROUTES, PACKAGES } from '../../data/catalog';
import { findRideCity } from '../../data/rideDestinations';
import { STATE_THEMES } from '../../themes/stateThemes';

const FEATURED_CITIES = [
  { label: 'Jaipur', detail: 'The Pink City', to: '/explore/rajasthan/jaipur' },
  { label: 'Agra', detail: 'Taj Mahal & Fort', to: '/explore/uttar-pradesh/agra' },
  { label: 'Varanasi', detail: 'Sacred Ganga Ghats', to: '/explore/uttar-pradesh/varanasi' },
  { label: 'Ayodhya', detail: 'Ram Janmabhoomi', to: '/explore/uttar-pradesh/ayodhya' },
  { label: 'Udaipur', detail: 'City of Lakes', to: '/explore/rajasthan/udaipur' },
  { label: 'Jodhpur', detail: 'The Blue City', to: '/explore/rajasthan/jodhpur' },
  { label: 'Jaisalmer', detail: 'The Golden City', to: '/explore/rajasthan/jaisalmer' }
];

const PACKAGE_CATEGORIES = [
  { label: 'All Tour Packages', detail: 'Full catalog & filters', to: '/packages' },
  { label: 'Golden Triangle', detail: 'Delhi · Agra · Jaipur', to: '/packages?category=Golden%20Triangle' },
  { label: 'Same-Day Tours', detail: 'Jaipur, Delhi & Agra', to: '/packages?category=Same-Day%20Tours' },
  { label: 'Rajasthan Tours', detail: 'Forts, lakes & desert', to: '/packages?category=Rajasthan' },
  { label: 'Delhi & UP Spiritual', detail: 'Varanasi, Ayodhya & Prayagraj', to: '/packages?category=Delhi%20%26%20UP' },
  { label: 'Multi-Day Heritage', detail: 'Private palace circuits', to: '/packages?category=Multi-Day%20Heritage' },
  { label: 'Pan-India Escapes', detail: 'Himachal & Kerala', to: '/packages?category=Pan-India' }
];

const POPULAR_PACKAGE_SLUGS = [
  'golden-triangle-classic',
  'royal-rajasthan-heritage',
  'jaipur-same-day-sightseeing',
  'varanasi-ayodhya-spiritual-tour',
  'agra-taj-same-day',
  'udaipur-lakes-escape'
];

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
      swatch: st.colors.primary,
      stateId: st.id
    }));

  const popularPackages = POPULAR_PACKAGE_SLUGS.map((slug) => PACKAGES.find((pkg) => pkg.slug === slug))
    .filter(Boolean)
    .map((pkg) => ({
      label: pkg.title,
      detail: `${pkg.duration} · From ${formatPrice(pkg.priceINR)}`,
      to: `/packages/${pkg.slug}`
    }));

  const fleetLinks = INITIAL_FLEET.map((vehicle) => ({
    label: vehicle.name,
    detail: `${vehicle.category} · ${vehicle.passengers} · ${formatPrice(vehicle.ratePerKmINR)}/km`,
    to: `/fleet#${vehicle.id}`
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
      align: 'left',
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
          heading: t('nav.exploreByState'),
          items: [
            { label: 'Rajasthan Cities', detail: 'Jaipur, Udaipur, Jodhpur & Jaisalmer', to: '/book-a-ride?state=rajasthan&tripCategory=Jaipur' },
            { label: 'Delhi / NCR', detail: 'New Delhi, Old Delhi & South Delhi', to: '/book-a-ride?state=delhi&tripCategory=New%20Delhi' },
            { label: 'Uttar Pradesh', detail: 'Agra, Varanasi, Ayodhya & Mathura', to: '/book-a-ride?state=uttar-pradesh&tripCategory=Agra' },
            { label: 'Goa, Kerala & Mountains', detail: 'North Goa, Munnar, Srinagar & Manali', to: '/book-a-ride?state=goa&tripCategory=North%20Goa' }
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
      id: 'about',
      label: t('nav.about'),
      to: '/about',
      matchPaths: ['/about', '/contact', '/policies'],
      wide: false,
      align: 'right',
      columns: [
        {
          heading: t('nav.companyPolicies'),
          items: [
            { label: 'About Sawariya Travels', detail: 'Jaipur-based chauffeur team', to: '/about' },
            { label: 'Contact & Inquiry', detail: 'Call, WhatsApp or message us', to: '/contact' },
            { label: 'Booking Policy', detail: 'Confirmation & quote terms', to: '/policies/booking' },
            { label: 'Cancellation & Refund', detail: 'Terms & eligible refunds', to: '/policies/cancellation' },
            { label: 'Payment Policy', detail: 'Accepted payment methods', to: '/policies/payment' },
            { label: 'Terms & Privacy', detail: 'Terms & conditions', to: '/policies/terms' }
          ]
        }
      ]
    }
  ];
};
