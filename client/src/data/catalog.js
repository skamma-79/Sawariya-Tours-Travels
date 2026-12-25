export const INITIAL_FLEET = [
  { id: 'swift-dzire', name: 'Maruti Suzuki Swift Dzire', category: 'Sedan', passengers: '4 Pax', luggage: '2 Bags', ac: 'AC', ratePerKmINR: 12, perDayMinINR: 2400, idealFor: 'Solo, Couple, Small Family', status: 'Available' },
  { id: 'toyota-etios', name: 'Toyota Etios', category: 'Sedan', passengers: '4 Pax', luggage: '3 Bags', ac: 'AC', ratePerKmINR: 12, perDayMinINR: 2500, idealFor: 'Airport & Highway Comfort', status: 'Available' },
  { id: 'maruti-ertiga', name: 'Maruti Suzuki Ertiga', category: 'MPV', passengers: '6 Pax', luggage: '3 Bags', ac: 'AC', ratePerKmINR: 15, perDayMinINR: 3000, idealFor: 'Family Holiday Circuits', status: 'Available' },
  { id: 'innova-crysta', name: 'Toyota Innova Crysta', category: 'Premium MPV / SUV', passengers: '7 Pax', luggage: '4 Bags', ac: 'AC', ratePerKmINR: 19, perDayMinINR: 4200, idealFor: 'Golden Triangle & Luxury Tours', status: 'Available' }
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
    inclusions: ['Private AC vehicle with chauffeur', 'Delhi IGI / Jaipur pickup & drop', 'Sightseeing as per plan'],
    exclusions: ['Monument entry tickets', 'Meals not specified', 'Actual tolls, parking & border permits unless bundled'],
    itinerary: [
      'Day 1: Delhi Airport Pickup & Local Sightseeing',
      'Day 2: Delhi to Agra — Taj Mahal & Agra Fort',
      'Day 3: Agra to Jaipur via Fatehpur Sikri',
      'Day 4: Jaipur Forts — Amber, Hawa Mahal, City Palace, Jal Mahal',
      'Day 5: Drop at Jaipur Airport / Delhi Return'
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
    inclusions: ['Private AC vehicle and chauffeur', 'Delhi hotel or airport pickup', 'Flexible sightseeing'],
    exclusions: ['Monument entry tickets', 'Meals and personal expenses', 'Parking charges'],
    itinerary: ['Pickup from your Delhi hotel or airport', 'India Gate and Humayun’s Tomb', 'Qutub Minar and Lotus Temple', 'Old Delhi and Red Fort exterior', 'Return drop at your preferred location']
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

export const AIRPORT_TRANSFERS = [
  { code: 'DEL', airport: 'Delhi IGI Airport', zones: 'T1, T2, T3 • New Delhi, Gurugram, Noida', fareINR: 1299 },
  { code: 'JAI', airport: 'Jaipur International Airport', zones: 'Sanganer • Malviya Nagar, Amer, City Centre', fareINR: 999 },
  { code: 'AGR', airport: 'Agra Airport', zones: 'Kheria • Tajganj, Fatehabad Road, Agra Cantt', fareINR: 999 },
  { code: 'UDR', airport: 'Udaipur Maharana Pratap Airport', zones: 'Dabok • Lake Pichola, City Palace', fareINR: 1199 },
  { code: 'JDH', airport: 'Jodhpur Airport', zones: 'Civil Airport • Old City, Mehrangarh', fareINR: 999 },
  { code: 'VNS', airport: 'Lal Bahadur Shastri Airport', zones: 'Babatpur • Varanasi Ghats, Sarnath', fareINR: 1199 }
];

export const OUTSTATION_ROUTES = [
  { route: 'Delhi → Jaipur', distance: '280 km', duration: '~5.5 hrs', fareINR: 3800 },
  { route: 'Delhi → Agra', distance: '233 km', duration: '~4 hrs', fareINR: 3200 },
  { route: 'Jaipur → Agra', distance: '240 km', duration: '~4.5 hrs', fareINR: 3400 },
  { route: 'Jaipur → Udaipur', distance: '395 km', duration: '~6.5 hrs', fareINR: 5200 },
  { route: 'Jaipur → Jodhpur', distance: '335 km', duration: '~6 hrs', fareINR: 4600 },
  { route: 'Jaipur → Jaisalmer', distance: '560 km', duration: '~9.5 hrs', fareINR: 7200 },
  { route: 'Delhi → Varanasi', distance: '820 km', duration: '~12 hrs', fareINR: 11500 },
  { route: 'Delhi → Mathura / Vrindavan', distance: '180 km', duration: '~3 hrs', fareINR: 2600 },
  { route: 'Agra → Lucknow', distance: '335 km', duration: '~5 hrs', fareINR: 4800 },
  { route: 'Jaipur → Khatu Shyam Ji / Salasar', distance: '180 km', duration: '~3 hrs', fareINR: 2200 }
];

export const MOODS = [
  'Family Holiday', 'Romantic Escape', 'Adventure', 'Spiritual Travel',
  'Wildlife', 'Luxury Travel', 'Weekend Getaway', 'Nature Retreat',
  'Heritage Experience', 'Group Trip'
];

export const FAQS = [
  { q: 'Are foreign tourists (EU, UK, US, AU, NZ) supported with currency & date formats?', a: 'Yes. Select your currency (USD, EUR, GBP, AUD, NZD, etc.) and language in the top utility bar. AU/NZ travellers see DD/MM/YYYY, km distances, and transparent chauffeur notes.' },
  { q: 'Are tolls, state permits, parking, and driver bata included in starting fares?', a: 'Indicative starting fares are estimates. Final quotations clearly itemize base fare, driver allowance, tolls, parking, state permits, and applicable taxes.' },
  { q: 'Can I customize my itinerary with the Custom Trip Builder?', a: 'Yes. The 8-step Custom Trip Builder creates a quotation request for manual review and confirmation by Sawariya Tours and Travels.' },
  { q: 'What vehicles are available in Phase 1?', a: 'Maruti Suzuki Swift Dzire, Toyota Etios, Maruti Suzuki Ertiga, and Toyota Innova Crysta. Larger partner vehicles can be requested for group tours.' },
  { q: 'Can I book a one-way intercity ride?', a: 'Yes. Request one-way or round-trip quotes for the listed routes. The final fare is confirmed with your pickup date, vehicle, and itinerary.' },
  { q: 'Can I add a hotel to my tour package?', a: 'Yes. Hotel options can be requested with your enquiry. Hotel availability and pricing are confirmed separately.' },
  { q: 'How do I confirm a chauffeur booking?', a: 'Share your dates and travel plan for a clear quote. Our team will confirm vehicle availability, pickup details, and booking terms directly.' },
  { q: 'Are airport pickups available at all hours?', a: 'Airport pickup requests can include your flight details and terminal. The team confirms availability and any applicable waiting charges with your quote.' }
];
