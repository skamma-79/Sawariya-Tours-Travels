export const FLEET_IMAGES = {
  'swift-dzire': '/images/home/fleet-dzire.jpg',
  'toyota-etios': '/images/home/fleet-etios.jpg',
  'maruti-ertiga': '/images/home/fleet-ertiga.jpg',
  'innova-crysta': '/images/home/fleet-innova-crysta.jpg'
};

export const FLEET_GALLERIES = {
  'swift-dzire': [
    { label: 'Exterior Front', src: '/images/home/fleet-dzire.jpg' },
    { label: 'Dashboard Cockpit', src: '/images/fleet/dzire-dashboard.jpg' },
    { label: 'Rear Cabin', src: '/images/fleet/dzire-cabin.jpg' },
    { label: 'Side & Rear View', src: '/images/fleet/dzire-side.jpg' }
  ],
  'toyota-etios': [
    { label: 'Exterior Front', src: '/images/home/fleet-etios.jpg' },
    { label: 'Dashboard Cockpit', src: '/images/fleet/etios-dashboard.jpg' },
    { label: 'Sedan Profile', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Toyota_Etios_1.5_XLS_Sedan_2019.jpg?width=1200' },
    { label: 'Saloon View', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Toyota_Etios_saloon,_Jakarta.jpg?width=1200' }
  ],
  'maruti-ertiga': [
    { label: 'Exterior Front', src: '/images/home/fleet-ertiga.jpg' },
    { label: 'Dashboard Interior', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2019_Suzuki_Ertiga_Interior.jpg?width=1200' },
    { label: 'Passenger Cabin', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2021_Suzuki_Ertiga_1.5_manual_white_interior_view_in_Brunei.jpg?width=1200' },
    { label: 'Side & Rear View', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2020_Suzuki_Ertiga_GX_(Rear).jpg?width=1200' }
  ],
  'innova-crysta': [
    { label: 'Exterior Front', src: '/images/home/fleet-innova-crysta.jpg' },
    { label: 'Dashboard Interior', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2021_Toyota_Innova_2.4G_diesel_6AT_grey_interior_view_in_Brunei.jpg?width=1200' },
    { label: 'Passenger Cabin', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2019_Toyota_Innova_2.0_G_(74).jpg?width=1200' },
    { label: 'Side & Rear View', src: 'https://commons.wikimedia.org/wiki/Special:FilePath/2017_Toyota_Kijang_Innova_2.4_V_(rear),_West_Surabaya.jpg?width=1200' }
  ]
};

export const INITIAL_FLEET = [
  {
    id: 'swift-dzire',
    name: 'Maruti Suzuki Swift Dzire',
    category: 'Sedan',
    passengers: '4 Pax',
    luggage: '2 Bags',
    ac: 'AC',
    rental12h80kmINR: 1800,
    chauffeurFee12hINR: 400,
    extraHourINR: 150,
    ratePerKmINR: 12,
    perDayMinINR: 2400,
    idealFor: 'Solo, Couple, Small Family',
    cabinNote: 'Compact boot fits 2 medium suitcases comfortably for flexible hourly & local city hire.',
    bestFor: '12 hr / 80 km flexible rental & city errands',
    status: 'Available'
  },
  {
    id: 'toyota-etios',
    name: 'Toyota Etios',
    category: 'Sedan',
    passengers: '4 Pax',
    luggage: '3 Bags',
    ac: 'AC',
    rental12h80kmINR: 1900,
    chauffeurFee12hINR: 400,
    extraHourINR: 160,
    ratePerKmINR: 12,
    perDayMinINR: 2500,
    idealFor: 'Comfortable all-day city & flexible hire',
    cabinNote: 'Generous rear legroom and deep boot space suited for guests needing 12h+ flexible car rental.',
    bestFor: 'Full-day meetings, sightseeing & flexible errands',
    status: 'Available'
  },
  {
    id: 'maruti-ertiga',
    name: 'Maruti Suzuki Ertiga',
    category: 'MPV',
    passengers: '6 Pax',
    luggage: '3 Bags',
    ac: 'AC',
    rental12h80kmINR: 2400,
    chauffeurFee12hINR: 400,
    extraHourINR: 200,
    ratePerKmINR: 15,
    perDayMinINR: 3000,
    idealFor: 'Families & 6-Guest Flexible Car Rental',
    cabinNote: 'Flexible 3-row seating with rear AC vents for families carrying extra baggage.',
    bestFor: '12 hr / 80 km+ family rental with or without driver',
    status: 'Available'
  },
  {
    id: 'innova-crysta',
    name: 'Toyota Innova Crysta',
    category: 'Premium MPV / SUV',
    passengers: '7 Pax',
    luggage: '4 Bags',
    ac: 'AC',
    rental12h80kmINR: 3400,
    chauffeurFee12hINR: 500,
    extraHourINR: 250,
    ratePerKmINR: 19,
    perDayMinINR: 4200,
    idealFor: 'Executive, Luxury & Extended-Hour Hire',
    cabinNote: 'Captain-seat cruiser offering quiet suspension for 12–16 hour flexible schedules.',
    bestFor: 'VIP delegations, full-day family errands & executive hire',
    status: 'Available'
  }
];

export const PACKAGES = [
  {
    slug: 'golden-triangle-classic',
    title: 'Golden Triangle Classic (Delhi – Agra – Jaipur)',
    state: 'rajasthan',
    cities: ['Delhi', 'Agra', 'Jaipur'],
    duration: '5 Days / 4 Nights',
    category: 'Golden Triangle',
    mood: 'Heritage Experience',
    vehicle: 'Toyota Innova Crysta / Dzire',
    priceINR: 18500,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Optional Hotel Add-on (3★ / 4★ / 5★ Heritage) on request',
    inclusions: ['Private AC vehicle with chauffeur', 'Flexible pickup and drop within the itinerary', 'Sightseeing as per plan'],
    exclusions: ['Monument entry tickets', 'Meals not specified', 'Actual tolls, parking & border permits unless bundled'],
    itinerary: [
      'Day 1: Delhi hotel pickup & local sightseeing',
      'Day 2: Delhi to Agra — Taj Mahal & Agra Fort',
      'Day 3: Agra to Jaipur via Fatehpur Sikri',
      'Day 4: Jaipur Forts — Amber, Hawa Mahal, City Palace, Jal Mahal',
      'Day 5: Jaipur hotel drop / Delhi return'
    ]
  },
  {
    slug: 'jaipur-same-day-sightseeing',
    title: 'Jaipur Royal Heritage Full-Day Sightseeing',
    state: 'rajasthan',
    cities: ['Jaipur'],
    duration: '1 Day (8–10 Hours)',
    category: 'Same-Day Tours',
    mood: 'Family Holiday',
    vehicle: 'Swift Dzire / Etios / Ertiga',
    priceINR: 2800,
    priceBasis: 'Indicative per-vehicle starting fare',
    hotelInfo: 'No hotel required (same-day return)',
    inclusions: ['Private AC car & chauffeur', 'Jaipur pickup & drop', 'Flexible photo stops'],
    exclusions: ['Monument entry fees', 'Lunch / personal expenses', 'Fort parking charges'],
    itinerary: ['Amber Fort', 'Jal Mahal', 'Hawa Mahal', 'City Palace', 'Jantar Mantar', 'Nahargarh Sunset']
  },
  {
    slug: 'varanasi-ayodhya-spiritual-tour',
    title: 'Spiritual UP: Varanasi – Ayodhya – Prayagraj',
    state: 'uttar-pradesh',
    cities: ['Varanasi', 'Ayodhya', 'Prayagraj'],
    duration: '4 Days / 3 Nights',
    category: 'Delhi & UP',
    mood: 'Spiritual Travel',
    vehicle: 'Maruti Ertiga / Innova Crysta',
    priceINR: 16500,
    priceBasis: 'Indicative per-vehicle starting fare',
    hotelInfo: 'Partner hotel arrangement available on request',
    inclusions: ['Private AC vehicle', 'Temple & Ghat transfers', 'Flexible darshan schedule'],
    exclusions: ['VIP darshan passes', 'Boat ride fees', 'Meals & lodging unless upgraded'],
    itinerary: [
      'Day 1: Varanasi Arrival & Ganga Aarti',
      'Day 2: Kashi Vishwanath, Sarnath & Local Temples',
      'Day 3: Drive to Prayagraj Sangam & Ayodhya',
      'Day 4: Ayodhya Ram Janmabhoomi Darshan & Departure'
    ]
  },
  {
    slug: 'royal-rajasthan-heritage',
    title: 'Royal Forts of Rajasthan',
    state: 'rajasthan',
    cities: ['Jaipur', 'Jodhpur', 'Jaisalmer', 'Udaipur'],
    duration: '7 Days / 6 Nights',
    category: 'Rajasthan',
    mood: 'Heritage Experience',
    vehicle: 'Toyota Innova Crysta / Ertiga',
    priceINR: 29500,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Optional heritage hotel stays on request',
    inclusions: ['Private AC car with chauffeur', 'Intercity transfers', 'Flexible sightseeing stops'],
    exclusions: ['Monument tickets', 'Meals and hotel stays', 'Tolls, parking and state permits'],
    itinerary: ['Day 1: Jaipur arrival and local sights', 'Day 2: Amber Fort and Jaipur heritage', 'Day 3: Drive to Jodhpur', 'Day 4: Mehrangarh Fort and old city', 'Day 5: Drive to Jaisalmer', 'Day 6: Fort and Sam Sand Dunes', 'Day 7: Udaipur departure transfer']
  },
  {
    slug: 'delhi-heritage-day-tour',
    title: 'Delhi Heritage & Monuments Day Tour',
    state: 'delhi',
    cities: ['New Delhi', 'Old Delhi'],
    duration: '1 Day (8–10 Hours)',
    category: 'Same-Day Tours',
    mood: 'Heritage Experience',
    vehicle: 'Swift Dzire / Etios / Ertiga',
    priceINR: 3200,
    priceBasis: 'Indicative per-vehicle starting fare',
    hotelInfo: 'No hotel required (same-day return)',
    inclusions: ['Private AC vehicle and chauffeur', 'Delhi hotel pickup', 'Flexible sightseeing'],
    exclusions: ['Monument entry tickets', 'Meals and personal expenses', 'Parking charges'],
    itinerary: ['Pickup from your Delhi hotel', 'India Gate and Humayun’s Tomb', 'Qutub Minar and Lotus Temple', 'Old Delhi and Red Fort exterior', 'Return drop at your preferred location']
  },
  {
    slug: 'agra-taj-same-day',
    title: 'Agra Taj Mahal Same-Day Excursion',
    state: 'uttar-pradesh',
    cities: ['Delhi', 'Agra'],
    duration: '1 Day (12–14 Hours)',
    category: 'Same-Day Tours',
    mood: 'Romantic Escape',
    vehicle: 'Swift Dzire / Etios / Ertiga',
    priceINR: 4200,
    priceBasis: 'Indicative per-vehicle starting fare',
    hotelInfo: 'No hotel required (same-day return)',
    inclusions: ['Private AC round-trip car', 'Experienced chauffeur', 'Flexible photo stops'],
    exclusions: ['Monument entry tickets', 'Meals and personal expenses', 'Tolls and parking'],
    itinerary: ['Early morning Delhi pickup', 'Taj Mahal visit', 'Lunch break at Agra', 'Agra Fort visit', 'Evening return to Delhi']
  },
  {
    slug: 'udaipur-lakes-escape',
    title: 'Udaipur Lakes & Palaces Escape',
    state: 'rajasthan',
    cities: ['Jaipur', 'Udaipur'],
    duration: '4 Days / 3 Nights',
    category: 'Multi-Day Heritage',
    mood: 'Romantic Escape',
    vehicle: 'Toyota Etios / Ertiga / Innova Crysta',
    priceINR: 17800,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Optional lakeside hotel add-on on request',
    inclusions: ['Private AC intercity car', 'Flexible city sightseeing', 'Chauffeur allowance'],
    exclusions: ['Hotel and meals', 'Boat ride tickets', 'Tolls, parking and permits'],
    itinerary: ['Day 1: Jaipur to Udaipur transfer', 'Day 2: City Palace and Lake Pichola', 'Day 3: Saheliyon Ki Bari and Sajjangarh', 'Day 4: Departure transfer']
  },
  {
    slug: 'desert-lakes-rajasthan',
    title: 'Desert & Lakes of Rajasthan',
    state: 'rajasthan',
    cities: ['Bikaner', 'Jaisalmer', 'Udaipur'],
    duration: '6 Days / 5 Nights',
    category: 'Rajasthan',
    mood: 'Adventure',
    vehicle: 'Toyota Ertiga / Innova Crysta',
    priceINR: 24500,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Desert camp and hotel options available on request',
    inclusions: ['Private AC intercity vehicle', 'Chauffeur service', 'Flexible photo stops'],
    exclusions: ['Hotel and meals', 'Desert activities', 'Tolls, parking and permits'],
    itinerary: ['Day 1: Bikaner arrival', 'Day 2: Bikaner to Jaisalmer', 'Day 3: Jaisalmer Fort and havelis', 'Day 4: Desert dunes and camp', 'Day 5: Drive towards Udaipur', 'Day 6: Udaipur departure']
  },
  {
    slug: 'himalayan-escape',
    title: 'Himalayan Escape: Shimla & Manali',
    state: 'himachal-pradesh',
    cities: ['Shimla', 'Manali'],
    duration: '6 Days / 5 Nights',
    category: 'Pan-India',
    mood: 'Nature Retreat',
    vehicle: 'Toyota Ertiga / Innova Crysta',
    priceINR: 22000,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Mountain-view hotel arrangements available on request',
    inclusions: ['Private hill-route vehicle', 'Experienced chauffeur', 'Flexible sightseeing stops'],
    exclusions: ['Hotels and meals', 'Activity and permit fees', 'Tolls and parking'],
    itinerary: ['Day 1: Chandigarh to Shimla', 'Day 2: Shimla and Kufri', 'Day 3: Drive to Manali', 'Day 4: Manali local sightseeing', 'Day 5: Valley excursion', 'Day 6: Departure transfer']
  },
  {
    slug: 'kerala-backwaters',
    title: 'South India Backwaters & Tea Hills',
    state: 'kerala',
    cities: ['Kochi', 'Munnar', 'Alleppey'],
    duration: '6 Days / 5 Nights',
    category: 'Pan-India',
    mood: 'Nature Retreat',
    vehicle: 'Toyota Ertiga / Innova Crysta',
    priceINR: 26000,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Houseboat and hotel stays available on request',
    inclusions: ['Private AC vehicle', 'Intercity transfers', 'Chauffeur service'],
    exclusions: ['Hotel and houseboat stays', 'Meals and activities', 'Tolls and parking'],
    itinerary: ['Day 1: Kochi arrival and local sights', 'Day 2: Kochi to Munnar', 'Day 3: Munnar tea gardens', 'Day 4: Drive to Alleppey', 'Day 5: Backwater experience', 'Day 6: Kochi departure transfer']
  },
  {
    slug: 'goa-coastal-escape',
    title: 'Goa Beaches & Old Heritage Escape',
    state: 'goa',
    cities: ['North Goa', 'South Goa'],
    duration: '4 Days / 3 Nights',
    category: 'Pan-India',
    mood: 'Weekend Getaway',
    vehicle: 'Swift Dzire / Toyota Etios / Ertiga',
    priceINR: 13500,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Optional beach resort & boutique hotel stays (3★ / 4★ / 5★) on request',
    inclusions: ['Private AC vehicle with chauffeur', 'Flexible hotel pickup & drop across Goa', 'North & South Goa sightseeing tours'],
    exclusions: ['Hotels and meals unless added', 'Water sports & cruise tickets', 'Tolls, parking and entry fees'],
    itinerary: [
      'Day 1: Goa hotel check-in & sunset beach visit',
      'Day 2: North Goa — Fort Aguada, Calangute, Baga & Anjuna',
      'Day 3: Old Goa Churches & South Goa — Colva & Palolem Beach',
      'Day 4: Leisure morning & hotel / departure drop'
    ]
  },
  {
    slug: 'kashmir-paradise-tour',
    title: 'Kashmir Valley: Srinagar & Gulmarg Retreat',
    state: 'kashmir',
    cities: ['Srinagar', 'Gulmarg'],
    duration: '5 Days / 4 Nights',
    category: 'Pan-India',
    mood: 'Nature Retreat',
    vehicle: 'Toyota Etios / Ertiga / Innova Crysta',
    priceINR: 21500,
    priceBasis: 'Indicative per-group car starting fare (car-only option)',
    hotelInfo: 'Optional Dal Lake houseboat & valley hotel stays on request',
    inclusions: ['Private chauffeur-driven vehicle', 'Flexible Srinagar hotel / houseboat pickup & drop', 'Local garden, lake & mountain day sightseeing'],
    exclusions: ['Hotels, houseboats & meals unless added', 'Shikara & Gondola ride tickets', 'Entry permits & personal expenses'],
    itinerary: [
      'Day 1: Srinagar hotel / houseboat check-in, Dal Lake promenade & evening Shikara option',
      'Day 2: Srinagar Mughal Gardens, Shankaracharya Temple & Old City',
      'Day 3: Day excursion to Gulmarg meadows & Gondola point',
      'Day 4: Scenic valley drive & local craft markets',
      'Day 5: Local market stop & Srinagar departure drop'
    ]
  }
];

export const CIRCUITS = [
  { title: 'Golden Triangle Classic', days: '5D / 4N', desc: 'Delhi, Agra & Jaipur private chauffeur heritage circuit.', priceINR: 18500 },
  { title: 'Royal Forts of Rajasthan', days: '7D / 6N', desc: 'Jaipur, Jodhpur, Jaisalmer & Udaipur royal architecture.', priceINR: 29500 },
  { title: 'Spiritual UP Trail', days: '4D / 3N', desc: 'Varanasi ghats, Ayodhya & Prayagraj sacred journey.', priceINR: 16500 },
  { title: 'Desert & Lakes Circuit', days: '6D / 5N', desc: 'Bikaner, Jaisalmer dunes & Udaipur lakeside stays.', priceINR: 24500 },
  { title: 'Himalayan Escape', days: '6D / 5N', desc: 'Shimla, Manali & mountain valley transfers.', priceINR: 22000 },
  { title: 'South India Backwaters', days: '6D / 5N', desc: 'Kochi, Munnar tea hills & Alleppey houseboats.', priceINR: 26000 }
];

export const DRIVER_ALLOWANCE_PER_DAY_INR = 300;

export function calculateRouteFareBreakdownINR({
  distanceKm,
  ratePerKmINR = 12,
  isRoundTrip = false,
  tripDays,
  extraKm = 0
}) {
  const safeKm = Math.max(0, Number(distanceKm) || 0);
  const oneWayTotal = safeKm * ratePerKmINR + DRIVER_ALLOWANCE_PER_DAY_INR;
  const basePackageFareINR = isRoundTrip ? Math.round(oneWayTotal * 1.8) : oneWayTotal;
  const includedDays = isRoundTrip ? 2 : 1;
  const normalizedDays = Math.max(includedDays, Number(tripDays) || includedDays);
  const includedAllowanceINR = isRoundTrip ? Math.round(DRIVER_ALLOWANCE_PER_DAY_INR * 1.8) : DRIVER_ALLOWANCE_PER_DAY_INR;
  const extraDays = Math.max(0, normalizedDays - includedDays);
  const extraDaysAllowanceINR = extraDays * DRIVER_ALLOWANCE_PER_DAY_INR;
  const vehicleDistanceFareINR = basePackageFareINR - includedAllowanceINR;
  const chauffeurAllowanceINR = includedAllowanceINR + extraDaysAllowanceINR;
  const stopoverCostINR = Math.max(0, Number(extraKm) || 0) * ratePerKmINR;
  const totalINR = vehicleDistanceFareINR + chauffeurAllowanceINR + stopoverCostINR;

  return {
    vehicleDistanceFareINR,
    chauffeurAllowanceINR,
    stopoverCostINR,
    normalizedDays,
    includedDays,
    totalINR
  };
}

export function calculateRouteFareINR(params) {
  return calculateRouteFareBreakdownINR(params).totalINR;
}

export const OUTSTATION_ROUTES = [
  {
    route: 'Delhi → Jaipur',
    distance: '280 km',
    distanceKm: 280,
    duration: '~5.5 hrs',
    durationHours: '5.5',
    fareINR: 3660,
    optionalStop: { label: 'Neemrana Fort & Shahpura Palace stopover', extraKm: 30 }
  },
  {
    route: 'Delhi → Agra',
    distance: '233 km',
    distanceKm: 233,
    duration: '~4 hrs',
    durationHours: '4',
    fareINR: 3096,
    optionalStop: { label: 'Mathura & Vrindavan temple detour', extraKm: 35 }
  },
  {
    route: 'Jaipur → Agra',
    distance: '240 km',
    distanceKm: 240,
    duration: '~4.5 hrs',
    durationHours: '4.5',
    fareINR: 3180,
    optionalStop: { label: 'Chand Baori Stepwell & Fatehpur Sikri en route', extraKm: 40 }
  },
  {
    route: 'Jaipur → Udaipur',
    distance: '395 km',
    distanceKm: 395,
    duration: '~6.5 hrs',
    durationHours: '6.5',
    fareINR: 5040,
    optionalStop: { label: 'Ajmer & Pushkar Lake heritage stopover', extraKm: 45 }
  },
  {
    route: 'Jaipur → Jodhpur',
    distance: '335 km',
    distanceKm: 335,
    duration: '~6 hrs',
    durationHours: '6',
    fareINR: 4320,
    optionalStop: { label: 'Ajmer Sharif & Pushkar highway visit', extraKm: 35 }
  },
  {
    route: 'Jaipur → Jaisalmer',
    distance: '560 km',
    distanceKm: 560,
    duration: '~9.5 hrs',
    durationHours: '9.5',
    fareINR: 7020,
    optionalStop: { label: 'Jodhpur Fort or Bikaner Rat Temple detour', extraKm: 60 }
  },
  {
    route: 'Delhi → Varanasi',
    distance: '820 km',
    distanceKm: 820,
    duration: '~12 hrs',
    durationHours: '12',
    fareINR: 10140,
    optionalStop: { label: 'Prayagraj Triveni Sangam / Ayodhya loop', extraKm: 75 }
  },
  {
    route: 'Delhi → Mathura / Vrindavan',
    distance: '180 km',
    distanceKm: 180,
    duration: '~3 hrs',
    durationHours: '3',
    fareINR: 2460,
    optionalStop: { label: 'Gokul & Govardhan Parikrama cover', extraKm: 35 }
  },
  {
    route: 'Agra → Lucknow',
    distance: '335 km',
    distanceKm: 335,
    duration: '~5 hrs',
    durationHours: '5',
    fareINR: 4320,
    optionalStop: { label: 'Kannauj heritage & Bara Imambara drop', extraKm: 30 }
  },
  {
    route: 'Jaipur → Khatu Shyam Ji / Salasar',
    distance: '180 km',
    distanceKm: 180,
    duration: '~3 hrs',
    durationHours: '3',
    fareINR: 2460,
    optionalStop: { label: 'Rani Sati Dadi / Jeen Mata temple darshan', extraKm: 40 }
  }
];

export const MOODS = [
  'Family Holiday', 'Romantic Escape', 'Adventure', 'Spiritual Travel',
  'Wildlife', 'Luxury Travel', 'Weekend Getaway', 'Nature Retreat',
  'Heritage Experience', 'Group Trip'
];

export const FAQS = [
  {
    q: 'Which Indian states and popular circuits do you cover, and can I customize the Golden Triangle?',
    a: 'We operate private tours across Rajasthan (Jaipur, Udaipur, Jodhpur, Jaisalmer), Delhi / NCR, Uttar Pradesh (Agra, Varanasi, Ayodhya, Mathura), Goa, Kerala, Kashmir, and Himachal Pradesh. You can book the Golden Triangle (Delhi – Agra – Jaipur) as a fixed 5-day tour or tailor every city, pace, and hotel tier using our 8-step Custom Trip Builder.'
  },
  {
    q: 'Can I book only a private car with a chauffeur, or also include hotel stays?',
    a: 'Both options are available. Many guests hire only our private AC vehicle with a chauffeur and book stays on their own, while families and international visitors can request curated 3★, 4★, 5★ hotels, heritage havelis, Thar desert camps, or Kerala houseboats directly in their custom quote.'
  },
  {
    q: 'Are fuel, tolls, state permits, parking, and driver allowance (bata) clearly disclosed?',
    a: 'Yes — transparency is our core promise. Highway journeys use a standard 250 km per calendar day minimum (or an agreed point-to-point / multi-day package fare). Your written quotation clearly separates base vehicle charges, driver daily allowance, highway tolls, state border permits, and parking with zero surprise bills at trip end.'
  },
  {
    q: 'Which car suits my family size and suitcase count, and can large groups travel together?',
    a: 'We offer Maruti Suzuki Swift Dzire and Toyota Etios sedans (up to 4 guests, 2–3 bags), Maruti Suzuki Ertiga MPVs (up to 6 guests), and Toyota Innova Crysta (up to 7 guests, 4 large suitcases — our top pick for Golden Triangle and Rajasthan routes). For bigger groups, Tempo Travellers, Force Urbania vans, and luxury coaches are arranged on advance enquiry.'
  },
  {
    q: 'Are rides strictly private, and do chauffeurs speak English and assist foreign tourists?',
    a: 'Every vehicle is 100% private exclusively for your group — never shared. Operating since 2014 from Jaipur under founder Rohit Savariya, our vetted highway chauffeurs converse comfortably in English, help with sunrise monument timings and clean highway stops, and stay backed 24/7 by our operations desk (+91 7374817474 / +91 8561997438).'
  },
  {
    q: 'How do currency conversion, advance deposits, and final booking confirmation work?',
    a: 'Use the top bar anytime to view live estimates across 13 languages and currencies (INR, USD, EUR, GBP, AUD, NZD, CAD, JPY, AED, etc.). Submitting a quote request incurs no charge — once you approve your itemized itinerary, a 25%–30% booking advance (via UPI or bank transfer) confirms your vehicle, with driver details shared prior to pickup.'
  },
  {
    q: 'Can I hire a chauffeur car for a specific city tour or intercity drop without a full tour package?',
    a: 'Yes. Open Book a Ride on our website, choose your State at the top, select any listed city under Trip Category, and send your pickup location, destination, and travel dates — ideal for local city sightseeing or point-to-point drives between Delhi, Agra, Jaipur, and beyond.'
  },
  {
    q: 'What if my travel dates change — what is your cancellation and refund policy?',
    a: 'Cancellations made 15+ days before trip start receive a 100% refund of the vehicle booking advance (75% refund for 7–14 days prior; 50% for 3–6 days prior), processed back to your original source within 5–7 working days. Third-party hotel or safari permit rules apply at actuals, and date changes 7+ days ahead are accommodated subject to availability.'
  }
];
