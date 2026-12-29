import { findDestinationCity } from '../../utils/customTrip';

const PACKAGE_CATEGORIES = [
  { label: 'All Tour Packages', detail: 'Full catalog & filters', to: '/packages', image: '/images/home/po71el3cayjwxmtjszgb.webp' },
  { label: 'Golden Triangle', detail: 'Delhi · Agra · Jaipur', to: '/packages?category=Golden%20Triangle', image: '/images/cities/xqibsk7bizmgmszjliqn.webp' },
  { label: 'Same-Day Tours', detail: 'Jaipur, Delhi & Agra', to: '/packages?category=Same-Day%20Tours', image: '/images/cities/uebrnu0idgwx9jfyjphq.webp' },
  { label: 'Rajasthan Tours', detail: 'Forts, lakes & desert', to: '/packages?category=Rajasthan', image: '/images/home/nanakwn53zxbnvn6fgik.webp' },
  { label: 'Delhi & UP Spiritual', detail: 'Varanasi, Ayodhya & Prayagraj', to: '/packages?category=Delhi%20%26%20UP', image: '/images/cities/mathura-prem-mandir.webp' },
  { label: 'Multi-Day Heritage', detail: 'Private palace circuits', to: '/packages?category=Multi-Day%20Heritage', image: '/images/home/ezvikiqgdffpxbrb5ibh.webp' },
  { label: 'Pan-India Escapes', detail: 'Himachal & Kerala', to: '/packages?category=Pan-India', image: '/images/cities/pnjll99kezijugudivy7.webp' }
];

const parseRoute = (route) => {
  const [pickup, destination] = route.split('→').map((part) => part.trim());
  return { pickup, destination };
};

export const buildNavItems = (
  formatPrice,
  t = (key) => key,
  { vehicles = [], packages = [], states = [], featuredCities = [], allCities = [], routes = [] } = {}
) => {
  const stateLinks = states
    .filter((st) => st.showInExplore !== false)
    .map((st) => ({
      label: st.name,
      detail: st.themeName || st.name,
      to: `/explore/${st.slug}`,
      image: st.cardImage || st.heroImage,
      stateId: st.slug
    }));

  const cityLinks = (featuredCities.length ? featuredCities : allCities.slice(0, 7)).map((city) => ({
    label: city.name,
    detail: city.subtitle || city.stateName,
    to: `/explore/${city.stateSlug}/${city.slug}`,
    image: city.homeCardImage || city.image
  }));

  const popularSource = packages.filter((pkg) => pkg.popular);
  const popularList = (popularSource.length ? popularSource : packages).slice(0, 6);
  const popularPackages = popularList.map((pkg) => ({
    label: pkg.title,
    detail: `${pkg.duration} · From ${formatPrice(pkg.priceINR)}`,
    to: `/packages/${pkg.slug}`,
    image: pkg.images?.[0]?.src || pkg.heroImage
  }));

  const fleetLinks = vehicles.map((vehicle) => {
    const slug = vehicle.slug || vehicle.id;
    const baseH = Number(vehicle.basePackageHours) || 12;
    const baseKm = Number(vehicle.basePackageKm) || 80;
    return {
      label: vehicle.name,
      detail: `${formatPrice(vehicle.rental12h80kmINR)} (${baseH}h/${baseKm}km) · Driver Incl. · +${formatPrice(vehicle.ratePerKmINR)}/km`,
      to: `/fleet?vehicle=${slug}#car-rental-builder`,
      image: vehicle.heroImage || vehicle.gallery?.[0]?.src
    };
  });

  const routeLinks = routes.slice(0, 8).map((item) => {
    const { pickup, destination } = parseRoute(item.route);
    const destCity = findDestinationCity(allCities, destination);
    const params = new URLSearchParams({
      ...(item.slug ? { route: item.slug } : {}),
      ...(destCity?.stateSlug ? { state: destCity.stateSlug } : {}),
      tripCategory: destCity?.name || destination,
      pickup,
      destination
    });
    return {
      label: item.route,
      detail: `${item.distance} · ${item.estimatedDuration || item.duration} · From ${formatPrice(item.oneWayFareINR ?? item.fareINR)}`,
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
          items: stateLinks.length
            ? stateLinks
            : [{ label: t('nav.viewAllDestinations'), detail: 'Explore states across India', to: '/explore' }]
        },
        {
          heading: t('nav.topCities'),
          items: cityLinks.length
            ? cityLinks
            : [{ label: t('nav.viewAllDestinations'), detail: 'Explore top heritage cities', to: '/explore' }]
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
          items: popularPackages.length
            ? popularPackages
            : [{ label: t('nav.browseAllPackages'), detail: 'Explore live packages', to: '/packages' }]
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
          items: fleetLinks.length
            ? fleetLinks
            : [{ label: t('nav.compareFullFleet'), detail: 'View live fleet & pricing', to: '/fleet' }]
        },
        {
          heading: t('nav.rentalOptions'),
          items: [
            { label: 'Flexible Rental Packs', detail: '6h/60km, 8h/80km, 10h/100km & 12h/80km', to: '/fleet#car-rental-builder', image: '/images/fleet/gnc7krgggnioyhtn6rdg.webp' },
            { label: 'Private Chauffeur Included', detail: 'Driver included in package price · ₹0 extra', to: '/fleet#car-rental-builder', image: '/images/fleet/m6oupfjlt1degnilv6ka.webp' },
            { label: 'Delhi & NCR Pickups', detail: 'Primary starting hub + Jaipur & Pan-India', to: '/book-a-ride', image: '/images/fleet/om0vmb98ijb08vswt0oa.webp' },
            { label: 'Compare Full Rental Fleet', detail: 'Dzire, Etios, Ertiga & Innova Crysta', to: '/fleet', image: '/images/fleet/imscfmvywmaqhfijpsfl.webp' }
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
