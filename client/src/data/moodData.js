export const MOOD_PROFILES = [
  {
    mood: 'Family Holiday',
    eyebrow: 'MULTI-GENERATION COMFORT',
    tagline: 'Unhurried days, spacious cabins & kid-friendly sightseeing pacing',
    layout: 'wide-checklist',
    image: '/images/cities/ajmer-ana-sagar.jpg',
    state: 'Rajasthan',
    stateId: 'rajasthan',
    primaryCity: 'Jaipur',
    cities: 'Jaipur, Ajmer, Pushkar, Udaipur',
    days: 6,
    nights: 5,
    accommodation: 'Standard Stay',
    vehicle: 'Toyota Innova Crysta',
    packageSlug: 'royal-rajasthan-heritage',
    badge: 'Most Popular for Families',
    highlightsTitle: 'Built Around Family Comfort',
    highlights: [
      { label: 'Cabin Space', value: '6–7 Pax Ertiga / Innova Crysta with generous stroller & bag boot' },
      { label: 'Daily Rhythm', value: '8:30 AM calm starts with frequent snack, lunch & rest stops' },
      { label: 'Hotel Fit', value: 'Verified family-friendly 3★ & 4★ hotels with adjoining rooms on request' },
      { label: 'Safety First', value: 'Courteous highway chauffeurs vetted for senior & child-friendly driving' }
    ],
    routePreview: ['Jaipur Forts & Bazaars (2N)', 'Ajmer & Pushkar Lake (1N)', 'Udaipur Lakeside Stays (2N)']
  },
  {
    mood: 'Romantic Escape',
    eyebrow: 'COUPLES & HONEYMOONS',
    tagline: 'Sunset lake palaces, candlelight heritage havelis & private scenic drives',
    layout: 'editorial-couple',
    image: '/images/home/udaipur-lake-palace.jpg',
    state: 'Rajasthan',
    stateId: 'rajasthan',
    primaryCity: 'Udaipur',
    cities: 'Udaipur, Jaipur, Agra',
    days: 5,
    nights: 4,
    accommodation: 'Premium hotel',
    vehicle: 'Toyota Etios',
    packageSlug: 'udaipur-lakes-escape',
    badge: 'Private Sedan · No Shared Transfers',
    moments: [
      { time: 'Dawn', detail: 'Sunrise Taj Mahal garden walk or quiet Fateh Sagar lakeside coffee' },
      { time: 'Dusk', detail: 'Lake Pichola sunset boat point & private rooftop fort-view dining' },
      { time: 'Stays', detail: 'Restored heritage havelis & lake-facing boutique retreats' }
    ],
    seasonNote: 'Best Season: Oct – Mar (cool evenings) · Jul – Sep (Monsoon Udaipur lakes)'
  },
  {
    mood: 'Adventure',
    eyebrow: 'DUNES, SNOW VALLEYS & PASSES',
    tagline: 'From Thar Desert sunset safaris to Kashmir snow meadows and Himachal ridges',
    layout: 'terrain-split',
    image: '/images/cities/gulmarg-snow-valley.jpg',
    state: 'Kashmir',
    stateId: 'kashmir',
    primaryCity: 'Gulmarg',
    cities: 'Srinagar, Gulmarg, Manali',
    days: 6,
    nights: 5,
    accommodation: 'Standard Stay',
    vehicle: 'Maruti Suzuki Ertiga',
    packageSlug: 'kashmir-paradise-tour',
    badge: 'Desert + Alpine Specialists',
    terrains: [
      {
        title: 'Thar Desert Track',
        region: 'Jaisalmer · Bikaner',
        detail: 'Sam Sand Dunes camel sunset, 4x4 dune bashing coordination & desert camp nights.'
      },
      {
        title: 'Alpine & Snow Track',
        region: 'Gulmarg · Solang · Kufri',
        detail: 'Gondola ridge transfers, winter-experienced mountain drivers & valley day hikes.'
      }
    ]
  },
  {
    mood: 'Spiritual Travel',
    eyebrow: 'SACRED GHATS & TEMPLES',
    tagline: 'Varanasi Ganga Aarti, Ayodhya Darshan & Braj heritage at a peaceful pace',
    layout: 'darshan-schedule',
    image: '/images/cities/pushkar-lake-ghats.jpg',
    state: 'Uttar Pradesh',
    stateId: 'uttar-pradesh',
    primaryCity: 'Varanasi',
    cities: 'Varanasi, Ayodhya, Prayagraj, Mathura & Vrindavan',
    days: 4,
    nights: 3,
    accommodation: 'Standard Stay',
    vehicle: 'Maruti Suzuki Ertiga',
    packageSlug: 'varanasi-ayodhya-spiritual-tour',
    badge: 'Senior-Friendly Pacing',
    schedule: [
      { slot: '05:30 AM', title: 'Dawn Ghat & Aarti Drop', note: 'Early hotel pickup timed for Subah-e-Banaras, Triveni Sangam & Mangala Darshan.' },
      { slot: '12:30 PM', title: 'Midday Rest & Clean Dining', note: 'Unhurried afternoon hotel break near temple corridors so elders never feel rushed.' },
      { slot: '06:00 PM', title: 'Evening Ganga & Saryu Aarti', note: 'Chauffeur familiar with temple drop zones & calm return pickup after Aarti.' }
    ]
  },
  {
    mood: 'Wildlife',
    eyebrow: 'JUNGLE & FORT TRAILS',
    tagline: 'Early-morning tiger reserve transfers paired with ancient hilltop forts',
    layout: 'safari-card',
    image: '/images/home/ranthambore-tiger.jpg',
    state: 'Rajasthan',
    stateId: 'rajasthan',
    primaryCity: 'Ranthambore',
    cities: 'Jaipur, Ranthambore',
    days: 3,
    nights: 2,
    accommodation: 'Premium hotel',
    vehicle: 'Toyota Innova Crysta',
    packageSlug: 'royal-rajasthan-heritage',
    badge: 'Pre-Dawn Gate Punctuality',
    safariFacts: [
      { k: 'Morning Safari Drop', v: '05:45 AM gate-ready hotel transfer' },
      { k: 'Safari Zones', v: 'Zones 1–10 Sawai Madhopur coordination' },
      { k: 'Prime Season', v: 'Oct – Jun (Apr – Jun highest sighting)' },
      { k: 'Stay Style', v: 'Forest-edge lodges & heritage wildlife resorts' }
    ]
  },
  {
    mood: 'Luxury Travel',
    eyebrow: 'WHITE-GLOVE CONCIERGE',
    tagline: '5★ Palace hotels, captain-seat Innova Crysta & curated private touring',
    layout: 'luxury-banner',
    image: 'https://upload.wikimedia.org/wikipedia/commons/6/69/City_Palace%2C_Jaipur.jpg',
    state: 'Rajasthan',
    stateId: 'rajasthan',
    primaryCity: 'Jaipur',
    cities: 'Delhi, Agra, Jaipur, Udaipur',
    days: 7,
    nights: 6,
    accommodation: 'Luxury hotel',
    vehicle: 'Toyota Innova Crysta',
    packageSlug: 'golden-triangle-classic',
    badge: 'Chauffeur-Concierge Tier',
    conciergePoints: [
      'Captain-seat Toyota Innova Crysta with bottled water & clean cabin upkeep',
      'Curated 5★ heritage palace & boutique luxury property shortlists',
      'Senior English-conversant highway chauffeurs with multi-day route expertise',
      'Single point of contact in Jaipur from arrival pickup through departure drop'
    ]
  },
  {
    mood: 'Weekend Getaway',
    eyebrow: 'SHORT 2 TO 4 DAY ESCAPES',
    tagline: 'Quick road trips & coastal breaks without taking a full week off work',
    layout: 'weekend-matrix',
    image: '/images/home/goa-beach.jpg',
    state: 'Goa',
    stateId: 'goa',
    primaryCity: 'North Goa',
    cities: 'North Goa, South Goa',
    days: 3,
    nights: 2,
    accommodation: 'Standard Stay',
    vehicle: 'Maruti Suzuki Swift Dzire',
    packageSlug: 'goa-coastal-escape',
    badge: 'Zero Transit Hassle',
    escapes: [
      { route: 'Delhi → Agra Same-Day / 1N', drive: '~4 hrs · Taj Sunrise & Fort' },
      { route: 'Delhi → Jaipur 2N Heritage', drive: '~5.5 hrs · Amber & Hawa Mahal' },
      { route: 'North & South Goa 3N Coastal', drive: 'Beach hopping, forts & sunset cruises' }
    ]
  },
  {
    mood: 'Nature Retreat',
    eyebrow: 'TEA HILLS, BACKWATERS & VALLEYS',
    tagline: 'Slow mornings beside misty tea slopes, quiet backwaters & mountain lakes',
    layout: 'scenic-wellness',
    image: '/images/cities/munnar-tea-gardens.jpg',
    state: 'Kerala',
    stateId: 'kerala',
    primaryCity: 'Munnar',
    cities: 'Munnar, Alleppey',
    days: 5,
    nights: 4,
    accommodation: 'Premium hotel',
    vehicle: 'Maruti Suzuki Ertiga',
    packageSlug: 'kerala-backwaters',
    badge: 'Slow-Travel Pace',
    landscapes: [
      { name: 'Munnar Tea Estates', tag: '1,600m Hills', note: 'Rolling mist, cardamom estates & quiet viewpoints.' },
      { name: 'Alleppey Backwaters', tag: 'Houseboat Stay', note: 'Glide past coconut palms on tranquil canals.' },
      { name: 'Dal Lake & Himachal Pine', tag: 'North Valleys', note: 'Cool alpine air in Srinagar, Shimla & Manali.' }
    ]
  },
  {
    mood: 'Heritage Experience',
    eyebrow: 'UNESCO MONUMENTS & FORTS',
    tagline: 'Walk through centuries of Mughal, Rajput & imperial Indian architecture',
    layout: 'era-timeline',
    image: '/images/cities/old-delhi-red-fort.jpg',
    state: 'Delhi / NCR',
    stateId: 'delhi',
    primaryCity: 'New Delhi',
    cities: 'New Delhi, Old Delhi, Agra, Jaipur',
    days: 5,
    nights: 4,
    accommodation: 'Standard Stay',
    vehicle: 'Toyota Etios',
    packageSlug: 'golden-triangle-classic',
    badge: '6+ UNESCO Landmarks',
    eras: [
      { century: '12th–16th C', sites: 'Qutub Minar, Amber Fort & Fatehpur Sikri' },
      { century: '17th C', sites: 'Taj Mahal, Red Fort, Agra Fort & Jama Masjid' },
      { century: '18th C', sites: 'Hawa Mahal, Jantar Mantar & Jaipur City Palace' }
    ]
  },
  {
    mood: 'Group Trip',
    eyebrow: 'FRIENDS, REUNIONS & CONVOYS',
    tagline: 'Coordinated multi-car fleets & upcoming Tempo Travellers for bigger groups',
    layout: 'convoy-capacity',
    image: '/images/cities/ayodhya-ram-mandir.jpg',
    state: 'Rajasthan',
    stateId: 'rajasthan',
    primaryCity: 'Jaipur',
    cities: 'Jaipur, Jodhpur, Jaisalmer',
    days: 6,
    nights: 5,
    accommodation: 'Standard Stay',
    vehicle: 'Toyota Innova Crysta',
    packageSlug: 'desert-lakes-rajasthan',
    badge: '4 to 26+ Travellers',
    tiers: [
      { size: '5–7 Guests', setup: '1× Maruti Ertiga or Innova Crysta + rooftop/boot bags' },
      { size: '8–14 Guests', setup: 'Synchronized 2-car Innova Crysta convoy staying together' },
      { size: '15+ Guests', setup: 'Tempo Traveller / Force Urbania / Coach arranged on advance quote' }
    ]
  }
];
